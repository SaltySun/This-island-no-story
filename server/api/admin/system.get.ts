import { db } from '../../utils/db';
import { existsSync, statSync } from 'fs';
import { join } from 'path';

export default defineEventHandler(async (event) => {
  try {
    // 数据库文件信息
    const dbPath = join(process.cwd(), 'data', 'explore.db');
    let dbSize = 0;
    let dbExists = false;
    
    if (existsSync(dbPath)) {
      dbExists = true;
      const stats = statSync(dbPath);
      dbSize = stats.size;
    }
    
    // 最近注册的用户（最近10人）
    const recentUsers = db.prepare(`
      SELECT id, username, created_at
      FROM users
      ORDER BY created_at DESC
      LIMIT 10
    `).all() as any[];
    
    // 最近活跃的用户（最近10人，有游戏数据更新的）
    const recentActive = db.prepare(`
      SELECT 
        u.id,
        u.username,
        gd.updated_at as last_played
      FROM users u
      INNER JOIN game_data gd ON u.id = gd.user_id
      ORDER BY gd.updated_at DESC
      LIMIT 10
    `).all() as any[];
    
    // 今日统计
    const todayStats = db.prepare(`
      SELECT 
        COUNT(*) as today_users
      FROM users
      WHERE DATE(created_at) = DATE('now')
    `).get() as any;
    
    // 系统运行信息
    const systemInfo = {
      nodeVersion: process.version,
      platform: process.platform,
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage()
    };
    
    return {
      db: {
        path: dbPath,
        size: dbSize,
        sizeFormatted: formatBytes(dbSize),
        exists: dbExists
      },
      recentUsers: recentUsers.map(u => ({
        id: u.id,
        username: u.username,
        createdAt: u.created_at
      })),
      recentActive: recentActive.map(u => ({
        id: u.id,
        username: u.username,
        lastPlayed: u.last_played
      })),
      todayStats: {
        newUsers: todayStats.today_users || 0
      },
      systemInfo
    };
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: '获取系统信息失败：' + error.message
    });
  }
});

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

