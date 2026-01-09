import { db } from '../../../../utils/db';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  const body = await readBody(event);
  const { profession, hp, fatigue, discoveries, dead, items } = body;
  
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
    
    // 获取游戏数据
    const gameData = db.prepare('SELECT * FROM game_data WHERE user_id = ?').get(userId) as any;
    if (!gameData) {
      throw createError({
        statusCode: 404,
        statusMessage: '该用户没有游戏数据'
      });
    }
    
    // 解析游戏数据
    let playerData = JSON.parse(gameData.player_data);
    
    // 更新职业（如果需要）
    let newProfession = gameData.profession;
    if (profession !== undefined) {
      if (profession === null || profession === '') {
        newProfession = null;
      } else if (['warrior', 'mage', 'rogue'].includes(profession)) {
        newProfession = profession;
      } else {
        throw createError({
          statusCode: 400,
          statusMessage: '无效的职业ID'
        });
      }
    }
    
    // 更新玩家属性
    if (hp !== undefined) {
      playerData.hp = Math.max(0, parseInt(hp) || 0);
    }
    if (fatigue !== undefined) {
      playerData.fatigue = Math.max(0, parseInt(fatigue) || 0);
    }
    if (discoveries !== undefined) {
      playerData.discoveries = Math.max(0, parseInt(discoveries) || 0);
    }
    if (dead !== undefined) {
      playerData.dead = Boolean(dead);
    }
    
    // 更新背包物品
    if (items !== undefined && Array.isArray(items)) {
      // 过滤并验证物品数据
      const validItems = items.filter((item: any) => item && item.itemId && item.count && item.count > 0);
      playerData.items = validItems.map((item: any) => ({
        itemId: item.itemId,
        count: Math.max(1, parseInt(item.count) || 1)
      }));
    }
    
    // 如果修改了职业，需要重新应用职业加成
    if (newProfession !== gameData.profession) {
      // 移除旧职业加成（简化处理，直接重置HP到基础值）
      if (gameData.profession) {
        const { professions } = require('../../../../utils/professions');
        const oldProfession = professions[gameData.profession as keyof typeof professions];
        if (oldProfession?.bonuses?.hp) {
          playerData.hp = Math.max(0, playerData.hp - oldProfession.bonuses.hp);
        }
      }
      
      // 应用新职业加成
      if (newProfession) {
        const { professions } = require('../../../../utils/professions');
        const newProf = professions[newProfession as keyof typeof professions];
        if (newProf?.bonuses.hp) {
          playerData.hp += newProf.bonuses.hp;
        }
      }
    }
    
    // 保存更新后的数据
    db.prepare(`
      UPDATE game_data 
      SET profession = ?,
          player_data = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `).run(
      newProfession || null,
      JSON.stringify(playerData),
      userId
    );
    
    return {
      success: true,
      message: '用户数据更新成功',
      data: {
        profession: newProfession,
        hp: playerData.hp,
        fatigue: playerData.fatigue,
        discoveries: playerData.discoveries,
        dead: playerData.dead,
        items: playerData.items || []
      }
    };
  } catch (error: any) {
    if (error.statusCode) {
      throw error;
    }
    throw createError({
      statusCode: 500,
      statusMessage: '更新用户数据失败：' + error.message
    });
  }
});

