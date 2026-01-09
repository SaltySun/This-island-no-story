import { gameState } from './game';

// 根据 player 状态生成 title 字符串
export function getPlayerTitle(): string {
  const { player } = gameState;
  
  // 根据生命值
  if (player.hp <= 0) {
    return '濒死';
  } else if (player.hp <= 3) {
    return '重伤';
  } else if (player.hp <= 6) {
    return '轻伤';
  } else if (player.hp >= 15) {
    return '健康';
  }
  
  // 根据疲劳度
  if (player.fatigue >= 10) {
    return '极度疲惫';
  } else if (player.fatigue >= 5) {
    return '疲惫';
  }
  
  return '正常';
}

