import { resetGame, gameState, saveGameToDb } from '../utils/game';

export default defineEventHandler(async (event) => {
  let body: any = {};
  try {
    body = await readBody(event);
  } catch (e) {
    // 如果读取 body 失败，尝试从查询参数获取
  }
  
  const userId = body?.userId || getQuery(event).userId;

  if (!userId) {
    throw createError({
      statusCode: 400,
      message: '用户ID不能为空'
    });
  }

  // 转换 userId 为数字
  const userIdNum = typeof userId === 'string' ? parseInt(userId) : userId;
  
  if (!userIdNum || isNaN(userIdNum)) {
    throw createError({
      statusCode: 400,
      message: '无效的用户ID'
    });
  }

  // 重置游戏状态（保留用户ID）
  resetGame(true);
  gameState.userId = userIdNum;
  
  // 保存到数据库
  saveGameToDb();
  
  return {
    success: true,
    world: gameState.world,
    player: gameState.player,
    region: gameState.region,
    logs: gameState.logs,
    needsProfession: !gameState.player.profession
  };
});

