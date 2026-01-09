import { getExplorationConfig } from './config';

// 区域探索时间配置（默认值，实际从配置中读取）
const defaultRegionExploreTimes = {
  forest: 24, // 腐朽森林需要24小时
  ruins: 48, // 古代废墟需要48小时
  cave: 72   // 神秘洞穴需要72小时
};

// 获取区域探索时间配置
export function getRegionExploreTimes() {
  try {
    // 直接导入 getExplorationConfig，确保每次都能获取最新配置
    const config = getExplorationConfig();
    if (config && config.exploreTimes) {
      // 确保返回的配置包含所有区域，使用配置值或默认值
      const result = {
        forest: config.exploreTimes.forest ?? defaultRegionExploreTimes.forest,
        ruins: config.exploreTimes.ruins ?? defaultRegionExploreTimes.ruins,
        cave: config.exploreTimes.cave ?? defaultRegionExploreTimes.cave
      };
      return result;
    }
  } catch (e) {
    console.error('获取区域探索时间配置失败:', e);
    // 如果获取配置失败，使用默认值
  }
  return defaultRegionExploreTimes;
}

// 兼容性：导出默认配置（用于旧代码）
export const regionExploreTimes = defaultRegionExploreTimes;

// 获取当前总小时数（从游戏开始）
export function getCurrentTotalHours(day: number, hour: number): number {
  return (day - 1) * 24 + hour;
}

// 检查探索是否完成
export function checkExploreComplete(exploring: any, currentDay: number, currentHour: number): boolean {
  if (!exploring) return false;
  const currentHours = getCurrentTotalHours(currentDay, currentHour);
  const elapsedHours = currentHours - exploring.startTime;
  return elapsedHours >= exploring.totalHours;
}

// 获取探索剩余时间（小时）
export function getExploreRemainingHours(exploring: any, currentDay: number, currentHour: number): number {
  if (!exploring) return 0;
  
  // 优先使用 startTimestamp（实际时间戳）
  if (exploring.startTimestamp) {
    const now = Date.now();
    const elapsedMs = now - exploring.startTimestamp;
    const totalMs = exploring.totalHours * 3600 * 1000;
    const remainingMs = totalMs - elapsedMs;
    return Math.max(0, remainingMs / (3600 * 1000)); // 转换为小时
  }
  
  // 降级方案：使用游戏内时间
  const currentHours = getCurrentTotalHours(currentDay, currentHour);
  const elapsedHours = currentHours - exploring.startTime;
  const remaining = exploring.totalHours - elapsedHours;
  return Math.max(0, remaining);
}

// 获取探索剩余时间（秒）
export function getExploreRemainingSeconds(exploring: any, currentDay: number, currentHour: number): number {
  if (!exploring) return 0;
  const currentHours = getCurrentTotalHours(currentDay, currentHour);
  const elapsedHours = currentHours - exploring.startTime;
  const remaining = exploring.totalHours - elapsedHours;
  // 转换为秒（1小时 = 3600秒）
  return Math.max(0, Math.ceil(remaining * 3600));
}

// 获取探索进度百分比
export function getExploreProgress(exploring: any, currentDay: number, currentHour: number): number {
  if (!exploring) return 0;
  
  // 优先使用 startTimestamp（实际时间戳）
  if (exploring.startTimestamp) {
    const now = Date.now();
    const elapsedMs = now - exploring.startTimestamp;
    const totalMs = exploring.totalHours * 3600 * 1000;
    return Math.min(100, Math.max(0, (elapsedMs / totalMs) * 100));
  }
  
  // 降级方案：使用游戏内时间
  const currentHours = getCurrentTotalHours(currentDay, currentHour);
  const elapsedHours = currentHours - exploring.startTime;
  return Math.min(100, Math.max(0, (elapsedHours / exploring.totalHours) * 100));
}

