import { db } from '../../../utils/db';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  const body = await readBody(event);
  const { title, content, type, targetUserId, priority, isActive, expiresAt } = body;
  
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: '公告ID不能为空'
    });
  }
  
  try {
    const announcementId = parseInt(id);
    
    // 检查公告是否存在
    const existing = db.prepare('SELECT id FROM announcements WHERE id = ?').get(announcementId);
    if (!existing) {
      throw createError({
        statusCode: 404,
        statusMessage: '公告不存在'
      });
    }
    
    // 更新公告
    const updates: string[] = [];
    const params: any[] = [];
    
    if (title !== undefined) {
      updates.push('title = ?');
      params.push(title);
    }
    if (content !== undefined) {
      updates.push('content = ?');
      params.push(content);
    }
    if (type !== undefined) {
      updates.push('type = ?');
      params.push(type);
    }
    if (targetUserId !== undefined) {
      updates.push('target_user_id = ?');
      params.push(targetUserId || null);
    }
    if (priority !== undefined) {
      updates.push('priority = ?');
      params.push(priority);
    }
    if (isActive !== undefined) {
      updates.push('is_active = ?');
      params.push(isActive ? 1 : 0);
    }
    if (expiresAt !== undefined) {
      updates.push('expires_at = ?');
      params.push(expiresAt || null);
    }
    
    if (updates.length === 0) {
      return {
        success: true,
        message: '无需更新'
      };
    }
    
    params.push(announcementId);
    db.prepare(`UPDATE announcements SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    
    return {
      success: true,
      message: '公告更新成功'
    };
  } catch (error: any) {
    if (error.statusCode) {
      throw error;
    }
    throw createError({
      statusCode: 500,
      statusMessage: '更新公告失败：' + error.message
    });
  }
});

