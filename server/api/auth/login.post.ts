import { db } from '../../utils/db';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { username, password } = body;

  if (!username || !password) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户名和密码不能为空'
    });
  }

  try {
    // 查找用户
    const user = db.prepare('SELECT id, username, password FROM users WHERE username = ?').get(username) as any;
    
    if (!user) {
      throw createError({
        statusCode: 401,
        statusMessage: '用户名或密码错误'
      });
    }

    // 简单的密码验证（与注册时一致）
    const hashedPassword = Buffer.from(password).toString('base64');
    if (user.password !== hashedPassword) {
      throw createError({
        statusCode: 401,
        statusMessage: '用户名或密码错误'
      });
    }

    // 检查是否有游戏数据
    const gameData = db.prepare('SELECT profession FROM game_data WHERE user_id = ?').get(user.id) as any;

    return {
      success: true,
      userId: user.id,
      username: user.username,
      hasProfession: !!gameData,
      profession: gameData?.profession || null
    };
  } catch (error: any) {
    if (error.statusCode) {
      throw error;
    }
    throw createError({
      statusCode: 500,
      statusMessage: '登录失败：' + error.message
    });
  }
});

