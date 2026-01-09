import { gameState, addLog } from './game';

// 检查并解锁里程碑
export function checkMilestones() {
  const { player, world } = gameState;
  const milestones = player.milestones || [];

  // 首次探索
  if (!milestones.includes('first_explore') && (player.progress.forest > 0 || player.progress.ruins > 0)) {
    player.milestones.push('first_explore');
    addLog(`[里程碑] 你完成了首次探索！`);
  }

  // 探索进度达到50
  if (!milestones.includes('progress_50')) {
    const totalProgress = (player.progress.forest || 0) + (player.progress.ruins || 0);
    if (totalProgress >= 50) {
      player.milestones.push('progress_50');
      addLog(`[里程碑] 你的探索进度达到了50！`);
    }
  }

  // 探索进度达到100
  if (!milestones.includes('progress_100')) {
    const totalProgress = (player.progress.forest || 0) + (player.progress.ruins || 0);
    if (totalProgress >= 100) {
      player.milestones.push('progress_100');
      addLog(`[里程碑] 你的探索进度达到了100！`);
    }
  }

  // 发现5个线索
  if (!milestones.includes('discoveries_5') && player.discoveries >= 5) {
    player.milestones.push('discoveries_5');
    addLog(`[里程碑] 你发现了5个线索！`);
  }

  // 发现10个线索
  if (!milestones.includes('discoveries_10') && player.discoveries >= 10) {
    player.milestones.push('discoveries_10');
    addLog(`[里程碑] 你发现了10个线索！`);
  }

  // 存活10天
  if (!milestones.includes('survive_10') && world.day >= 10) {
    player.milestones.push('survive_10');
    addLog(`[里程碑] 你成功存活了10天！`);
  }

  // 存活30天
  if (!milestones.includes('survive_30') && world.day >= 30) {
    player.milestones.push('survive_30');
    addLog(`[里程碑] 你成功存活了30天！`);
  }

  // 危险度达到10
  if (!milestones.includes('danger_10') && world.danger >= 10) {
    player.milestones.push('danger_10');
    addLog(`[里程碑] 你经历了极度危险！`);
  }

  // 熟悉度达到10
  if (!milestones.includes('familiarity_10')) {
    const maxFamiliarity = Math.max(
      player.familiarity.forest || 0,
      player.familiarity.ruins || 0
    );
    if (maxFamiliarity >= 10) {
      player.milestones.push('familiarity_10');
      addLog(`[里程碑] 你对某个区域非常熟悉！`);
    }
  }
}

