/**
 * 每日任务机器人 - Auto-complete daily quests for GP
 */

class QuestBot {
  constructor(connection, wallet) {
    this.connection = connection;
    this.wallet = wallet;
    this.completedToday = new Set();
  }

  async runDailyQuests() {
    const results = [];

    // Reset daily tracking if new day
    const today = new Date().toDateString();
    if (this._lastDate !== today) {
      this.completedToday.clear();
      this._lastDate = today;
    }

    // Quest 1: Daily check-in
    if (!this.completedToday.has("login")) {
      const result = await this._doCheckIn();
      results.push({ id: "login", name: "每日签到", gp: 20, completed: result });
      if (result) this.completedToday.add("login");
    }

    // Quest 2: Water friends' farms (up to 5)
    let waterCount = 0;
    const maxWater = 5;
    const friends = await this._getFriends();
    
    for (const friend of friends) {
      if (waterCount >= maxWater) break;
      if (this.completedToday.has(`water_${friend.address}`)) continue;
      
      const result = await this._waterFarm(friend.address);
      if (result) {
        waterCount++;
        this.completedToday.add(`water_${friend.address}`);
        results.push({ 
          id: `water_${friend.name}`, 
          name: `给 ${friend.name} 浇水`, 
          gp: 10, 
          completed: true 
        });
      }
    }

    return results;
  }

  async _doCheckIn() {
    // TODO: Call farm contract check-in method
    console.log("    📅 Daily check-in...");
    return true;
  }

  async _waterFarm(friendAddress) {
    // TODO: Call farm contract water method
    console.log(`    💧 Watering farm ${friendAddress.slice(0, 8)}...`);
    return true;
  }

  async _getFriends() {
    // TODO: Fetch friends list from chain/API
    return [];
  }
}

module.exports = { QuestBot };
