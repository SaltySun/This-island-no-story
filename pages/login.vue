<template>
  <div class="login-container">
    <div class="login-box">
      <h1 class="login-title">登录 / 注册</h1>
      
      <div v-if="!isLogin" class="form-section">
        <h2>注册</h2>
        <div class="form-group">
          <label>用户名</label>
          <input v-model="registerForm.username" type="text" placeholder="3-20个字符" />
        </div>
        <div class="form-group">
          <label>密码</label>
          <input v-model="registerForm.password" type="password" placeholder="至少6个字符" />
        </div>
        <button @click="handleRegister" :disabled="registering" class="btn btn-primary">
          {{ registering ? '注册中...' : '注册' }}
        </button>
        <div class="switch-link">
          <a @click="isLogin = true">已有账号？去登录</a>
        </div>
      </div>
      
      <div v-else class="form-section">
        <h2>登录</h2>
        <div class="form-group">
          <label>用户名</label>
          <input v-model="loginForm.username" type="text" />
        </div>
        <div class="form-group">
          <label>密码</label>
          <input v-model="loginForm.password" type="password" />
        </div>
        <div class="form-group checkbox-group">
          <label class="checkbox-label">
            <input v-model="rememberUsername" type="checkbox" />
            <span>记住用户名</span>
          </label>
        </div>
        <button @click="handleLogin" :disabled="loggingIn" class="btn btn-primary">
          {{ loggingIn ? '登录中...' : '登录' }}
        </button>
        <div class="switch-link">
          <a @click="isLogin = false">没有账号？去注册</a>
        </div>
      </div>
      
      <div v-if="error" class="error-message">{{ error }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const isLogin = ref(true);
const registering = ref(false);
const loggingIn = ref(false);
const error = ref('');

const registerForm = ref({
  username: '',
  password: ''
});

const loginForm = ref({
  username: '',
  password: ''
});

const rememberUsername = ref(false);

const handleRegister = async () => {
  if (!registerForm.value.username || !registerForm.value.password) {
    error.value = '请填写用户名和密码';
    return;
  }
  
  registering.value = true;
  error.value = '';
  
  try {
    const result: any = await $fetch('/api/auth/register', {
      method: 'POST',
      body: registerForm.value
    });
    
    if (result.success) {
      // 注册成功，切换到登录
      loginForm.value.username = registerForm.value.username;
      loginForm.value.password = '';
      isLogin.value = true;
      error.value = '';
    }
  } catch (err: any) {
    error.value = err.data?.message || err.statusMessage || '注册失败';
  } finally {
    registering.value = false;
  }
};

const handleLogin = async () => {
  if (!loginForm.value.username || !loginForm.value.password) {
    error.value = '请填写用户名和密码';
    return;
  }
  
  loggingIn.value = true;
  error.value = '';
  
  try {
    const result: any = await $fetch('/api/auth/login', {
      method: 'POST',
      body: loginForm.value
    });
    
    if (result.success) {
      // 保存用户信息到 localStorage
      localStorage.setItem('userId', result.userId.toString());
      localStorage.setItem('username', result.username);
      
      // 保存或清除记住用户名设置
      if (rememberUsername.value) {
        localStorage.setItem('rememberedUsername', loginForm.value.username);
      } else {
        localStorage.removeItem('rememberedUsername');
      }
      
      // 保存用户设置到服务器（记住用户名）
      try {
        await $fetch('/api/user/settings', {
          method: 'POST',
          body: {
            userId: result.userId,
            settings: {
              rememberUsername: rememberUsername.value,
              lastUsername: rememberUsername.value ? loginForm.value.username : null
            }
          }
        });
      } catch (err) {
        // 设置保存失败不影响登录流程
        console.error('保存用户设置失败:', err);
      }
      
      // 如果没有选择职业，跳转到职业选择页面
      if (!result.hasProfession) {
        router.push('/profession');
      } else {
        // 加载游戏数据并跳转到游戏页面
        router.push('/');
      }
    }
  } catch (err: any) {
    error.value = err.data?.message || err.statusMessage || '登录失败';
  } finally {
    loggingIn.value = false;
  }
};

// 检查是否已登录并加载保存的用户名
onMounted(async () => {
  const userId = localStorage.getItem('userId');
  if (userId) {
    router.push('/');
    return;
  }
  
  // 从 localStorage 加载记住的用户名
  const rememberedUsername = localStorage.getItem('rememberedUsername');
  if (rememberedUsername) {
    loginForm.value.username = rememberedUsername;
    rememberUsername.value = true;
  } else {
    // 尝试从服务器加载用户设置
    // 注意：这里需要用户先登录，所以只在登录后加载
    // 但可以在用户首次打开登录页时检查是否有之前的设置
  }
});
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%);
  padding: 20px;
}

.login-box {
  background: rgba(30, 30, 30, 0.95);
  border: 1px solid rgba(100, 100, 100, 0.3);
  border-radius: 8px;
  padding: 40px;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

.login-title {
  color: #d4af37;
  text-align: center;
  margin-bottom: 30px;
  font-size: 28px;
  font-weight: bold;
}

.form-section h2 {
  color: #e0e0e0;
  margin-bottom: 20px;
  font-size: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  color: #b0b0b0;
  margin-bottom: 8px;
  font-size: 14px;
}

.form-group input {
  width: 100%;
  padding: 12px;
  background: rgba(20, 20, 20, 0.8);
  border: 1px solid rgba(100, 100, 100, 0.3);
  border-radius: 4px;
  color: #e0e0e0;
  font-size: 16px;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #d4af37;
  box-shadow: 0 0 8px rgba(212, 175, 55, 0.3);
}

.btn {
  width: 100%;
  padding: 12px;
  border: none;
  border-radius: 4px;
  font-size: 16px;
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

.switch-link {
  margin-top: 20px;
  text-align: center;
}

.switch-link a {
  color: #d4af37;
  cursor: pointer;
  text-decoration: none;
  font-size: 14px;
}

.switch-link a:hover {
  text-decoration: underline;
}

.checkbox-group {
  margin-bottom: 20px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: #b0b0b0;
  font-size: 14px;
  user-select: none;
}

.checkbox-label input[type="checkbox"] {
  width: auto;
  margin-right: 8px;
  cursor: pointer;
  accent-color: #d4af37;
}

.checkbox-label span {
  flex: 1;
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
</style>

