import { db } from '../../../../utils/db';
import { gameState, resetGame, saveGameToDb } from '../../../../utils/game';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户ID不能为空'
    });
  }
  
  try {
    const userId = parseInt(id);
    
    // 检查用户是否存在
    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
    if (!user) {
      throw createError({
        statusCode: 404,
        statusMessage: '用户不存在'
      });
    }
    
    // 获取游戏数据
    const gameData = db.prepare('SELECT * FROM game_data WHERE user_id = ?').get(userId) as any;
    if (!gameData) {
      return {
        success: true,
        message: '该用户没有游戏数据，无需重置'
      };
    }
    
    // 重置游戏状态（保留 userId）
    resetGame(true);
    gameState.userId = userId;
    
    // 如果有职业，保留职业
    if (gameData.profession) {
      gameState.player.profession = gameData.profession;
      
      // 应用职业加成
      const { professions } = await import('../../../../utils/professions');
      const profession = professions[gameData.profession as keyof typeof professions];
      if (profession) {
        if (profession.bonuses.hp) {
          gameState.player.hp += profession.bonuses.hp;
        }
      }
    }
    
    // 保存重置后的游戏数据
    saveGameToDb();
    
    return {
      success: true,
      message: '游戏数据重置成功'
    };
  } catch (error: any) {
    if (error.statusCode) {
      throw error;
    }
    throw createError({
      statusCode: 500,
      statusMessage: '重置游戏数据失败：' + error.message
    });
  }
});

