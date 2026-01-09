import { gameState, addLog } from '../utils/game';
import { reduceUnconsciousTime, getUnconsciousMinutesLeft } from '../utils/tick';

export default defineEventHandler(async (event) => {
  if (gameState.player.unconsciousUntilHour === null) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Player is not unconscious'
    });
  }

  const beforeMinutes = getUnconsciousMinutesLeft();
  const success = reduceUnconsciousTime();
  
  if (!success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Failed to reduce unconscious time'
    });
  }

  const afterMinutes = getUnconsciousMinutesLeft();
  const reduced = beforeMinutes - afterMinutes;

  addLog(`[第${gameState.world.day}天] 你努力恢复，休息时间缩短了${reduced}分钟。`);

  return {
    success: true,
    minutesLeft: afterMinutes,
    world: gameState.world,
    player: gameState.player
  };
});

