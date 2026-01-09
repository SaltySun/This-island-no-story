import { db } from '../../../../utils/db';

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
    
    // 删除用户（由于外键约束，会级联删除游戏数据）
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    
    return {
      success: true,
      message: '用户删除成功'
    };
  } catch (error: any) {
    if (error.statusCode) {
      throw error;
    }
    throw createError({
      statusCode: 500,
      statusMessage: '删除用户失败：' + error.message
    });
  }
});

