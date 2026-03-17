---
name: suolala-steal-bot
description: "Automated farming agent for the Suolala Happy Farm (索拉拉开心农场) on Solana. Monitors friends' farms for mature crops and executes steal attempts at optimal timing. Auto-harvests your own crops before they wilt. Completes daily quests (check-in, watering) for Growth Points. Sends steal reports and farm status updates to Telegram/Discord. Use this skill when the user mentions '偷菜', 'steal crops', 'auto farm', 'suolala bot', 'farm bot', 'auto harvest', '自动偷菜', '农场机器人', or wants to automate any Suolala Happy Farm gameplay on Solana."
metadata: { "openclaw": { "requires": { "bins": ["node"], "env": ["SOLANA_RPC_URL", "FARM_WALLET_PRIVATE_KEY"] } } }
---

# 🥷 Suolala Steal Bot (索拉拉偷菜机器人)

An autonomous farming agent for the Suolala Happy Farm on Solana. It monitors, steals, harvests, and reports — so you can sleep while your farm grows.

## What This Skill Does

1. **Auto-Steal (自动偷菜):** Scans friends' farms every cycle, identifies mature crops, calculates optimal steal timing based on defense status and success probability, executes steals when expected value is positive.

2. **Auto-Harvest (自动收获):** Monitors your own plots, harvests crops within 2 hours of maturity to prevent wilting yield loss. Prioritizes high-value crops.

3. **Auto-Plant (自动种植):** When a plot is empty after harvest, replants based on your configured crop preference and available balance.

4. **Daily Quests (每日任务):** Auto-completes check-in, waters friends' farms for GP, tracks quest completion status.

5. **Smart Reports (偷菜报告):** Sends formatted steal receipts and daily farm summaries to your configured messaging channel (Telegram/Discord).

## Setup

### Environment Variables

```
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
FARM_WALLET_PRIVATE_KEY=<your-wallet-private-key>
SUOLALA_FARM_API=https://api.suolala.farm  # farm game API endpoint
```

### Optional Environment Variables

```
STEAL_ENABLED=true              # set false to disable stealing (harvest-only mode)
AUTO_PLANT_ENABLED=true         # auto-replant after harvest
PREFERRED_CROP=sol_tomato       # default crop to plant (sol_tomato|jup_corn|bonk_grass|orca_melon|drift_mushroom)
MIN_BALANCE_RESERVE=500         # never spend below this token balance
MAX_STEAL_PER_CYCLE=3           # max steal attempts per cycle (default: 3)
REPORT_CHANNEL=telegram         # telegram|discord|none
CYCLE_INTERVAL_MINUTES=30       # how often to run the farm cycle
```

## Commands

The agent responds to these natural language commands:

| Command | What it does |
|---------|-------------|
| "偷菜" / "steal now" | Immediately scan and attempt steals |
| "收菜" / "harvest all" | Harvest all mature crops now |
| "农场状态" / "farm status" | Show current farm overview: plots, balance, GP, defenses |
| "好友农场" / "scan friends" | List friends' farms with stealable crops |
| "今日战报" / "daily report" | Generate and send today's steal/harvest summary |
| "设置作物 [crop]" / "set crop [crop]" | Change preferred auto-plant crop |
| "暂停偷菜" / "pause stealing" | Disable auto-steal until re-enabled |
| "继续偷菜" / "resume stealing" | Re-enable auto-steal |
| "排行榜" / "leaderboard" | Show current season rankings |
| "防御状态" / "defense status" | Check active defenses on your plots |
| "买稻草人 [plot]" / "buy scarecrow [plot]" | Purchase defense for a specific plot |

## Core Logic

### Steal Decision Engine

The bot doesn't blindly steal. It calculates Expected Value (EV) for each potential steal:

```
EV = (successRate × expectedSteal) - gloveCost

Where:
  successRate = base(0.5) × cropVulnerability × defenseFactor × tierBonus
  expectedSteal = cropYield × avgStealPercent(0.10)
  gloveCost = avgGlove(30)

Only execute steal if EV > 0 AND balance > MIN_BALANCE_RESERVE + gloveCost
```

### Priority System

When multiple friends have stealable crops, prioritize by:
1. Highest EV steal first
2. Break ties by crop value (higher value = higher priority)
3. Skip friends who stole from you recently (save revenge bonus for manual play)
4. Never exceed MAX_STEAL_PER_CYCLE

### Harvest Urgency

```
urgency = (timeSinceMaturity / wiltStartTime)

If urgency > 0.8: HARVEST IMMEDIATELY (approaching wilt)
If urgency > 0.5: HARVEST SOON (schedule within next cycle)
If urgency < 0.5: HARVEST NORMAL (can wait for next cycle)
```

### Auto-Plant Logic

```
After harvest:
1. Check balance >= cropCost + MIN_BALANCE_RESERVE
2. Select crop based on PREFERRED_CROP setting
3. If preferred crop too expensive, downgrade to affordable option
4. Plant and log
```

## Cycle Flow

Every CYCLE_INTERVAL_MINUTES, the bot runs this sequence:

```
1. CHECK HARVESTS
   → Scan own plots for mature crops
   → Harvest any with urgency > 0.5
   → Auto-plant empty plots if enabled

2. SCAN FRIENDS
   → Fetch all friends' farm states
   → Identify mature, undefended crops
   → Calculate EV for each potential steal

3. EXECUTE STEALS (if enabled)
   → Sort by EV descending
   → Execute top MAX_STEAL_PER_CYCLE steals
   → Log results

4. DAILY QUESTS
   → Auto check-in if not done today
   → Water up to 5 friends' farms for GP
   → Track quest completion

5. GENERATE REPORT
   → Compile cycle results
   → Format steal receipts with emojis
   → Send to configured channel
```

## Report Format

### Steal Receipt (per steal)

```
🥷 偷菜报告 | Steal Report
━━━━━━━━━━━━━━━━━━━━
目标 Target: {friendName} ({addr})
作物 Crop: {emoji} {cropName}
结果 Result: {✅ 成功 | ❌ 失败}
收获 Gained: +{amount} $索拉拉
手套费 Glove: -{gloveCost} $索拉拉
净收益 Net: {netGain} $索拉拉
━━━━━━━━━━━━━━━━━━━━
```

### Daily Summary

```
🌾 索拉拉农场日报 | Daily Farm Report
📅 {date}
━━━━━━━━━━━━━━━━━━━━━━━━

💰 余额 Balance: {balance} $索拉拉
📈 今日收益 Today's Earnings: +{totalEarned}
🔥 今日销毁 Burned Today: {burned}

🌱 农场 Farm:
  • 地块 Plots: {activePlots}/{totalPlots}
  • 收获 Harvested: {harvestCount} crops (+{harvestTotal} tokens)
  • 种植 Planted: {plantCount} new crops

🥷 偷菜 Stealing:
  • 尝试 Attempts: {stealAttempts}/3
  • 成功 Successes: {stealSuccesses}
  • 净收益 Net Gain: {stealNetGain} tokens

⭐ 成长值 Growth Points:
  • 今日 Today: +{gpEarned} GP
  • 总计 Total: {gpTotal} GP
  • 等级 Tier: {tierEmoji} {tierName}

🏆 赛季排名 Season Rank: #{seasonRank}
━━━━━━━━━━━━━━━━━━━━━━━━
索拉拉万岁 🔨💜
```

## Safety Rules

- **Never spend below MIN_BALANCE_RESERVE.** The bot preserves a minimum token balance at all times.
- **Rate limiting.** Respects the game's 3-steal-per-day limit. Never attempts more.
- **No self-stealing.** The bot will never target your own farm (obviously, but it's checked).
- **Graceful degradation.** If RPC is down or API errors occur, the bot logs the error, skips the cycle, and retries next interval. No panic actions.
- **Private key safety.** The wallet key is only used for signing farm transactions. The bot never transfers tokens to other wallets, never interacts with unknown contracts, never approves token spending outside the farm contract.

## File Structure

```
suolala-steal-bot/
├── SKILL.md              ← This file (agent instructions)
└── scripts/
    ├── farm_cycle.js     ← Main cycle runner
    ├── steal_engine.js   ← EV calculator + steal executor
    ├── harvester.js      ← Harvest + auto-plant logic
    ├── quest_bot.js      ← Daily quest automation
    ├── reporter.js       ← Report formatter + sender
    └── config.js         ← Environment + constants
```

## Usage Examples

**User:** "帮我偷菜"
**Agent:** Runs immediate steal scan, reports results.

**User:** "农场状态怎么样"
**Agent:** Fetches current farm state, displays formatted overview.

**User:** "设置自动种植为BONK狗粮草"
**Agent:** Updates PREFERRED_CROP to bonk_grass, confirms.

**User:** "今天偷了多少"
**Agent:** Generates and displays today's steal summary.

**User:** "7T哥的农场有什么可以偷的"
**Agent:** Scans specific friend's farm, shows stealable crops with EV analysis.

## Cron Setup (Recommended)

For fully autonomous operation, set up a cron job:

```
Tell OpenClaw: "每30分钟运行一次偷菜机器人"
```

This creates a cron that runs the farm cycle every 30 minutes, 24/7. You'll receive steal reports on your configured channel while you sleep.

The bot becomes your 24/7 farming agent — you wake up to a Telegram full of steal receipts and a fatter wallet. 

索拉拉万岁 🔨💜
