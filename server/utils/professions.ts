// 职业定义
export const professions = {
  warrior: {
    id: 'warrior',
    name: '战士',
    description: '拥有更高的生命值和防御力，适合正面战斗',
    bonuses: {
      hp: 3, // 额外生命值
      attack: 1 // 额外攻击力
    }
  },
  mage: {
    id: 'mage',
    name: '法师',
    description: '拥有更高的探索成功率和线索发现率',
    bonuses: {
      explorationBonus: 5, // 探索成功率 +5%
      discoveryBonus: 10 // 线索发现率 +10%
    }
  },
  rogue: {
    id: 'rogue',
    name: '盗贼',
    description: '拥有更高的移动速度和物品发现率',
    bonuses: {
      speedBonus: 0.8, // 探索时间减少20%
      itemBonus: 15 // 物品发现率 +15%
    }
  }
};

export type ProfessionId = keyof typeof professions;

