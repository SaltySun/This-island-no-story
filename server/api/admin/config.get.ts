import { getAllConfigs } from '../../utils/config';

export default defineEventHandler(async (event) => {
  try {
    const configs = getAllConfigs();
    return {
      success: true,
      configs
    };
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: '获取配置失败：' + error.message
    });
  }
});

