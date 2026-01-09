import { db } from '../utils/db';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const userId = query.userId ? parseInt(query.userId as string) : null;
  const type = query.type as string || 'all';
  
  try {
    let sql = `
      SELECT 
        a.*,
        u.username as target_username
      FROM announcements a
      LEFT JOIN users u ON a.target_user_id = u.id
      WHERE a.is_active = 1
        AND (a.expires_at IS NULL OR a.expires_at > datetime('now'))
    `;
    const params: any[] = [];
    
    // 获取系统公告、维护通知，以及发送给当前用户的公告
    if (userId) {
      sql += ' AND (a.type IN (\'system\', \'maintenance\') OR (a.type = \'user\' AND a.target_user_id = ?))';
      params.push(userId);
    } else {
      sql += ' AND a.type IN (\'system\', \'maintenance\')';
    }
    
    if (type !== 'all' && ['system', 'user', 'maintenance'].includes(type)) {
      sql += ' AND a.type = ?';
      params.push(type);
    }
    
    sql += ' ORDER BY a.priority DESC, a.created_at DESC';
    
    const announcements = db.prepare(sql).all(...params) as any[];
    
    return {
      success: true,
      announcements: announcements.map(a => ({
        id: a.id,
        title: a.title,
        content: a.content,
        type: a.type,
        priority: a.priority,
        createdAt: a.created_at
      }))
    };
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: '获取公告失败：' + error.message
    });
  }
});

