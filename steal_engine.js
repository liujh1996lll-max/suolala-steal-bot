/**
 * 偷菜引擎 - Expected Value Calculator + Steal Executor
 */

const config = require("./config");

class StealEngine {
  constructor(connection, wallet) {
    this.connection = connection;
    this.wallet = wallet;
  }

  /**
   * Calculate Expected Value for a potential steal
   */
  calculateEV(crop, friendDefense, myTier) {
    const baseChance = 0.5;
    const tierBonus = myTier * 0.05;
    const defenseFactor = friendDefense ? (1 - friendDefense.reduction) : 1;
    const successRate = Math.min(0.95, Math.max(0.05,
      (baseChance + tierBonus) * crop.vulnerability * defenseFactor
    ));

    const avgStealPercent = 0.10; // average of 5%-15% range
    const expectedSteal = crop.baseYield * avgStealPercent;
    const avgGloveCost = 30; // average of 10-50 range

    const ev = (successRate * expectedSteal) - avgGloveCost;

    return {
      ev: Math.round(ev * 100) / 100,
      successRate: Math.round(successRate * 100) / 100,
      expectedSteal: Math.round(expectedSteal),
      gloveCost: avgGloveCost,
    };
  }

  /**
   * Scan all friends' farms and return stealable targets sorted by EV
   */
  async scanFriends() {
    // In production: fetch from on-chain / API
    // This demonstrates the logic structure
    const friends = await this._fetchFriendsFarms();
    const myTier = await this._getMyTier();
    const targets = [];

    for (const friend of friends) {
      for (let i = 0; i < friend.plots.length; i++) {
        const plot = friend.plots[i];
        if (!plot || !plot.crop || plot.progress < 1.0) continue; // skip immature
        if (plot.timesStolen >= 3) continue; // already maxed out

        const crop = config.CROPS[plot.crop];
        if (!crop) continue;

        const defense = friend.defenses ? friend.defenses[i] : null;
        const activeDefense = defense && Date.now() < defense.expiresAt ? defense : null;

        const analysis = this.calculateEV(crop, activeDefense, myTier);

        if (analysis.ev > 0) {
          targets.push({
            friendName: friend.name,
            friendAddr: friend.address,
            plotIndex: i,
            cropType: plot.crop,
            cropName: crop.name,
            cropEmoji: crop.emoji,
            cropYield: crop.baseYield,
            hasDefense: !!activeDefense,
            defenseName: activeDefense ? activeDefense.name : null,
            ...analysis,
          });
        }
      }
    }

    // Sort by EV descending
    targets.sort((a, b) => b.ev - a.ev);
    return targets;
  }

  /**
   * Execute the top N steals based on EV ranking
   */
  async executeTopSteals(targets) {
    const maxSteals = Math.min(
      config.MAX_STEAL_PER_CYCLE,
      3 - (await this._getTodaySteals()) // respect daily limit
    );

    if (maxSteals <= 0) {
      console.log("  ⚠️ Daily steal limit reached");
      return [];
    }

    const balance = await this._getBalance();
    const results = [];

    for (const target of targets.slice(0, maxSteals)) {
      const gloveCost = 10 + Math.floor(Math.random() * 40);
      
      if (balance - gloveCost < config.MIN_BALANCE_RESERVE) {
        console.log("  ⚠️ Balance too low, stopping steals");
        break;
      }

      // Execute steal transaction
      const success = Math.random() < target.successRate;
      const stolen = success 
        ? Math.floor(target.cropYield * (0.05 + Math.random() * 0.10))
        : 0;

      // In production: send actual Solana transaction here
      // await this._sendStealTransaction(target.friendAddr, target.plotIndex);

      const stealMsg = success
        ? this._getSuccessMessage(target.friendName, stolen, target.cropEmoji, target.cropName)
        : this._getFailMessage(target.friendName);

      results.push({
        friendName: target.friendName,
        friendAddr: target.friendAddr,
        cropType: target.cropType,
        cropName: target.cropName,
        cropEmoji: target.cropEmoji,
        success,
        gained: stolen,
        cost: gloveCost,
        net: stolen - gloveCost,
        ev: target.ev,
        message: stealMsg,
        timestamp: Date.now(),
      });
    }

    return results;
  }

  // ──── Message Templates ────

  _getSuccessMessage(victim, amount, emoji, cropName) {
    const templates = [
      `🌙 趁月黑风高潜入 ${victim} 的农场，偷走了 ${amount} 个${emoji}${cropName}`,
      `😏 假装路过 ${victim} 的菜地，顺手牵走了 ${amount} 个${emoji}${cropName}`,
      `📝 在 ${victim} 打盹时摸走了 ${amount} 个${emoji}${cropName}，留下纸条：谢谢款待`,
      `🤫 ${victim} 的${emoji}${cropName}太香了，没忍住偷了 ${amount} 个`,
    ];
    return templates[Math.floor(Math.random() * templates.length)];
  }

  _getFailMessage(victim) {
    const templates = [
      `🎃 试图偷 ${victim} 的菜，被稻草人吓跑了！`,
      `💥 踩到 ${victim} 的地雷！偷菜失败，损失手套费`,
      `🚨 刚要动手，${victim} 的守护者响了警报！`,
      `😵 潜入 ${victim} 的农场时滑倒了，灰溜溜跑走`,
    ];
    return templates[Math.floor(Math.random() * templates.length)];
  }

  // ──── Data Fetchers (stubs - implement with actual API/chain calls) ────

  async _fetchFriendsFarms() {
    // TODO: Replace with actual Solana program / API call
    // Returns array of friend farm states
    return [];
  }

  async _getMyTier() {
    // TODO: Fetch from chain
    return 1; // default sprout
  }

  async _getTodaySteals() {
    // TODO: Track locally or fetch from chain
    return 0;
  }

  async _getBalance() {
    // TODO: Fetch token balance
    return 5000;
  }
}

module.exports = { StealEngine };
