import { db } from '../../utils/db';
import { professions, ProfessionId } from '../../utils/professions';
import { gameState, resetGame } from '../../utils/game';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { userId, professionId } = body;

  if (!userId) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户ID不能为空'
    });
  }

  if (!professionId || !professions[professionId as ProfessionId]) {
    throw createError({
      statusCode: 400,
      statusMessage: '无效的职业ID'
    });
  }

  try {
    // 验证用户存在
    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId) as any;
    if (!user) {
      throw createError({
        statusCode: 404,
        statusMessage: '用户不存在'
      });
    }

    // 重置游戏状态
    resetGame();

    // 应用职业加成（从配置中获取）
    let profession = professions[professionId as ProfessionId];
    try {
      const { getProfessionsConfig } = await import('../../utils/config');
      const configProfessions = getProfessionsConfig();
      if (configProfessions && configProfessions[professionId]) {
        profession = configProfessions[professionId];
      }
    } catch (e) {
      // 如果获取配置失败，使用默认数据
    }
    
    if (profession?.bonuses?.hp) {
      gameState.player.hp += profession.bonuses.hp;
    }

    // 保存游戏数据到数据库
    const gameDataJson = {
      world: JSON.stringify(gameState.world),
      player: JSON.stringify(gameState.player),
      region: JSON.stringify(gameState.region),
      logs: JSON.stringify(gameState.logs)
    };

    // 检查是否已有游戏数据
    const existingData = db.prepare('SELECT id FROM game_data WHERE user_id = ?').get(userId) as any;
    
    if (existingData) {
      // 更新现有数据
      db.prepare(`
        UPDATE game_data 
        SET profession = ?, world_data = ?, player_data = ?, region_data = ?, logs_data = ?, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
      `).run(professionId, gameDataJson.world, gameDataJson.player, gameDataJson.region, gameDataJson.logs, userId);
    } else {
      // 创建新数据
      db.prepare(`
        INSERT INTO game_data (user_id, profession, world_data, player_data, region_data, logs_data)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(userId, professionId, gameDataJson.world, gameDataJson.player, gameDataJson.region, gameDataJson.logs);
    }

    // 将职业信息添加到玩家数据中
    gameState.player.profession = professionId;

    return {
      success: true,
      profession: professionId,
      professionName: profession.name,
      world: gameState.world,
      player: gameState.player,
      region: gameState.region,
      logs: gameState.logs
    };
  } catch (error: any) {
    if (error.statusCode) {
      throw error;
    }
    throw createError({
      statusCode: 500,
      statusMessage: '选择职业失败：' + error.message
    });
  }
});

