import { loadGameFromDb, gameState } from '../../utils/game';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const userId = query.userId ? parseInt(query.userId as string) : null;

  if (!userId) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户ID不能为空'
    });
  }

  const loaded = loadGameFromDb(userId);
  
  if (!loaded) {
    throw createError({
      statusCode: 404,
      statusMessage: '未找到游戏数据'
    });
  }

  return {
    success: true,
    world: gameState.world,
    player: gameState.player,
    region: gameState.region,
    logs: gameState.logs
  };
});

