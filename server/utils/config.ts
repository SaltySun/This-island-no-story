import { db } from './db';
import { monsters as defaultMonsters } from './monsters';
import { professions as defaultProfessions } from './professions';

// 默认物品配置
const defaultItems = [
  { id: 'wooden_sword', name: '木剑', description: '一把普通的木制长剑，攻击力不高但还算实用。', value: 0, consumable: false, effects: { hp: 0, attack: 1, successRate: 0 } },
  { id: 'leather_armor', name: '皮甲', description: '简单的皮制护甲，提供基本的防护。', value: 0, consumable: false, effects: { hp: 5, attack: 0, successRate: 0 } },
  { id: 'healing_potion', name: '治疗药水', description: '能够恢复少量生命值的药水。', value: 0, consumable: true, effects: { hp: 10, attack: 0, successRate: 0 } },
  { id: 'torch', name: '火把', description: '提供照明的火把，在黑暗的地方很有用。', value: 0, consumable: false, effects: { hp: 0, attack: 0, successRate: 5 } },
  { id: 'rope', name: '绳索', description: '结实的绳索，可以用于攀爬或捆绑。', value: 0, consumable: false, effects: { hp: 0, attack: 0, successRate: 0 } },
  { id: 'iron_key', name: '铁钥匙', description: '一把生锈的铁钥匙，可能能打开某些锁。', value: 0, consumable: false, effects: { hp: 0, attack: 0, successRate: 0 } },
  { id: 'crystal_shard', name: '水晶碎片', description: '散发着微光的水晶碎片，看起来有些神秘。', value: 0, consumable: false, effects: { hp: 0, attack: 0, successRate: 0 } },
  { id: 'ancient_coin', name: '古币', description: '古老的金币，上面刻着看不懂的文字。', value: 0, consumable: false, effects: { hp: 0, attack: 0, successRate: 0 } }
];

// 默认配置
const defaultConfig = {
  monsters: defaultMonsters,
  professions: defaultProfessions,
  items: defaultItems,
  exploration: {
    safeThreshold: 70,
    dangerThreshold: 90,
    regionModifiers: {
      forest: 0,
      ruins: -10,
      cave: -20
    },
    exploreTimes: {
      forest: 24,
      ruins: 48,
      cave: 72
    }
  },
  randomEvents: [
    { id: 'find_item', probability: 8 },
    { id: 'weather_change', probability: 12 },
    { id: 'strange_sound', probability: 10 },
    { id: 'safe_spot', probability: 6 },
    { id: 'encounter_monster', probability: 15 }
  ],
  regionTexts: {
    forest: {
      safe: [
        '你在【腐朽森林】中四处张望，但什么也没发现。',
        '你在【腐朽森林】中漫步，周围一片寂静。',
        '你在【腐朽森林】中寻找线索，但一无所获。'
      ],
      danger: [
        '你在【腐朽森林】中感到一阵不安，危险的气息在空气中弥漫……',
        '你在【腐朽森林】中听到远处传来奇怪的声音，心跳加速。',
        '你在【腐朽森林】中感到背后有双眼睛在注视着你……'
      ],
      damage: [
        '你在【腐朽森林】中遭遇了危险！生命值 -1',
        '你在【腐朽森林】中被突然出现的荆棘划伤！生命值 -1',
        '你在【腐朽森林】中踩到了陷阱！生命值 -1'
      ]
    },
    ruins: {
      safe: [
        '你在【古代废墟】中探索，只找到一些破碎的瓦片。',
        '你在【古代废墟】中四处查看，这里早已空无一物。',
        '你在【古代废墟】中小心前行，但什么也没发生。'
      ],
      danger: [
        '你在【古代废墟】中感到一阵寒意，似乎有什么在暗中观察。',
        '你在【古代废墟】中听到石墙后传来诡异的回响，危险正在逼近……',
        '你在【古代废墟】中感到脚下的地面在轻微震动，不安感涌上心头。'
      ],
      damage: [
        '你在【古代废墟】中被倒塌的石块砸中！生命值 -1',
        '你在【古代废墟】中触发了古老的机关！生命值 -1',
        '你在【古代废墟】中被隐藏的陷阱所伤！生命值 -1'
      ]
    },
    cave: {
      safe: [
        '你在【神秘洞穴】中小心前行，只听到水滴的声音。',
        '你在【神秘洞穴】中探索，洞穴深处一片漆黑。',
        '你在【神秘洞穴】中四处查看，但什么也没发现。'
      ],
      danger: [
        '你在【神秘洞穴】中感到一阵寒意，似乎有什么在黑暗中窥视。',
        '你在【神秘洞穴】中听到深处传来低沉的咆哮，危险正在逼近……',
        '你在【神秘洞穴】中感到脚下的地面在震动，不安感涌上心头。'
      ],
      damage: [
        '你在【神秘洞穴】中被突然落下的石块砸中！生命值 -1',
        '你在【神秘洞穴】中踩到了尖锐的岩石！生命值 -1',
        '你在【神秘洞穴】中被未知的生物袭击！生命值 -1'
      ]
    }
  },
  regionEvents: {
    forest: [
      { id: 'find_item', probability: 8 },
      { id: 'weather_change', probability: 12 },
      { id: 'strange_sound', probability: 10 },
      { id: 'safe_spot', probability: 6 },
      { id: 'encounter_monster', probability: 15 }
    ],
    ruins: [
      { id: 'find_item', probability: 8 },
      { id: 'weather_change', probability: 12 },
      { id: 'strange_sound', probability: 10 },
      { id: 'safe_spot', probability: 6 },
      { id: 'encounter_monster', probability: 15 }
    ],
    cave: [
      { id: 'find_item', probability: 8 },
      { id: 'weather_change', probability: 12 },
      { id: 'strange_sound', probability: 10 },
      { id: 'safe_spot', probability: 6 },
      { id: 'encounter_monster', probability: 15 }
    ]
  }
};

// 获取配置
export function getConfig(key: string): any {
  try {
    const row = db.prepare('SELECT config_value, config_type FROM game_config WHERE config_key = ?').get(key) as any;
    if (!row) {
      // 如果数据库中没有，返回默认配置
      return defaultConfig[key as keyof typeof defaultConfig] || null;
    }
    
    if (row.config_type === 'json') {
      return JSON.parse(row.config_value);
    }
    return row.config_value;
  } catch (error) {
    console.error(`获取配置 ${key} 失败:`, error);
    return defaultConfig[key as keyof typeof defaultConfig] || null;
  }
}

// 保存配置
export function saveConfig(key: string, value: any, description?: string): void {
  try {
    const configValue = typeof value === 'string' ? value : JSON.stringify(value);
    const configType = typeof value === 'string' ? 'string' : 'json';
    
    // 检查是否已存在
    const existing = db.prepare('SELECT id FROM game_config WHERE config_key = ?').get(key);
    
    if (existing) {
      db.prepare(`
        UPDATE game_config 
        SET config_value = ?, 
            config_type = ?,
            description = COALESCE(?, description),
            updated_at = CURRENT_TIMESTAMP
        WHERE config_key = ?
      `).run(configValue, configType, description, key);
    } else {
      db.prepare(`
        INSERT INTO game_config (config_key, config_value, config_type, description)
        VALUES (?, ?, ?, ?)
      `).run(key, configValue, configType, description);
    }
  } catch (error) {
    console.error(`保存配置 ${key} 失败:`, error);
    throw error;
  }
}

// 获取所有配置
export function getAllConfigs(): any {
  try {
    const rows = db.prepare('SELECT config_key, config_value, config_type, description, updated_at FROM game_config ORDER BY config_key').all() as any[];
    const configs: any = {};
    
    for (const row of rows) {
      if (row.config_type === 'json') {
        configs[row.config_key] = JSON.parse(row.config_value);
      } else {
        configs[row.config_key] = row.config_value;
      }
    }
    
    // 合并默认配置（数据库中没有的）
    return { ...defaultConfig, ...configs };
  } catch (error) {
    console.error('获取所有配置失败:', error);
    return defaultConfig;
  }
}

// 获取怪物配置
export function getMonstersConfig() {
  return getConfig('monsters') || defaultConfig.monsters;
}

// 获取职业配置
export function getProfessionsConfig() {
  return getConfig('professions') || defaultConfig.professions;
}

// 获取探索配置
export function getExplorationConfig() {
  const config = getConfig('exploration') || defaultConfig.exploration;
  // 确保包含探索时间配置（兼容旧配置）
  if (!config.exploreTimes) {
    config.exploreTimes = defaultConfig.exploration.exploreTimes;
  } else {
    // 确保 exploreTimes 包含所有区域，缺失的用默认值填充
    config.exploreTimes = {
      forest: config.exploreTimes.forest ?? defaultConfig.exploration.exploreTimes.forest,
      ruins: config.exploreTimes.ruins ?? defaultConfig.exploration.exploreTimes.ruins,
      cave: config.exploreTimes.cave ?? defaultConfig.exploration.exploreTimes.cave
    };
  }
  return config;
}

// 获取随机事件配置（全局，已废弃，使用 getRegionEventsConfig）
export function getRandomEventsConfig() {
  return getConfig('randomEvents') || defaultConfig.randomEvents;
}

// 获取区域文案配置
export function getRegionTextsConfig() {
  return getConfig('regionTexts') || defaultConfig.regionTexts;
}

// 获取区域事件配置
export function getRegionEventsConfig() {
  return getConfig('regionEvents') || defaultConfig.regionEvents;
}

// 获取物品配置
export function getItemsConfig() {
  return getConfig('items') || defaultConfig.items;
}

// 随机获取一个物品
export function getRandomItem() {
  const items = getItemsConfig();
  if (!items || items.length === 0) {
    return null;
  }
  const randomIndex = Math.floor(Math.random() * items.length);
  return items[randomIndex];
}

// 初始化默认配置（仅在首次运行时）
export function initDefaultConfigs(): void {
  try {
    // 检查是否已有配置
    const count = db.prepare('SELECT COUNT(*) as count FROM game_config').get() as any;
    if (count.count === 0) {
      // 初始化默认配置
      saveConfig('monsters', defaultConfig.monsters, '怪物数据配置');
      saveConfig('professions', defaultConfig.professions, '职业数据配置');
      saveConfig('items', defaultConfig.items, '物品数据配置');
      saveConfig('exploration', defaultConfig.exploration, '探索阈值配置');
      saveConfig('randomEvents', defaultConfig.randomEvents, '随机事件概率配置（全局，已废弃）');
      saveConfig('regionTexts', defaultConfig.regionTexts, '区域文案配置');
      saveConfig('regionEvents', defaultConfig.regionEvents, '区域事件配置');
      console.log('已初始化默认游戏配置');
    }
  } catch (error) {
    console.error('初始化默认配置失败:', error);
  }
}

// 在导入时初始化
initDefaultConfigs();

