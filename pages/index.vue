<template>
  <div class="game-container">
    <!-- 水平滑动容器 -->
    <div class="swiper-wrapper">
      <!-- 左侧主区域 -->
      <div class="main-area">
        <!-- 1️⃣ 世界状态区 -->
        <div class="world-status">
          <div class="world-danger-desc">{{ getDangerDescription() }}</div>
        </div>

        <!-- 2️⃣ 玩家状态区 -->
        <div class="player-status" :class="{ unconscious: isUnconscious(), dead: player.dead }">
          <div class="player-title">{{ getPlayerTitle() }}</div>
          <div class="player-state">
            <span v-if="player.dead">死亡</span>
            <span v-else-if="isUnconscious()">昏迷（还需休息 {{ getUnconsciousMinutesLeft() }} 分钟）</span>
            <span v-else>健康</span>
          </div>
          <div class="player-attributes">
            <div class="attr-item">
              <span class="attr-label">生命值：</span>
              <span class="attr-value">{{ player.hp || 0 }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">疲劳度：</span>
              <span class="attr-value">{{ player.fatigue || 0 }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">熟悉度：</span>
              <span class="attr-value">{{ (player.familiarity && player.familiarity[region.id]) || 0 }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">探索进度：</span>
              <span class="attr-value">{{ (player.progress && player.progress[region.id]) || 0 }}%</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">线索：</span>
              <span class="attr-value">{{ player.discoveries || 0 }}</span>
            </div>
          </div>
        </div>

        <!-- 3️⃣ 行为区 -->
        <div class="action-area">
          <div v-if="isUnconscious() || player.dead" class="action-disabled">
            <p v-if="player.dead">你已死亡，无法行动</p>
            <p v-else>你处于昏迷状态，无法探索</p>
            <button 
              v-if="isUnconscious() && !player.dead"
              @click="handleReduceUnconscious"
              class="action-btn reduce-time"
            >
              缩短休息时间（-10分钟）
            </button>
          </div>
          <div v-else class="action-buttons">
            <!-- 探索中状态 -->
            <div v-if="player.exploring" class="exploring-status">
              <div class="exploring-info">
                <div class="exploring-text">
                  探索进行中
                </div>
                <div class="exploring-progress">
                  剩余时间：{{ formatRemainingTime() }}
                </div>
                <div class="exploring-progress-bar">
                  <div class="progress-fill" :style="{ width: Math.max(0, Math.min(100, progressPercent)) + '%' }"></div>
                </div>
                <!-- 临时调试信息 -->
                <div style="font-size: 10px; color: #999; margin-top: 4px; text-align: center;">
                  进度: {{ progressPercent.toFixed(2) }}% | 
                  时间戳: {{ player.exploring?.startTimestamp ? '有' : '无' }} | 
                  总时间: {{ player.exploring?.totalHours || 0 }}h
                </div>
              </div>
              <button 
                @click="handleAccelerate" 
                :disabled="accelerating"
                class="action-btn accelerate"
              >
                <span v-if="accelerating">加速中...</span>
                <span v-else-if="accelerateClickCount > 0">加速探索（乱创{{ accelerateClickCount }}次）</span>
                <span v-else>加速探索（-1小时）</span>
              </button>
            </div>
            <!-- 正常状态 -->
                  <template v-else>
                    <button
                      @click="handleExplore()"
                      :disabled="exploring || resting"
                      class="action-btn explore"
                    >
                      探索
                    </button>
              <button 
                @click="handleRest" 
                :disabled="exploring || resting"
                class="action-btn rest"
              >
                {{ resting ? '休息中...' : '休息' }}
              </button>
              <button 
                v-if="(player.discoveries || 0) >= 3 && (world.danger || 0) > 0"
                @click="handlePurify" 
                :disabled="exploring || resting"
                class="action-btn purify"
              >
                净化（消耗3线索）
              </button>
            </template>
          </div>
        </div>

        <!-- 4️⃣ 日志区 -->
        <div class="logs-area">
          <div v-if="logs.length === 0" class="logs-empty">暂无日志</div>
          <div v-else class="logs-list">
            <div 
              v-for="(log, index) in logs" 
              :key="log.id" 
              class="log-item"
              :class="{ 
                'log-item-new': index === 0,
                'log-item-danger': isDangerLog(log.message),
                'log-item-warning': isWarningLog(log.message)
              }"
            >
              <div class="log-message">{{ log.message }}</div>
            </div>
          </div>
        </div>

        <!-- 5️⃣ 世界回顾区（移动端折叠） -->
        <div class="world-review" :class="{ expanded: reviewExpanded }">
          <button 
            @click="reviewExpanded = !reviewExpanded" 
            class="review-toggle"
          >
            {{ reviewExpanded ? '收起' : '展开' }}世界回顾
          </button>
          <div class="review-content">
            <div class="review-item">
              <span>当前位置：</span>
              <span>{{ region.name }}</span>
            </div>
            <div class="review-item">
              <span>区域熟悉度：</span>
              <span>{{ (player.familiarity && player.familiarity[region.id]) || 0 }}</span>
            </div>
            <div class="review-item">
              <span>探索进度：</span>
              <span>{{ (player.progress && player.progress[region.id]) || 0 }}%</span>
            </div>
            <div class="review-item">
              <span>线索数量：</span>
              <span>{{ player.discoveries || 0 }}</span>
            </div>
            <div class="review-item">
              <span>已解锁里程碑：</span>
              <span>{{ (player.milestones && player.milestones.length) || 0 }} 个</span>
            </div>
            <div class="review-item">
              <button @click="switchRegion('forest')" :class="{ active: region.id === 'forest' }">
                腐朽森林
              </button>
              <button @click="switchRegion('ruins')" :class="{ active: region.id === 'ruins' }">
                古代废墟
              </button>
              <button 
                @click="switchRegion('cave')" 
                :class="{ active: region.id === 'cave', disabled: !isCaveUnlocked() }"
                :disabled="!isCaveUnlocked()"
                title="需要总探索进度达到30才能解锁"
              >
                神秘洞穴{{ !isCaveUnlocked() ? ' (未解锁)' : '' }}
              </button>
            </div>
            <div class="review-item">
              <button @click="handleReset" class="reset-btn">重开游戏</button>
              <button @click="showSettingsModal = true" class="settings-btn">设置</button>
              <button @click="handleLogout" class="logout-btn">退出登录</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧面板（滑动区域） -->
      <div class="side-panel">
        <!-- 角色面板 -->
        <div class="panel-section">
          <div class="panel-title">角色面板</div>
          <div class="panel-content">
            <div class="panel-item">
              <div class="panel-label">职业</div>
              <div class="panel-value">{{ getProfessionName() }}</div>
            </div>
            <div class="panel-item">
              <div class="panel-label">称号</div>
              <div class="panel-value">{{ getPlayerTitle() }}</div>
            </div>
            <div class="panel-item">
              <div class="panel-label">生命值</div>
              <div class="panel-value">{{ player.hp || 0 }}</div>
            </div>
            <div class="panel-item">
              <div class="panel-label">疲劳度</div>
              <div class="panel-value">{{ player.fatigue || 0 }}</div>
            </div>
            <div class="panel-item">
              <div class="panel-label">线索</div>
              <div class="panel-value">{{ player.discoveries || 0 }}</div>
            </div>
            <div class="panel-item">
              <div class="panel-label">里程碑</div>
              <div class="panel-value">{{ (player.milestones && player.milestones.length) || 0 }} 个</div>
            </div>
            <div class="panel-divider"></div>
            <div class="panel-subtitle">区域熟悉度</div>
            <div class="panel-item">
              <div class="panel-label">腐朽森林</div>
              <div class="panel-value">{{ (player.familiarity && player.familiarity.forest) || 0 }}</div>
            </div>
            <div class="panel-item">
              <div class="panel-label">古代废墟</div>
              <div class="panel-value">{{ (player.familiarity && player.familiarity.ruins) || 0 }}</div>
            </div>
            <div class="panel-item">
              <div class="panel-label">神秘洞穴</div>
              <div class="panel-value">{{ (player.familiarity && player.familiarity.cave) || 0 }}</div>
            </div>
            <div class="panel-divider"></div>
            <div class="panel-subtitle">探索进度</div>
            <div class="panel-item">
              <div class="panel-label">腐朽森林</div>
              <div class="panel-value">{{ (player.progress && player.progress.forest) || 0 }}%</div>
            </div>
            <div class="panel-item">
              <div class="panel-label">古代废墟</div>
              <div class="panel-value">{{ (player.progress && player.progress.ruins) || 0 }}%</div>
            </div>
            <div class="panel-item">
              <div class="panel-label">神秘洞穴</div>
              <div class="panel-value">{{ (player.progress && player.progress.cave) || 0 }}%</div>
            </div>
          </div>
        </div>

        <!-- 背包 -->
        <div class="panel-section">
          <div class="panel-title">背包</div>
          <div class="panel-content">
            <div v-if="!player.items || player.items.length === 0" class="placeholder-empty">
              暂无物品
            </div>
            <div v-else class="inventory-list">
              <div 
                v-for="(playerItem, idx) in player.items" 
                :key="idx" 
                class="inventory-item"
                :title="getItemDescription(playerItem.itemId)"
              >
                <div class="item-info">
                  <div class="item-name">{{ getItemName(playerItem.itemId) || playerItem.itemId }}</div>
                  <div class="item-count" v-if="playerItem.count > 1">x{{ playerItem.count }}</div>
                </div>
                <button 
                  v-if="isItemConsumable(playerItem.itemId)"
                  @click="useItem(playerItem.itemId)"
                  :disabled="exploring || resting"
                  class="btn btn-xs btn-use"
                  title="使用"
                >
                  使用
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 设置弹窗 -->
    <div v-if="showSettingsModal" class="modal-overlay" @click="showSettingsModal = false">
      <div class="modal-content settings-modal" @click.stop>
        <div class="modal-header">
          <h3>用户设置</h3>
          <button @click="showSettingsModal = false" class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="settings-group">
            <h4>登录设置</h4>
            <div class="setting-item">
              <label class="checkbox-label">
                <input v-model="userSettings.rememberUsername" type="checkbox" />
                <span>记住用户名</span>
              </label>
              <p class="setting-desc">下次登录时自动填充用户名</p>
            </div>
          </div>
          <div class="settings-group">
            <h4>界面设置</h4>
            <div class="setting-item">
              <label>字体大小</label>
              <select v-model.number="userSettings.fontSize" class="form-select">
                <option :value="12">小 (12px)</option>
                <option :value="14">中 (14px)</option>
                <option :value="16">大 (16px)</option>
                <option :value="18">特大 (18px)</option>
              </select>
            </div>
          </div>
          <div class="settings-group">
            <h4>游戏设置</h4>
            <div class="setting-item">
              <label class="checkbox-label">
                <input v-model="userSettings.autoSave" type="checkbox" />
                <span>自动保存</span>
              </label>
              <p class="setting-desc">游戏进度自动保存（已启用）</p>
            </div>
            <div class="setting-item">
              <label class="checkbox-label">
                <input v-model="userSettings.showTips" type="checkbox" />
                <span>显示提示</span>
              </label>
              <p class="setting-desc">显示操作提示和帮助信息</p>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="handleSaveSettings" class="btn btn-primary" :disabled="savingSettings">
            {{ savingSettings ? '保存中...' : '保存设置' }}
          </button>
          <button @click="showSettingsModal = false" class="btn btn-secondary">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">

const world = ref<any>({ danger: 0, day: 1, hour: 0, pending: [], flags: {} });
const player = ref<any>({ hp: 10, fatigue: 0, familiarity: {}, progress: {}, discoveries: 0, milestones: [], items: [], unconsciousUntilHour: null, exploring: null });
const region = ref<any>({ id: '', name: '' });
const logs = ref<any[]>([]);
const exploring = ref(false);
const resting = ref(false);
const accelerating = ref(false);
const reviewExpanded = ref(false);
const currentTime = ref(Date.now()); // 用于触发倒计时更新
const progressPercent = ref(0); // 进度百分比，用于强制更新
const accelerateClickCount = ref(0); // 加速点击计数（响应式）
const showSettingsModal = ref(false); // 显示设置弹窗
const savingSettings = ref(false); // 正在保存设置
const userSettings = ref({
  rememberUsername: false,
  fontSize: 14,
  autoSave: true,
  showTips: true
});
let accelerateDebounceTimer: any = null; // 防抖定时器
const ACCELERATE_DEBOUNCE_MS = 300; // 防抖延迟：300ms内收集点击次数
const itemsConfig = ref<any[]>([]); // 物品配置

// 获取职业名称
const getProfessionName = () => {
  const professionId = player.value.profession;
  if (!professionId) {
    return '未选择';
  }
  const professionNames: Record<string, string> = {
    warrior: '战士',
    mage: '法师',
    rogue: '盗贼'
  };
  return professionNames[professionId] || '未知';
};

// 获取危险度描述
const getDangerDescription = () => {
  const danger = world.value.danger || 0;
  if (danger === 0) {
    return '世界显得平静，没有明显的威胁。';
  } else if (danger <= 3) {
    return '空气中偶尔传来不安的气息，但一切似乎还在掌控之中。';
  } else if (danger <= 6) {
    return '危险的气息逐渐增强，你开始感到压力。';
  } else if (danger <= 9) {
    return '威胁正在逼近，每一步都需要格外小心。';
  } else if (danger <= 12) {
    return '危险无处不在，死亡的气息笼罩着一切。';
  } else {
    return '世界已经陷入极度危险的状态，生存变得异常艰难。';
  }
};

// 获取玩家称号
const getPlayerTitle = () => {
  const p = player.value;
  if (p.hp <= 0) {
    return '濒死';
  } else if (p.hp <= 3) {
    return '重伤';
  } else if (p.hp <= 6) {
    return '轻伤';
  } else if (p.hp >= 15) {
    return '健康';
  } else if (p.fatigue >= 10) {
    return '极度疲惫';
  } else if (p.fatigue >= 5) {
    return '疲惫';
  }
  return '正常';
};

// 检查是否昏迷
const isUnconscious = () => {
  const untilHour = player.value.unconsciousUntilHour;
  if (untilHour === null || untilHour === undefined) {
    return false;
  }
  const currentHours = (world.value.day - 1) * 24 + (world.value.hour || 0);
  return currentHours < untilHour;
};

// 获取剩余昏迷分钟数
const getUnconsciousMinutesLeft = () => {
  const untilHour = player.value.unconsciousUntilHour;
  if (untilHour === null || untilHour === undefined) {
    return 0;
  }
  const currentHours = (world.value.day - 1) * 24 + (world.value.hour || 0);
  const hoursLeft = untilHour - currentHours;
  return Math.max(0, Math.ceil(hoursLeft * 60));
};

// 判断是否为危险日志
const isDangerLog = (message: string) => {
  return /生命值.*-1|危险|死亡|袭击|重创|致命|黑暗吞噬/.test(message);
};

// 判断是否为警告日志
const isWarningLog = (message: string) => {
  return /危险度|威胁|不安|恐惧|昏迷/.test(message);
};

// 加载游戏状态
const loadState = async () => {
  try {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      // 未登录，跳转到登录页面
      window.location.href = '/login';
      return;
    }
    
    // 先尝试从数据库加载游戏数据
    let data: any;
    try {
      data = await $fetch(`/api/game/load?userId=${userId}`);
    } catch (err: any) {
      // 如果没有游戏数据，使用默认的 explore API
      data = await $fetch('/api/explore');
    }
    
    world.value = data.world;
    
    // 保留本地的 startTimestamp（如果存在）
    const oldStartTimestamp = player.value.exploring?.startTimestamp;
    
    // 更新 player 数据
    player.value = data.player;
    
    // 如果服务器返回的 exploring 没有 startTimestamp，但本地有，保留本地的
    // 如果服务器返回的有 startTimestamp，使用服务器的（新开始的探索）
    if (player.value.exploring) {
      if (!player.value.exploring.startTimestamp && oldStartTimestamp) {
        // 服务器没有返回 startTimestamp，使用本地的
        player.value.exploring.startTimestamp = oldStartTimestamp;
      } else if (data.player.exploring?.startTimestamp) {
        // 服务器返回了 startTimestamp，使用服务器的
        player.value.exploring.startTimestamp = data.player.exploring.startTimestamp;
      }
    }
    
    region.value = data.region || { id: '', name: '' };
    logs.value = data.logs || [];
    
    // 加载状态后更新进度条
    if (player.value.exploring) {
      updateProgress();
    } else {
      progressPercent.value = 0;
    }
  } catch (error) {
    console.error('加载状态失败:', error);
  }
};

// 获取探索剩余时间（小时，用于计算）
const getExploreRemainingHours = () => {
  if (!player.value.exploring) return 0;
  const currentHours = (world.value.day - 1) * 24 + (world.value.hour || 0);
  const elapsedHours = currentHours - player.value.exploring.startTime;
  const remaining = player.value.exploring.totalHours - elapsedHours;
  // 返回精确的剩余小时数（不取整）
  return Math.max(0, remaining);
};

// 格式化剩余时间显示（小时:分钟:秒）
const formatRemainingTime = () => {
  if (!player.value.exploring) return '0秒';
  
  // 使用实际时间戳计算更精确的剩余时间
  // 访问 currentTime 以建立响应式依赖
  const now = currentTime.value;
  
  if (player.value.exploring.startTimestamp) {
    const elapsedMs = now - player.value.exploring.startTimestamp;
    const totalMs = player.value.exploring.totalHours * 3600 * 1000;
    const remainingMs = Math.max(0, totalMs - elapsedMs);
    
    if (remainingMs <= 0) return '0秒';
    
    const totalSeconds = Math.ceil(remainingMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}小时${String(minutes).padStart(2, '0')}分${String(seconds).padStart(2, '0')}秒`;
    } else if (minutes > 0) {
      return `${minutes}分${String(seconds).padStart(2, '0')}秒`;
    } else {
      return `${seconds}秒`;
    }
  }
  
  // 如果没有时间戳，使用游戏时间计算（降级方案）
  const remainingHours = getExploreRemainingHours();
  if (remainingHours <= 0) return '0秒';
  
  const totalSeconds = Math.ceil(remainingHours * 3600);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  if (hours > 0) {
    return `${hours}小时${String(minutes).padStart(2, '0')}分${String(seconds).padStart(2, '0')}秒`;
  } else if (minutes > 0) {
    return `${minutes}分${String(seconds).padStart(2, '0')}秒`;
  } else {
    return `${seconds}秒`;
  }
};

// 检查探索是否完成（基于实际时间戳）
const checkExploreComplete = (): boolean => {
  if (!player.value.exploring) return false;
  
  if (player.value.exploring.startTimestamp) {
    const now = currentTime.value;
    const elapsedMs = now - player.value.exploring.startTimestamp;
    const totalMs = player.value.exploring.totalHours * 3600 * 1000;
    return elapsedMs >= totalMs;
  } else {
    // 降级方案：使用游戏内时间
    const currentHours = (world.value.day - 1) * 24 + (world.value.hour || 0);
    const elapsedHours = currentHours - player.value.exploring.startTime;
    return elapsedHours >= player.value.exploring.totalHours;
  }
};

// 计算探索进度并更新 progressPercent
const updateProgress = () => {
  if (!player.value.exploring) {
    progressPercent.value = 0;
    return 0;
  }
  
  let progress = 0;
  
  // 使用实际时间戳计算进度，与剩余时间显示保持一致
  if (player.value.exploring.startTimestamp) {
    const now = currentTime.value;
    const elapsedMs = now - player.value.exploring.startTimestamp;
    const totalMs = player.value.exploring.totalHours * 3600 * 1000;
    progress = Math.min(100, Math.max(0, (elapsedMs / totalMs) * 100));
  } else {
    // 降级方案：使用游戏内时间
    const currentHours = (world.value.day - 1) * 24 + (world.value.hour || 0);
    const elapsedHours = currentHours - player.value.exploring.startTime;
    progress = Math.min(100, Math.max(0, (elapsedHours / player.value.exploring.totalHours) * 100));
  }
  
  progressPercent.value = progress;
  return progress;
};

// 获取探索进度
const getExploreProgress = () => {
  return progressPercent.value;
};

// 执行探索
const handleExplore = async () => {
  exploring.value = true;
  try {
    const result: any = await $fetch('/api/explore', {
      method: 'POST'
    });
    await loadState();
    // 如果探索完成，会有 completed 标志
    if (result.completed) {
      // 探索完成，状态已更新
    }
  } catch (error: any) {
    console.error('探索失败:', error);
    alert(error.statusMessage || '探索失败，请重试');
  } finally {
    exploring.value = false;
  }
};

// 加速探索（收集点击次数，一次性发送请求）
const handleAccelerate = () => {
  // 如果正在处理请求，忽略点击
  if (accelerating.value) {
    return;
  }
  
  // 增加点击计数
  accelerateClickCount.value++;
  
  // 清除之前的定时器
  if (accelerateDebounceTimer) {
    clearTimeout(accelerateDebounceTimer);
  }
  
  // 设置防抖定时器，300ms后发送请求
  accelerateDebounceTimer = setTimeout(async () => {
    if (accelerateClickCount.value === 0) {
      return;
    }
    
    const hoursToReduce = accelerateClickCount.value; // 点击多少次就减少多少小时
    accelerateClickCount.value = 0; // 重置计数
    
    accelerating.value = true;
    try {
      const result: any = await $fetch('/api/accelerate', {
        method: 'POST',
        body: { hours: hoursToReduce }
      });
      await loadState();
      // 如果探索完成
      if (result.completed) {
        // 重新加载状态以获取探索结果
        await loadState();
      } else {
        // 加速后立即更新进度条
        if (player.value.exploring) {
          updateProgress();
        }
      }
    } catch (error: any) {
      console.error('加速失败:', error);
      alert(error.data?.message || error.statusMessage || '加速失败，请重试');
    } finally {
      accelerating.value = false;
    }
  }, ACCELERATE_DEBOUNCE_MS);
};

// 切换区域
const switchRegion = async (regionId: string) => {
  try {
    await $fetch('/api/region', {
      method: 'POST',
      body: { regionId }
    });
    await loadState();
  } catch (error: any) {
    console.error('切换区域失败:', error);
    alert(error.data?.message || '切换区域失败，请重试');
  }
};

// 休息
const handleRest = async () => {
  resting.value = true;
  try {
    await $fetch('/api/rest', {
      method: 'POST'
    });
    await loadState();
  } catch (error: any) {
    console.error('休息失败:', error);
    alert(error.statusMessage || '休息失败，请重试');
  } finally {
    resting.value = false;
  }
};

// 缩短昏迷时间
const handleReduceUnconscious = async () => {
  try {
    await $fetch('/api/reduce-unconscious', {
      method: 'POST'
    });
    await loadState();
  } catch (error) {
    console.error('缩短休息时间失败:', error);
    alert('缩短休息时间失败，请重试');
  }
};

// 净化（降低危险度）
const handlePurify = async () => {
  if (!confirm('确定要消耗3个线索来净化，降低2点危险度吗？')) {
    return;
  }
  try {
    await $fetch('/api/purify', {
      method: 'POST'
    });
    await loadState();
  } catch (error: any) {
    console.error('净化失败:', error);
    alert(error.data?.message || error.statusMessage || '净化失败，请重试');
  }
};

// 加载物品配置
const loadItemsConfig = async () => {
  try {
    const configs: any = await $fetch('/api/admin/config');
    if (configs && configs.configs && configs.configs.items) {
      itemsConfig.value = configs.configs.items;
    }
  } catch (error) {
    console.error('加载物品配置失败:', error);
    // 如果失败，使用空数组，不影响游戏运行
    itemsConfig.value = [];
  }
};

// 获取物品名称
const getItemName = (itemId: string) => {
  const item = itemsConfig.value.find((it: any) => it.id === itemId);
  return item ? item.name : itemId;
};

// 获取物品描述
const getItemDescription = (itemId: string) => {
  const item = itemsConfig.value.find((it: any) => it.id === itemId);
  if (!item) return '';
  let desc = item.description || '';
  if (item.effects) {
    const effects: string[] = [];
    if (item.effects.hp) effects.push(`HP+${item.effects.hp}`);
    if (item.effects.attack) effects.push(`攻击+${item.effects.attack}`);
    if (item.effects.successRate) effects.push(`成功率+${item.effects.successRate}%`);
    if (effects.length > 0) {
      desc += ` (${effects.join(', ')})`;
    }
  }
  return desc;
};

// 检查物品是否为消耗品
const isItemConsumable = (itemId: string) => {
  const item = itemsConfig.value.find((it: any) => it.id === itemId);
  return item ? item.consumable : false;
};

// 使用物品
const useItem = async (itemId: string) => {
  if (exploring.value || resting.value) {
    return;
  }
  
  const item = itemsConfig.value.find((it: any) => it.id === itemId);
  if (!item) {
    alert('物品不存在');
    return;
  }
  
  if (!item.consumable) {
    alert('该物品不是消耗品，无法使用');
    return;
  }
  
  if (!confirm(`确定要使用【${item.name}】吗？`)) {
    return;
  }
  
  try {
    await $fetch('/api/use-item', {
      method: 'POST',
      body: { itemId }
    });
    await loadState();
    alert(`已使用【${item.name}】`);
  } catch (error: any) {
    console.error('使用物品失败:', error);
    alert(error.data?.message || error.statusMessage || '使用物品失败，请重试');
  }
};

// 检查神秘洞穴是否解锁
const isCaveUnlocked = () => {
  const totalProgress = (player.value.progress?.forest || 0) + 
                       (player.value.progress?.ruins || 0) + 
                       (player.value.progress?.cave || 0);
  return totalProgress >= 30;
};

// 加载用户设置
const loadUserSettings = async () => {
  const userId = localStorage.getItem('userId');
  if (!userId) return;
  
  try {
    const result: any = await $fetch(`/api/user/settings?userId=${userId}`);
    if (result.success && result.settings) {
      // 合并用户设置，保留默认值
      userSettings.value = {
        rememberUsername: result.settings.rememberUsername ?? false,
        fontSize: result.settings.fontSize ?? 14,
        autoSave: result.settings.autoSave ?? true,
        showTips: result.settings.showTips ?? true
      };
      
      // 应用字体大小
      if (userSettings.value.fontSize) {
        document.documentElement.style.fontSize = `${userSettings.value.fontSize}px`;
      }
    }
  } catch (error) {
    console.error('加载用户设置失败:', error);
  }
};

// 保存用户设置
const handleSaveSettings = async () => {
  const userId = localStorage.getItem('userId');
  if (!userId) {
    alert('未登录，无法保存设置');
    return;
  }
  
  savingSettings.value = true;
  
  try {
    // 应用字体大小
    if (userSettings.value.fontSize) {
      document.documentElement.style.fontSize = `${userSettings.value.fontSize}px`;
    }
    
    // 保存到服务器
    const result: any = await $fetch('/api/user/settings', {
      method: 'POST',
      body: {
        userId: parseInt(userId),
        settings: userSettings.value
      }
    });
    
    if (result.success) {
      alert('设置保存成功！');
      showSettingsModal.value = false;
    }
  } catch (error: any) {
    console.error('保存设置失败:', error);
    alert('保存设置失败：' + (error.data?.message || error.message || '未知错误'));
  } finally {
    savingSettings.value = false;
  }
};

// 退出登录
const handleLogout = async () => {
  if (!confirm('确定要退出登录吗？')) {
    return;
  }
  
  try {
    // 调用退出登录接口（可选）
    await $fetch('/api/auth/logout', {
      method: 'POST'
    }).catch(() => {
      // 即使接口失败也继续退出
    });
    
    // 清除本地存储
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    
    // 跳转到登录页面
    window.location.href = '/login';
  } catch (error: any) {
    console.error('退出登录失败:', error);
    // 即使失败也清除本地存储并跳转
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    window.location.href = '/login';
  }
};

// 重开游戏
const handleReset = async () => {
  if (!confirm('确定要重开游戏吗？所有进度将丢失！')) {
    return;
  }
  
  const userId = localStorage.getItem('userId');
  if (!userId) {
    window.location.href = '/login';
    return;
  }
  
  try {
    const result: any = await $fetch('/api/reset', {
      method: 'POST',
      body: { userId: parseInt(userId) }
    });
    
    // 如果重开后没有职业，跳转到职业选择页面
    if (result.needsProfession) {
      window.location.href = '/profession';
      return;
    }
    
    await loadState();
  } catch (error: any) {
    console.error('重开游戏失败:', error);
    alert(error.data?.message || error.statusMessage || '重开游戏失败，请重试');
  }
};

// 定时检查探索状态
let exploreCheckInterval: any = null;
let stateCheckInterval: any = null;

onMounted(() => {
  loadState();
  loadItemsConfig();
  loadUserSettings();
  
  // 每秒更新显示（触发响应式更新，用于倒计时）
  exploreCheckInterval = setInterval(() => {
    // 更新当前时间，触发响应式更新
    currentTime.value = Date.now();
    // 更新进度条（updateProgress 内部会更新 progressPercent.value）
    if (player.value.exploring) {
      updateProgress();
      // 检查探索是否完成（基于实际时间戳）
      if (checkExploreComplete()) {
        // 探索完成，主动调用服务器完成探索
        loadState(); // loadState 会触发服务器端的完成检查
      }
    } else {
      progressPercent.value = 0;
    }
  }, 1000);
  
  // 每3秒检查一次服务器状态
  stateCheckInterval = setInterval(() => {
    if (player.value.exploring) {
      loadState();
    }
  }, 3000);
});

onUnmounted(() => {
  if (exploreCheckInterval) {
    clearInterval(exploreCheckInterval);
  }
  if (stateCheckInterval) {
    clearInterval(stateCheckInterval);
  }
});
</script>

<style scoped>
/* 全局容器 - 黑暗风格 */
.game-container {
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: linear-gradient(135deg, #1a1a1a 0%, #2d1b1b 50%, #1a1a1a 100%);
  background-attachment: fixed;
  position: relative;
}

.game-container::before {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: 
    radial-gradient(circle at 20% 50%, rgba(139, 0, 0, 0.1) 0%, transparent 50%),
    radial-gradient(circle at 80% 50%, rgba(101, 67, 33, 0.1) 0%, transparent 50%);
  pointer-events: none;
  z-index: 0;
}

/* 水平滑动容器 */
.swiper-wrapper {
  display: flex;
  width: 100%;
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
  position: relative;
  z-index: 1;
}

/* 左侧主区域 */
.main-area {
  flex: 0 0 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  height: 100vh;
  scroll-snap-align: start;
  overflow-y: auto;
  overflow-x: hidden;
  background: rgba(26, 26, 26, 0.95);
  box-shadow: 2px 0 10px rgba(0, 0, 0, 0.5);
}

/* 右侧面板 */
.side-panel {
  flex: 0 0 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  height: 100vh;
  scroll-snap-align: start;
  overflow-y: auto;
  overflow-x: hidden;
  background: rgba(20, 20, 20, 0.98);
  border-left: 1px solid rgba(139, 0, 0, 0.3);
  box-shadow: -2px 0 10px rgba(0, 0, 0, 0.5);
}

/* 1️⃣ 世界状态区 */
.world-status {
  padding: 20px 16px;
  background: rgba(45, 27, 27, 0.6);
  border-bottom: 1px solid rgba(139, 0, 0, 0.3);
  text-align: center;
  backdrop-filter: blur(5px);
}

.world-day {
  font-size: 20px;
  font-weight: bold;
  color: #d4af37;
  text-shadow: 0 0 10px rgba(212, 175, 55, 0.3), 0 2px 4px rgba(0, 0, 0, 0.5);
  margin-bottom: 8px;
}

.world-danger-desc {
  font-size: 14px;
  color: #b8b8b8;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

/* 2️⃣ 玩家状态区 */
.player-status {
  padding: 20px 16px;
  background: rgba(35, 25, 20, 0.6);
  border-bottom: 1px solid rgba(139, 0, 0, 0.2);
  backdrop-filter: blur(5px);
}

.player-status.unconscious {
  opacity: 0.6;
  background: rgba(30, 20, 15, 0.6);
}

.player-status.dead {
  opacity: 0.5;
  background: rgba(20, 10, 10, 0.6);
}

.player-title {
  font-size: 18px;
  font-weight: bold;
  color: #d4af37;
  text-shadow: 0 0 8px rgba(212, 175, 55, 0.4), 0 2px 4px rgba(0, 0, 0, 0.5);
  margin-bottom: 8px;
  text-align: center;
}

.player-state {
  font-size: 14px;
  color: #b8b8b8;
  text-align: center;
  margin-bottom: 12px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.player-attributes {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
  font-size: 13px;
}

.attr-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(139, 0, 0, 0.2);
  border-radius: 4px;
}

.attr-label {
  color: #999;
}

.attr-value {
  color: #d4af37;
  font-weight: bold;
  text-shadow: 0 0 5px rgba(212, 175, 55, 0.3);
}

/* 3️⃣ 行为区 */
.action-area {
  padding: 20px 16px;
  background: rgba(30, 20, 20, 0.6);
  border-bottom: 1px solid rgba(139, 0, 0, 0.2);
  backdrop-filter: blur(5px);
}

.action-disabled {
  text-align: center;
  color: #888;
  font-size: 14px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.action-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.action-btn {
  flex: 1;
  min-width: 100px;
  padding: 10px 14px;
  font-size: 13px;
  font-weight: 500;
  border: 2px solid rgba(139, 0, 0, 0.5);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
  background: rgba(20, 10, 10, 0.8);
  color: #d4af37;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.action-btn:hover:not(:disabled) {
  background: rgba(60, 20, 20, 0.9);
  border-color: rgba(200, 0, 0, 0.6);
  box-shadow: 0 4px 12px rgba(200, 0, 0, 0.3), 0 0 20px rgba(200, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  transform: translateY(-1px);
}

.action-btn:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 2px 6px rgba(200, 0, 0, 0.4), inset 0 2px 4px rgba(0, 0, 0, 0.3);
}

.action-btn.explore {
  border-color: rgba(0, 150, 0, 0.5);
  color: #a8d5a8;
}

.action-btn.explore:hover:not(:disabled) {
  border-color: rgba(0, 200, 0, 0.6);
  box-shadow: 0 4px 12px rgba(0, 200, 0, 0.2), 0 0 20px rgba(0, 200, 0, 0.1);
}

.action-btn.rest {
  border-color: rgba(100, 150, 200, 0.5);
  color: #aaccff;
}

.action-btn.rest:hover:not(:disabled) {
  border-color: rgba(150, 200, 255, 0.6);
  box-shadow: 0 4px 12px rgba(150, 200, 255, 0.2), 0 0 20px rgba(150, 200, 255, 0.1);
}

.action-btn.purify {
  border-color: rgba(150, 0, 200, 0.5);
  color: #ddaaff;
}

.action-btn.purify:hover:not(:disabled) {
  border-color: rgba(200, 0, 255, 0.6);
  box-shadow: 0 4px 12px rgba(200, 0, 255, 0.3), 0 0 20px rgba(200, 0, 255, 0.2);
}

.action-btn.reduce-time {
  border-color: rgba(255, 200, 0, 0.5);
  color: #ffdd88;
}

.action-btn.reduce-time:hover:not(:disabled) {
  border-color: rgba(255, 220, 0, 0.6);
  box-shadow: 0 4px 12px rgba(255, 220, 0, 0.3), 0 0 20px rgba(255, 220, 0, 0.2);
}

.action-btn:disabled {
  background: rgba(10, 10, 10, 0.6);
  border-color: rgba(50, 50, 50, 0.3);
  color: #666;
  cursor: not-allowed;
  opacity: 0.5;
}

/* 探索状态显示 */
.exploring-status {
  width: 100%;
  padding: 12px;
  background: rgba(30, 20, 20, 0.6);
  border: 1px solid rgba(139, 0, 0, 0.3);
  border-radius: 6px;
  margin-bottom: 10px;
}

.exploring-info {
  margin-bottom: 10px;
}

.exploring-text {
  font-size: 14px;
  color: #d4af37;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
  margin-bottom: 8px;
  text-align: center;
}

.exploring-progress {
  font-size: 12px;
  color: #b8b8b8;
  text-align: center;
  margin-bottom: 8px;
}

.exploring-progress-bar {
  width: 100%;
  height: 8px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(139, 0, 0, 0.3);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, rgba(212, 175, 55, 0.8) 0%, rgba(255, 200, 0, 0.8) 100%);
  transition: width 0.5s linear; /* 使用 linear 过渡，更平滑 */
  box-shadow: 0 0 10px rgba(212, 175, 55, 0.5);
  min-width: 2px; /* 确保即使进度很小也能看到 */
  will-change: width; /* 优化性能，提示浏览器这个属性会变化 */
}

/* 4️⃣ 日志区 */
.logs-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: rgba(15, 15, 15, 0.7);
  backdrop-filter: blur(5px);
}

.logs-empty {
  padding: 40px 16px;
  text-align: center;
  color: #666;
  font-size: 14px;
}

.logs-list {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.log-item {
  padding: 12px 16px;
  margin-bottom: 10px;
  background: rgba(30, 25, 20, 0.6);
  border-left: 3px solid rgba(139, 0, 0, 0.3);
  border-radius: 4px;
  word-break: break-word;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  transition: all 0.2s ease;
}

.log-item:hover {
  background: rgba(40, 30, 25, 0.7);
  border-left-color: rgba(139, 0, 0, 0.5);
}

.log-item-new {
  background: rgba(45, 30, 25, 0.8);
  border-left-color: rgba(212, 175, 55, 0.6);
  box-shadow: 0 0 15px rgba(212, 175, 55, 0.2), 0 2px 4px rgba(0, 0, 0, 0.3);
}

.log-item-danger {
  color: #cc6666;
  border-left-color: rgba(200, 0, 0, 0.6);
}

.log-item-warning {
  color: #cc9966;
  border-left-color: rgba(200, 100, 0, 0.5);
}

.log-message {
  font-size: 14px;
  line-height: 1.6;
  color: #b8b8b8;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.log-item-new .log-message {
  color: #d4af37;
  text-shadow: 0 0 8px rgba(212, 175, 55, 0.4), 0 1px 2px rgba(0, 0, 0, 0.5);
}

/* 5️⃣ 世界回顾区 */
.world-review {
  border-top: 1px solid rgba(139, 0, 0, 0.2);
  background: rgba(25, 20, 15, 0.6);
  backdrop-filter: blur(5px);
}

.review-toggle {
  width: 100%;
  padding: 12px 16px;
  font-size: 14px;
  background: rgba(20, 15, 10, 0.8);
  border: none;
  border-bottom: 1px solid rgba(139, 0, 0, 0.2);
  cursor: pointer;
  color: #d4af37;
  text-align: left;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.2s ease;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.review-toggle:hover {
  background: rgba(30, 20, 15, 0.9);
  color: #ffd700;
}

.review-toggle::after {
  content: '▼';
  transition: transform 0.2s;
  color: #b8b8b8;
}

.world-review.expanded .review-toggle::after {
  transform: rotate(180deg);
}

.review-content {
  padding: 16px;
  display: none;
}

.world-review.expanded .review-content {
  display: block;
}

.review-item {
  margin-bottom: 12px;
  font-size: 14px;
  color: #b8b8b8;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.review-item:last-child {
  margin-bottom: 0;
}

.review-item button {
  padding: 8px 16px;
  margin-right: 8px;
  margin-bottom: 8px;
  font-size: 13px;
  background: rgba(20, 10, 10, 0.8);
  color: #d4af37;
  border: 1px solid rgba(139, 0, 0, 0.4);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.review-item button:hover {
  background: rgba(40, 20, 20, 0.9);
  border-color: rgba(200, 0, 0, 0.6);
  box-shadow: 0 0 10px rgba(200, 0, 0, 0.3);
}

.review-item button.active {
  background: rgba(60, 20, 20, 0.9);
  border-color: rgba(212, 175, 55, 0.6);
  color: #ffd700;
  box-shadow: 0 0 15px rgba(212, 175, 55, 0.3);
}

.review-item button.disabled {
  background: rgba(10, 10, 10, 0.6);
  border-color: rgba(50, 50, 50, 0.3);
  color: #666;
  cursor: not-allowed;
  opacity: 0.5;
}

.review-item button.reset-btn {
  background: rgba(60, 20, 20, 0.8);
  border-color: rgba(200, 0, 0, 0.5);
  color: #ffaaaa;
}

.review-item button.reset-btn:hover {
  background: rgba(80, 20, 20, 0.9);
  border-color: rgba(255, 0, 0, 0.6);
  box-shadow: 0 0 15px rgba(255, 0, 0, 0.4);
}

.review-item button.logout-btn {
  background: rgba(40, 40, 60, 0.8);
  border-color: rgba(100, 100, 150, 0.5);
  color: #aaaaff;
}

.review-item button.logout-btn:hover {
  background: rgba(50, 50, 70, 0.9);
  border-color: rgba(150, 150, 200, 0.6);
  box-shadow: 0 0 15px rgba(150, 150, 200, 0.4);
}

/* 右侧面板样式 */
.panel-section {
  padding: 20px 16px;
  border-bottom: 1px solid rgba(139, 0, 0, 0.2);
}

.panel-section:last-child {
  border-bottom: none;
}

.panel-title {
  font-size: 16px;
  font-weight: bold;
  color: #d4af37;
  text-shadow: 0 0 8px rgba(212, 175, 55, 0.4), 0 2px 4px rgba(0, 0, 0, 0.5);
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(139, 0, 0, 0.3);
}

.panel-content {
  color: #b8b8b8;
  font-size: 14px;
}

.panel-content.placeholder {
  min-height: 100px;
}

.panel-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid rgba(139, 0, 0, 0.1);
}

.panel-item:last-child {
  border-bottom: none;
}

.panel-label {
  font-size: 13px;
  color: #999;
}

.panel-value {
  font-size: 14px;
  color: #d4af37;
  text-shadow: 0 0 5px rgba(212, 175, 55, 0.3);
  font-weight: 500;
}

.panel-divider {
  height: 1px;
  background: rgba(139, 0, 0, 0.3);
  margin: 12px 0;
}

.panel-subtitle {
  font-size: 13px;
  color: #b8941f;
  font-weight: bold;
  margin: 12px 0 8px 0;
  text-shadow: 0 0 5px rgba(184, 148, 31, 0.3);
}

.placeholder-item {
  margin-bottom: 12px;
  padding: 10px;
  background: rgba(20, 15, 10, 0.4);
  border: 1px solid rgba(139, 0, 0, 0.2);
  border-radius: 4px;
}

.placeholder-label {
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
}

.placeholder-value {
  font-size: 14px;
  color: #d4af37;
  text-shadow: 0 0 5px rgba(212, 175, 55, 0.3);
}

.placeholder-empty {
  text-align: center;
  color: #666;
  padding: 20px;
  font-style: italic;
}

.placeholder-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-top: 12px;
}

.placeholder-slot {
  aspect-ratio: 1;
  background: rgba(20, 15, 10, 0.4);
  border: 1px solid rgba(139, 0, 0, 0.2);
  border-radius: 4px;
}

/* 背包物品列表 */
.inventory-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.inventory-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  background: rgba(30, 20, 10, 0.6);
  border: 1px solid rgba(139, 0, 0, 0.3);
  border-radius: 6px;
  transition: all 0.2s ease;
}

.inventory-item:hover {
  background: rgba(40, 25, 15, 0.8);
  border-color: rgba(139, 0, 0, 0.5);
}

.item-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.item-name {
  color: #d4af37;
  font-weight: 600;
  font-size: 14px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.item-count {
  color: #aaa;
  font-size: 12px;
  background: rgba(212, 175, 55, 0.1);
  padding: 2px 6px;
  border-radius: 3px;
}

.btn-use {
  padding: 4px 12px;
  font-size: 12px;
  background: rgba(139, 0, 0, 0.6);
  border: 1px solid rgba(200, 0, 0, 0.4);
  color: #fff;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-use:hover:not(:disabled) {
  background: rgba(180, 0, 0, 0.8);
  border-color: rgba(255, 0, 0, 0.6);
  box-shadow: 0 0 8px rgba(255, 0, 0, 0.3);
}

.btn-use:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 桌面端样式 */
@media (min-width: 768px) {
  .swiper-wrapper {
    scroll-snap-type: none;
  }

  .main-area {
    flex: 0 0 65%;
    max-width: 65%;
  }

  .side-panel {
    flex: 0 0 35%;
    max-width: 35%;
  }

  .world-status,
  .player-status {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 20px;
    justify-content: space-between;
  }

  .world-day {
    font-size: 22px;
  }

  .world-danger-desc {
    margin-top: 0;
    font-size: 15px;
  }

  .player-title {
    font-size: 18px;
  }

  .player-state {
    margin-top: 0;
    font-size: 14px;
  }

  .player-attributes {
    gap: 16px;
    font-size: 13px;
  }

  .action-buttons {
    max-width: 800px;
    margin: 0 auto;
  }

  .action-btn {
    padding: 12px 18px;
    font-size: 14px;
  }

  .world-review {
    position: relative;
  }

  .world-review .review-toggle {
    display: none;
  }

  .world-review .review-content {
    display: block;
  }
}

/* 移动端样式 */
@media (max-width: 767px) {
  .game-container {
    font-size: 16px;
  }

  .world-status {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .world-day {
    font-size: 20px;
  }

  .world-danger-desc {
    font-size: 14px;
  }

  .player-status {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .player-title {
    font-size: 18px;
  }

  .player-state {
    font-size: 15px;
  }

  .player-attributes {
    gap: 10px;
    font-size: 13px;
  }

  .action-buttons {
    flex-direction: column;
    gap: 12px;
  }

  .action-btn {
    width: 100%;
    padding: 12px 16px;
    font-size: 14px;
    min-height: 44px;
  }

  .log-message {
    font-size: 15px;
  }

  .world-review:not(.expanded) .review-content {
    display: none;
  }
}

/* 滚动条样式 */
.logs-list::-webkit-scrollbar,
.main-area::-webkit-scrollbar,
.side-panel::-webkit-scrollbar {
  width: 8px;
}

.logs-list::-webkit-scrollbar-track,
.main-area::-webkit-scrollbar-track,
.side-panel::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.3);
}

.logs-list::-webkit-scrollbar-thumb,
.main-area::-webkit-scrollbar-thumb,
.side-panel::-webkit-scrollbar-thumb {
  background: rgba(139, 0, 0, 0.5);
  border-radius: 4px;
}

.logs-list::-webkit-scrollbar-thumb:hover,
.main-area::-webkit-scrollbar-thumb:hover,
.side-panel::-webkit-scrollbar-thumb:hover {
  background: rgba(200, 0, 0, 0.6);
}

/* 隐藏水平滚动条但保持滚动功能 */
.swiper-wrapper {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.swiper-wrapper::-webkit-scrollbar {
  display: none;
}

/* 设置按钮样式 */
.review-item button.settings-btn {
  background: linear-gradient(135deg, #6c757d 0%, #5a6268 100%);
  color: #fff;
  padding: 8px 16px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.review-item button.settings-btn:hover {
  background: linear-gradient(135deg, #7d8489 0%, #6a7278 100%);
  box-shadow: 0 2px 8px rgba(108, 117, 125, 0.4);
}

/* 设置弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.modal-content {
  background: rgba(30, 30, 30, 0.95);
  border: 1px solid rgba(100, 100, 100, 0.3);
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

.settings-modal {
  max-width: 600px;
  width: 90%;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid rgba(100, 100, 100, 0.3);
}

.modal-header h3 {
  color: #d4af37;
  margin: 0;
  font-size: 20px;
}

.modal-close {
  background: none;
  border: none;
  color: #b0b0b0;
  font-size: 28px;
  cursor: pointer;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.3s;
}

.modal-close:hover {
  background: rgba(200, 50, 50, 0.2);
  color: #ff6b6b;
}

.modal-body {
  padding: 20px;
}

.modal-footer {
  padding: 20px;
  border-top: 1px solid rgba(100, 100, 100, 0.3);
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.modal-footer .btn {
  padding: 10px 20px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  border: none;
  transition: all 0.3s;
}

.modal-footer .btn-primary {
  background: linear-gradient(135deg, #d4af37 0%, #b8941f 100%);
  color: #1a1a1a;
}

.modal-footer .btn-primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #e5c158 0%, #c9a428 100%);
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.4);
}

.modal-footer .btn-secondary {
  background: rgba(100, 100, 100, 0.3);
  color: #e0e0e0;
}

.modal-footer .btn-secondary:hover {
  background: rgba(100, 100, 100, 0.5);
}

.modal-footer .btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.settings-group {
  margin-bottom: 30px;
}

.settings-group h4 {
  color: #d4af37;
  margin-bottom: 15px;
  font-size: 16px;
  border-bottom: 1px solid rgba(100, 100, 100, 0.2);
  padding-bottom: 8px;
}

.setting-item {
  margin-bottom: 20px;
}

.setting-item label {
  display: block;
  color: #e0e0e0;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
}

.setting-item .checkbox-label {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: #b0b0b0;
  font-size: 14px;
  user-select: none;
}

.setting-item .checkbox-label input[type="checkbox"] {
  width: auto;
  margin-right: 8px;
  cursor: pointer;
  accent-color: #d4af37;
}

.setting-desc {
  color: #888;
  font-size: 12px;
  margin-top: 5px;
  margin-left: 24px;
}

.form-select {
  width: 100%;
  padding: 10px;
  background: rgba(20, 20, 20, 0.8);
  border: 1px solid rgba(100, 100, 100, 0.3);
  border-radius: 4px;
  color: #e0e0e0;
  font-size: 14px;
  cursor: pointer;
}

.form-select:focus {
  outline: none;
  border-color: #d4af37;
  box-shadow: 0 0 8px rgba(212, 175, 55, 0.3);
}
</style>
