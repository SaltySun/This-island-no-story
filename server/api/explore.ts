import { gameState, addLog, saveGameToDb, loadGameFromDb } from '../utils/game';
import { getPlayerTitle } from '../utils/playerTitle';
import { getDangerDescription } from '../utils/dangerDescription';
import { checkUnconsciousState, isUnconscious, checkPlayerHealth } from '../utils/tick';
import { triggerRandomEvent } from '../utils/randomEvents';
import { checkMilestones } from '../utils/milestones';
import { getRandomMonster, battleMonster } from '../utils/monsters';
import { getRegionExploreTimes, getCurrentTotalHours, checkExploreComplete, getExploreRemainingHours, getExploreProgress } from '../utils/exploreTime';
import { getExplorationConfig, getRegionTextsConfig } from '../utils/config';
// 保留默认导入作为后备
import { forestMessages as defaultForestMessages } from '../../content/forest';
import { ruinsMessages as defaultRuinsMessages } from '../../content/ruins';
import { caveMessages as defaultCaveMessages } from '../../content/cave';

// 执行探索结果（探索完成时调用）
export function executeExploreResult() {
  const currentRegionId = gameState.region.id;
  const familiarity = gameState.player.familiarity[currentRegionId] || 0;
  
  // 根据 fatigue 调整成功阈值
  const fatiguePenalty = Math.min(gameState.player.fatigue * 2, 20);
  const familiarityBonus = Math.min(familiarity, 15);
  
  // 从配置加载区域文案，如果配置不存在则使用默认值
  const regionTexts = getRegionTextsConfig();
  let messages;
  if (gameState.region.id === 'forest') {
    messages = regionTexts?.forest || defaultForestMessages;
  } else if (gameState.region.id === 'ruins') {
    messages = regionTexts?.ruins || defaultRuinsMessages;
  } else {
    messages = regionTexts?.cave || defaultCaveMessages;
  }
  
  // 区域特性
  const regionTraits = {
    forest: { dangerGrowth: 1 },
    ruins: { dangerGrowth: 1.2 },
    cave: { dangerGrowth: 0.8 }
  };
  const currentTrait = regionTraits[gameState.region.id as keyof typeof regionTraits] || regionTraits.forest;
  
  // 根据危险度调整文案
  let safeMessages = messages.safe;
  let dangerMessages = messages.danger;
  let damageMessages = messages.damage;
  
  if (gameState.world.flags['first_danger_5'] && gameState.world.danger >= 5) {
    safeMessages = [
      ...messages.safe,
      '你在【' + gameState.region.name + '】中感到压抑，空气中弥漫着不祥的气息。',
      '你在【' + gameState.region.name + '】中四处张望，总觉得有什么在暗处窥视。'
    ];
    dangerMessages = [
      ...messages.danger,
      '你在【' + gameState.region.name + '】中感到强烈的威胁，危险随时可能降临！',
      '你在【' + gameState.region.name + '】中听到令人毛骨悚然的声音，恐惧笼罩着你！'
    ];
    damageMessages = [
      ...messages.damage,
      '你在【' + gameState.region.name + '】中遭遇了可怕的袭击！生命值 -1',
      '你在【' + gameState.region.name + '】中被未知的威胁重创！生命值 -1'
    ];
  }
  
  if (gameState.world.flags['first_danger_10'] && gameState.world.danger >= 10) {
    safeMessages = [
      '你在【' + gameState.region.name + '】中每一步都小心翼翼，死亡的气息无处不在。',
      '你在【' + gameState.region.name + '】中感到绝望，这里已经变成了地狱。'
    ];
    dangerMessages = [
      '你在【' + gameState.region.name + '】中被恐怖的阴影包围，死亡近在咫尺！',
      '你在【' + gameState.region.name + '】中感受到前所未有的恐惧，危险已经无法逃避！'
    ];
    damageMessages = [
      '你在【' + gameState.region.name + '】中遭受了致命一击！生命值 -1',
      '你在【' + gameState.region.name + '】中被黑暗吞噬！生命值 -1'
    ];
  }
  
  // 生成随机数
  const roll = Math.floor(Math.random() * 100) + 1;
  let logMessage = '';
  
  // 从配置中获取探索阈值（已在文件顶部导入）
  let explorationConfig;
  try {
    explorationConfig = getExplorationConfig();
  } catch (e) {
    // 如果获取配置失败，使用默认值
    explorationConfig = null;
  }
  const baseSafeThreshold = explorationConfig?.safeThreshold || 70;
  const baseDangerThreshold = explorationConfig?.dangerThreshold || 90;
  const regionModifiers = explorationConfig?.regionModifiers || {
    forest: 0,
    ruins: -10,
    cave: -20
  };
  
  const thresholdModifier = regionModifiers[currentRegionId as keyof typeof regionModifiers] || 0;
  const safeThreshold = baseSafeThreshold + fatiguePenalty - familiarityBonus + thresholdModifier;
  const dangerThreshold = baseDangerThreshold + fatiguePenalty - familiarityBonus + thresholdModifier;
  
  if (roll < safeThreshold) {
    const randomIndex = Math.floor(Math.random() * safeMessages.length);
    logMessage = safeMessages[randomIndex];
    gameState.player.familiarity[currentRegionId] = (gameState.player.familiarity[currentRegionId] || 0) + 1;
    gameState.player.progress[currentRegionId] = Math.min(100, (gameState.player.progress[currentRegionId] || 0) + 2);
    triggerRandomEvent(currentRegionId);
  } else if (roll >= safeThreshold && roll < dangerThreshold) {
    const dangerIncrease = Math.ceil(1 * currentTrait.dangerGrowth);
    gameState.world.danger += dangerIncrease;
    const randomIndex = Math.floor(Math.random() * dangerMessages.length);
    logMessage = dangerMessages[randomIndex];
    
    // 探索失败时，20% 概率遭遇怪物
    const encounterRoll = Math.floor(Math.random() * 100) + 1;
    if (encounterRoll <= 20) {
      const monster = getRandomMonster(currentRegionId);
      if (monster) {
        const battleResult = battleMonster(monster, currentRegionId);
        addLog(`[第${gameState.world.day}天] ${battleResult.message}`);
        if (!battleResult.victory) {
          // 战斗失败，已经扣除了生命值
          checkPlayerHealth();
        }
      }
    }
  } else {
    gameState.player.hp -= 1;
    const randomIndex = Math.floor(Math.random() * damageMessages.length);
    logMessage = damageMessages[randomIndex];
    
    // 受到伤害时，70% 概率遭遇怪物
    const encounterRoll = Math.floor(Math.random() * 100) + 1;
    if (encounterRoll <= 70) {
      const monster = getRandomMonster(currentRegionId);
      if (monster) {
        const battleResult = battleMonster(monster, currentRegionId);
        addLog(`[第${gameState.world.day}天] ${battleResult.message}`);
        if (!battleResult.victory) {
          // 战斗失败，已经扣除了生命值
          checkPlayerHealth();
        }
      }
    }
  }
  
  const dangerDesc = getDangerDescription(gameState.world.danger);
  const playerTitle = getPlayerTitle();
  const logWithDay = `[第${gameState.world.day}天] [${playerTitle}] ${logMessage} | ${dangerDesc}`;
  addLog(logWithDay);
  
  // 检查里程碑
  checkMilestones();
  
  // 检查 hp <= 0
  checkPlayerHealth();
  
  return logWithDay;
}

export default defineEventHandler(async (event) => {
  // 从查询参数获取用户ID并加载游戏数据（GET请求）
  if (event.node.req.method === 'GET') {
    const query = getQuery(event);
    const userId = query.userId ? parseInt(query.userId as string) : null;
    
    if (userId) {
      loadGameFromDb(userId);
    }
  }
  
  if (event.node.req.method === 'POST') {
    checkUnconsciousState();
    
    // 如果处于昏迷状态，禁止探索
    if (isUnconscious()) {
      throw createError({
        statusCode: 400,
        statusMessage: '你处于昏迷状态，无法探索'
      });
    }
    
    if (gameState.player.dead) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Player is dead'
      });
    }
    
    // 只保留探索，不再需要 action 参数
    const currentRegionId = gameState.region.id;
    const regionExploreTimes = getRegionExploreTimes();
    const totalHours = regionExploreTimes[currentRegionId as keyof typeof regionExploreTimes] || 24;
    const currentHours = getCurrentTotalHours(gameState.world.day, gameState.world.hour);
    
      // 如果已经在探索中，检查是否完成
      if (gameState.player.exploring) {
        // 先检查是否完成（时间推进后）
        if (checkExploreComplete(gameState.player.exploring, gameState.world.day, gameState.world.hour)) {
          // 探索完成
          const logMessage = executeExploreResult();
          gameState.player.exploring = null;
          gameState.player.fatigue += 1; // 探索完成时增加疲劳

          return {
            success: true,
            completed: true,
            world: gameState.world,
            player: gameState.player,
            log: logMessage
          };
        } else {
          // 仍在探索中，返回当前状态
          const remaining = getExploreRemainingHours(gameState.player.exploring, gameState.world.day, gameState.world.hour);
          const progress = getExploreProgress(gameState.player.exploring, gameState.world.day, gameState.world.hour);
          
          // 保存到数据库
          saveGameToDb();

          return {
            success: true,
            exploring: true,
            remainingHours: remaining,
            progress: progress,
            world: gameState.world,
            player: gameState.player
          };
        }
      }

      // 开始新的探索（只保留谨慎探索）
      gameState.player.exploring = {
        regionId: currentRegionId,
        action: 'careful', // 固定为谨慎探索
        startTime: currentHours,
        startTimestamp: Date.now(), // 记录实际开始时间
        totalHours: totalHours,
        remainingHours: totalHours
      };
      
      addLog(`[第${gameState.world.day}天] 你开始了探索【${gameState.region.name}】，预计需要${totalHours}小时。`);
    
    // 保存到数据库
    saveGameToDb();
    
    return {
      success: true,
      exploring: true,
      remainingHours: totalHours,
      progress: 0,
      world: gameState.world,
      player: gameState.player
    };
    
  } else if (event.node.req.method === 'GET') {
    // 检查探索状态（每次 GET 请求时检查是否完成）
    if (gameState.player.exploring) {
      let isComplete = false;
      
      // 优先使用 startTimestamp 判断（与实际时间同步）
      if (gameState.player.exploring.startTimestamp) {
        const now = Date.now();
        const elapsedMs = now - gameState.player.exploring.startTimestamp;
        const totalMs = gameState.player.exploring.totalHours * 3600 * 1000;
        isComplete = elapsedMs >= totalMs;
      } else {
        // 降级方案：使用游戏内时间
        isComplete = checkExploreComplete(gameState.player.exploring, gameState.world.day, gameState.world.hour);
      }
      
      if (isComplete) {
        // 探索完成，执行结果
        const logMessage = executeExploreResult();
        gameState.player.exploring = null;
        gameState.player.fatigue += 1;
        // 保存到数据库
        saveGameToDb();
      }
    }
    
    return {
      world: gameState.world,
      player: gameState.player,
      region: gameState.region,
      logs: gameState.logs
    };
  } else {
    throw createError({
      statusCode: 405,
      statusMessage: 'Method Not Allowed'
    });
  }
});
