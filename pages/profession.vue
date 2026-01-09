<template>
  <div class="profession-container">
    <div class="profession-box">
      <h1 class="profession-title">选择职业</h1>
      <p class="profession-subtitle">选择一个职业开始你的冒险</p>
      
      <div class="profession-list">
        <div
          v-for="profession in professions"
          :key="profession.id"
          class="profession-card"
          :class="{ selected: selectedProfession === profession.id }"
          @click="selectedProfession = profession.id"
        >
          <h3 class="profession-name">{{ profession.name }}</h3>
          <p class="profession-description">{{ profession.description }}</p>
          <div class="profession-bonuses">
            <div v-for="(value, key) in profession.bonuses" :key="key" class="bonus-item">
              <span class="bonus-label">{{ getBonusLabel(key) }}:</span>
              <span class="bonus-value">+{{ value }}{{ getBonusUnit(key) }}</span>
            </div>
          </div>
        </div>
      </div>
      
      <button
        @click="handleSelectProfession"
        :disabled="!selectedProfession || selecting"
        class="btn btn-primary"
      >
        {{ selecting ? '选择中...' : '确认选择' }}
      </button>
      
      <div v-if="error" class="error-message">{{ error }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const selecting = ref(false);
const error = ref('');
const selectedProfession = ref<string | null>(null);

const professions = [
  {
    id: 'warrior',
    name: '战士',
    description: '拥有更高的生命值和防御力，适合正面战斗',
    bonuses: {
      hp: 3,
      attack: 1
    }
  },
  {
    id: 'mage',
    name: '法师',
    description: '拥有更高的探索成功率和线索发现率',
    bonuses: {
      explorationBonus: 5,
      discoveryBonus: 10
    }
  },
  {
    id: 'rogue',
    name: '盗贼',
    description: '拥有更高的移动速度和物品发现率',
    bonuses: {
      speedBonus: 0.8,
      itemBonus: 15
    }
  }
];

const getBonusLabel = (key: string) => {
  const labels: Record<string, string> = {
    hp: '生命值',
    attack: '攻击力',
    explorationBonus: '探索成功率',
    discoveryBonus: '线索发现率',
    speedBonus: '探索速度',
    itemBonus: '物品发现率'
  };
  return labels[key] || key;
};

const getBonusUnit = (key: string) => {
  if (key === 'explorationBonus' || key === 'discoveryBonus' || key === 'itemBonus') {
    return '%';
  }
  if (key === 'speedBonus') {
    return 'x';
  }
  return '';
};

const handleSelectProfession = async () => {
  if (!selectedProfession.value) {
    error.value = '请选择一个职业';
    return;
  }
  
  const userId = localStorage.getItem('userId');
  if (!userId) {
    router.push('/login');
    return;
  }
  
  selecting.value = true;
  error.value = '';
  
  try {
    const result: any = await $fetch('/api/profession/select', {
      method: 'POST',
      body: {
        userId: parseInt(userId),
        professionId: selectedProfession.value
      }
    });
    
    if (result.success) {
      // 跳转到游戏页面
      router.push('/');
    }
  } catch (err: any) {
    error.value = err.data?.message || err.statusMessage || '选择职业失败';
  } finally {
    selecting.value = false;
  }
};

onMounted(() => {
  const userId = localStorage.getItem('userId');
  if (!userId) {
    router.push('/login');
  }
});
</script>

<style scoped>
.profession-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%);
  padding: 20px;
}

.profession-box {
  background: rgba(30, 30, 30, 0.95);
  border: 1px solid rgba(100, 100, 100, 0.3);
  border-radius: 8px;
  padding: 40px;
  width: 100%;
  max-width: 800px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

.profession-title {
  color: #d4af37;
  text-align: center;
  margin-bottom: 10px;
  font-size: 32px;
  font-weight: bold;
}

.profession-subtitle {
  color: #b0b0b0;
  text-align: center;
  margin-bottom: 30px;
  font-size: 16px;
}

.profession-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.profession-card {
  background: rgba(20, 20, 20, 0.8);
  border: 2px solid rgba(100, 100, 100, 0.3);
  border-radius: 8px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s;
}

.profession-card:hover {
  border-color: rgba(212, 175, 55, 0.5);
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.2);
}

.profession-card.selected {
  border-color: #d4af37;
  background: rgba(212, 175, 55, 0.1);
  box-shadow: 0 4px 16px rgba(212, 175, 55, 0.3);
}

.profession-name {
  color: #d4af37;
  font-size: 20px;
  margin-bottom: 10px;
  font-weight: bold;
}

.profession-description {
  color: #b0b0b0;
  font-size: 14px;
  margin-bottom: 15px;
  line-height: 1.5;
}

.profession-bonuses {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bonus-item {
  display: flex;
  justify-content: space-between;
  color: #e0e0e0;
  font-size: 14px;
}

.bonus-label {
  color: #b0b0b0;
}

.bonus-value {
  color: #d4af37;
  font-weight: bold;
}

.btn {
  width: 100%;
  padding: 14px;
  border: none;
  border-radius: 4px;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-primary {
  background: linear-gradient(135deg, #d4af37 0%, #b8941f 100%);
  color: #1a1a1a;
}

.btn-primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #e5c158 0%, #c9a428 100%);
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.4);
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error-message {
  margin-top: 20px;
  padding: 12px;
  background: rgba(200, 50, 50, 0.2);
  border: 1px solid rgba(200, 50, 50, 0.5);
  border-radius: 4px;
  color: #ff6b6b;
  text-align: center;
  font-size: 14px;
}

@media (max-width: 768px) {
  .profession-list {
    grid-template-columns: 1fr;
  }
}
</style>

