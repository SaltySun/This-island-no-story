import { db } from '../../utils/db';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const userId = query.userId as string;

  if (!userId) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户ID不能为空'
    });
  }

  try {
    // 获取用户的所有设置
    const settings = db.prepare('SELECT settings_key, settings_value FROM user_settings WHERE user_id = ?').all(parseInt(userId)) as Array<{ settings_key: string; settings_value: string }>;
    
    // 转换为对象格式
    const settingsObj: Record<string, any> = {};
    settings.forEach(setting => {
      try {
        settingsObj[setting.settings_key] = JSON.parse(setting.settings_value);
      } catch {
        settingsObj[setting.settings_key] = setting.settings_value;
      }
    });

    return {
      success: true,
      settings: settingsObj
    };
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: '获取用户设置失败：' + error.message
    });
  }
});
