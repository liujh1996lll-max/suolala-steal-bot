#!/usr/bin/env node

/**
 * 索拉拉偷菜机器人 - 主循环
 * Suolala Steal Bot - Main Farm Cycle
 * 
 * Runs: harvest → scan → steal → quests → report
 */

const { Connection, PublicKey, Keypair } = require("@solana/web3.js");
const config = require("./config");
const { StealEngine } = require("./steal_engine");
const { Harvester } = require("./harvester");
const { QuestBot } = require("./quest_bot");
const { Reporter } = require("./reporter");

class FarmCycle {
  constructor() {
    this.connection = new Connection(config.SOLANA_RPC_URL, "confirmed");
    this.wallet = Keypair.fromSecretKey(
      Buffer.from(config.FARM_WALLET_PRIVATE_KEY, "base64")
    );
    this.stealEngine = new StealEngine(this.connection, this.wallet);
    this.harvester = new Harvester(this.connection, this.wallet);
    this.questBot = new QuestBot(this.connection, this.wallet);
    this.reporter = new Reporter();
    this.cycleCount = 0;
  }

  async run() {
    this.cycleCount++;
    const cycleStart = Date.now();
    const results = {
      cycle: this.cycleCount,
      timestamp: new Date().toISOString(),
      harvests: [],
      plants: [],
      steals: [],
      quests: [],
      errors: [],
    };

    console.log(`\n🌾 ===== Farm Cycle #${this.cycleCount} ===== 🌾`);
    console.log(`⏰ ${new Date().toLocaleString()}\n`);

    // ──── Step 1: Check & Harvest Own Crops ────
    try {
      console.log("🌱 Step 1: Checking own farm...");
      const farmState = await this.harvester.getOwnFarm();
      
      for (const plot of farmState.plots) {
        if (!plot || !plot.crop) continue;
        
        const urgency = this.harvester.calculateUrgency(plot);
        if (urgency > 0.5) {
          console.log(`  🎉 Harvesting ${plot.crop.emoji} ${plot.crop.name} (urgency: ${(urgency * 100).toFixed(0)}%)`);
          const harvestResult = await this.harvester.harvest(plot.index);
          results.harvests.push(harvestResult);
        }
      }

      // Auto-plant empty plots
      if (config.AUTO_PLANT_ENABLED) {
        const balance = await this.harvester.getBalance();
        for (const plot of farmState.plots) {
          if (plot && !plot.crop && !plot.locked) {
            const plantResult = await this.harvester.autoPlant(plot.index, balance);
            if (plantResult) {
              results.plants.push(plantResult);
              console.log(`  🌱 Planted ${plantResult.cropName} on plot ${plot.index}`);
            }
          }
        }
      }
    } catch (err) {
      console.error("  ❌ Harvest step error:", err.message);
      results.errors.push({ step: "harvest", error: err.message });
    }

    // ──── Step 2: Scan Friends' Farms ────
    let stealTargets = [];
    try {
      console.log("\n🔍 Step 2: Scanning friends' farms...");
      stealTargets = await this.stealEngine.scanFriends();
      console.log(`  Found ${stealTargets.length} stealable crops`);
      
      for (const target of stealTargets.slice(0, 5)) {
        console.log(`  • ${target.friendName}: ${target.cropEmoji} ${target.cropName} (EV: ${target.ev.toFixed(1)})`);
      }
    } catch (err) {
      console.error("  ❌ Scan step error:", err.message);
      results.errors.push({ step: "scan", error: err.message });
    }

    // ──── Step 3: Execute Steals ────
    if (config.STEAL_ENABLED && stealTargets.length > 0) {
      try {
        console.log("\n🥷 Step 3: Executing steals...");
        const stealResults = await this.stealEngine.executeTopSteals(stealTargets);
        results.steals = stealResults;

        for (const steal of stealResults) {
          const icon = steal.success ? "✅" : "❌";
          const net = steal.gained - steal.cost;
          console.log(`  ${icon} ${steal.friendName}: ${steal.cropEmoji} net=${net > 0 ? "+" : ""}${net}`);
        }
      } catch (err) {
        console.error("  ❌ Steal step error:", err.message);
        results.errors.push({ step: "steal", error: err.message });
      }
    } else if (!config.STEAL_ENABLED) {
      console.log("\n⏸️  Step 3: Stealing is paused");
    }

    // ──── Step 4: Daily Quests ────
    try {
      console.log("\n⭐ Step 4: Daily quests...");
      const questResults = await this.questBot.runDailyQuests();
      results.quests = questResults;

      for (const quest of questResults) {
        if (quest.completed) {
          console.log(`  ✅ ${quest.name}: +${quest.gp} GP`);
        }
      }
    } catch (err) {
      console.error("  ❌ Quest step error:", err.message);
      results.errors.push({ step: "quests", error: err.message });
    }

    // ──── Step 5: Generate & Send Report ────
    try {
      console.log("\n📊 Step 5: Generating report...");
      const report = this.reporter.formatCycleReport(results);
      
      if (config.REPORT_CHANNEL !== "none") {
        await this.reporter.send(report);
        console.log(`  📤 Report sent to ${config.REPORT_CHANNEL}`);
      }
      
      console.log(report);
    } catch (err) {
      console.error("  ❌ Report step error:", err.message);
      results.errors.push({ step: "report", error: err.message });
    }

    const elapsed = ((Date.now() - cycleStart) / 1000).toFixed(1);
    console.log(`\n⏱️  Cycle #${this.cycleCount} completed in ${elapsed}s`);
    console.log(`💤 Next cycle in ${config.CYCLE_INTERVAL_MINUTES} minutes...\n`);

    return results;
  }

  async startLoop() {
    console.log("🌾 索拉拉偷菜机器人启动 | Suolala Steal Bot Starting");
    console.log(`📍 Wallet: ${this.wallet.publicKey.toBase58().slice(0, 8)}...`);
    console.log(`⏰ Cycle interval: ${config.CYCLE_INTERVAL_MINUTES}min`);
    console.log(`🥷 Stealing: ${config.STEAL_ENABLED ? "ON" : "OFF"}`);
    console.log(`🌱 Auto-plant: ${config.AUTO_PLANT_ENABLED ? "ON" : "OFF"}`);
    console.log(`🌿 Preferred crop: ${config.PREFERRED_CROP}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    // Run first cycle immediately
    await this.run();

    // Schedule subsequent cycles
    setInterval(async () => {
      try {
        await this.run();
      } catch (err) {
        console.error("🚨 Cycle failed:", err.message);
        console.log("💤 Will retry next cycle...");
      }
    }, config.CYCLE_INTERVAL_MINUTES * 60 * 1000);
  }
}

// ──── Entry Point ────
if (require.main === module) {
  const bot = new FarmCycle();
  bot.startLoop().catch(err => {
    console.error("🚨 Fatal error:", err);
    process.exit(1);
  });
}

module.exports = { FarmCycle };
