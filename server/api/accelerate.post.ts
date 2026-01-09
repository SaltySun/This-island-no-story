import { gameState, addLog, saveGameToDb } from '../utils/game';
import { isUnconscious, checkPlayerHealth } from '../utils/tick';
import { getCurrentTotalHours, getExploreRemainingHours, getExploreProgress, checkExploreComplete } from '../utils/exploreTime';
import { triggerRandomEvent } from '../utils/randomEvents';
import { checkMilestones } from '../utils/milestones';
import { getPlayerTitle } from '../utils/playerTitle';
import { getDangerDescription } from '../utils/dangerDescription';
import { forestMessages } from '../../content/forest';
import { ruinsMessages } from '../../content/ruins';
import { caveMessages } from '../../content/cave';
import { executeExploreResult } from './explore';
import { checkThrottle } from '../utils/throttle';

// 加速探索（可一次减少多小时）
export default defineEventHandler(async (event) => {
  // 请求节流：1秒内同一用户只能请求一次
  const userId = gameState.userId?.toString() || 'anonymous';
  const throttleKey = `accelerate:${userId}`;
  
  if (checkThrottle(throttleKey, 1000)) {
    throw createError({
      statusCode: 429,
      statusMessage: '请求过于频繁，请稍后再试'
    });
  }
  
  if (gameState.player.dead) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Player is dead'
    });
  }
  
  if (isUnconscious()) {
    throw createError({
      statusCode: 400,
      statusMessage: '你处于昏迷状态，无法加速探索'
    });
  }
  
  if (!gameState.player.exploring) {
    throw createError({
      statusCode: 400,
      statusMessage: '当前没有进行中的探索'
    });
  }
  
  // 获取要减少的小时数（默认1小时）
  const body = await readBody(event).catch(() => ({}));
  const hoursToReduce = Math.max(1, Math.min(100, parseInt(body.hours) || 1)); // 限制在1-100小时之间
  
  // 缩短指定小时数（通过增加已用时间实现，即往前推 startTimestamp）
  const oneHourMs = 3600 * 1000; // 1小时 = 3600秒 = 3600000毫秒
  const totalReduceMs = hoursToReduce * oneHourMs; // 总共要减少的毫秒数
  let isComplete = false;
  
  if (gameState.player.exploring.startTimestamp) {
    const currentMs = Date.now();
    const elapsedMs = currentMs - gameState.player.exploring.startTimestamp;
    const totalMs = gameState.player.exploring.totalHours * 3600 * 1000;
    const remainingMs = totalMs - elapsedMs;
    
    // 如果剩余时间 <= 要减少的时间，直接完成
    if (remainingMs <= totalReduceMs) {
      // 将 startTimestamp 往前推，使得已用时间 = 总时间（确保立即完成）
      gameState.player.exploring.startTimestamp = currentMs - totalMs;
      isComplete = true; // 标记为已完成
    } else {
      // 将 startTimestamp 往前推指定小时数（增加已用时间）
      gameState.player.exploring.startTimestamp = gameState.player.exploring.startTimestamp - totalReduceMs;
      // 重新检查是否完成
      const newElapsedMs = currentMs - gameState.player.exploring.startTimestamp;
      isComplete = newElapsedMs >= totalMs;
    }
  } else {
    // 降级方案：如果没有 startTimestamp，使用游戏内时间减少总时间
    const currentHours = getCurrentTotalHours(gameState.world.day, gameState.world.hour);
    const elapsedHours = currentHours - gameState.player.exploring.startTime;
    
    if (gameState.player.exploring.totalHours - elapsedHours <= hoursToReduce) {
      gameState.player.exploring.totalHours = elapsedHours;
      isComplete = true; // 标记为已完成
    } else {
      gameState.player.exploring.totalHours = gameState.player.exploring.totalHours - hoursToReduce;
      // 重新检查是否完成
      isComplete = checkExploreComplete(gameState.player.exploring, gameState.world.day, gameState.world.hour);
    }
  }
  
  if (isComplete) {
    // 执行探索结果
    const exploreLogWithDay = executeExploreResult();
    
    gameState.player.exploring = null;
    gameState.player.fatigue += 1;
    checkMilestones();
    checkPlayerHealth();
    
    // 保存到数据库
    saveGameToDb();
    
    return {
      success: true,
      completed: true,
      remainingHours: 0,
      progress: 100,
      world: gameState.world,
      player: gameState.player,
      log: exploreLogWithDay
    };
  }
  
  // 保存到数据库
  saveGameToDb();
  
  // 重新计算剩余时间和进度
  const remaining = getExploreRemainingHours(gameState.player.exploring, gameState.world.day, gameState.world.hour);
  const progress = getExploreProgress(gameState.player.exploring, gameState.world.day, gameState.world.hour);
  
  return {
    success: true,
    remainingHours: remaining,
    progress: progress,
    world: gameState.world,
    player: gameState.player
  };
});

