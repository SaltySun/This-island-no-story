import { gameState, addLog } from './game';

// 获取当前总小时数（从游戏开始）
function getCurrentTotalHours(): number {
  return (gameState.world.day - 1) * 24 + gameState.world.hour;
}

// 处理 unconscious 状态检查和恢复
export function checkUnconsciousState() {
  // 检查是否应该醒来
  if (gameState.player.unconsciousUntilHour !== null) {
    const currentHours = getCurrentTotalHours();
    if (currentHours >= gameState.player.unconsciousUntilHour) {
      gameState.player.unconsciousUntilHour = null;
      // 醒来时恢复至少1点生命值，避免立即再次昏迷
      if (gameState.player.hp <= 0) {
        gameState.player.hp = 1;
        addLog(`[第${gameState.world.day}天] 你醒来了，恢复了1点生命值。`);
      } else {
        addLog(`[第${gameState.world.day}天] 你醒来了。`);
      }
    }
  }
}

// 检查是否处于昏迷状态
export function isUnconscious(): boolean {
  if (gameState.player.unconsciousUntilHour === null) {
    return false;
  }
  const currentHours = getCurrentTotalHours();
  return currentHours < gameState.player.unconsciousUntilHour;
}

// 获取剩余昏迷时间（分钟）
export function getUnconsciousMinutesLeft(): number {
  if (gameState.player.unconsciousUntilHour === null) {
    return 0;
  }
  const currentHours = getCurrentTotalHours();
  const hoursLeft = gameState.player.unconsciousUntilHour - currentHours;
  return Math.max(0, Math.ceil(hoursLeft * 60));
}

// 缩短昏迷时间（10分钟）
export function reduceUnconsciousTime() {
  if (gameState.player.unconsciousUntilHour === null) {
    return false;
  }
  const minutesToReduce = 10 / 60; // 10分钟 = 10/60 小时
  gameState.player.unconsciousUntilHour = Math.max(
    getCurrentTotalHours(),
    gameState.player.unconsciousUntilHour - minutesToReduce
  );
  return true;
}

// 处理 hp <= 0 的情况
export function checkPlayerHealth() {
  if (gameState.player.hp <= 0 && !gameState.player.dead) {
    const deathRoll = Math.floor(Math.random() * 100) + 1;
    
    if (deathRoll <= 20) {
      // ≤20：死亡
      gameState.player.dead = true;
      addLog(`[第${gameState.world.day}天] 你的生命走到了尽头……`);
    } else {
      // >20：昏迷 8小时
      const currentHours = getCurrentTotalHours();
      gameState.player.unconsciousUntilHour = currentHours + 8;
      addLog(`[第${gameState.world.day}天] 你倒下了，被迫休息8小时。`);
    }
  }
}

