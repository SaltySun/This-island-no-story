import { gameState, addLog } from '../utils/game';

// 区域配置
const regions = {
  forest: {
    id: 'forest' as const,
    name: '腐朽森林',
    description: '休息时额外恢复1点疲劳'
  },
  ruins: {
    id: 'ruins' as const,
    name: '古代废墟',
    description: '危险度增长更快'
  },
  cave: {
    id: 'cave' as const,
    name: '神秘洞穴',
    description: '休息时额外恢复2点疲劳，危险度增长较慢',
    unlockProgress: 30 // 需要总进度30才能解锁
  }
};

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { regionId } = body;

  if (!regionId || !regions[regionId as keyof typeof regions]) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid regionId'
    });
  }

  // 检查区域是否解锁
  const region = regions[regionId as keyof typeof regions];
  if ('unlockProgress' in region && region.unlockProgress) {
    const totalProgress = (gameState.player.progress.forest || 0) + 
                         (gameState.player.progress.ruins || 0) + 
                         (gameState.player.progress.cave || 0);
    if (totalProgress < region.unlockProgress) {
      throw createError({
        statusCode: 400,
        statusMessage: `需要总探索进度达到${region.unlockProgress}才能解锁此区域`
      });
    }
  }

  // 切换区域
  const newRegion = regions[regionId as keyof typeof regions];
  const oldRegionName = gameState.region.name;
  gameState.region.id = newRegion.id;
  gameState.region.name = newRegion.name;

  // 记录切换日志
  addLog(`你离开了【${oldRegionName}】，来到了【${newRegion.name}】。`);

  return {
    success: true,
    region: gameState.region
  };
});


