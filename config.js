/**
 * 配置文件 - Environment variables + game constants
 */

const config = {
  // ──── Required Environment ────
  SOLANA_RPC_URL: process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
  FARM_WALLET_PRIVATE_KEY: process.env.FARM_WALLET_PRIVATE_KEY || "",
  SUOLALA_FARM_API: process.env.SUOLALA_FARM_API || "https://api.suolala.farm",

  // ──── Bot Settings ────
  STEAL_ENABLED: process.env.STEAL_ENABLED !== "false",
  AUTO_PLANT_ENABLED: process.env.AUTO_PLANT_ENABLED !== "false",
  PREFERRED_CROP: process.env.PREFERRED_CROP || "sol_tomato",
  MIN_BALANCE_RESERVE: parseInt(process.env.MIN_BALANCE_RESERVE || "500"),
  MAX_STEAL_PER_CYCLE: parseInt(process.env.MAX_STEAL_PER_CYCLE || "3"),
  REPORT_CHANNEL: process.env.REPORT_CHANNEL || "telegram",
  CYCLE_INTERVAL_MINUTES: parseInt(process.env.CYCLE_INTERVAL_MINUTES || "30"),

  // ──── Token Contract ────
  SUOLALA_TOKEN_MINT: "CY1P83KnKwFYostvjQcoR2HJLyEJWRBRaVQmYyyD3cR8",

  // ──── Crop Configs ────
  CROPS: {
    sol_tomato:      { name: "SOL番茄",      nameEn: "SOL Tomato",       emoji: "🍅", growthHours: 24,  cost: 100,  baseYield: 110,  vulnerability: 0.3 },
    jup_corn:        { name: "JUP玉米",      nameEn: "Jupiter Corn",     emoji: "🌽", growthHours: 48,  cost: 300,  baseYield: 360,  vulnerability: 0.4 },
    bonk_grass:      { name: "BONK狗粮草",   nameEn: "BONK Grass",       emoji: "🌿", growthHours: 72,  cost: 500,  baseYield: 650,  vulnerability: 0.5 },
    orca_melon:      { name: "Orca西瓜",     nameEn: "Orca Melon",       emoji: "🍉", growthHours: 96,  cost: 800,  baseYield: 1040, vulnerability: 0.6 },
    drift_mushroom:  { name: "Drift蘑菇",    nameEn: "Drift Mushroom",   emoji: "🍄", growthHours: 168, cost: 2000, baseYield: 2600, vulnerability: 0.8 },
  },

  // ──── Game Constants ────
  TOKEN_ECONOMICS: {
    REWARD_POOL_SHARE: 0.70,
    BURN_SHARE: 0.20,
    OPERATIONS_SHARE: 0.10,
  },

  WILT_START_HOURS: 12,
  MAX_DAILY_STEALS: 3,
  MAX_TIMES_STOLEN_PER_PLOT: 3,
  STEAL_PERCENT_RANGE: [0.05, 0.15],
  GLOVE_COST_RANGE: [10, 50],
};

module.exports = config;
