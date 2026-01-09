// 请求节流工具
// 使用 Map 存储每个用户的最后请求时间
const throttleMap = new Map<string, number>();

// 检查是否在节流期内
export function checkThrottle(key: string, throttleMs: number): boolean {
  const now = Date.now();
  const lastTime = throttleMap.get(key);
  
  if (lastTime && now - lastTime < throttleMs) {
    return true; // 在节流期内
  }
  
  // 更新最后请求时间
  throttleMap.set(key, now);
  return false; // 不在节流期内，允许请求
}

// 清除节流记录（可选，用于清理过期数据）
export function clearThrottle(key: string) {
  throttleMap.delete(key);
}

