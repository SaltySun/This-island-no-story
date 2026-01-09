export default defineEventHandler(async (event) => {
  // 退出登录主要是前端清除 localStorage
  // 这里可以做一些服务器端的清理工作（如果需要）
  
  return {
    success: true,
    message: '退出登录成功'
  };
});

    