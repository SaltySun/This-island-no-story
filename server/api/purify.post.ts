import { gameState, addLog, saveGameToDb } from '../utils/game';
import { getPlayerTitle } from '../utils/playerTitle';

// 净化：降低危险度（消耗发现物）
export default defineEventHandler(async (event) => {
  if (gameState.player.dead) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Player is dead'
    });
  }

  // 需要消耗3个发现物才能净化
  if (gameState.player.discoveries < 3) {
    throw createError({
      statusCode: 400,
      statusMessage: '需要至少3个线索才能进行净化'
    });
  }

  if (gameState.world.danger <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: '危险度已经为0，无需净化'
    });
  }

  // 消耗3个发现物，降低2点危险度
  gameState.player.discoveries -= 3;
  const dangerReduction = Math.min(2, gameState.world.danger);
  gameState.world.danger -= dangerReduction;

  const playerTitle = getPlayerTitle();
  addLog(`[第${gameState.world.day}天] [${playerTitle}] 你使用了线索进行净化，危险度降低了${dangerReduction}点。`);

  // 保存游戏状态到数据库
  saveGameToDb();

  return {
    success: true,
    dangerReduced: dangerReduction,
    discoveriesLeft: gameState.player.discoveries,
    world: gameState.world,
    player: gameState.player
  };
});

