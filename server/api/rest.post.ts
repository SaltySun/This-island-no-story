import { gameState, addLog, updateGameTime } from '../utils/game';
import { getPlayerTitle } from '../utils/playerTitle';
import { getDangerDescription } from '../utils/dangerDescription';
import { checkUnconsciousState, isUnconscious, checkPlayerHealth } from '../utils/tick';
import { checkExploreComplete, getExploreRemainingHours, getExploreProgress } from '../utils/exploreTime';
import { triggerRandomEvent } from '../utils/randomEvents';
import { checkMilestones } from '../utils/milestones';
import { forestMessages } from '../../content/forest';
import { ruinsMessages } from '../../content/ruins';
import { caveMessages } from '../../content/cave';

export default defineEventHandler(async (event) => {
  // 检查昏迷状态
  checkUnconsciousState();
  
  // 检查是否死亡
  if (gameState.player.dead) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Player is dead'
    });
  }
  
  // 检查是否处于昏迷状态
  const wasUnconscious = isUnconscious();
  
  // 每次休息 hour += 8
  gameState.world.hour += 8;
  if (gameState.world.hour >= 24) {
    gameState.world.day += Math.floor(gameState.world.hour / 24);
    gameState.world.hour = gameState.world.hour % 24;
  }
  
  // 区域特性：不同区域休息效果不同
  const regionTraits = {
    forest: { fatigueRecovery: 1 },
    ruins: { fatigueRecovery: 0 },
    cave: { fatigueRecovery: 2 }
  };
  const currentTrait = regionTraits[gameState.region.id as keyof typeof regionTraits] || regionTraits.forest;
  
  // fatigue 随机减少 4~8 点 + 区域特性加成（不低于 0）
  if (gameState.player.fatigue > 0) {
    const fatigueReduction = Math.floor(Math.random() * 5) + 4 + currentTrait.fatigueRecovery; // 4~8 + 特性
    gameState.player.fatigue = Math.max(0, gameState.player.fatigue - fatigueReduction);
  }
  
  // 10% 概率恢复1点生命值
  const hpRecoverRoll = Math.floor(Math.random() * 100) + 1;
  if (hpRecoverRoll <= 10) {
    gameState.player.hp += 1;
    addLog(`[第${gameState.world.day}天] 休息让你恢复了1点生命值。`);
  }
  
  // 检查并结算 pending 事件
  const triggeredEvents = [];
  for (let i = gameState.world.pending.length - 1; i >= 0; i--) {
    const event = gameState.world.pending[i];
    if (event.triggerDay <= gameState.world.day) {
      triggeredEvents.push(event);
      gameState.world.pending.splice(i, 1);
    }
  }
  
  // 处理触发的 pending 事件
  for (const event of triggeredEvents) {
    if (event.type === 'danger_increase') {
      gameState.world.danger += event.data?.amount || 1;
      addLog(`[第${gameState.world.day}天] 之前的事件产生了后果：危险度增加了${event.data?.amount || 1}。`);
    } else if (event.type === 'hp_recover') {
      gameState.player.hp += event.data?.amount || 1;
      addLog(`[第${gameState.world.day}天] 之前的事件产生了后果：你恢复了${event.data?.amount || 1}点生命值。`);
    }
  }
  
  // 再次检查昏迷状态（可能在 pending 事件中恢复了 hp）
  checkUnconsciousState();
  
  // 根据 world.danger 输出阶段性描述
  const dangerDesc = getDangerDescription(gameState.world.danger);
  
  // 生成 player title
  const playerTitle = getPlayerTitle();
  
  // 记录休息日志
  let logMessage = '';
  if (wasUnconscious && isUnconscious()) {
    // 仍在昏迷中
    logMessage = `[第${gameState.world.day}天] [${playerTitle}] 你仍在昏迷中，无法行动。 | ${dangerDesc}`;
  } else {
    // 正常休息
    logMessage = `[第${gameState.world.day}天] [${playerTitle}] 你休息了8小时，疲劳度降低了。 | ${dangerDesc}`;
  }
  addLog(logMessage);
  
  // 检查探索是否完成（休息推进了8小时）
  if (gameState.player.exploring && checkExploreComplete(gameState.player.exploring, gameState.world.day, gameState.world.hour)) {
    // 执行探索结果（调用 explore.ts 中的函数）
    const { executeExploreResult } = await import('./explore');
    const exploreLogWithDay = executeExploreResult();
    
    gameState.player.exploring = null;
    gameState.player.fatigue += 1;
    checkMilestones();
  }
  
  // 当 danger == 0 且 day >= 30 时输出特殊日志
  if (gameState.world.danger === 0 && gameState.world.day >= 30 && !gameState.world.flags['world_stable']) {
    gameState.world.flags['world_stable'] = true;
    addLog(`[第${gameState.world.day}天] 经过漫长的探索，世界暂时稳定下来。`);
  }
  
  // 检查 hp <= 0 的情况（tick 结算）
  checkPlayerHealth();
  
  // 再次检查昏迷状态（可能在 tick 中设置了昏迷）
  checkUnconsciousState();
  
  // 保存到数据库
  saveGameToDb();
  
  return {
    success: true,
    world: gameState.world,
    player: gameState.player,
    log: logMessage
  };
});

