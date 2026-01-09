import { gameState, addLog } from './game';
import { getRandomMonster, battleMonster } from './monsters';

// 随机事件池
const randomEvents = [
  {
    id: 'find_item',
    name: '发现物品',
    messages: [
      '你在探索中发现了一个奇怪的物品，它散发着微弱的光芒。',
      '你捡起了一个古老的碎片，上面刻着神秘的符号。',
      '你发现了一个被遗弃的包裹，里面似乎有什么东西。'
    ],
    effect: (regionId: string) => {
      gameState.player.discoveries += 1;
      addLog(`[第${gameState.world.day}天] 你获得了一个线索！`);
    },
    probability: 8 // 8% 概率
  },
  {
    id: 'weather_change',
    name: '天气变化',
    messages: [
      '突然下起了雨，你感到更加疲惫。',
      '天气转晴，你的心情稍微好了一些。',
      '浓雾笼罩，能见度降低，探索变得更加困难。'
    ],
    effect: (regionId: string) => {
      const roll = Math.floor(Math.random() * 3);
      if (roll === 0) {
        gameState.player.fatigue += 1;
        addLog(`[第${gameState.world.day}天] 恶劣的天气让你更加疲惫。`);
      } else if (roll === 1) {
        if (gameState.player.fatigue > 0) {
          gameState.player.fatigue -= 1;
        }
        addLog(`[第${gameState.world.day}天] 好天气让你稍微恢复了一些。`);
      } else {
        gameState.world.danger += 1;
        addLog(`[第${gameState.world.day}天] 浓雾中隐藏着未知的危险。`);
      }
    },
    probability: 12 // 12% 概率
  },
  {
    id: 'strange_sound',
    name: '奇怪的声音',
    messages: [
      '你听到远处传来奇怪的声音，但无法确定来源。',
      '一阵诡异的回响从深处传来，让你感到不安。',
      '你似乎听到了什么在移动，但当你转头时却什么也没看到。'
    ],
    effect: (regionId: string) => {
      gameState.world.danger += 1;
      addLog(`[第${gameState.world.day}天] 奇怪的声音让危险度增加了。`);
    },
    probability: 10 // 10% 概率
  },
  {
    id: 'safe_spot',
    name: '安全点',
    messages: [
      '你找到了一个相对安全的地方，可以稍作休息。',
      '这里似乎是一个避难所，危险度暂时降低了。',
      '你发现了一个隐蔽的角落，可以暂时躲避危险。'
    ],
    effect: (regionId: string) => {
      if (gameState.world.danger > 0) {
        gameState.world.danger -= 1;
        addLog(`[第${gameState.world.day}天] 你找到了安全点，危险度降低了。`);
      }
    },
    probability: 6 // 6% 概率
  },
  {
    id: 'encounter_monster',
    name: '遇怪战斗',
    messages: [
      '你听到了奇怪的声音，似乎有什么在靠近……',
      '突然，一个身影从阴影中跳了出来！',
      '你感到一阵寒意，有什么东西正在注视着你。'
    ],
    effect: (regionId: string) => {
      const monster = getRandomMonster(regionId);
      if (monster) {
        const battleResult = battleMonster(monster, regionId);
        addLog(`[第${gameState.world.day}天] ${battleResult.message}`);
      }
    },
    probability: 15 // 15% 概率（成功探索时可能触发）
  }
];

// 触发随机事件
export function triggerRandomEvent(regionId: string): boolean {
  // 尝试从配置中获取区域事件概率（优先使用区域配置）
  let eventsToUse = randomEvents;
  try {
    const { getRegionEventsConfig, getRandomEventsConfig } = require('./config');
    
    // 优先使用区域事件配置
    const regionEventsConfig = getRegionEventsConfig();
    if (regionEventsConfig && regionEventsConfig[regionId] && Array.isArray(regionEventsConfig[regionId])) {
      // 使用该区域的独立事件配置
      const configEvents = regionEventsConfig[regionId];
      eventsToUse = randomEvents.map(event => {
        const configEvent = configEvents.find((e: any) => e.id === event.id);
        if (configEvent) {
          return {
            ...event,
            probability: configEvent.probability
          };
        }
        // 如果该区域配置中没有此事件，设置为0概率（不触发）
        return {
          ...event,
          probability: 0
        };
      });
    } else {
      // 降级使用全局事件配置（兼容旧配置）
      const configEvents = getRandomEventsConfig();
      if (configEvents && Array.isArray(configEvents)) {
        // 合并配置中的概率到现有事件
        eventsToUse = randomEvents.map(event => {
          const configEvent = configEvents.find((e: any) => e.id === event.id);
          return {
            ...event,
            probability: configEvent?.probability ?? event.probability
          };
        });
      }
    }
  } catch (e) {
    // 如果获取配置失败，使用默认数据
  }
  
  const roll = Math.floor(Math.random() * 100) + 1;
  let cumulativeProbability = 0;

  for (const event of eventsToUse) {
    cumulativeProbability += event.probability;
    if (roll <= cumulativeProbability) {
      const messageIndex = Math.floor(Math.random() * event.messages.length);
      const message = event.messages[messageIndex];
      addLog(`[第${gameState.world.day}天] ${message}`);
      event.effect(regionId);
      return true;
    }
  }

  return false;
}

// 获取随机事件配置（用于管理界面）
export function getRandomEvents() {
  return randomEvents;
}

