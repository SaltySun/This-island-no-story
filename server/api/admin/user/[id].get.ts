import { db } from '../../../utils/db';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户ID不能为空'
    });
  }
  
  try {
    // 获取用户信息（包含密码）
    const user = db.prepare('SELECT id, username, password, created_at FROM users WHERE id = ?').get(parseInt(id)) as any;
    
    if (!user) {
      throw createError({
        statusCode: 404,
        statusMessage: '用户不存在'
      });
    }
    
    // 解码密码（从 base64 解码）
    let decodedPassword = '';
    try {
      if (user.password) {
        decodedPassword = Buffer.from(user.password, 'base64').toString('utf-8');
      }
    } catch (e) {
      decodedPassword = user.password; // 如果解码失败，显示原始值
    }
    
    // 获取游戏数据
    const gameData = db.prepare('SELECT * FROM game_data WHERE user_id = ?').get(parseInt(id)) as any;
    
    let parsedGameData = null;
    if (gameData) {
      try {
        parsedGameData = {
          profession: gameData.profession,
          world: JSON.parse(gameData.world_data),
          player: JSON.parse(gameData.player_data),
          region: JSON.parse(gameData.region_data),
          logs: JSON.parse(gameData.logs_data),
          updatedAt: gameData.updated_at
        };
      } catch (e) {
        // JSON 解析失败
        parsedGameData = { error: '数据解析失败' };
      }
    }
    
    return {
      user: {
        id: user.id,
        username: user.username,
        password: decodedPassword, // 返回解码后的密码
        createdAt: user.created_at
      },
      gameData: parsedGameData
    };
  } catch (error: any) {
    if (error.statusCode) {
      throw error;
    }
    throw createError({
      statusCode: 500,
      statusMessage: '获取用户数据失败：' + error.message
    });
  }
});

