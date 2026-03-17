/**
 * 收获引擎 - Auto-harvest + Auto-plant
 */

const config = require("./config");

class Harvester {
  constructor(connection, wallet) {
    this.connection = connection;
    this.wallet = wallet;
  }

  calculateUrgency(plot) {
    if (!plot || !plot.crop || !plot.maturesAt) return 0;
    const now = Date.now();
    if (now < plot.maturesAt) return 0; // not mature yet
    const hoursSinceMature = (now - plot.maturesAt) / (1000 * 60 * 60);
    const wiltStartHours = 12;
    return Math.min(1, hoursSinceMature / wiltStartHours);
  }

  async getOwnFarm() {
    // TODO: Fetch actual farm state from chain/API
    return { plots: [], balance: 0, gp: 0 };
  }

  async getBalance() {
    // TODO: Fetch actual token balance
    return 5000;
  }

  async harvest(plotIndex) {
    // TODO: Send harvest transaction to Solana
    console.log(`    📦 Harvesting plot ${plotIndex}...`);
    return { plotIndex, success: true, earned: 0, timestamp: Date.now() };
  }

  async autoPlant(plotIndex, currentBalance) {
    const crop = config.CROPS[config.PREFERRED_CROP];
    if (!crop) return null;
    if (currentBalance - crop.cost < config.MIN_BALANCE_RESERVE) {
      // Try cheaper crop
      const affordable = Object.entries(config.CROPS)
        .filter(([_, c]) => currentBalance - c.cost >= config.MIN_BALANCE_RESERVE)
        .sort((a, b) => b[1].baseYield - a[1].baseYield);
      if (affordable.length === 0) return null;
      const [cheapKey, cheapCrop] = affordable[0];
      // TODO: Send plant transaction
      return { plotIndex, cropType: cheapKey, cropName: cheapCrop.name, cost: cheapCrop.cost };
    }
    // TODO: Send plant transaction
    return { plotIndex, cropType: config.PREFERRED_CROP, cropName: crop.name, cost: crop.cost };
  }
}

module.exports = { Harvester };
