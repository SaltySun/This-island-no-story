import { gameState, addLog, saveGameToDb } from '../utils/game';
import { getPlayerTitle } from '../utils/playerTitle';
import { getItemsConfig } from '../utils/config';

// 使用物品
export default defineEventHandler(async (event) => {
  if (gameState.player.dead) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Player is dead'
    });
  }

  const body = await readBody(event);
  const { itemId } = body;

  if (!itemId) {
    throw createError({
      statusCode: 400,
      statusMessage: '物品ID不能为空'
    });
  }

  // 检查玩家是否有该物品
  const playerItem = gameState.player.items.find((item: any) => item.itemId === itemId);
  if (!playerItem || playerItem.count <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: '你没有该物品'
    });
  }

  // 获取物品配置
  const items = getItemsConfig();
  const item = items.find((it: any) => it.id === itemId);
  
  if (!item) {
    throw createError({
      statusCode: 404,
      statusMessage: '物品不存在'
    });
  }

  // 只有消耗品可以使用
  if (!item.consumable) {
    throw createError({
      statusCode: 400,
      statusMessage: '该物品不是消耗品，无法使用'
    });
  }

  const playerTitle = getPlayerTitle();
  const effects = item.effects || {};
  let effectMessages: string[] = [];

  // 应用物品效果
  if (effects.hp) {
    const oldHp = gameState.player.hp;
    gameState.player.hp = Math.min(gameState.player.hp + effects.hp, 100); // 最大HP100
    const actualHeal = gameState.player.hp - oldHp;
    if (actualHeal > 0) {
      effectMessages.push(`HP恢复了${actualHeal}点`);
    }
  }

  if (effects.attack) {
    // 攻击力加成暂时不处理（需要装备系统）
    // effectMessages.push(`攻击力+${effects.attack}`);
  }

  if (effects.successRate) {
    // 成功率加成暂时不处理（可能需要在探索时临时应用）
    // effectMessages.push(`成功率+${effects.successRate}%`);
  }

  // 消耗品使用后删除（数量-1）
  playerItem.count -= 1;
  if (playerItem.count <= 0) {
    // 如果数量为0，从背包中移除
    const index = gameState.player.items.findIndex((item: any) => item.itemId === itemId);
    if (index >= 0) {
      gameState.player.items.splice(index, 1);
    }
  }

  // 添加日志
  const effectText = effectMessages.length > 0 ? `，${effectMessages.join('，')}` : '';
  addLog(`[第${gameState.world.day}天] [${playerTitle}] 你使用了【${item.name}】${effectText}。`);

  // 保存游戏状态
  saveGameToDb();

  return {
    success: true,
    itemName: item.name,
    effects: effectMessages,
    itemsLeft: playerItem.count > 0 ? playerItem.count : 0,
    world: gameState.world,
    player: gameState.player
  };
});
