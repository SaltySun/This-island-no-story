<template>
  <div class="admin-container">
    <div class="admin-header">
      <h1>管理后台</h1>
      <div class="admin-actions">
        <button @click="refreshData" class="btn btn-primary">刷新数据</button>
        <button @click="goBack" class="btn btn-secondary">返回游戏</button>
      </div>
    </div>

    <!-- 标签页导航 -->
    <div class="admin-tabs">
      <button 
        v-for="tab in tabs" 
        :key="tab.id"
        @click="activeTab = tab.id"
        :class="['tab-btn', { active: activeTab === tab.id }]"
      >
        {{ tab.name }}
      </button>
    </div>

    <div v-if="loading && activeTab === 'users'" class="loading">加载中...</div>
    
    <div v-else-if="error && activeTab === 'users'" class="error">{{ error }}</div>
    
    <!-- 用户管理标签页 -->
    <div v-if="activeTab === 'users'" class="admin-content">
      <!-- 搜索和筛选 -->
      <div class="filter-section">
        <h2>搜索和筛选</h2>
        <div class="filter-controls">
          <div class="filter-group">
            <label>用户名搜索：</label>
            <input 
              v-model="filters.search" 
              type="text" 
              placeholder="输入用户名..."
              @input="applyFilters"
              class="filter-input"
            />
          </div>
          <div class="filter-group">
            <label>职业筛选：</label>
            <select v-model="filters.profession" @change="applyFilters" class="filter-select">
              <option value="all">全部</option>
              <option value="none">未选择</option>
              <option value="warrior">战士</option>
              <option value="mage">法师</option>
              <option value="rogue">盗贼</option>
            </select>
          </div>
          <div class="filter-group">
            <label>活跃状态：</label>
            <select v-model="filters.active" @change="applyFilters" class="filter-select">
              <option value="all">全部</option>
              <option value="active">有游戏数据</option>
              <option value="inactive">无游戏数据</option>
            </select>
          </div>
          <div class="filter-group">
            <label>注册时间：</label>
            <select v-model="filters.date" @change="applyFilters" class="filter-select">
              <option value="all">全部</option>
              <option value="today">今天</option>
              <option value="week">最近7天</option>
              <option value="month">最近30天</option>
            </select>
          </div>
          <div class="filter-group">
            <button @click="clearFilters" class="btn btn-secondary">清除筛选</button>
          </div>
        </div>
      </div>

      <!-- 统计数据 -->
      <div class="stats-section">
        <h2>统计信息</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">总用户数</div>
            <div class="stat-value">{{ stats?.totalUsers || 0 }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">活跃用户</div>
            <div class="stat-value">{{ stats?.activeUsers || 0 }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">游戏数据</div>
            <div class="stat-value">{{ stats?.totalGames || 0 }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">已选择职业</div>
            <div class="stat-value">{{ stats?.withProfession || 0 }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">死亡用户</div>
            <div class="stat-value">{{ stats?.deadUsers || 0 }}</div>
          </div>
        </div>
      </div>

      <!-- 数据分析 -->
      <div class="analytics-section">
        <h2>数据分析</h2>
        <div class="analytics-grid">
          <!-- 职业分布 -->
          <div class="analytics-card">
            <h3>职业分布</h3>
            <div class="profession-stats">
              <div v-for="prof in professionStats" :key="prof.profession" class="profession-item">
                <span class="profession-name">{{ getProfessionName(prof.profession) }}</span>
                <span class="profession-count">{{ prof.count }} 人</span>
                <div class="profession-bar">
                  <div 
                    class="profession-bar-fill" 
                    :style="{ width: getProfessionPercent(prof.count) + '%' }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 区域探索统计 -->
          <div class="analytics-card">
            <h3>区域探索统计</h3>
            <div class="region-stats">
              <div class="region-item">
                <span class="region-name">腐朽森林</span>
                <span class="region-count">{{ regionStats?.forest || 0 }} 人</span>
              </div>
              <div class="region-item">
                <span class="region-name">古老废墟</span>
                <span class="region-count">{{ regionStats?.ruins || 0 }} 人</span>
              </div>
              <div class="region-item">
                <span class="region-name">幽暗洞穴</span>
                <span class="region-count">{{ regionStats?.cave || 0 }} 人</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 用户列表 -->
      <div class="users-section">
        <div class="section-header">
          <h2>用户列表 ({{ users.length }})</h2>
          <div class="bulk-actions" v-if="selectedUsers.length > 0">
            <button @click="batchDelete" class="btn btn-danger">批量删除 ({{ selectedUsers.length }})</button>
            <button @click="batchReset" class="btn btn-warning">批量重置 ({{ selectedUsers.length }})</button>
            <button @click="exportData" class="btn btn-primary">导出数据</button>
            <button @click="selectedUsers = []" class="btn btn-secondary">取消选择</button>
          </div>
        </div>
        <div class="table-container">
          <table class="users-table">
            <thead>
              <tr>
                <th><input type="checkbox" @change="toggleSelectAll" :checked="selectedUsers.length === users.length && users.length > 0" /></th>
                <th>ID</th>
                <th>用户名</th>
                <th>职业</th>
                <th>注册时间</th>
                <th>最后游戏</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in users" :key="user.id">
                <td><input type="checkbox" :value="user.id" v-model="selectedUsers" /></td>
                <td>{{ user.id }}</td>
                <td>{{ user.username }}</td>
                <td>{{ getProfessionName(user.profession) }}</td>
                <td>{{ formatDate(user.createdAt) }}</td>
                <td>{{ formatDate(user.lastPlayed) }}</td>
                <td class="actions">
                  <button @click="viewUser(user.id)" class="btn btn-sm btn-view">查看</button>
                  <button @click="deleteUser(user.id, user.username)" class="btn btn-sm btn-danger">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 用户详情弹窗 -->
    <div v-if="showUserDetail" class="modal" @click.self="showUserDetail = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3>用户详情</h3>
          <button @click="showUserDetail = false" class="modal-close">×</button>
        </div>
        <div v-if="userDetailLoading" class="modal-body">
          <div class="loading">加载中...</div>
        </div>
        <div v-else-if="userDetailError" class="modal-body">
          <div class="error">{{ userDetailError }}</div>
        </div>
        <div v-else-if="selectedUser" class="modal-body">
          <div class="detail-section">
            <h4>基本信息</h4>
            <div class="detail-item">
              <span class="detail-label">ID:</span>
              <span>{{ selectedUser.user?.id }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">用户名:</span>
              <span>{{ selectedUser.user?.username }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">密码:</span>
              <span class="password-display">
                <span v-if="showPassword">{{ selectedUser.user?.password || '无' }}</span>
                <span v-else>********</span>
                <button @click="showPassword = !showPassword" class="btn-toggle-password">
                  {{ showPassword ? '隐藏' : '显示' }}
                </button>
              </span>
            </div>
            <div class="detail-item">
              <span class="detail-label">注册时间:</span>
              <span>{{ formatDate(selectedUser.user?.createdAt) }}</span>
            </div>
          </div>
          
          <div v-if="selectedUser.gameData" class="detail-section">
            <h4>游戏数据</h4>
            <div class="detail-item">
              <span class="detail-label">职业:</span>
              <span>{{ getProfessionName(selectedUser.gameData.profession) || '未选择' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">最后更新:</span>
              <span>{{ formatDate(selectedUser.gameData.updatedAt) }}</span>
            </div>
            
            <div v-if="selectedUser.gameData.player" class="player-details">
              <h5>玩家状态</h5>
              <div class="detail-item">
                <span class="detail-label">生命值:</span>
                <span>{{ selectedUser.gameData.player.hp || 0 }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">疲劳值:</span>
                <span>{{ selectedUser.gameData.player.fatigue || 0 }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">线索数:</span>
                <span>{{ selectedUser.gameData.player.discoveries || 0 }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">是否死亡:</span>
                <span>{{ selectedUser.gameData.player.dead ? '是' : '否' }}</span>
              </div>
            </div>
            
            <div v-if="selectedUser.gameData.logs" class="logs-section">
              <h5>游戏日志 (最近10条)</h5>
              <div class="logs-list">
                <div v-for="(log, index) in getRecentLogs(selectedUser.gameData.logs)" :key="index" class="log-item">
                  {{ log }}
                </div>
              </div>
            </div>
          </div>
          <div v-else class="detail-section">
            <p>该用户还没有游戏数据</p>
          </div>
          
          <div v-if="selectedUser.gameData" class="detail-actions">
            <button @click="openEditModal" class="btn btn-primary">编辑属性</button>
            <button @click="showUserDetail = false" class="btn btn-secondary">关闭</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 编辑属性弹窗 -->
    <div v-if="showEditModal && selectedUser" class="modal" @click.self="showEditModal = false">
      <div class="modal-content modal-large">
        <div class="modal-header">
          <h3>编辑用户属性</h3>
          <button @click="showEditModal = false" class="modal-close">×</button>
        </div>
        <div class="modal-body">
          <div v-if="editLoading" class="loading">保存中...</div>
          <div v-else-if="editError" class="error">{{ editError }}</div>
          <div v-else class="edit-form">
            <div class="form-group">
              <label>职业：</label>
              <select v-model="editForm.profession" class="form-input">
                <option :value="null">未选择</option>
                <option value="warrior">战士</option>
                <option value="mage">法师</option>
                <option value="rogue">盗贼</option>
              </select>
            </div>
            <div class="form-group">
              <label>生命值 (HP)：</label>
              <input v-model.number="editForm.hp" type="number" min="0" class="form-input" />
            </div>
            <div class="form-group">
              <label>疲劳值：</label>
              <input v-model.number="editForm.fatigue" type="number" min="0" class="form-input" />
            </div>
            <div class="form-group">
              <label>线索数：</label>
              <input v-model.number="editForm.discoveries" type="number" min="0" class="form-input" />
            </div>
            <div class="form-group">
              <label>
                <input v-model="editForm.dead" type="checkbox" />
                是否死亡
              </label>
            </div>
            <div class="form-group">
              <label class="form-label-bold">背包物品:</label>
              <div class="inventory-edit-list">
                <div v-if="!editForm.items || editForm.items.length === 0" class="no-items">
                  背包为空
                </div>
                <div v-else v-for="(playerItem, idx) in editForm.items" :key="idx" class="inventory-edit-item">
                  <select v-model="playerItem.itemId" class="form-input-small">
                    <option value="">选择物品</option>
                    <option v-for="item in gameConfigs?.items || []" :key="item.id" :value="item.id">
                      {{ item.name }} ({{ item.id }})
                    </option>
                  </select>
                  <input 
                    v-model.number="playerItem.count" 
                    type="number" 
                    min="1" 
                    class="form-input-small" 
                    placeholder="数量"
                  />
                  <button @click="removeEditItem(idx)" class="btn btn-sm btn-danger">删除</button>
                </div>
                <button @click="addEditItem" class="btn btn-sm btn-primary">+ 添加物品</button>
              </div>
            </div>
            <div class="form-actions">
              <button @click="saveEdit" class="btn btn-primary">保存</button>
              <button @click="showEditModal = false" class="btn btn-secondary">取消</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 配置管理标签页 -->
    <div v-if="activeTab === 'config'" class="admin-content">
      <div class="config-section">
        <h2>游戏配置管理</h2>
        <div v-if="configLoading" class="loading">加载中...</div>
        <div v-else-if="configError" class="error">{{ configError }}</div>
        <div v-else-if="gameConfigs" class="config-tabs">
          <button 
            v-for="configTab in configTabs" 
            :key="configTab.id"
            @click="activeConfigTab = configTab.id"
            :class="['config-tab-btn', { active: activeConfigTab === configTab.id }]"
          >
            {{ configTab.name }}
          </button>
        </div>
        
        <!-- 怪物配置 -->
        <div v-if="activeConfigTab === 'monsters' && gameConfigs?.monsters" class="config-content">
          <h3>怪物配置</h3>
          <div v-for="(monsters, regionId) in gameConfigs.monsters" :key="String(regionId)" class="region-monsters">
            <div class="region-header">
              <h4>{{ getRegionName(String(regionId)) }}</h4>
              <button @click="openAddMonsterModal(String(regionId))" class="btn btn-primary btn-sm">+ 新增怪物</button>
            </div>
            <div class="monsters-list">
              <div v-for="monster in monsters" :key="monster.id" class="monster-item">
                <h4 class="monster-title">{{ monster.name || '未命名怪物' }}</h4>
                <div class="monster-form">
                  <div class="form-row">
                    <label>名称:</label>
                    <input v-model="monster.name" class="form-input-small" />
                  </div>
                  <div class="form-row">
                    <label>HP:</label>
                    <input v-model.number="monster.hp" type="number" min="1" class="form-input-small" />
                  </div>
                  <div class="form-row">
                    <label>攻击:</label>
                    <input v-model.number="monster.attack" type="number" min="1" class="form-input-small" />
                  </div>
                  <div class="form-row">
                    <label>线索掉落率:</label>
                    <input 
                      :value="monster.drops?.discoveries?.chance || 0" 
                      @input="updateMonsterDropChance(monster, 'discoveries', $event)"
                      type="number" min="0" max="100" class="form-input-small" 
                    />%
                  </div>
                  <div class="form-row">
                    <label>线索掉落数量:</label>
                    <input 
                      :value="monster.drops?.discoveries?.amount || 1" 
                      @input="updateMonsterDropAmount(monster, 'discoveries', $event)"
                      type="number" min="1" class="form-input-small" 
                    />
                  </div>
                  <div class="form-row">
                    <label>物品掉落:</label>
                    <div class="drop-items-display">
                      <div v-if="!monster.drops?.items || (Array.isArray(monster.drops.items) && monster.drops.items.length === 0)" class="no-items">
                        暂无掉落物品
                      </div>
                      <div v-else class="drop-items-cards">
                        <div v-for="(dropItem, idx) in monster.drops.items" :key="idx" class="drop-item-card">
                          <span class="drop-item-name">{{ getItemName(dropItem.itemId) }}</span>
                          <span class="drop-item-chance">{{ dropItem.chance }}%</span>
                          <button @click="removeMonsterDropItem(monster, idx)" class="btn btn-xs btn-danger">×</button>
                        </div>
                      </div>
                      <button @click="openDropItemsModal(monster)" class="btn btn-sm btn-primary">管理掉落物品</button>
                    </div>
                  </div>
                  <button @click="saveConfig('monsters')" class="btn btn-primary btn-sm">保存</button>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 职业配置 -->
        <div v-if="activeConfigTab === 'professions' && gameConfigs?.professions" class="config-content">
          <h3>职业配置</h3>
          <div class="professions-grid">
            <div v-for="(profession, profId) in gameConfigs.professions" :key="profId" class="profession-config-item">
              <h4>{{ profession.name }}</h4>
              <div class="profession-form">
                <div class="form-row">
                  <label>额外HP:</label>
                  <input 
                    :value="profession.bonuses?.hp || 0" 
                    @input="updateProfessionBonus(profession, 'hp', $event)"
                    type="number" min="0" class="form-input-small" 
                  />
                </div>
                <div class="form-row">
                  <label>额外攻击:</label>
                  <input 
                    :value="profession.bonuses?.attack || 0" 
                    @input="updateProfessionBonus(profession, 'attack', $event)"
                    type="number" min="0" class="form-input-small" 
                  />
                </div>
                <div class="form-row">
                  <label>探索加成:</label>
                  <input 
                    :value="profession.bonuses?.explorationBonus || 0" 
                    @input="updateProfessionBonus(profession, 'explorationBonus', $event)"
                    type="number" min="0" max="100" class="form-input-small" 
                  />%
                </div>
                <div class="form-row">
                  <label>线索加成:</label>
                  <input 
                    :value="profession.bonuses?.discoveryBonus || 0" 
                    @input="updateProfessionBonus(profession, 'discoveryBonus', $event)"
                    type="number" min="0" max="100" class="form-input-small" 
                  />%
                </div>
                <button @click="saveConfig('professions')" class="btn btn-primary btn-sm">保存</button>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 探索配置 -->
        <div v-if="activeConfigTab === 'exploration' && gameConfigs?.exploration" class="config-content">
          <h3>探索阈值配置</h3>
          <div class="exploration-form">
            <div class="form-row">
              <label>基础安全阈值:</label>
              <input v-model.number="gameConfigs.exploration.safeThreshold" type="number" min="0" max="100" class="form-input-small" />
            </div>
            <div class="form-row">
              <label>基础危险阈值:</label>
              <input v-model.number="gameConfigs.exploration.dangerThreshold" type="number" min="0" max="100" class="form-input-small" />
            </div>
            <h4>区域修正值</h4>
            <div class="form-row">
              <label>森林:</label>
              <input v-model.number="gameConfigs.exploration.regionModifiers.forest" type="number" class="form-input-small" />
            </div>
            <div class="form-row">
              <label>废墟:</label>
              <input v-model.number="gameConfigs.exploration.regionModifiers.ruins" type="number" class="form-input-small" />
            </div>
            <div class="form-row">
              <label>洞穴:</label>
              <input v-model.number="gameConfigs.exploration.regionModifiers.cave" type="number" class="form-input-small" />
            </div>
            <h4>区域探索时间（小时）</h4>
            <div class="form-row">
              <label>森林:</label>
              <input v-model.number="gameConfigs.exploration.exploreTimes.forest" type="number" min="1" class="form-input-small" />
            </div>
            <div class="form-row">
              <label>废墟:</label>
              <input v-model.number="gameConfigs.exploration.exploreTimes.ruins" type="number" min="1" class="form-input-small" />
            </div>
            <div class="form-row">
              <label>洞穴:</label>
              <input v-model.number="gameConfigs.exploration.exploreTimes.cave" type="number" min="1" class="form-input-small" />
            </div>
            <button @click="saveConfig('exploration')" class="btn btn-primary btn-sm">保存</button>
          </div>
        </div>
        
        <!-- 随机事件配置 -->
        <div v-if="activeConfigTab === 'events' && gameConfigs?.randomEvents" class="config-content">
          <h3>随机事件概率配置</h3>
          <div class="events-list">
            <div v-for="(event, idx) in gameConfigs.randomEvents" :key="event?.id || String(idx)" class="event-item">
              <div class="form-row">
                <label>{{ getEventName(event.id) }}:</label>
                <input v-model.number="event.probability" type="number" min="0" max="100" class="form-input-small" />%
              </div>
            </div>
            <button @click="saveConfig('randomEvents')" class="btn btn-primary btn-sm">保存</button>
          </div>
        </div>
        
        <!-- 物品配置 -->
        <div v-if="activeConfigTab === 'items' && gameConfigs?.items" class="config-content">
          <div class="section-header">
            <h3>物品配置</h3>
            <button @click="openAddItemModal" class="btn btn-primary btn-sm">+ 新增物品</button>
          </div>
          <div class="items-grid">
            <div v-for="(item, idx) in gameConfigs.items" :key="item?.id || String(idx)" class="item-card">
              <div class="item-card-header">
                <h4 class="item-card-title">{{ item.name || '未命名物品' }}</h4>
                <div class="item-card-actions">
                  <button @click="editItem(item, idx)" class="btn btn-sm btn-view">编辑</button>
                  <button @click="deleteItem(idx)" class="btn btn-sm btn-danger">删除</button>
                </div>
              </div>
              <div class="item-card-body">
                <div class="item-card-id">{{ item.id }}</div>
                <div class="item-card-description">{{ item.description || '无描述' }}</div>
                <div class="item-card-meta">
                  <div class="item-meta-item">
                    <span class="meta-label">价值:</span>
                    <span class="meta-value">{{ item.value || 0 }}</span>
                  </div>
                  <div class="item-meta-item">
                    <span class="meta-label">类型:</span>
                    <span v-if="item.consumable" class="item-tag consumable-tag">消耗品</span>
                    <span v-else class="item-tag permanent-tag">永久</span>
                  </div>
                </div>
                <div v-if="item.effects && (item.effects.hp || item.effects.attack || item.effects.successRate)" class="item-card-effects">
                  <span class="effects-label">属性效果:</span>
                  <div class="effects-tags">
                    <span v-if="item.effects.hp" class="effect-tag">HP+{{ item.effects.hp }}</span>
                    <span v-if="item.effects.attack" class="effect-tag">攻击+{{ item.effects.attack }}</span>
                    <span v-if="item.effects.successRate" class="effect-tag">成功率+{{ item.effects.successRate }}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 区域文案配置 -->
        <div v-if="activeConfigTab === 'regionTexts' && gameConfigs?.regionTexts" class="config-content">
          <div class="section-header">
            <h3>区域文案配置</h3>
          </div>
          <div class="region-config-tabs">
            <button 
              v-for="regionId in ['forest', 'ruins', 'cave']" 
              :key="regionId"
              @click="selectedRegionForText = regionId"
              :class="['region-tab-btn', { active: selectedRegionForText === regionId }]"
            >
              {{ getRegionName(regionId) }}
            </button>
          </div>
          <div v-if="selectedRegionForText" class="region-texts-config">
            <div class="form-group">
              <label class="form-label-bold">安全探索文案（多条，每行一条）:</label>
              <textarea 
                v-model="regionTextsForm.safe" 
                class="form-textarea" 
                rows="5"
                placeholder="输入安全探索文案，每行一条"
              ></textarea>
            </div>
            <div class="form-group">
              <label class="form-label-bold">危险探索文案（多条，每行一条）:</label>
              <textarea 
                v-model="regionTextsForm.danger" 
                class="form-textarea" 
                rows="5"
                placeholder="输入危险探索文案，每行一条"
              ></textarea>
            </div>
            <div class="form-group">
              <label class="form-label-bold">受伤文案（多条，每行一条）:</label>
              <textarea 
                v-model="regionTextsForm.damage" 
                class="form-textarea" 
                rows="5"
                placeholder="输入受伤文案，每行一条"
              ></textarea>
            </div>
            <div class="form-actions">
              <button @click="saveRegionTexts" class="btn btn-primary">保存</button>
            </div>
          </div>
        </div>

        <!-- 区域事件配置 -->
        <div v-if="activeConfigTab === 'regionEvents' && gameConfigs?.regionEvents" class="config-content">
          <div class="section-header">
            <h3>区域事件配置（每个区域可独立配置事件概率）</h3>
          </div>
          <div class="region-config-tabs">
            <button 
              v-for="regionId in ['forest', 'ruins', 'cave']" 
              :key="regionId"
              @click="selectedRegionForEvent = regionId"
              :class="['region-tab-btn', { active: selectedRegionForEvent === regionId }]"
            >
              {{ getRegionName(regionId) }}
            </button>
          </div>
          <div v-if="selectedRegionForEvent && gameConfigs.regionEvents[selectedRegionForEvent]" class="region-events-config">
            <div class="add-event-section">
              <h4>新增事件</h4>
              <div class="add-event-form">
                <div class="form-group">
                  <label>事件ID:</label>
                  <input 
                    v-model="newEventId" 
                    type="text" 
                    class="form-input" 
                    placeholder="例如: find_item"
                  />
                </div>
                <div class="form-group">
                  <label>事件名称:</label>
                  <input 
                    v-model="newEventName" 
                    type="text" 
                    class="form-input" 
                    placeholder="例如: 发现物品"
                  />
                </div>
                <div class="form-group">
                  <label>触发概率（%）:</label>
                  <input 
                    v-model.number="newEventProbability" 
                    type="number" 
                    min="0" 
                    max="100" 
                    class="form-input-small" 
                    placeholder="0-100"
                  />
                </div>
                <div class="form-group">
                  <button 
                    @click="addRegionEvent" 
                    :disabled="!newEventId || !newEventName || newEventProbability === null"
                    class="btn btn-primary"
                  >
                    + 添加事件
                  </button>
                </div>
              </div>
            </div>
            <div class="events-list">
              <div v-for="(event, idx) in gameConfigs.regionEvents[selectedRegionForEvent]" :key="event.id || idx" class="event-item">
                <div class="event-info">
                  <div class="form-row">
                    <label>事件ID:</label>
                    <span class="event-id">{{ event.id }}</span>
                  </div>
                  <div class="form-row">
                    <label>事件名称:</label>
                    <span class="event-name">{{ event.name || getEventName(event.id) }}</span>
                  </div>
                  <div class="form-row">
                    <label>触发概率（%）:</label>
                    <input 
                      v-model.number="event.probability" 
                      type="number" 
                      min="0" 
                      max="100" 
                      class="form-input-small" 
                    />
                  </div>
                </div>
                <button @click="removeRegionEvent(idx)" class="btn btn-sm btn-danger event-delete-btn">删除</button>
              </div>
            </div>
            <div v-if="!gameConfigs.regionEvents[selectedRegionForEvent] || gameConfigs.regionEvents[selectedRegionForEvent].length === 0" class="no-events">
              该区域暂无事件，请添加事件
            </div>
            <div class="form-actions">
              <button @click="saveRegionEvents" class="btn btn-primary">保存</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 公告管理标签页 -->
    <div v-if="activeTab === 'announcements'" class="admin-content">
      <div class="announcements-section">
        <div class="section-header">
          <h2>公告管理</h2>
          <button @click="showAnnouncementModal = true" class="btn btn-primary">新建公告</button>
        </div>
        <div v-if="announcementsLoading" class="loading">加载中...</div>
        <div v-else-if="announcementsError" class="error">{{ announcementsError }}</div>
        <div v-else class="announcements-list">
          <div v-for="announcement in announcements" :key="announcement.id" class="announcement-item">
            <div class="announcement-header">
              <h3>{{ announcement.title }}</h3>
              <div class="announcement-actions">
                <button @click="editAnnouncement(announcement)" class="btn btn-sm btn-view">编辑</button>
                <button @click="deleteAnnouncement(announcement.id)" class="btn btn-sm btn-danger">删除</button>
              </div>
            </div>
            <div class="announcement-meta">
              <span class="announcement-type">{{ getAnnouncementTypeName(announcement.type) }}</span>
              <span v-if="announcement.targetUsername" class="announcement-target">@{{ announcement.targetUsername }}</span>
              <span class="announcement-priority">优先级: {{ announcement.priority }}</span>
              <span :class="['announcement-status', announcement.isActive ? 'active' : 'inactive']">
                {{ announcement.isActive ? '已激活' : '已禁用' }}
              </span>
            </div>
            <div class="announcement-content">{{ announcement.content }}</div>
            <div class="announcement-time">
              创建: {{ formatDate(announcement.createdAt) }}
              <span v-if="announcement.expiresAt"> | 过期: {{ formatDate(announcement.expiresAt) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 公告编辑弹窗 -->
    <div v-if="showAnnouncementModal" class="modal" @click.self="showAnnouncementModal = false">
      <div class="modal-content modal-large">
        <div class="modal-header">
          <h3>{{ editingAnnouncement ? '编辑公告' : '新建公告' }}</h3>
          <button @click="closeAnnouncementModal" class="modal-close">×</button>
        </div>
        <div class="modal-body">
          <div class="announcement-form">
            <div class="form-group">
              <label>标题:</label>
              <input v-model="announcementForm.title" class="form-input" />
            </div>
            <div class="form-group">
              <label>内容:</label>
              <textarea v-model="announcementForm.content" rows="5" class="form-input"></textarea>
            </div>
            <div class="form-group">
              <label>类型:</label>
              <select v-model="announcementForm.type" class="form-input">
                <option value="system">系统公告</option>
                <option value="user">用户消息</option>
                <option value="maintenance">维护通知</option>
              </select>
            </div>
            <div v-if="announcementForm.type === 'user'" class="form-group">
              <label>目标用户ID (留空为所有用户):</label>
              <input v-model.number="announcementForm.targetUserId" type="number" class="form-input" />
            </div>
            <div class="form-group">
              <label>优先级 (数字越大越优先):</label>
              <input v-model.number="announcementForm.priority" type="number" min="0" class="form-input" />
            </div>
            <div class="form-group">
              <label>激活状态:</label>
              <input v-model="announcementForm.isActive" type="checkbox" />
            </div>
            <div class="form-group">
              <label>过期时间 (留空为永不过期):</label>
              <input v-model="announcementForm.expiresAt" type="datetime-local" class="form-input" />
            </div>
            <div class="form-actions">
              <button @click="saveAnnouncement" class="btn btn-primary">保存</button>
              <button @click="closeAnnouncementModal" class="btn btn-secondary">取消</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 物品编辑模态框 -->
    <div v-if="showItemModal" class="modal" @click.self="closeItemModal">
      <div class="modal-content item-edit-modal">
        <div class="modal-header">
          <div class="modal-header-content">
            <h3>{{ editingItemIndex !== null ? '编辑物品' : '新增物品' }}</h3>
            <span class="modal-subtitle">配置物品属性和效果</span>
          </div>
          <button @click="closeItemModal" class="modal-close">&times;</button>
        </div>
        <div class="modal-body item-edit-body">
          <div class="item-edit-section">
            <h4 class="section-title">基本信息</h4>
            <div class="form-group">
              <label class="form-label">
                <span class="label-text">物品ID</span>
                <span class="label-hint">唯一标识，不可重复</span>
              </label>
              <input v-model="itemForm.id" type="text" class="form-input" placeholder="例如: item_001" />
            </div>
            <div class="form-group">
              <label class="form-label">
                <span class="label-text">物品名称</span>
                <span class="label-hint">显示给玩家的名称</span>
              </label>
              <input v-model="itemForm.name" type="text" class="form-input" placeholder="例如: 神秘宝石" />
            </div>
            <div class="form-group">
              <label class="form-label">
                <span class="label-text">物品描述</span>
                <span class="label-hint">物品的详细说明</span>
              </label>
              <textarea v-model="itemForm.description" rows="3" class="form-input form-textarea" placeholder="例如: 一颗散发着神秘光芒的宝石"></textarea>
            </div>
            <div class="form-group-row">
              <div class="form-group">
                <label class="form-label">
                  <span class="label-text">价值</span>
                  <span class="label-hint">物品的基础价值</span>
                </label>
                <input v-model.number="itemForm.value" type="number" min="0" class="form-input" placeholder="0" />
              </div>
              <div class="form-group">
                <label class="form-label">
                  <span class="label-text">物品类型</span>
                </label>
                <div class="checkbox-group-enhanced">
                  <label class="checkbox-label-enhanced">
                    <input v-model="itemForm.consumable" type="checkbox" />
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-text">
                      <span class="checkbox-title">消耗品</span>
                      <span class="checkbox-desc">使用后从背包删除</span>
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div class="item-edit-section">
            <h4 class="section-title">属性效果</h4>
            <div class="effects-grid">
              <div class="effect-input-group">
                <label class="effect-label">
                  <span class="effect-icon">❤️</span>
                  <span class="effect-name">HP加成</span>
                </label>
                <input v-model.number="itemForm.effects.hp" type="number" class="form-input effect-input" placeholder="0" />
                <span class="effect-unit">点</span>
              </div>
              <div class="effect-input-group">
                <label class="effect-label">
                  <span class="effect-icon">⚔️</span>
                  <span class="effect-name">攻击力加成</span>
                </label>
                <input v-model.number="itemForm.effects.attack" type="number" class="form-input effect-input" placeholder="0" />
                <span class="effect-unit">点</span>
              </div>
              <div class="effect-input-group">
                <label class="effect-label">
                  <span class="effect-icon">🎯</span>
                  <span class="effect-name">成功率加成</span>
                </label>
                <input v-model.number="itemForm.effects.successRate" type="number" min="0" max="100" class="form-input effect-input" placeholder="0" />
                <span class="effect-unit">%</span>
              </div>
            </div>
          </div>

          <div class="form-actions">
            <button @click="saveItem" class="btn btn-primary btn-large">
              <span>💾</span>
              <span>保存物品</span>
            </button>
            <button @click="closeItemModal" class="btn btn-secondary btn-large">取消</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 掉落物品管理弹窗 -->
    <div v-if="showDropItemsModal" class="modal" @click.self="closeDropItemsModal">
      <div class="modal-content modal-large">
        <div class="modal-header">
          <h3>管理掉落物品{{ editingMonsterDrop?.name ? ' - ' + editingMonsterDrop.name : '' }}</h3>
          <button @click="closeDropItemsModal" class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>搜索物品:</label>
            <input 
              v-model="dropItemSearch" 
              type="text" 
              class="form-input" 
              placeholder="输入物品名称或ID搜索..."
            />
          </div>
          
          <div class="drop-items-manager">
            <div class="drop-items-current">
              <h4>当前掉落物品</h4>
              <div v-if="!dropItemsList || dropItemsList.length === 0" class="no-items">
                暂无掉落物品
              </div>
              <div v-else class="drop-items-list-manager">
                <div v-for="(dropItem, idx) in dropItemsList" :key="idx" class="drop-item-manager-row">
                  <span class="drop-item-name">{{ getItemName(dropItem.itemId) || '未知物品' }}</span>
                  <input 
                    v-model.number="dropItem.chance" 
                    type="number" 
                    min="0" 
                    max="100" 
                    class="form-input-small" 
                    placeholder="概率"
                  />%
                  <button @click="removeDropItemFromList(idx)" class="btn btn-sm btn-danger">删除</button>
                </div>
              </div>
            </div>
            
            <div class="drop-items-available">
              <h4>可用物品</h4>
              <div class="items-grid-select">
                <div 
                  v-for="item in filteredItems" 
                  :key="item.id"
                  class="item-select-card"
                  :class="{ 'selected': isItemInDropList(item.id) }"
                  @click="toggleDropItem(item)"
                >
                  <div class="item-select-name">{{ item.name }}</div>
                  <div class="item-select-id">{{ item.id }}</div>
                  <div v-if="item.effects" class="item-select-effects">
                    <span v-if="item.effects.hp" class="effect-tag">HP+{{ item.effects.hp }}</span>
                    <span v-if="item.effects.attack" class="effect-tag">攻击+{{ item.effects.attack }}</span>
                    <span v-if="item.effects.successRate" class="effect-tag">成功率+{{ item.effects.successRate }}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div class="form-actions">
            <button @click="saveDropItems" class="btn btn-primary">保存</button>
            <button @click="closeDropItemsModal" class="btn btn-secondary">取消</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 新增怪物模态框 -->
    <div v-if="showAddMonsterModal" class="modal" @click.self="closeAddMonsterModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>新增怪物 - {{ getRegionName(selectedRegionId) }}</h3>
          <button @click="closeAddMonsterModal" class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>怪物ID (唯一标识):</label>
            <input v-model="newMonsterForm.id" type="text" class="form-input" placeholder="例如: forest_monster_001" />
          </div>
          <div class="form-group">
            <label>怪物名称:</label>
            <input v-model="newMonsterForm.name" type="text" class="form-input" placeholder="例如: 森林守护者" />
          </div>
          <div class="form-group">
            <label>HP (生命值):</label>
            <input v-model.number="newMonsterForm.hp" type="number" min="1" class="form-input" />
          </div>
          <div class="form-group">
            <label>攻击力:</label>
            <input v-model.number="newMonsterForm.attack" type="number" min="1" class="form-input" />
          </div>
          <div class="form-group">
            <label>线索掉落率 (%):</label>
            <input v-model.number="newMonsterForm.drops.discoveries.chance" type="number" min="0" max="100" class="form-input" />
          </div>
          <div class="form-group">
            <label>线索掉落数量:</label>
            <input v-model.number="newMonsterForm.drops.discoveries.amount" type="number" min="1" class="form-input" />
          </div>
          <div class="form-group">
            <label>物品掉落:</label>
            <div class="drop-items-display">
              <div v-if="!newMonsterForm.drops.items || newMonsterForm.drops.items.length === 0" class="no-items">
                暂无掉落物品
              </div>
              <div v-else class="drop-items-cards">
                <div v-for="(dropItem, idx) in newMonsterForm.drops.items" :key="idx" class="drop-item-card">
                  <span class="drop-item-name">{{ getItemName(dropItem.itemId) }}</span>
                  <span class="drop-item-chance">{{ dropItem.chance }}%</span>
                  <button @click="removeMonsterDropItem(newMonsterForm, idx)" class="btn btn-xs btn-danger">×</button>
                </div>
              </div>
              <button @click="openDropItemsModal(newMonsterForm)" class="btn btn-sm btn-primary">管理掉落物品</button>
            </div>
          </div>
          <div class="form-actions">
            <button @click="addMonster" class="btn btn-primary">添加</button>
            <button @click="closeAddMonsterModal" class="btn btn-secondary">取消</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">

// 标签页
const tabs = [
  { id: 'users', name: '用户管理' },
  { id: 'config', name: '配置管理' },
  { id: 'announcements', name: '公告管理' }
];
const activeTab = ref('users');

// 配置管理
const configTabs = [
  { id: 'monsters', name: '怪物配置' },
  { id: 'professions', name: '职业配置' },
  { id: 'exploration', name: '探索配置' },
  { id: 'events', name: '随机事件' },
  { id: 'items', name: '物品配置' },
  { id: 'regionTexts', name: '区域文案' },
  { id: 'regionEvents', name: '区域事件' }
];
const activeConfigTab = ref('monsters');
const gameConfigs = ref<any>(null);
const configLoading = ref(false);
const configError = ref('');

// 新增怪物
const showAddMonsterModal = ref(false);
const selectedRegionId = ref<string>('');
const newMonsterForm = ref<any>({
  id: '',
  name: '',
  hp: 5,
  attack: 2,
  drops: {
    discoveries: { chance: 50, amount: 1 },
    items: [] // 使用数组格式
  }
});

// 掉落物品管理弹窗
const showDropItemsModal = ref(false);
const editingMonsterDrop = ref<any>(null);
const dropItemSearch = ref('');
const dropItemsList = ref<any[]>([]);

// 物品配置
const showItemModal = ref(false);
const editingItemIndex = ref<number | null>(null);
const itemForm = ref({
  id: '',
  name: '',
  description: '',
  value: 0,
  consumable: false,
  effects: {
    hp: 0,
    attack: 0,
    successRate: 0
  }
});

// 区域文案配置
const selectedRegionForText = ref<string>('forest');
const regionTextsForm = ref({
  safe: '',
  danger: '',
  damage: ''
});

// 区域事件配置
const selectedRegionForEvent = ref<string>('forest');
const newEventId = ref<string>('');
const newEventName = ref<string>('');
const newEventProbability = ref<number>(10);

// 监听区域切换，加载对应的文案
watch(selectedRegionForText, () => {
  loadRegionTexts();
});

// 监听配置加载完成，初始化区域文案表单
watch(() => gameConfigs.value?.regionTexts, () => {
  if (gameConfigs.value?.regionTexts) {
    loadRegionTexts();
  }
}, { immediate: true });

// 公告管理
const announcements = ref<any[]>([]);
const announcementsLoading = ref(false);
const announcementsError = ref('');
const showAnnouncementModal = ref(false);
const editingAnnouncement = ref<any>(null);
const announcementForm = ref({
  title: '',
  content: '',
  type: 'system',
  targetUserId: null as number | null,
  priority: 0,
  isActive: true,
  expiresAt: ''
});

// 用户管理
const stats = ref<any>(null);
const users = ref<any[]>([]);
const professionStats = ref<any[]>([]);
const regionStats = ref<any>({});
const loading = ref(true);
const error = ref('');

// 筛选条件
const filters = ref({
  search: '',
  profession: 'all',
  active: 'all',
  date: 'all'
});

// 系统信息
const systemInfo = ref<any>(null);
const systemLoading = ref(false);
const systemError = ref('');

const showUserDetail = ref(false);
const selectedUser = ref<any>(null);
const userDetailLoading = ref(false);
const userDetailError = ref('');
const showPassword = ref(false);

const showEditModal = ref(false);
const editForm = ref({
  profession: null as string | null,
  hp: 0,
  fatigue: 0,
  discoveries: 0,
  dead: false,
  items: [] as Array<{ itemId: string; count: number }>
});
const editLoading = ref(false);
const editError = ref('');

// 批量操作
const selectedUsers = ref<number[]>([]);

const loadStats = async () => {
  try {
    loading.value = true;
    error.value = '';
    const queryParams: any = {};
    if (filters.value.search) queryParams.search = filters.value.search;
    if (filters.value.profession !== 'all') queryParams.profession = filters.value.profession;
    if (filters.value.active !== 'all') queryParams.active = filters.value.active;
    if (filters.value.date !== 'all') queryParams.date = filters.value.date;
    
    const queryString = new URLSearchParams(queryParams).toString();
    const url = queryString ? `/api/admin/stats?${queryString}` : '/api/admin/stats';
    const data: any = await $fetch(url);
    stats.value = data.stats;
    users.value = data.users;
    professionStats.value = data.professionStats || [];
    regionStats.value = data.regionStats || {};
  } catch (e: any) {
    error.value = e.data?.message || e.statusMessage || '加载数据失败';
    console.error('加载统计数据失败:', e);
  } finally {
    loading.value = false;
  }
};

const applyFilters = () => {
  loadStats();
};

const clearFilters = () => {
  filters.value = {
    search: '',
    profession: 'all',
    active: 'all',
    date: 'all'
  };
  loadStats();
};

const getProfessionName = (professionId: string) => {
  const names: Record<string, string> = {
    warrior: '战士',
    mage: '法师',
    rogue: '盗贼'
  };
  return names[professionId] || professionId;
};

const getProfessionPercent = (count: number) => {
  if (!stats.value?.withProfession || stats.value.withProfession === 0) return 0;
  return Math.round((count / stats.value.withProfession) * 100);
};

const refreshData = () => {
  loadStats();
};

const goBack = () => {
  window.location.href = '/';
};

const formatDate = (dateStr: string) => {
  if (!dateStr || dateStr === '从未') return dateStr;
  try {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN');
  } catch {
    return dateStr;
  }
};

const viewUser = async (userId: number) => {
  try {
    userDetailLoading.value = true;
    userDetailError.value = '';
    showPassword.value = false; // 默认隐藏密码
    showUserDetail.value = true;
    const data: any = await $fetch(`/api/admin/user/${userId}`);
    selectedUser.value = data;
    
    // 初始化编辑表单
    if (data.gameData) {
      editForm.value = {
        profession: data.gameData.profession || null,
        hp: data.gameData.player?.hp || 0,
        fatigue: data.gameData.player?.fatigue || 0,
        discoveries: data.gameData.player?.discoveries || 0,
        dead: data.gameData.player?.dead || false,
        items: data.gameData.player?.items ? JSON.parse(JSON.stringify(data.gameData.player.items)) : []
      };
    }
  } catch (e: any) {
    userDetailError.value = e.data?.message || e.statusMessage || '加载用户详情失败';
    console.error('加载用户详情失败:', e);
  } finally {
    userDetailLoading.value = false;
  }
};

// 打开编辑模态框
const openEditModal = async () => {
  if (!selectedUser.value?.user?.id) {
    return;
  }
  // 确保物品配置已加载
  if (!gameConfigs.value || !gameConfigs.value.items) {
    await loadConfigs();
  }
  // 确保编辑表单已初始化（viewUser 中已经初始化）
  showEditModal.value = true;
  // 可以关闭详情弹窗，或者保持打开（根据需求）
  // showUserDetail.value = false;
};

const resetUserGame = async (userId: number) => {
  if (!confirm(`确定要重置用户 ID ${userId} 的游戏数据吗？此操作不可恢复！`)) {
    return;
  }
  
  try {
    await $fetch(`/api/admin/user/${userId}/reset`, {
      method: 'POST'
    });
    alert('游戏数据重置成功');
    // 重新加载用户详情
    await viewUser(userId);
    // 重新加载统计数据
    await loadStats();
  } catch (e: any) {
    alert(e.data?.message || e.statusMessage || '重置游戏数据失败');
    console.error('重置游戏数据失败:', e);
  }
};

// 添加编辑物品
const addEditItem = () => {
  if (!editForm.value.items) {
    editForm.value.items = [];
  }
  editForm.value.items.push({ itemId: '', count: 1 });
};

// 删除编辑物品
const removeEditItem = (index: number) => {
  if (editForm.value.items) {
    editForm.value.items.splice(index, 1);
  }
};

const saveEdit = async () => {
  if (!selectedUser.value?.user?.id) {
    return;
  }
  
  try {
    editLoading.value = true;
    editError.value = '';
    
    // 过滤掉没有选择物品的项
    const itemsToSave = editForm.value.items.filter((item: any) => item.itemId && item.count > 0);
    
    await $fetch(`/api/admin/user/${selectedUser.value.user.id}/update`, {
      method: 'POST',
      body: {
        ...editForm.value,
        items: itemsToSave
      }
    });
    
    alert('属性更新成功');
    showEditModal.value = false;
    // 重新加载用户详情
    await viewUser(selectedUser.value.user.id);
    // 重新加载统计数据
    await loadStats();
  } catch (e: any) {
    editError.value = e.data?.message || e.statusMessage || '更新属性失败';
    console.error('更新属性失败:', e);
  } finally {
    editLoading.value = false;
  }
};

const deleteUser = async (userId: number, username: string) => {
  if (!confirm(`确定要删除用户 "${username}" (ID: ${userId}) 吗？此操作不可恢复！`)) {
    return;
  }
  
  try {
    await $fetch(`/api/admin/user/${userId}/delete`, {
      method: 'POST'
    });
    alert('用户删除成功');
    await loadStats();
  } catch (e: any) {
    alert(e.data?.message || e.statusMessage || '删除用户失败');
    console.error('删除用户失败:', e);
  }
};

const getRecentLogs = (logs: any) => {
  if (!logs || !Array.isArray(logs)) return [];
  return logs.slice(-10).reverse();
};

const toggleSelectAll = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.checked) {
    selectedUsers.value = users.value.map((u: any) => u.id);
  } else {
    selectedUsers.value = [];
  }
};

const batchDelete = async () => {
  if (selectedUsers.value.length === 0) return;
  if (!confirm(`确定要删除选中的 ${selectedUsers.value.length} 个用户吗？此操作不可恢复！`)) {
    return;
  }
  
  try {
    let successCount = 0;
    let failCount = 0;
    
    for (const userId of selectedUsers.value) {
      try {
        await $fetch(`/api/admin/user/${userId}/delete`, {
          method: 'POST'
        });
        successCount++;
      } catch (e) {
        failCount++;
        console.error(`删除用户 ${userId} 失败:`, e);
      }
    }
    
    alert(`批量删除完成：成功 ${successCount} 个，失败 ${failCount} 个`);
    selectedUsers.value = [];
    await loadStats();
  } catch (e: any) {
    alert('批量删除失败：' + (e.data?.message || e.statusMessage || '未知错误'));
    console.error('批量删除失败:', e);
  }
};

const batchReset = async () => {
  if (selectedUsers.value.length === 0) return;
  if (!confirm(`确定要重置选中的 ${selectedUsers.value.length} 个用户的游戏数据吗？此操作不可恢复！`)) {
    return;
  }
  
  try {
    let successCount = 0;
    let failCount = 0;
    
    for (const userId of selectedUsers.value) {
      try {
        await $fetch(`/api/admin/user/${userId}/reset`, {
          method: 'POST'
        });
        successCount++;
      } catch (e) {
        failCount++;
        console.error(`重置用户 ${userId} 失败:`, e);
      }
    }
    
    alert(`批量重置完成：成功 ${successCount} 个，失败 ${failCount} 个`);
    selectedUsers.value = [];
    await loadStats();
  } catch (e: any) {
    alert('批量重置失败：' + (e.data?.message || e.statusMessage || '未知错误'));
    console.error('批量重置失败:', e);
  }
};

const exportData = () => {
  try {
    const data = {
      exportTime: new Date().toISOString(),
      stats: stats.value,
      users: users.value,
      professionStats: professionStats.value,
      regionStats: regionStats.value
    };
    
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game_data_export_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    alert('数据导出成功！');
  } catch (e: any) {
    alert('导出数据失败：' + e.message);
    console.error('导出数据失败:', e);
  }
};

const loadSystemInfo = async () => {
  try {
    systemLoading.value = true;
    systemError.value = '';
    const data: any = await $fetch('/api/admin/system');
    systemInfo.value = data;
  } catch (e: any) {
    systemError.value = e.data?.message || e.statusMessage || '加载系统信息失败';
    console.error('加载系统信息失败:', e);
  } finally {
    systemLoading.value = false;
  }
};

const loadConfigs = async () => {
  try {
    configLoading.value = true;
    configError.value = '';
    const data: any = await $fetch('/api/admin/config');
    gameConfigs.value = data.configs;
    // 确保探索配置包含探索时间（兼容旧配置）
    if (gameConfigs.value?.exploration && !gameConfigs.value.exploration.exploreTimes) {
      gameConfigs.value.exploration.exploreTimes = {
        forest: 24,
        ruins: 48,
        cave: 72
      };
    }
  } catch (e: any) {
    configError.value = e.data?.message || e.statusMessage || '加载配置失败';
    console.error('加载配置失败:', e);
  } finally {
    configLoading.value = false;
  }
};

const saveConfig = async (configKey: string) => {
  try {
    const value = gameConfigs.value[configKey];
    await $fetch('/api/admin/config', {
      method: 'POST',
      body: {
        key: configKey,
        value: value
      }
    });
    alert('配置保存成功！');
  } catch (e: any) {
    alert(e.data?.message || e.statusMessage || '保存配置失败');
    console.error('保存配置失败:', e);
  }
};

const loadAnnouncements = async () => {
  try {
    announcementsLoading.value = true;
    announcementsError.value = '';
    const data: any = await $fetch('/api/admin/announcements?type=all');
    announcements.value = data.announcements || [];
  } catch (e: any) {
    announcementsError.value = e.data?.message || e.statusMessage || '加载公告失败';
    console.error('加载公告失败:', e);
  } finally {
    announcementsLoading.value = false;
  }
};

const editAnnouncement = (announcement: any) => {
  editingAnnouncement.value = announcement;
  announcementForm.value = {
    title: announcement.title,
    content: announcement.content,
    type: announcement.type,
    targetUserId: announcement.targetUserId,
    priority: announcement.priority,
    isActive: announcement.isActive,
    expiresAt: announcement.expiresAt ? announcement.expiresAt.split(' ')[0] + 'T' + announcement.expiresAt.split(' ')[1] : ''
  };
  showAnnouncementModal.value = true;
};

const saveAnnouncement = async () => {
  if (!announcementForm.value.title || !announcementForm.value.content) {
    alert('标题和内容不能为空');
    return;
  }
  
  try {
    const body: any = {
      title: announcementForm.value.title,
      content: announcementForm.value.content,
      type: announcementForm.value.type,
      priority: announcementForm.value.priority,
      isActive: announcementForm.value.isActive
    };
    
    if (announcementForm.value.targetUserId) {
      body.targetUserId = announcementForm.value.targetUserId;
    }
    
    if (announcementForm.value.expiresAt) {
      body.expiresAt = announcementForm.value.expiresAt.replace('T', ' ');
    }
    
    if (editingAnnouncement.value) {
      await $fetch(`/api/admin/announcements/${editingAnnouncement.value.id}`, {
        method: 'PUT',
        body: body
      });
      alert('公告更新成功！');
    } else {
      await $fetch('/api/admin/announcements', {
        method: 'POST',
        body: body
      });
      alert('公告创建成功！');
    }
    
    closeAnnouncementModal();
    await loadAnnouncements();
  } catch (e: any) {
    alert(e.data?.message || e.statusMessage || '保存公告失败');
    console.error('保存公告失败:', e);
  }
};

const deleteAnnouncement = async (id: number) => {
  if (!confirm('确定要删除这条公告吗？')) {
    return;
  }
  
  try {
    await $fetch(`/api/admin/announcements/${id}/delete`, {
      method: 'POST'
    });
    alert('公告删除成功！');
    await loadAnnouncements();
  } catch (e: any) {
    alert(e.data?.message || e.statusMessage || '删除公告失败');
    console.error('删除公告失败:', e);
  }
};

const closeAnnouncementModal = () => {
  showAnnouncementModal.value = false;
  editingAnnouncement.value = null;
  announcementForm.value = {
    title: '',
    content: '',
    type: 'system',
    targetUserId: null,
    priority: 0,
    isActive: true,
    expiresAt: ''
  };
};

const getEventName = (eventId: string) => {
  const names: Record<string, string> = {
    find_item: '发现物品',
    weather_change: '天气变化',
    strange_sound: '奇怪的声音',
    safe_spot: '安全点',
    encounter_monster: '遇怪战斗'
  };
  return names[eventId] || eventId;
};

const getRegionName = (regionId: string) => {
  const names: Record<string, string> = {
    forest: '腐朽森林',
    ruins: '古代废墟',
    cave: '神秘洞穴'
  };
  return names[regionId] || regionId;
};

// 加载区域文案到表单
const loadRegionTexts = () => {
  if (!selectedRegionForText.value || !gameConfigs.value?.regionTexts) return;
  const texts = gameConfigs.value.regionTexts[selectedRegionForText.value];
  if (texts) {
    regionTextsForm.value = {
      safe: Array.isArray(texts.safe) ? texts.safe.join('\n') : '',
      danger: Array.isArray(texts.danger) ? texts.danger.join('\n') : '',
      damage: Array.isArray(texts.damage) ? texts.damage.join('\n') : ''
    };
  } else {
    regionTextsForm.value = { safe: '', danger: '', damage: '' };
  }
};

// 保存区域文案
const saveRegionTexts = async () => {
  if (!selectedRegionForText.value) return;
  
  try {
    if (!gameConfigs.value.regionTexts) {
      gameConfigs.value.regionTexts = {};
    }
    
    // 将文本区域内容按行分割成数组
    gameConfigs.value.regionTexts[selectedRegionForText.value] = {
      safe: regionTextsForm.value.safe.split('\n').filter(line => line.trim()),
      danger: regionTextsForm.value.danger.split('\n').filter(line => line.trim()),
      damage: regionTextsForm.value.damage.split('\n').filter(line => line.trim())
    };
    
    await saveConfig('regionTexts');
    alert('区域文案保存成功！');
  } catch (e: any) {
    alert(e.data?.message || e.statusMessage || '保存区域文案失败');
    console.error('保存区域文案失败:', e);
  }
};

// 添加区域事件
const addRegionEvent = () => {
  if (!selectedRegionForEvent.value || !newEventId.value || !newEventName.value) return;
  
  // 验证ID格式（建议使用小写字母和下划线）
  if (!/^[a-z0-9_]+$/.test(newEventId.value)) {
    alert('事件ID只能包含小写字母、数字和下划线');
    return;
  }
  
  if (!gameConfigs.value.regionEvents[selectedRegionForEvent.value]) {
    gameConfigs.value.regionEvents[selectedRegionForEvent.value] = [];
  }
  
  // 检查是否已存在
  const exists = gameConfigs.value.regionEvents[selectedRegionForEvent.value].some(
    (e: any) => e.id === newEventId.value
  );
  
  if (exists) {
    alert('该事件ID已存在，请使用不同的ID');
    return;
  }
  
  // 验证概率
  const probability = newEventProbability.value || 10;
  if (probability < 0 || probability > 100) {
    alert('触发概率必须在0-100之间');
    return;
  }
  
  // 添加新事件
  gameConfigs.value.regionEvents[selectedRegionForEvent.value].push({
    id: newEventId.value.trim(),
    name: newEventName.value.trim(),
    probability: probability
  });
  
  // 重置表单
  newEventId.value = '';
  newEventName.value = '';
  newEventProbability.value = 10;
};

// 删除区域事件
const removeRegionEvent = (index: number) => {
  if (!selectedRegionForEvent.value) return;
  if (confirm('确定要删除这个事件吗？')) {
    gameConfigs.value.regionEvents[selectedRegionForEvent.value].splice(index, 1);
  }
};

// 保存区域事件
const saveRegionEvents = async () => {
  if (!selectedRegionForEvent.value) return;
  
  try {
    await saveConfig('regionEvents');
    alert('区域事件保存成功！');
  } catch (e: any) {
    alert(e.data?.message || e.statusMessage || '保存区域事件失败');
    console.error('保存区域事件失败:', e);
  }
};

const getAnnouncementTypeName = (type: string) => {
  const names: Record<string, string> = {
    system: '系统公告',
    user: '用户消息',
    maintenance: '维护通知'
  };
  return names[type] || type;
};

// 辅助函数：更新怪物掉落率
const updateMonsterDropChance = (monster: any, dropType: 'discoveries' | 'items', event: Event) => {
  const target = event.target as HTMLInputElement;
  const value = parseInt(target.value) || 0;
  if (!monster.drops) {
    monster.drops = {};
  }
  if (!monster.drops[dropType]) {
    monster.drops[dropType] = {};
  }
  monster.drops[dropType].chance = value;
};

// 辅助函数：更新怪物掉落数量
const updateMonsterDropAmount = (monster: any, dropType: 'discoveries' | 'items', event: Event) => {
  const target = event.target as HTMLInputElement;
  const value = parseInt(target.value) || 1;
  if (!monster.drops) {
    monster.drops = {};
  }
  if (!monster.drops[dropType]) {
    monster.drops[dropType] = {};
  }
  monster.drops[dropType].amount = Math.max(1, value);
};

// 获取物品名称
const getItemName = (itemId: string) => {
  if (!gameConfigs.value?.items) return '';
  const item = gameConfigs.value.items.find((it: any) => it.id === itemId);
  return item ? item.name : '';
};

// 打开掉落物品管理弹窗
const openDropItemsModal = (monster: any) => {
  editingMonsterDrop.value = monster;
  dropItemSearch.value = '';
  
  // 初始化掉落物品列表
  if (!monster.drops) {
    monster.drops = {};
  }
  if (!monster.drops.items) {
    monster.drops.items = [];
  }
  if (!Array.isArray(monster.drops.items)) {
    // 兼容旧格式
    monster.drops.items = [];
  }
  
  // 复制当前掉落物品列表
  dropItemsList.value = monster.drops.items.map((item: any) => ({ ...item }));
  showDropItemsModal.value = true;
};

// 关闭掉落物品管理弹窗
const closeDropItemsModal = () => {
  showDropItemsModal.value = false;
  editingMonsterDrop.value = null;
  dropItemSearch.value = '';
  dropItemsList.value = [];
};

// 过滤可用物品（搜索）
const filteredItems = computed(() => {
  if (!gameConfigs.value?.items) return [];
  const items = gameConfigs.value.items as any[];
  if (!dropItemSearch.value) return items;
  
  const search = dropItemSearch.value.toLowerCase();
  return items.filter((item: any) => 
    item.name?.toLowerCase().includes(search) || 
    item.id?.toLowerCase().includes(search) ||
    item.description?.toLowerCase().includes(search)
  );
});

// 检查物品是否已在掉落列表
const isItemInDropList = (itemId: string) => {
  return dropItemsList.value.some((item: any) => item.itemId === itemId);
};

// 切换掉落物品（添加/移除）
const toggleDropItem = (item: any) => {
  const existingIndex = dropItemsList.value.findIndex((dropItem: any) => dropItem.itemId === item.id);
  
  if (existingIndex >= 0) {
    // 如果已存在，移除
    dropItemsList.value.splice(existingIndex, 1);
  } else {
    // 如果不存在，添加
    dropItemsList.value.push({ itemId: item.id, chance: 10 });
  }
};

// 从列表删除掉落物品
const removeDropItemFromList = (index: number) => {
  dropItemsList.value.splice(index, 1);
};

// 保存掉落物品
const saveDropItems = () => {
  if (!editingMonsterDrop.value) return;
  
  // 更新怪物的掉落物品列表
  if (!editingMonsterDrop.value.drops) {
    editingMonsterDrop.value.drops = {};
  }
  editingMonsterDrop.value.drops.items = dropItemsList.value.filter((item: any) => item.itemId); // 过滤掉没有选择物品的项
  
  closeDropItemsModal();
};

// 添加怪物掉落物品（保留用于兼容）
const addMonsterDropItem = (monster: any) => {
  openDropItemsModal(monster);
};

// 删除怪物掉落物品
const removeMonsterDropItem = (monster: any, index: string | number) => {
  if (monster.drops?.items && Array.isArray(monster.drops.items)) {
    const idx = typeof index === 'string' ? parseInt(index) : index;
    monster.drops.items.splice(idx, 1);
  }
};

// 辅助函数：更新职业加成
const updateProfessionBonus = (profession: any, bonusType: string, event: Event) => {
  const target = event.target as HTMLInputElement;
  const value = parseInt(target.value) || 0;
  if (!profession.bonuses) {
    profession.bonuses = {};
  }
  profession.bonuses[bonusType] = value;
};

// 新增怪物相关方法
const openAddMonsterModal = (regionId: string) => {
  selectedRegionId.value = regionId;
  newMonsterForm.value = {
    id: `${regionId}_monster_${Date.now()}`,
    name: '',
    hp: 5,
    attack: 2,
    drops: {
      discoveries: { chance: 50, amount: 1 },
      items: { chance: 30, amount: 1 }
    }
  };
  showAddMonsterModal.value = true;
};

const addMonster = async () => {
  if (!newMonsterForm.value.name || !newMonsterForm.value.id) {
    alert('请输入怪物名称和ID');
    return;
  }
  
  try {
    if (!gameConfigs.value.monsters[selectedRegionId.value]) {
      gameConfigs.value.monsters[selectedRegionId.value] = [];
    }
    
    // 检查ID是否已存在
    const existingMonster = gameConfigs.value.monsters[selectedRegionId.value].find(
      (m: any) => m.id === newMonsterForm.value.id
    );
    if (existingMonster) {
      alert('该ID已存在，请使用不同的ID');
      return;
    }
    
    // 添加新怪物
    gameConfigs.value.monsters[selectedRegionId.value].push({
      ...newMonsterForm.value
    });
    
    // 保存配置
    await saveConfig('monsters');
    closeAddMonsterModal();
    alert('怪物添加成功！');
  } catch (e: any) {
    alert(e.data?.message || e.statusMessage || '添加怪物失败');
    console.error('添加怪物失败:', e);
  }
};

const closeAddMonsterModal = () => {
  showAddMonsterModal.value = false;
  selectedRegionId.value = '';
  newMonsterForm.value = {
    id: '',
    name: '',
    hp: 5,
    attack: 2,
    drops: {
      discoveries: { chance: 50, amount: 1 },
      items: [] // 使用数组格式
    }
  };
};

// 物品配置相关方法
const openAddItemModal = () => {
  editingItemIndex.value = null;
  itemForm.value = {
    id: `item_${Date.now()}`,
    name: '',
    description: '',
    value: 0,
    consumable: false,
    effects: {
      hp: 0,
      attack: 0,
      successRate: 0
    }
  };
  showItemModal.value = true;
};

const editItem = (item: any, index: string | number) => {
  editingItemIndex.value = typeof index === 'string' ? parseInt(index) : index;
  itemForm.value = {
    id: item.id,
    name: item.name,
    description: item.description || '',
    value: item.value || 0,
    consumable: item.consumable || false,
    effects: {
      hp: item.effects?.hp || 0,
      attack: item.effects?.attack || 0,
      successRate: item.effects?.successRate || 0
    }
  };
  showItemModal.value = true;
};

const saveItem = async () => {
  if (!itemForm.value.name || !itemForm.value.id) {
    alert('请输入物品名称和ID');
    return;
  }
  
  try {
    if (!gameConfigs.value.items) {
      gameConfigs.value.items = [];
    }
    
    // 检查ID是否已存在（编辑时排除当前项）
    const existingItem = gameConfigs.value.items.find(
      (item: any, idx: number) => item.id === itemForm.value.id && idx !== editingItemIndex.value
    );
    if (existingItem) {
      alert('该ID已存在，请使用不同的ID');
      return;
    }
    
    if (editingItemIndex.value !== null) {
      // 编辑现有物品
      gameConfigs.value.items[editingItemIndex.value] = {
        ...itemForm.value
      };
    } else {
      // 添加新物品
      gameConfigs.value.items.push({
        ...itemForm.value
      });
    }
    
    // 保存配置
    await saveConfig('items');
    closeItemModal();
    alert(editingItemIndex.value !== null ? '物品更新成功！' : '物品添加成功！');
  } catch (e: any) {
    alert(e.data?.message || e.statusMessage || '保存物品失败');
    console.error('保存物品失败:', e);
  }
};

const deleteItem = async (index: string | number) => {
  if (!confirm('确定要删除这个物品吗？')) {
    return;
  }
  
  try {
    if (!gameConfigs.value.items) {
      return;
    }
    
    const idx = typeof index === 'string' ? parseInt(index) : index;
    gameConfigs.value.items.splice(idx, 1);
    await saveConfig('items');
    alert('物品删除成功！');
  } catch (e: any) {
    alert(e.data?.message || e.statusMessage || '删除物品失败');
    console.error('删除物品失败:', e);
  }
};

const closeItemModal = () => {
  showItemModal.value = false;
  editingItemIndex.value = null;
  itemForm.value = {
    id: '',
    name: '',
    description: '',
    value: 0,
    consumable: false,
    effects: {
      hp: 0,
      attack: 0,
      successRate: 0
    }
  };
};

// 监听标签页切换
watch(activeTab, (newTab: string) => {
  if (newTab === 'config' && !gameConfigs.value) {
    loadConfigs();
  } else if (newTab === 'announcements' && announcements.value.length === 0) {
    loadAnnouncements();
  }
});

onMounted(() => {
  loadStats();
  loadSystemInfo();
});
</script>

<style scoped>
.admin-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  color: #e0e0e0;
  padding: 20px;
}

.admin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 2px solid rgba(212, 175, 55, 0.3);
}

.admin-header h1 {
  font-size: 32px;
  color: #d4af37;
  margin: 0;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
}

.admin-actions {
  display: flex;
  gap: 10px;
}

.loading,
.error {
  text-align: center;
  padding: 40px;
  font-size: 18px;
}

.error {
  color: #ff6b6b;
}

/* 标签栏样式 */
.admin-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 30px;
  padding: 8px;
  background: rgba(20, 20, 30, 0.6);
  border-radius: 12px;
  border: 1px solid rgba(212, 175, 55, 0.2);
  backdrop-filter: blur(10px);
}

.tab-btn {
  flex: 1;
  padding: 14px 24px;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: #aaa;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.tab-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.1) 0%, rgba(212, 175, 55, 0.05) 100%);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.tab-btn:hover {
  color: #e0e0e0;
  background: rgba(212, 175, 55, 0.1);
  transform: translateY(-2px);
}

.tab-btn:hover::before {
  opacity: 1;
}

.tab-btn.active {
  color: #d4af37;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.2) 0%, rgba(212, 175, 55, 0.15) 100%);
  box-shadow: 
    0 4px 12px rgba(212, 175, 55, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(212, 175, 55, 0.4);
  font-weight: 600;
  transform: translateY(-2px);
}

.tab-btn.active::before {
  opacity: 1;
}

.tab-btn.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 60%;
  height: 3px;
  background: linear-gradient(90deg, transparent, #d4af37, transparent);
  border-radius: 2px;
  animation: shimmer 2s infinite;
}

@keyframes shimmer {
  0%, 100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

.admin-content {
  max-width: 1400px;
  margin: 0 auto;
}

.stats-section,
.users-section {
  background: rgba(20, 20, 30, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 8px;
  padding: 24px;
  margin-bottom: 24px;
}

.stats-section h2,
.users-section h2 {
  color: #d4af37;
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 24px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.stat-card {
  background: rgba(30, 30, 45, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 6px;
  padding: 20px;
  text-align: center;
}

.stat-label {
  font-size: 14px;
  color: #aaa;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #d4af37;
}

.table-container {
  overflow-x: auto;
}

.users-table {
  width: 100%;
  border-collapse: collapse;
}

.users-table th {
  background: rgba(212, 175, 55, 0.2);
  color: #d4af37;
  padding: 12px;
  text-align: left;
  font-weight: 600;
  border-bottom: 2px solid rgba(212, 175, 55, 0.3);
}

.users-table td {
  padding: 12px;
  border-bottom: 1px solid rgba(212, 175, 55, 0.1);
}

.users-table tr:hover {
  background: rgba(212, 175, 55, 0.05);
}

.actions {
  display: flex;
  gap: 8px;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.btn-primary {
  background: rgba(212, 175, 55, 0.8);
  color: #1a1a2e;
}

.btn-primary:hover {
  background: rgba(212, 175, 55, 1);
  box-shadow: 0 0 10px rgba(212, 175, 55, 0.4);
}

.btn-secondary {
  background: rgba(100, 100, 120, 0.8);
  color: #e0e0e0;
}

.btn-secondary:hover {
  background: rgba(120, 120, 140, 0.9);
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.btn-view {
  background: rgba(70, 130, 180, 0.8);
  color: #fff;
}

.btn-view:hover {
  background: rgba(70, 130, 180, 1);
}

.btn-danger {
  background: rgba(220, 20, 60, 0.8);
  color: #fff;
}

.btn-danger:hover {
  background: rgba(220, 20, 60, 1);
}

/* 弹窗样式 */
.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  border: 2px solid rgba(212, 175, 55, 0.5);
  border-radius: 8px;
  max-width: 800px;
  max-height: 90vh;
  width: 90%;
  display: flex;
  flex-direction: column;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid rgba(212, 175, 55, 0.3);
}

.modal-header h3 {
  margin: 0;
  color: #d4af37;
}

.modal-close {
  background: none;
  border: none;
  color: #e0e0e0;
  font-size: 32px;
  cursor: pointer;
  line-height: 1;
  padding: 0;
  width: 32px;
  height: 32px;
}

.modal-close:hover {
  color: #d4af37;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
}

.detail-section {
  margin-bottom: 24px;
}

.detail-section h4,
.detail-section h5 {
  color: #d4af37;
  margin-bottom: 12px;
}

.detail-item {
  display: flex;
  padding: 8px 0;
  border-bottom: 1px solid rgba(212, 175, 55, 0.1);
}

.detail-label {
  font-weight: 600;
  color: #aaa;
  min-width: 100px;
}

.password-display {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-toggle-password {
  padding: 4px 8px;
  background: rgba(212, 175, 55, 0.2);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 4px;
  color: #d4af37;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-toggle-password:hover {
  background: rgba(212, 175, 55, 0.3);
  border-color: rgba(212, 175, 55, 0.5);
}

.player-details {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(212, 175, 55, 0.2);
}

.logs-section {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(212, 175, 55, 0.2);
}

.logs-list {
  max-height: 300px;
  overflow-y: auto;
  background: rgba(0, 0, 0, 0.3);
  padding: 12px;
  border-radius: 4px;
}

.log-item {
  padding: 6px 0;
  font-size: 13px;
  color: #ccc;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.log-item:last-child {
  border-bottom: none;
}

/* 详情操作按钮样式 */
.detail-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid rgba(212, 175, 55, 0.2);
  justify-content: flex-end;
}

/* 编辑操作样式 */
.edit-actions {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid rgba(212, 175, 55, 0.2);
}

.edit-actions h5 {
  color: #d4af37;
  margin-bottom: 12px;
}

.action-buttons-grid {
  display: flex;
  gap: 12px;
}

.btn-warning {
  background: rgba(255, 165, 0, 0.8);
  color: #1a1a2e;
}

.btn-warning:hover {
  background: rgba(255, 165, 0, 1);
  box-shadow: 0 0 10px rgba(255, 165, 0, 0.4);
}

/* 编辑表单样式 */
.modal-large {
  max-width: 600px;
}

.edit-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.edit-form .form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.edit-form .form-group label {
  font-size: 14px;
  color: #aaa;
  font-weight: 600;
}

.edit-form .form-group input[type="checkbox"] {
  width: auto;
  margin-right: 8px;
}

.form-input {
  padding: 8px 12px;
  background: rgba(30, 30, 45, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 4px;
  color: #e0e0e0;
  font-size: 14px;
}

.form-input:focus {
  outline: none;
  border-color: rgba(212, 175, 55, 0.6);
  box-shadow: 0 0 8px rgba(212, 175, 55, 0.3);
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 8px;
}

.log-item:last-child {
  border-bottom: none;
}

/* 筛选区域样式 */
.filter-section {
  background: rgba(20, 20, 30, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 8px;
  padding: 24px;
  margin-bottom: 24px;
}

.filter-section h2 {
  color: #d4af37;
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 24px;
}

.filter-controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  align-items: end;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-group label {
  font-size: 14px;
  color: #aaa;
}

.filter-input,
.filter-select {
  padding: 8px 12px;
  background: rgba(30, 30, 45, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 4px;
  color: #e0e0e0;
  font-size: 14px;
}

.filter-input:focus,
.filter-select:focus {
  outline: none;
  border-color: rgba(212, 175, 55, 0.6);
  box-shadow: 0 0 8px rgba(212, 175, 55, 0.3);
}

.filter-input::placeholder {
  color: #666;
}

/* 数据分析区域样式 */
.analytics-section {
  background: rgba(20, 20, 30, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 8px;
  padding: 24px;
  margin-bottom: 24px;
}

.analytics-section h2 {
  color: #d4af37;
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 24px;
}

.analytics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
}

.analytics-card {
  background: rgba(30, 30, 45, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 6px;
  padding: 20px;
}

.analytics-card h3 {
  color: #d4af37;
  margin-top: 0;
  margin-bottom: 16px;
  font-size: 18px;
}

.profession-stats {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.profession-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.profession-name {
  min-width: 60px;
  font-weight: 600;
  color: #e0e0e0;
}

.profession-count {
  min-width: 60px;
  color: #aaa;
  font-size: 14px;
}

.profession-bar {
  flex: 1;
  height: 20px;
  background: rgba(212, 175, 55, 0.1);
  border-radius: 10px;
  overflow: hidden;
}

.profession-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, rgba(212, 175, 55, 0.8), rgba(212, 175, 55, 0.5));
  transition: width 0.3s ease;
}

.region-stats {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.region-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background: rgba(212, 175, 55, 0.05);
  border-radius: 4px;
}

.region-name {
  font-weight: 600;
  color: #e0e0e0;
}

.region-count {
  color: #d4af37;
  font-weight: 600;
}

/* 批量操作样式 */
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 16px;
}

.bulk-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.users-table th input[type="checkbox"],
.users-table td input[type="checkbox"] {
  cursor: pointer;
  width: 18px;
  height: 18px;
}

/* 系统信息样式 */
.system-section {
  background: rgba(20, 20, 30, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 8px;
  padding: 24px;
  margin-bottom: 24px;
}

.system-section h2 {
  color: #d4af37;
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 24px;
}

.system-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
}

.system-card {
  background: rgba(30, 30, 45, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 6px;
  padding: 20px;
}

.system-card h3 {
  color: #d4af37;
  margin-top: 0;
  margin-bottom: 16px;
  font-size: 18px;
}

.system-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid rgba(212, 175, 55, 0.1);
}

.system-item:last-child {
  border-bottom: none;
}

.system-label {
  color: #aaa;
  font-weight: 600;
}

.system-value {
  color: #e0e0e0;
  font-weight: 600;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 200px;
  overflow-y: auto;
}

.recent-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px;
  background: rgba(212, 175, 55, 0.05);
  border-radius: 4px;
}

.recent-name {
  color: #e0e0e0;
  font-weight: 600;
}

.recent-time {
  color: #aaa;
  font-size: 12px;
}

.empty-state {
  text-align: center;
  color: #666;
  padding: 20px;
}

/* 配置管理样式 */
.config-section {
  background: rgba(20, 20, 30, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 8px;
  padding: 24px;
}

.config-section h2 {
  color: #d4af37;
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 24px;
}

.config-tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 24px;
  border-bottom: 1px solid rgba(212, 175, 55, 0.2);
}

.config-tab-btn {
  padding: 10px 20px;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  color: #aaa;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.config-tab-btn:hover {
  color: #e0e0e0;
}

.config-tab-btn.active {
  color: #d4af37;
  border-bottom-color: #d4af37;
}

.config-content {
  margin-top: 20px;
}

.config-content h3 {
  color: #d4af37;
  margin-bottom: 16px;
}

.config-content h4 {
  color: #e0e0e0;
  margin-top: 20px;
  margin-bottom: 12px;
}

.region-monsters {
  margin-bottom: 24px;
  padding: 16px;
  background: rgba(30, 30, 45, 0.5);
  border-radius: 6px;
}

.monsters-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.professions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.monster-item,
.profession-config-item {
  background: linear-gradient(135deg, rgba(40, 40, 60, 0.9) 0%, rgba(30, 30, 45, 0.9) 100%);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 8px;
  padding: 20px;
  transition: all 0.3s ease;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
}

.monster-item:hover,
.profession-config-item:hover {
  border-color: rgba(212, 175, 55, 0.5);
  box-shadow: 0 6px 12px rgba(212, 175, 55, 0.2);
  transform: translateY(-2px);
}

.profession-config-item h4 {
  color: #d4af37;
  margin-top: 0;
  margin-bottom: 16px;
  font-size: 20px;
  font-weight: 600;
  text-align: center;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(212, 175, 55, 0.2);
}

.monster-form,
.profession-form,
.exploration-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.form-row label {
  min-width: 120px;
  color: #aaa;
  font-weight: 600;
}

.form-input-small {
  padding: 6px 10px;
  background: rgba(30, 30, 45, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 4px;
  color: #e0e0e0;
  font-size: 14px;
  width: 100px;
}

.form-input-small:focus {
  outline: none;
  border-color: rgba(212, 175, 55, 0.6);
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.events-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.event-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: rgba(30, 30, 45, 0.5);
  border-radius: 4px;
}

.event-item label {
  min-width: 150px;
  color: #aaa;
  font-weight: 600;
}

/* 怪物掉落物品显示样式（卡片） */
.drop-items-display {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.drop-items-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.drop-item-card {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: rgba(30, 30, 45, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 4px;
  font-size: 13px;
}

.drop-item-card .drop-item-name {
  color: #d4af37;
  font-weight: 600;
}

.drop-item-card .drop-item-chance {
  color: #aaa;
  font-size: 12px;
}

.drop-item-card .btn-xs {
  padding: 2px 6px;
  font-size: 14px;
  line-height: 1;
  min-width: auto;
}

/* 掉落物品管理弹窗样式 */
.drop-items-manager {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 16px;
}

.drop-items-current h4,
.drop-items-available h4 {
  color: #d4af37;
  margin: 0 0 12px 0;
  font-size: 16px;
}

.drop-items-list-manager {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 200px;
  overflow-y: auto;
  padding: 8px;
  background: rgba(20, 20, 30, 0.5);
  border-radius: 4px;
}

.drop-item-manager-row {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px;
  background: rgba(30, 30, 45, 0.8);
  border-radius: 4px;
}

.drop-item-manager-row .drop-item-name {
  flex: 1;
  color: #d4af37;
  font-weight: 600;
}

.drop-item-manager-row input {
  width: 80px;
}

/* 物品选择网格 */
.items-grid-select {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
  padding: 8px;
  background: rgba(20, 20, 30, 0.5);
  border-radius: 4px;
}

.item-select-card {
  padding: 12px;
  background: rgba(30, 30, 45, 0.8);
  border: 2px solid rgba(212, 175, 55, 0.2);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.item-select-card:hover {
  border-color: rgba(212, 175, 55, 0.5);
  background: rgba(40, 40, 55, 0.9);
  transform: translateY(-2px);
}

.item-select-card.selected {
  border-color: #d4af37;
  background: rgba(212, 175, 55, 0.1);
}

.item-select-name {
  color: #d4af37;
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 4px;
  display: block;
}

.item-select-id {
  color: #888;
  font-size: 11px;
  margin-bottom: 6px;
  display: block;
}

.item-select-effects {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
}

.effect-tag {
  display: inline-block;
  padding: 2px 6px;
  background: rgba(212, 175, 55, 0.2);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 3px;
  font-size: 10px;
  color: #aaa;
}

/* 物品卡片样式 */
.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
  margin-top: 20px;
}

.item-card {
  background: linear-gradient(135deg, rgba(30, 30, 45, 0.95) 0%, rgba(40, 40, 55, 0.9) 100%);
  border: 2px solid rgba(212, 175, 55, 0.2);
  border-radius: 8px;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.item-card:hover {
  border-color: rgba(212, 175, 55, 0.5);
  box-shadow: 0 6px 20px rgba(212, 175, 55, 0.25);
  transform: translateY(-2px);
}

.item-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.15) 0%, rgba(212, 175, 55, 0.1) 100%);
  border-bottom: 1px solid rgba(212, 175, 55, 0.2);
}

.item-card-title {
  margin: 0;
  color: #d4af37;
  font-size: 18px;
  font-weight: 600;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.item-card-actions {
  display: flex;
  gap: 8px;
}

.item-card-body {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.item-card-id {
  font-family: 'Courier New', monospace;
  font-size: 12px;
  color: #888;
  padding: 4px 8px;
  background: rgba(20, 20, 30, 0.6);
  border-radius: 4px;
  display: inline-block;
  width: fit-content;
}

.item-card-description {
  color: #b0b0b0;
  font-size: 14px;
  line-height: 1.6;
  min-height: 40px;
  padding: 12px;
  background: rgba(20, 20, 30, 0.4);
  border-radius: 4px;
  border-left: 3px solid rgba(212, 175, 55, 0.3);
}

.item-card-meta {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.item-meta-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.meta-label {
  color: #888;
  font-size: 13px;
}

.meta-value {
  color: #e0e0e0;
  font-weight: 600;
  font-size: 14px;
}

.item-card-effects {
  padding-top: 12px;
  border-top: 1px solid rgba(212, 175, 55, 0.1);
}

.effects-label {
  display: block;
  color: #888;
  font-size: 12px;
  margin-bottom: 8px;
  font-weight: 500;
}

.effects-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.item-tag {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.item-tag.consumable-tag {
  background: rgba(220, 53, 69, 0.2);
  border: 1px solid rgba(220, 53, 69, 0.4);
  color: #ff6b6b;
}

.item-tag.permanent-tag {
  background: rgba(40, 167, 69, 0.2);
  border: 1px solid rgba(40, 167, 69, 0.4);
  color: #51cf66;
}

/* 物品编辑弹窗样式 */
.item-edit-modal {
  max-width: 700px;
  width: 95%;
}

.item-edit-modal .modal-header {
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.2) 0%, rgba(212, 175, 55, 0.1) 100%);
  border-bottom: 2px solid rgba(212, 175, 55, 0.3);
  padding: 24px 28px;
}

.modal-header-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.modal-header-content h3 {
  margin: 0;
  color: #d4af37;
  font-size: 24px;
  font-weight: 600;
  text-shadow: 0 2px 8px rgba(212, 175, 55, 0.3);
}

.modal-subtitle {
  color: #aaa;
  font-size: 13px;
  font-weight: 400;
}

.item-edit-body {
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.item-edit-section {
  background: rgba(20, 20, 30, 0.5);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 8px;
  padding: 20px;
  transition: all 0.3s ease;
}

.item-edit-section:hover {
  border-color: rgba(212, 175, 55, 0.3);
  background: rgba(20, 20, 30, 0.6);
}

.section-title {
  margin: 0 0 20px 0;
  padding-bottom: 12px;
  border-bottom: 2px solid rgba(212, 175, 55, 0.3);
  color: #d4af37;
  font-size: 18px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.item-edit-section .form-group {
  margin-bottom: 20px;
}

.item-edit-section .form-group:last-child {
  margin-bottom: 0;
}

.item-edit-section .form-input {
  padding: 12px 16px;
  background: rgba(20, 20, 30, 0.8);
  border: 2px solid rgba(212, 175, 55, 0.3);
  border-radius: 6px;
  color: #e0e0e0;
  font-size: 15px;
  transition: all 0.3s ease;
  width: 100%;
  box-sizing: border-box;
}

.item-edit-section .form-input:hover {
  border-color: rgba(212, 175, 55, 0.4);
  background: rgba(20, 20, 30, 0.9);
}

.item-edit-section .form-input:focus {
  outline: none;
  border-color: #d4af37;
  box-shadow: 0 0 12px rgba(212, 175, 55, 0.4);
  background: rgba(20, 20, 30, 0.95);
}

.item-edit-section .form-textarea {
  padding: 12px 16px;
  background: rgba(20, 20, 30, 0.8);
  border: 2px solid rgba(212, 175, 55, 0.3);
  border-radius: 6px;
  color: #e0e0e0;
  font-size: 14px;
  line-height: 1.6;
  transition: all 0.3s ease;
  width: 100%;
  box-sizing: border-box;
  resize: vertical;
  min-height: 100px;
}

.item-edit-section .form-textarea:hover {
  border-color: rgba(212, 175, 55, 0.4);
  background: rgba(20, 20, 30, 0.9);
}

.item-edit-section .form-textarea:focus {
  outline: none;
  border-color: #d4af37;
  box-shadow: 0 0 12px rgba(212, 175, 55, 0.4);
  background: rgba(20, 20, 30, 0.95);
}

.form-label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}

.label-text {
  color: #e0e0e0;
  font-size: 14px;
  font-weight: 600;
}

.label-hint {
  color: #888;
  font-size: 12px;
  font-weight: 400;
  font-style: italic;
}

.form-group-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.checkbox-group-enhanced {
  padding: 12px;
  background: rgba(30, 30, 45, 0.6);
  border-radius: 6px;
  border: 1px solid rgba(212, 175, 55, 0.2);
}

.checkbox-label-enhanced {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  user-select: none;
}

.checkbox-label-enhanced input[type="checkbox"] {
  display: none;
}

.checkbox-custom {
  width: 24px;
  height: 24px;
  border: 2px solid rgba(212, 175, 55, 0.4);
  border-radius: 4px;
  background: rgba(20, 20, 30, 0.8);
  position: relative;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.checkbox-label-enhanced input[type="checkbox"]:checked + .checkbox-custom {
  background: rgba(212, 175, 55, 0.3);
  border-color: #d4af37;
}

.checkbox-label-enhanced input[type="checkbox"]:checked + .checkbox-custom::after {
  content: '✓';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #d4af37;
  font-size: 16px;
  font-weight: bold;
}

.checkbox-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.checkbox-title {
  color: #e0e0e0;
  font-size: 14px;
  font-weight: 500;
}

.checkbox-desc {
  color: #888;
  font-size: 12px;
}

.checkbox-label-enhanced:hover .checkbox-custom {
  border-color: rgba(212, 175, 55, 0.6);
  background: rgba(212, 175, 55, 0.1);
}

.effects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.effect-input-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  background: linear-gradient(135deg, rgba(30, 30, 45, 0.8) 0%, rgba(40, 40, 55, 0.6) 100%);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 6px;
  transition: all 0.3s ease;
}

.effect-input-group:hover {
  border-color: rgba(212, 175, 55, 0.4);
  background: linear-gradient(135deg, rgba(40, 40, 55, 0.9) 0%, rgba(50, 50, 65, 0.7) 100%);
}

.effect-label {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #e0e0e0;
  font-size: 14px;
  font-weight: 500;
}

.effect-icon {
  font-size: 18px;
  filter: drop-shadow(0 0 4px rgba(212, 175, 55, 0.5));
}

.effect-name {
  flex: 1;
}

.effect-input {
  width: 100%;
  padding: 10px 12px;
  background: rgba(20, 20, 30, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 4px;
  color: #e0e0e0;
  font-size: 16px;
  font-weight: 600;
  text-align: center;
}

.effect-input:focus {
  outline: none;
  border-color: #d4af37;
  box-shadow: 0 0 12px rgba(212, 175, 55, 0.3);
  background: rgba(20, 20, 30, 0.95);
}

.effect-unit {
  color: #d4af37;
  font-size: 13px;
  font-weight: 600;
  text-align: center;
  padding: 4px 0;
}

.btn-large {
  padding: 12px 24px;
  font-size: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
}

.btn-large span:first-child {
  font-size: 18px;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding-top: 20px;
  margin-top: 20px;
  border-top: 2px solid rgba(212, 175, 55, 0.2);
}

.no-items {
  color: #888;
  font-style: italic;
  padding: 8px;
}

/* 编辑背包物品样式 */
.inventory-edit-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}

.inventory-edit-item {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px;
  background: rgba(30, 30, 45, 0.5);
  border-radius: 4px;
}

.inventory-edit-item select {
  flex: 1;
  min-width: 200px;
}

.inventory-edit-item input {
  width: 80px;
}

.inventory-edit-item .btn {
  padding: 4px 8px;
  font-size: 12px;
}

/* 区域配置标签页样式 */
.region-config-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  padding-bottom: 0;
  border-bottom: 2px solid rgba(212, 175, 55, 0.2);
  position: relative;
}

.region-tab-btn {
  padding: 12px 24px;
  background: linear-gradient(180deg, rgba(30, 30, 45, 0.6) 0%, rgba(20, 20, 30, 0.8) 100%);
  border: 2px solid rgba(212, 175, 55, 0.2);
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  color: #b0b0b0;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 14px;
  font-weight: 500;
  position: relative;
  margin-bottom: -2px;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.3);
}

.region-tab-btn::before {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  right: 0;
  height: 2px;
  background: transparent;
  transition: all 0.3s ease;
}

.region-tab-btn:hover {
  background: linear-gradient(180deg, rgba(50, 50, 65, 0.8) 0%, rgba(40, 40, 50, 0.9) 100%);
  color: #d4af37;
  border-color: rgba(212, 175, 55, 0.4);
  transform: translateY(-2px);
  box-shadow: 0 -4px 12px rgba(212, 175, 55, 0.2);
}

.region-tab-btn.active {
  background: linear-gradient(180deg, rgba(212, 175, 55, 0.15) 0%, rgba(212, 175, 55, 0.25) 100%);
  border-color: #d4af37;
  color: #d4af37;
  font-weight: 600;
  box-shadow: 0 -4px 16px rgba(212, 175, 55, 0.3);
  z-index: 1;
}

.region-tab-btn.active::before {
  background: #d4af37;
}

.form-textarea {
  width: 100%;
  min-height: 120px;
  padding: 12px;
  background: rgba(20, 20, 20, 0.8);
  border: 1px solid rgba(100, 100, 100, 0.3);
  border-radius: 4px;
  color: #e0e0e0;
  font-size: 14px;
  font-family: inherit;
  line-height: 1.6;
  resize: vertical;
  box-sizing: border-box;
}

.form-textarea:focus {
  outline: none;
  border-color: #d4af37;
  box-shadow: 0 0 8px rgba(212, 175, 55, 0.3);
}

.add-event-section {
  margin-bottom: 24px;
  padding: 16px;
  background: rgba(30, 30, 45, 0.6);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 6px;
}

.add-event-section h4 {
  color: #d4af37;
  margin-bottom: 12px;
  font-size: 16px;
}

.add-event-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.add-event-form .form-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.add-event-form .form-group label {
  min-width: 120px;
  color: #b0b0b0;
  font-size: 14px;
  font-weight: 500;
}

.add-event-form .form-group .form-input {
  flex: 1;
  max-width: 300px;
}

.add-event-form .form-group .form-input-small {
  width: 120px;
}

.add-event-form .form-group:last-child {
  margin-top: 8px;
}

.events-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.event-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background: linear-gradient(135deg, rgba(30, 30, 45, 0.9) 0%, rgba(40, 40, 55, 0.8) 100%);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 6px;
  transition: all 0.3s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.event-item:hover {
  border-color: rgba(212, 175, 55, 0.4);
  box-shadow: 0 4px 8px rgba(212, 175, 55, 0.15);
  transform: translateY(-1px);
}

.event-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.event-id {
  color: #888;
  font-family: 'Courier New', monospace;
  font-size: 12px;
}

.event-name {
  color: #d4af37;
  font-weight: 600;
}

.event-delete-btn {
  margin-left: 12px;
  padding: 6px 12px;
}

.no-events {
  padding: 24px;
  text-align: center;
  color: #888;
  font-style: italic;
  background: rgba(30, 30, 45, 0.3);
  border: 1px dashed rgba(212, 175, 55, 0.2);
  border-radius: 6px;
  margin-bottom: 20px;
}

.region-texts-config,
.region-events-config {
  padding: 24px;
  background: rgba(20, 20, 30, 0.6);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

/* 公告管理样式 */
.announcements-section {
  background: rgba(20, 20, 30, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 8px;
  padding: 24px;
}

.announcements-section h2 {
  color: #d4af37;
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 24px;
}

.announcements-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.announcement-item {
  background: rgba(30, 30, 45, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 6px;
  padding: 16px;
}

.announcement-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.announcement-header h3 {
  color: #d4af37;
  margin: 0;
  font-size: 18px;
}

.announcement-actions {
  display: flex;
  gap: 8px;
}

.announcement-meta {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.announcement-meta span {
  padding: 4px 8px;
  background: rgba(212, 175, 55, 0.1);
  border-radius: 4px;
  font-size: 12px;
  color: #aaa;
}

.announcement-type {
  color: #d4af37 !important;
}

.announcement-target {
  color: #aaaaff !important;
}

.announcement-status.active {
  color: #4ade80 !important;
}

.announcement-status.inactive {
  color: #f87171 !important;
}

.announcement-content {
  color: #e0e0e0;
  margin-bottom: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.announcement-time {
  color: #666;
  font-size: 12px;
}

.announcement-form textarea {
  min-height: 120px;
  resize: vertical;
}

@media (max-width: 768px) {
  .admin-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .admin-actions {
    width: 100%;
    flex-direction: column;
  }

  .admin-actions .btn {
    width: 100%;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .users-table {
    font-size: 12px;
  }

  .users-table th,
  .users-table td {
    padding: 8px;
  }

  .actions {
    flex-direction: column;
  }

  .modal-content {
    width: 95%;
    max-height: 95vh;
  }

  .filter-controls {
    grid-template-columns: 1fr;
  }

  .analytics-grid {
    grid-template-columns: 1fr;
  }

  .admin-tabs {
    overflow-x: auto;
  }

  .config-tabs {
    overflow-x: auto;
  }

  .monsters-list {
    grid-template-columns: 1fr;
  }

  .form-row {
    flex-direction: column;
    align-items: flex-start;
  }

  .form-row label {
    min-width: auto;
  }

  .form-input-small {
    width: 100%;
  }
}
</style>

