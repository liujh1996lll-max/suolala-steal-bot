/**
 * 偷菜报告生成器 - Format and send steal reports
 */

const config = require("./config");

class Reporter {
  formatCycleReport(results) {
    const totalHarvested = results.harvests.reduce((sum, h) => sum + (h.earned || 0), 0);
    const totalStolen = results.steals.reduce((sum, s) => sum + (s.success ? s.gained : 0), 0);
    const totalGloveCost = results.steals.reduce((sum, s) => sum + s.cost, 0);
    const stealSuccesses = results.steals.filter(s => s.success).length;
    const questGP = results.quests.reduce((sum, q) => sum + (q.completed ? q.gp : 0), 0);

    let report = "";

    report += "━━━━━━━━━━━━━━━━━━━━━━━━\n";
    report += `🌾 偷菜机器人 Cycle #${results.cycle}\n`;
    report += `⏰ ${results.timestamp}\n`;
    report += "━━━━━━━━━━━━━━━━━━━━━━━━\n\n";

    // Harvests
    if (results.harvests.length > 0) {
      report += `🌱 收获 Harvested: ${results.harvests.length} crops`;
      if (totalHarvested > 0) report += ` (+${totalHarvested} tokens)`;
      report += "\n";
    }

    // Plants
    if (results.plants.length > 0) {
      report += `🌿 种植 Planted: ${results.plants.map(p => p.cropName).join(", ")}\n`;
    }

    // Steals
    if (results.steals.length > 0) {
      report += "\n🥷 偷菜结果 Steal Results:\n";
      for (const steal of results.steals) {
        const icon = steal.success ? "✅" : "❌";
        const net = steal.gained - steal.cost;
        report += `  ${icon} ${steal.message}\n`;
        report += `     ${steal.success ? `+${steal.gained}` : "+0"} gained, -${steal.cost} glove`;
        report += ` = ${net > 0 ? "+" : ""}${net} net\n`;
      }
      report += `\n  📊 ${stealSuccesses}/${results.steals.length} 成功`;
      report += ` | 净收益 Net: ${totalStolen - totalGloveCost > 0 ? "+" : ""}${totalStolen - totalGloveCost}\n`;
    }

    // Quests
    const completedQuests = results.quests.filter(q => q.completed);
    if (completedQuests.length > 0) {
      report += `\n⭐ 任务 Quests: +${questGP} GP\n`;
      for (const quest of completedQuests) {
        report += `  ✅ ${quest.name} (+${quest.gp} GP)\n`;
      }
    }

    // Errors
    if (results.errors.length > 0) {
      report += `\n⚠️ 错误 Errors: ${results.errors.length}\n`;
      for (const err of results.errors) {
        report += `  ❌ ${err.step}: ${err.error}\n`;
      }
    }

    report += "\n━━━━━━━━━━━━━━━━━━━━━━━━\n";
    report += "索拉拉万岁 🔨💜\n";

    return report;
  }

  formatDailySummary(dailyData) {
    return `
🌾 索拉拉农场日报 | Daily Farm Report
📅 ${new Date().toLocaleDateString()}
━━━━━━━━━━━━━━━━━━━━━━━━

💰 余额 Balance: ${dailyData.balance.toLocaleString()} $索拉拉
📈 今日收益 Today: +${dailyData.totalEarned.toLocaleString()}
🔥 已销毁 Burned: ${dailyData.burned.toLocaleString()}

🌱 农场 Farm:
  • 地块 Plots: ${dailyData.activePlots}/${dailyData.totalPlots}
  • 收获 Harvested: ${dailyData.harvestCount} (+${dailyData.harvestTotal})
  • 种植 Planted: ${dailyData.plantCount}

🥷 偷菜 Stealing:
  • 尝试 Attempts: ${dailyData.stealAttempts}/3
  • 成功 Successes: ${dailyData.stealSuccesses}
  • 净收益 Net: ${dailyData.stealNet > 0 ? "+" : ""}${dailyData.stealNet}

⭐ 成长值 GP: +${dailyData.gpEarned} (${dailyData.gpTotal} total)
${dailyData.tierEmoji} 等级 Tier: ${dailyData.tierName}
🏆 赛季排名 Rank: #${dailyData.seasonRank}

━━━━━━━━━━━━━━━━━━━━━━━━
索拉拉万岁 🔨💜
`.trim();
  }

  formatStealReceipt(steal) {
    return `
🥷 偷菜报告 | Steal Report
━━━━━━━━━━━━━━━━━━
目标 Target: ${steal.friendName} (${steal.friendAddr.slice(0, 6)}...)
作物 Crop: ${steal.cropEmoji} ${steal.cropName}
结果 Result: ${steal.success ? "✅ 成功 Success" : "❌ 失败 Failed"}
收获 Gained: +${steal.gained} $索拉拉
手套费 Glove: -${steal.cost} $索拉拉
净收益 Net: ${steal.net > 0 ? "+" : ""}${steal.net} $索拉拉
━━━━━━━━━━━━━━━━━━
`.trim();
  }

  async send(message) {
    const channel = config.REPORT_CHANNEL;

    if (channel === "telegram") {
      // OpenClaw handles Telegram sending natively
      // The agent will use the `message` tool to send
      console.log("[Reporter] Message ready for Telegram delivery");
      return { channel: "telegram", message };
    }

    if (channel === "discord") {
      console.log("[Reporter] Message ready for Discord delivery");
      return { channel: "discord", message };
    }

    return { channel: "console", message };
  }
}

module.exports = { Reporter };
