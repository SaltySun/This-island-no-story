import { saveConfig } from '../../utils/config';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { key, value, description } = body;
  
  if (!key || value === undefined) {
    throw createError({
      statusCode: 400,
      statusMessage: '配置键和值不能为空'
    });
  }
  
  try {
    saveConfig(key, value, description);
    return {
      success: true,
      message: '配置保存成功'
    };
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: '保存配置失败：' + error.message
    });
  }
});

