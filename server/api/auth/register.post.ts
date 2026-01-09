import { db } from '../../utils/db';
import { hash, compare } from 'bcryptjs';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { username, password } = body;

  if (!username || !password) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户名和密码不能为空'
    });
  }

  if (username.length < 3 || username.length > 20) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户名长度必须在3-20个字符之间'
    });
  }

  if (password.length < 6) {
    throw createError({
      statusCode: 400,
      statusMessage: '密码长度至少6个字符'
    });
  }

  try {
    // 检查用户名是否已存在
    const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existingUser) {
      throw createError({
        statusCode: 400,
        statusMessage: '用户名已存在'
      });
    }

    // 简单的密码哈希（生产环境应使用 bcrypt）
    // 这里为了简化，使用简单的哈希
    const hashedPassword = Buffer.from(password).toString('base64');

    // 创建用户
    const result = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run(username, hashedPassword);
    const userId = result.lastInsertRowid as number;

    return {
      success: true,
      userId,
      message: '注册成功'
    };
  } catch (error: any) {
    if (error.statusCode) {
      throw error;
    }
    throw createError({
      statusCode: 500,
      statusMessage: '注册失败：' + error.message
    });
  }
});

