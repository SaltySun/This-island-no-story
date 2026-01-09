import { db } from '../../utils/db';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { userId, settings } = body;

  if (!userId) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户ID不能为空'
    });
  }

  if (!settings || typeof settings !== 'object') {
    throw createError({
      statusCode: 400,
      statusMessage: '设置数据格式错误'
    });
  }

  try {
    const userIdNum = parseInt(userId);
    
    // 使用事务批量更新设置
    const transaction = db.transaction(() => {
      for (const [key, value] of Object.entries(settings)) {
        const valueStr = typeof value === 'string' ? value : JSON.stringify(value);
        
        // 使用 INSERT OR REPLACE 来更新或插入
        db.prepare(`
          INSERT INTO user_settings (user_id, settings_key, settings_value, updated_at)
          VALUES (?, ?, ?, datetime('now'))
          ON CONFLICT(user_id, settings_key) DO UPDATE SET
            settings_value = excluded.settings_value,
            updated_at = datetime('now')
        `).run(userIdNum, key, valueStr);
      }
    });

    transaction();

    return {
      success: true,
      message: '设置保存成功'
    };
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: '保存用户设置失败：' + error.message
    });
  }
});
