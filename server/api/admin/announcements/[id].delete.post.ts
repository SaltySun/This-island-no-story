import { db } from '../../../utils/db';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  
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
    
    // 删除公告
    db.prepare('DELETE FROM announcements WHERE id = ?').run(announcementId);
    
    return {
      success: true,
      message: '公告删除成功'
    };
  } catch (error: any) {
    if (error.statusCode) {
      throw error;
    }
    throw createError({
      statusCode: 500,
      statusMessage: '删除公告失败：' + error.message
    });
  }
});

