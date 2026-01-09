<template>
  <div class="container">
    <h1>探索</h1>
    
    <div class="status">
      <div class="status-item">
        <span class="label">生命值：</span>
        <span class="value">{{ player.hp }}</span>
      </div>
      <div class="status-item">
        <span class="label">疲劳度：</span>
        <span class="value">{{ player.fatigue }}</span>
      </div>
      <div class="status-item">
        <span class="label">危险度：</span>
        <span class="value">{{ world.danger }}</span>
      </div>
      <div class="status-item">
        <span class="label">天数：</span>
        <span class="value">{{ world.day }}</span>
      </div>
      <div class="status-item">
        <span class="label">当前位置：</span>
        <span class="value">{{ region.name }}</span>
      </div>
      <div class="status-item">
        <span class="label">熟悉度：</span>
        <span class="value">{{ (player.familiarity && player.familiarity[region.id]) || 0 }}</span>
      </div>
    </div>

    <div class="actions">
      <h3>探索方式</h3>
      <div class="action-buttons">
        <button 
          @click="handleExplore('careful')" 
          :disabled="exploring || resting"
          class="action-btn careful"
        >
          {{ exploring ? '探索中...' : '谨慎探索' }}
        </button>
        <button 
          @click="handleExplore('reckless')" 
          :disabled="exploring || resting"
          class="action-btn reckless"
        >
          {{ exploring ? '探索中...' : '鲁莽探索' }}
        </button>
        <button 
          @click="handleRest" 
          :disabled="exploring || resting"
          class="action-btn rest"
        >
          {{ resting ? '休息中...' : '休息' }}
        </button>
      </div>
    </div>

    <div class="region-switch">
      <h3>切换区域</h3>
      <div class="region-buttons">
        <button 
          @click="switchRegion('forest')" 
          :class="{ active: region.id === 'forest' }"
          :disabled="region.id === 'forest'"
        >
          腐朽森林
        </button>
        <button 
          @click="switchRegion('ruins')" 
          :class="{ active: region.id === 'ruins' }"
          :disabled="region.id === 'ruins'"
        >
          古代废墟
        </button>
      </div>
    </div>

    <div class="reset-section">
      <button 
        @click="handleReset" 
        class="reset-btn"
      >
        重开游戏
      </button>
    </div>

    <div class="logs">
      <h2>探索日志</h2>
      <div v-if="logs.length === 0" class="empty">暂无日志</div>
      <div v-else class="log-list">
        <div v-for="log in logs" :key="log.id" class="log-item">
          <span class="log-time">{{ log.time }}</span>
          <span class="log-message">{{ log.message }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const world = ref<any>({ danger: 0, day: 1, pending: [], flags: {} });
const player = ref<any>({ hp: 10, fatigue: 0, familiarity: {} });
const region = ref<any>({ id: '', name: '' });
const logs = ref<any[]>([]);
const exploring = ref(false);
const resting = ref(false);

// 加载游戏状态
const loadState = async () => {
  try {
    const data: any = await $fetch('/api/explore');
    world.value = data.world;
    player.value = data.player;
    region.value = data.region;
    logs.value = data.logs || [];
  } catch (error) {
    console.error('加载状态失败:', error);
  }
};

// 执行探索
const handleExplore = async (action: string) => {
  exploring.value = true;
  try {
    await $fetch('/api/explore', {
      method: 'POST',
      body: { action }
    });
    // 重新加载状态
    await loadState();
  } catch (error) {
    console.error('探索失败:', error);
    alert('探索失败，请重试');
  } finally {
    exploring.value = false;
  }
};

// 休息
const handleRest = async () => {
  resting.value = true;
  try {
    await $fetch('/api/rest', {
      method: 'POST'
    });
    // 重新加载状态
    await loadState();
  } catch (error) {
    console.error('休息失败:', error);
    alert('休息失败，请重试');
  } finally {
    resting.value = false;
  }
};

// 切换区域
const switchRegion = async (regionId: string) => {
  try {
    await $fetch('/api/region', {
      method: 'POST',
      body: { regionId }
    });
    // 重新加载状态
    await loadState();
  } catch (error) {
    console.error('切换区域失败:', error);
    alert('切换区域失败，请重试');
  }
};

// 页面加载时获取状态
onMounted(() => {
  loadState();
});
</script>

<style scoped>
.container {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
}

h1 {
  text-align: center;
  color: #333;
  margin-bottom: 30px;
}

.status {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-bottom: 30px;
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.status-item {
  text-align: center;
}

.label {
  display: block;
  font-size: 12px;
  color: #666;
  margin-bottom: 5px;
}

.value {
  display: block;
  font-size: 20px;
  font-weight: bold;
  color: #333;
}

.actions {
  text-align: center;
  margin-bottom: 30px;
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.actions h3 {
  margin-top: 0;
  margin-bottom: 15px;
  font-size: 16px;
  color: #333;
}

.action-buttons {
  display: flex;
  gap: 10px;
}

.action-btn {
  flex: 1;
  padding: 12px 20px;
  font-size: 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.action-btn.careful {
  background-color: #28a745;
  color: white;
}

.action-btn.careful:hover:not(:disabled) {
  background-color: #218838;
}

.action-btn.reckless {
  background-color: #dc3545;
  color: white;
}

.action-btn.reckless:hover:not(:disabled) {
  background-color: #c82333;
}

.action-btn.rest {
  background-color: #17a2b8;
  color: white;
}

.action-btn.rest:hover:not(:disabled) {
  background-color: #138496;
}

.action-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.logs {
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.logs h2 {
  margin-top: 0;
  margin-bottom: 15px;
  font-size: 18px;
  color: #333;
}

.empty {
  text-align: center;
  color: #999;
  padding: 20px;
}

.log-list {
  max-height: 400px;
  overflow-y: auto;
}

.log-item {
  padding: 10px;
  margin-bottom: 8px;
  background-color: white;
  border-radius: 4px;
  border-left: 3px solid #007bff;
}

.log-time {
  display: block;
  font-size: 11px;
  color: #999;
  margin-bottom: 4px;
}

.log-message {
  display: block;
  color: #333;
  line-height: 1.5;
}

.region-switch {
  margin-bottom: 30px;
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.region-switch h3 {
  margin-top: 0;
  margin-bottom: 15px;
  font-size: 16px;
  color: #333;
}

.region-buttons {
  display: flex;
  gap: 10px;
}

.region-buttons button {
  flex: 1;
  padding: 10px 20px;
  font-size: 14px;
  background-color: #6c757d;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.region-buttons button:hover:not(:disabled) {
  background-color: #5a6268;
}

.region-buttons button:disabled,
.region-buttons button.active {
  background-color: #007bff;
  cursor: default;
}

.region-buttons button.active:hover {
  background-color: #007bff;
}

.reset-section {
  margin-bottom: 30px;
  text-align: center;
}

.reset-btn {
  padding: 10px 30px;
  font-size: 14px;
  background-color: #6c757d;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.reset-btn:hover {
  background-color: #5a6268;
}
</style>

