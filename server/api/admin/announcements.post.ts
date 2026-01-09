import { db } from '../../utils/db';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { title, content, type, targetUserId, priority, expiresAt } = body;
  
  if (!title || !content) {
    throw createError({
      statusCode: 400,
      statusMessage: '标题和内容不能为空'
    });
  }
  
  if (!['system', 'user', 'maintenance'].includes(type)) {
    throw createError({
      statusCode: 400,
      statusMessage: '公告类型必须是 system、user 或 maintenance'
    });
  }
  
  try {
    const result = db.prepare(`
      INSERT INTO announcements (title, content, type, target_user_id, priority, expires_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      title,
      content,
      type,
      targetUserId || null,
      priority || 0,
      expiresAt || null
    );
    
    return {
      success: true,
      message: '公告创建成功',
      id: result.lastInsertRowid
    };
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: '创建公告失败：' + error.message
    });
  }
});

