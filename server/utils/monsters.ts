import { gameState, addLog } from './game';

// 怪物数据
export const monsters = {
  forest: [
    {
      id: 'small_beast',
      name: '小型野兽',
      hp: 3,
      attack: 1,
      drops: {
        discoveries: { chance: 50, amount: 1 },
        items: { chance: 30, amount: 1 }
      }
    },
    {
      id: 'forest_ghost',
      name: '森林幽灵',
      hp: 5,
      attack: 2,
      drops: {
        discoveries: { chance: 40, amount: 1 },
        items: { chance: 30, amount: 1 }
      }
    }
  ],
  ruins: [
    {
      id: 'stone_guardian',
      name: '石像守卫',
      hp: 8,
      attack: 3,
      drops: {
        discoveries: { chance: 40, amount: 1 },
        items: { chance: 50, amount: 1 }
      }
    },
    {
      id: 'ruins_thief',
      name: '废墟盗贼',
      hp: 6,
      attack: 2,
      drops: {
        discoveries: { chance: 60, amount: 1 },
        items: { chance: 30, amount: 1 }
      }
    }
  ],
  cave: [
    {
      id: 'cave_demon',
      name: '洞穴恶魔',
      hp: 10,
      attack: 4,
      drops: {
        discoveries: { chance: 30, amount: 1 },
        rareItems: { chance: 20, amount: 1 }
      }
    },
    {
      id: 'web_giant',
      name: '蛛网巨兽',
      hp: 12,
      attack: 3,
      drops: {
        discoveries: { chance: 70, amount: 1 },
        items: { chance: 40, amount: 1 }
      }
    }
  ]
};

// 随机选择一个怪物
export function getRandomMonster(regionId: string) {
  // 尝试从配置中获取怪物数据
  try {
    const { getMonstersConfig } = require('./config');
    const configMonsters = getMonstersConfig();
    if (configMonsters && configMonsters[regionId]) {
      const regionMonsters = configMonsters[regionId];
      if (regionMonsters && regionMonsters.length > 0) {
        const randomIndex = Math.floor(Math.random() * regionMonsters.length);
        return { ...regionMonsters[randomIndex] };
      }
    }
  } catch (e) {
    // 如果获取配置失败，使用默认数据
  }
  
  // 使用默认怪物数据
  const regionMonsters = monsters[regionId as keyof typeof monsters];
  if (!regionMonsters || regionMonsters.length === 0) {
    return null;
  }
  const randomIndex = Math.floor(Math.random() * regionMonsters.length);
  return { ...regionMonsters[randomIndex] };
}

// 获取随机物品
function getRandomItem(): string | null {
  try {
    const { getItemsConfig } = require('./config');
    const items = getItemsConfig();
    if (!items || items.length === 0) {
      return null;
    }
    const randomIndex = Math.floor(Math.random() * items.length);
    return items[randomIndex].name || null;
  } catch (e) {
    return null;
  }
}

// 处理掉落
function handleDrops(monster: any) {
  const drops: string[] = [];
  
  // 掉落线索
  if (monster.drops.discoveries) {
    const roll = Math.floor(Math.random() * 100) + 1;
    if (roll <= monster.drops.discoveries.chance) {
      gameState.player.discoveries += monster.drops.discoveries.amount;
      drops.push(`线索 x${monster.drops.discoveries.amount}`);
    }
  }
  
  // 掉落物品
  if (monster.drops.items) {
    // 初始化背包（如果不存在）
    if (!gameState.player.items) {
      gameState.player.items = [];
    }

    // 新格式：数组格式，每个元素包含 itemId 和 chance
    if (Array.isArray(monster.drops.items)) {
      for (const dropItem of monster.drops.items) {
        if (dropItem.itemId && dropItem.chance) {
          const roll = Math.floor(Math.random() * 100) + 1;
          if (roll <= dropItem.chance) {
            // 从物品配置中查找物品
            try {
              const { getItemsConfig } = require('./config');
              const items = getItemsConfig();
              const item = items.find((it: any) => it.id === dropItem.itemId);
              if (item) {
                // 添加到背包
                const existingItem = gameState.player.items.find((it: any) => it.itemId === dropItem.itemId);
                if (existingItem) {
                  existingItem.count = (existingItem.count || 0) + 1;
                } else {
                  gameState.player.items.push({ itemId: dropItem.itemId, count: 1 });
                }
                drops.push(item.name || item.id);
              } else {
                drops.push(`未知物品(${dropItem.itemId})`);
              }
            } catch (e) {
              drops.push(`未知物品(${dropItem.itemId})`);
            }
          }
        }
      }
    } 
    // 旧格式：兼容 { chance, amount } 格式
    else if (monster.drops.items.chance) {
      const roll = Math.floor(Math.random() * 100) + 1;
      if (roll <= monster.drops.items.chance) {
        const itemCount = monster.drops.items.amount || 1;
        for (let i = 0; i < itemCount; i++) {
          const itemName = getRandomItem();
          if (itemName) {
            // 旧格式暂时只显示，不添加到背包（因为不知道itemId）
            drops.push(itemName);
          } else {
            drops.push('未知物品');
          }
        }
      }
    }
  }
  
  // 掉落稀有物品（也从物品配置中随机选择）
  if (monster.drops.rareItems) {
    const roll = Math.floor(Math.random() * 100) + 1;
    if (roll <= monster.drops.rareItems.chance) {
      const itemCount = monster.drops.rareItems.amount || 1;
      for (let i = 0; i < itemCount; i++) {
        const itemName = getRandomItem();
        if (itemName) {
          drops.push(`${itemName} (稀有)`);
        } else {
          drops.push('未知稀有物品');
        }
      }
    }
  }
  
  return drops;
}

// 战斗系统（简化版，自动战斗）
export function battleMonster(monster: any, regionId: string): { victory: boolean; message: string } {
  let monsterHp = monster.hp;
  let playerHp = gameState.player.hp;
  
  // 先手判定（玩家先手）
  const playerFirst = Math.random() > 0.3; // 70% 概率玩家先手
  
  let battleLog: string[] = [];
  battleLog.push(`你遭遇了【${monster.name}】！`);
  
  // 战斗循环
  while (monsterHp > 0 && playerHp > 0) {
    // 玩家攻击
    const playerDamage = Math.floor(Math.random() * 3) + 1; // 1-3 伤害
    monsterHp -= playerDamage;
    battleLog.push(`你对【${monster.name}】造成了 ${playerDamage} 点伤害。`);
    
    if (monsterHp <= 0) {
      break;
    }
    
    // 怪物攻击
    const monsterDamage = monster.attack;
    playerHp -= monsterDamage;
    battleLog.push(`【${monster.name}】对你造成了 ${monsterDamage} 点伤害。`);
  }
  
  // 战斗结果
  if (monsterHp <= 0) {
    // 玩家胜利
    gameState.player.hp = playerHp;
    const drops = handleDrops(monster);
    const dropText = drops.length > 0 ? `，获得了：${drops.join('、')}` : '';
    return {
      victory: true,
      message: `你击败了【${monster.name}】${dropText}。`
    };
  } else {
    // 玩家失败
    gameState.player.hp = playerHp;
    return {
      victory: false,
      message: `你被【${monster.name}】击败了，生命值 -${monster.attack}。`
    };
  }
}

