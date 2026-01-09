import { db } from './db';

// 游戏状态（内存存储）
export const gameState = {
  userId: null as number | null, // 当前用户ID
  world: {
    danger: 0,
    day: 1,
    hour: 0, // 当前小时（0-23）
    pending: [] as Array<{ triggerDay: number; type: string; data?: any }>,
    flags: {} as Record<string, boolean>
  },
  player: {
    profession: null as string | null, // 职业ID
    hp: 10,
    fatigue: 0,
    familiarity: {
      forest: 0,
      ruins: 0,
      cave: 0
    } as Record<string, number>,
    progress: {
      forest: 0,
      ruins: 0,
      cave: 0
    } as Record<string, number>, // 探索进度（0-100）
    discoveries: 0, // 发现的线索/碎片数量
    milestones: [] as string[], // 已解锁的里程碑
    items: [] as Array<{ itemId: string; count: number }>, // 背包物品
    dead: false,
    unconsciousUntilHour: null as number | null, // 昏迷直到的小时数（从游戏开始的总小时数）
    exploring: null as {
      regionId: string;
      action: 'careful'; // 固定为谨慎探索
      startTime: number; // 开始探索的总小时数
      startTimestamp: number; // 开始探索的实际时间戳（毫秒）
      totalHours: number; // 总需要小时数
      remainingHours: number; // 剩余小时数
    } | null
  },
  region: {
    id: 'forest' as 'forest' | 'ruins' | 'cave',
    name: '腐朽森林'
  },
  logs: [] as Array<{ id: number; message: string; time: string }>
};

let logIdCounter = 1;

// 添加日志
export function addLog(message: string) {
  gameState.logs.unshift({
    id: logIdCounter++,
    message,
    time: new Date().toLocaleString('zh-CN')
  });
  // 只保留最近 50 条日志
  if (gameState.logs.length > 50) {
    gameState.logs = gameState.logs.slice(0, 50);
  }
}

// 重置游戏状态
export function resetGame(keepUserId = true) {
  const savedUserId = gameState.userId;
  gameState.world = {
    danger: 0,
    day: 1,
    hour: 0,
    pending: [],
    flags: {}
  };
  gameState.player = {
    profession: null,
    hp: 10,
    fatigue: 0,
    familiarity: {
      forest: 0,
      ruins: 0,
      cave: 0
    },
    progress: {
      forest: 0,
      ruins: 0,
      cave: 0
    },
    discoveries: 0,
    milestones: [],
    items: [],
    dead: false,
    unconsciousUntilHour: null,
    exploring: null
  };
  gameState.region = {
    id: 'forest' as 'forest' | 'ruins' | 'cave',
    name: '腐朽森林'
  };
  gameState.logs = [];
  logIdCounter = 1;
  if (keepUserId) {
    gameState.userId = savedUserId;
  } else {
    gameState.userId = null;
  }
  addLog('[第1天] 新的旅程开始了。');
}

// 从数据库加载游戏状态
export function loadGameFromDb(userId: number) {
  const gameData = db.prepare('SELECT * FROM game_data WHERE user_id = ?').get(userId) as any;
  
  if (!gameData) {
    return false;
  }

  gameState.userId = userId;
  gameState.world = JSON.parse(gameData.world_data);
  gameState.player = JSON.parse(gameData.player_data);
  gameState.region = JSON.parse(gameData.region_data);
  gameState.logs = JSON.parse(gameData.logs_data);
  
  // 恢复职业信息（从数据库的 profession 字段）
  if (gameData.profession) {
    gameState.player.profession = gameData.profession;
  }
  
  // 恢复日志ID计数器
  if (gameState.logs.length > 0) {
    logIdCounter = Math.max(...gameState.logs.map((log: any) => log.id)) + 1;
  }
  
  return true;
}

// 保存游戏状态到数据库
export function saveGameToDb() {
  if (!gameState.userId) {
    return false;
  }

  const gameDataJson = {
    world: JSON.stringify(gameState.world),
    player: JSON.stringify(gameState.player),
    region: JSON.stringify(gameState.region),
    logs: JSON.stringify(gameState.logs)
  };

  const existingData = db.prepare('SELECT id FROM game_data WHERE user_id = ?').get(gameState.userId) as any;
  
  if (existingData) {
    db.prepare(`
      UPDATE game_data 
      SET profession = ?, world_data = ?, player_data = ?, region_data = ?, logs_data = ?, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `).run(gameState.player.profession || null, gameDataJson.world, gameDataJson.player, gameDataJson.region, gameDataJson.logs, gameState.userId);
  } else {
    db.prepare(`
      INSERT INTO game_data (user_id, profession, world_data, player_data, region_data, logs_data)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(gameState.userId, gameState.player.profession || null, gameDataJson.world, gameDataJson.player, gameDataJson.region, gameDataJson.logs);
  }
  
  return true;
}

