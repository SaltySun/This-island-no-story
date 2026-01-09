import { db } from '../../utils/db';

export default defineEventHandler(async (event) => {
  // 简单验证：可以从查询参数或请求头获取管理员信息
  // 这里为了简化，暂时不验证，生产环境应该添加权限验证
  
  try {
    const query = getQuery(event);
    const searchUsername = query.search as string || '';
    const filterProfession = query.profession as string || '';
    const filterActive = query.active as string || ''; // 'all' | 'active' | 'inactive'
    const filterDate = query.date as string || ''; // 'all' | 'today' | 'week' | 'month'
    
    // 构建 WHERE 条件
    let whereConditions: string[] = [];
    let params: any[] = [];
    
    if (searchUsername) {
      whereConditions.push('u.username LIKE ?');
      params.push(`%${searchUsername}%`);
    }
    
    if (filterProfession && filterProfession !== 'all') {
      if (filterProfession === 'none') {
        whereConditions.push('(gd.profession IS NULL OR gd.profession = "")');
      } else {
        whereConditions.push('gd.profession = ?');
        params.push(filterProfession);
      }
    }
    
    if (filterActive === 'active') {
      whereConditions.push('gd.user_id IS NOT NULL');
    } else if (filterActive === 'inactive') {
      whereConditions.push('gd.user_id IS NULL');
    }
    
    if (filterDate !== 'all' && filterDate) {
      const now = new Date();
      let dateFilter = '';
      if (filterDate === 'today') {
        dateFilter = `DATE(u.created_at) = DATE('now')`;
      } else if (filterDate === 'week') {
        dateFilter = `u.created_at >= datetime('now', '-7 days')`;
      } else if (filterDate === 'month') {
        dateFilter = `u.created_at >= datetime('now', '-30 days')`;
      }
      if (dateFilter) {
        whereConditions.push(dateFilter);
      }
    }
    
    const whereClause = whereConditions.length > 0 
      ? 'WHERE ' + whereConditions.join(' AND ')
      : '';
    
    // 获取用户统计
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
    
    // 获取有游戏数据的用户数
    const activeUsers = db.prepare('SELECT COUNT(DISTINCT user_id) as count FROM game_data').get() as any;
    
    // 获取所有用户列表（带筛选）
    const usersQuery = `
      SELECT 
        u.id,
        u.username,
        u.created_at,
        gd.profession,
        gd.updated_at as last_played
      FROM users u
      LEFT JOIN game_data gd ON u.id = gd.user_id
      ${whereClause}
      ORDER BY u.created_at DESC
    `;
    const users = db.prepare(usersQuery).all(...params) as any[];
    
    // 获取游戏数据统计
    const gameStats = db.prepare(`
      SELECT 
        COUNT(*) as total_games,
        COUNT(CASE WHEN profession IS NOT NULL THEN 1 END) as with_profession
      FROM game_data
    `).get() as any;
    
    // 职业分布统计
    const professionStats = db.prepare(`
      SELECT 
        profession,
        COUNT(*) as count
      FROM game_data
      WHERE profession IS NOT NULL
      GROUP BY profession
    `).all() as any[];
    
    // 区域探索统计（需要解析 game_data 中的 region_data）
    const allGameData = db.prepare('SELECT region_data FROM game_data').all() as any[];
    const regionStats: Record<string, number> = {
      forest: 0,
      ruins: 0,
      cave: 0
    };
    allGameData.forEach(gameData => {
      try {
        const regionData = JSON.parse(gameData.region_data);
        Object.keys(regionData).forEach((regionId: string) => {
          if (regionStats.hasOwnProperty(regionId)) {
            const progress = regionData[regionId]?.progress || 0;
            if (progress > 0) {
              regionStats[regionId]++;
            }
          }
        });
      } catch (e) {
        // 解析失败，跳过
      }
    });
    
    // 死亡用户统计
    let deadUsers = 0;
    allGameData.forEach(gameData => {
      try {
        const playerData = JSON.parse(gameData.player_data);
        if (playerData.dead) {
          deadUsers++;
        }
      } catch (e) {
        // 解析失败，跳过
      }
    });
    
    return {
      stats: {
        totalUsers: totalUsers.count,
        activeUsers: activeUsers.count,
        totalGames: gameStats.total_games || 0,
        withProfession: gameStats.with_profession || 0,
        deadUsers
      },
      professionStats: professionStats.map((stat: any) => ({
        profession: stat.profession,
        count: stat.count
      })),
      regionStats,
      users: users.map(user => ({
        id: user.id,
        username: user.username,
        createdAt: user.created_at,
        profession: user.profession || '未选择',
        lastPlayed: user.last_played || '从未'
      }))
    };
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: '获取统计数据失败：' + error.message
    });
  }
});

