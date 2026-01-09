import { db } from '../../utils/db';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const type = query.type as string || 'all'; // 'all' | 'system' | 'user' | 'maintenance'
  const isActive = query.active !== undefined ? query.active === 'true' || query.active === '1' : undefined;
  
  try {
    let sql = `
      SELECT 
        a.*,
        u.username as target_username
      FROM announcements a
      LEFT JOIN users u ON a.target_user_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];
    
    if (type !== 'all') {
      sql += ' AND a.type = ?';
      params.push(type);
    }
    
    if (isActive !== undefined) {
      sql += ' AND a.is_active = ?';
      params.push(isActive ? 1 : 0);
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
        targetUserId: a.target_user_id,
        targetUsername: a.target_username,
        priority: a.priority,
        isActive: Boolean(a.is_active),
        createdAt: a.created_at,
        expiresAt: a.expires_at
      }))
    };
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: '获取公告失败：' + error.message
    });
  }
});

