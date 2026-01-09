# 部署指南

本指南将帮助你在服务器上部署这个 Nuxt 3 游戏项目。

## 环境要求

- **Node.js**: >= 18.0.0
- **npm** 或 **yarn** 或 **pnpm**
- **操作系统**: Linux / macOS / Windows Server
- **内存**: 至少 512MB（推荐 1GB+）
- **磁盘空间**: 至少 500MB

## 安装 Node.js 和 npm

如果服务器上没有 Node.js 和 npm，需要先安装：

### Windows Server 2008

**注意**：Windows Server 2008 是较老的系统，建议使用 Node.js 16.x 或 18.x LTS 版本。

#### 方法一：下载安装程序（推荐）

1. **下载 Node.js**
   - 访问：https://nodejs.org/dist/v18.20.4/
   - 下载：`node-v18.20.4-x64.msi`（64位）或 `node-v18.20.4-x86.msi`（32位）
   - 或者使用 LTS 版本：https://nodejs.org/dist/lts/

2. **安装 Node.js**
   - 双击下载的 `.msi` 文件
   - 按照安装向导完成安装
   - 确保勾选 "Add to PATH" 选项

3. **验证安装**
   ```cmd
   node --version
   npm --version
   ```

#### 方法二：使用 Chocolatey（如果已安装）

```cmd
choco install nodejs-lts
```

#### 方法三：使用 NVM for Windows

1. **下载 NVM for Windows**
   - 访问：https://github.com/coreybutler/nvm-windows/releases
   - 下载：`nvm-setup.exe`

2. **安装 NVM**
   - 运行安装程序
   - 完成后重新打开命令提示符

3. **安装 Node.js**
   ```cmd
   nvm install 18.20.4
   nvm use 18.20.4
   ```

### Ubuntu/Debian 系统

```bash
# 方法一：使用 NodeSource 官方仓库（推荐）
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证安装
node --version
npm --version
```

### CentOS/RHEL 系统

```bash
# 方法一：使用 NodeSource 官方仓库（推荐）
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo yum install -y nodejs

# 验证安装
node --version
npm --version
```

### 使用 NVM（Node Version Manager）- 推荐

NVM 可以方便地管理多个 Node.js 版本：

```bash
# 安装 NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# 重新加载 shell 配置
source ~/.bashrc
# 或
source ~/.zshrc

# 安装 Node.js LTS 版本
nvm install --lts
nvm use --lts

# 验证安装
node --version
npm --version
```

### 使用包管理器（简单但版本可能较旧）

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install nodejs npm

# CentOS/RHEL
sudo yum install nodejs npm
```

**注意**：包管理器安装的版本可能较旧，建议使用 NodeSource 或 NVM。

## 快速部署步骤

### 1. 上传项目文件

将项目文件上传到服务器，可以使用以下方式：

```bash
# 使用 git（推荐）
git clone <your-repo-url>
cd This-island-no-story

# 或使用 scp
scp -r ./This-island-no-story user@server:/path/to/destination
```

### 2. 安装依赖

```bash
# 进入项目目录
cd This-island-no-story

# 安装依赖
npm install

# 或使用 yarn
yarn install

# 或使用 pnpm
pnpm install
```

### 3. 构建项目

```bash
# 构建生产版本
npm run build
```

构建完成后，会生成 `.output` 目录，包含所有生产文件。

### 4. 运行项目

#### 方式一：使用 Node.js 直接运行（开发/测试）

```bash
# 预览构建结果
npm run preview

# 或直接运行
node .output/server/index.mjs
```

默认会在 `http://localhost:3000` 运行。

#### 方式二：使用 PM2（推荐生产环境）

```bash
# 安装 PM2（全局）
npm install -g pm2

# 启动应用
pm2 start .output/server/index.mjs --name "island-game"

# 查看状态
pm2 status

# 查看日志
pm2 logs island-game

# 设置开机自启
pm2 startup
pm2 save
```

#### 方式三：使用 systemd（Linux）

创建服务文件 `/etc/systemd/system/island-game.service`：

```ini
[Unit]
Description=Island Game Nuxt Application
After=network.target

[Service]
Type=simple
User=your-user
WorkingDirectory=/path/to/This-island-no-story
ExecStart=/usr/bin/node .output/server/index.mjs
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

然后启动服务：

```bash
sudo systemctl daemon-reload
sudo systemctl enable island-game
sudo systemctl start island-game
sudo systemctl status island-game
```

## 配置说明

### 数据库配置

数据库文件会自动创建在 `data/explore.db`，确保：

1. **目录权限**：确保应用有读写 `data/` 目录的权限
   ```bash
   chmod 755 data/
   ```

2. **数据库备份**：定期备份数据库文件
   ```bash
   cp data/explore.db data/explore.db.backup
   ```

### 环境变量（可选）

如果需要自定义配置，可以创建 `.env` 文件：

```bash
# 端口（默认 3000）
PORT=3000
HOST=0.0.0.0

# Node 环境
NODE_ENV=production
```

### 端口配置

默认端口是 3000，可以通过环境变量修改：

```bash
# 设置端口
export PORT=8080
npm run preview
```

或在 PM2 中：

```bash
pm2 start .output/server/index.mjs --name "island-game" --update-env -- PORT=8080
```

## 使用 Nginx 反向代理（推荐）

### 1. 安装 Nginx

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install nginx

# CentOS/RHEL
sudo yum install nginx
```

### 2. 配置 Nginx

创建配置文件 `/etc/nginx/sites-available/island-game`：

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 替换为你的域名或 IP

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 3. 启用配置

```bash
# 创建符号链接
sudo ln -s /etc/nginx/sites-available/island-game /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重启 Nginx
sudo systemctl restart nginx
```

### 4. 配置 HTTPS（可选，推荐）

使用 Let's Encrypt 免费 SSL 证书：

```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com

# 自动续期（已自动配置）
```

## 防火墙配置

如果使用防火墙，需要开放端口：

```bash
# Ubuntu/Debian (UFW)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 3000/tcp  # 如果直接访问 Node.js

# CentOS/RHEL (firewalld)
sudo firewall-cmd --permanent --add-port=80/tcp
sudo firewall-cmd --permanent --add-port=443/tcp
sudo firewall-cmd --reload
```

## 监控和维护

### 查看日志

```bash
# PM2 日志
pm2 logs island-game

# systemd 日志
sudo journalctl -u island-game -f

# Nginx 日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### 重启应用

```bash
# PM2
pm2 restart island-game

# systemd
sudo systemctl restart island-game
```

### 更新应用

```bash
# 1. 拉取最新代码
git pull

# 2. 安装新依赖（如果有）
npm install

# 3. 重新构建
npm run build

# 4. 重启应用
pm2 restart island-game
# 或
sudo systemctl restart island-game
```

## 常见问题

### 1. 数据库权限错误

```bash
# 确保 data 目录存在且有写权限
mkdir -p data
chmod 755 data
```

### 2. 端口被占用

```bash
# 查看端口占用
lsof -i :3000
# 或
netstat -tulpn | grep 3000

# 修改端口或停止占用进程
```

### 3. 内存不足

如果服务器内存较小，可以：

```bash
# 限制 Node.js 内存使用
node --max-old-space-size=512 .output/server/index.mjs

# 或在 PM2 中
pm2 start .output/server/index.mjs --name "island-game" --max-memory-restart 500M
```

### 6. better-sqlite3 编译错误（Windows）

如果 `better-sqlite3` 安装失败，需要安装编译工具：

```bash
# Ubuntu/Debian
sudo apt install build-essential python3

# CentOS/RHEL
sudo yum groupinstall "Development Tools"
sudo yum install python3
```

## 性能优化建议

1. **启用 Gzip 压缩**（在 Nginx 配置中）
2. **使用 CDN** 加速静态资源
3. **定期备份数据库**
4. **监控服务器资源使用情况**
5. **使用 Redis** 缓存（如果扩展）

## 安全建议

1. **使用 HTTPS**：配置 SSL 证书
2. **定期更新依赖**：`npm audit` 和 `npm update`
3. **限制访问**：使用防火墙规则
4. **定期备份**：数据库和代码
5. **监控日志**：及时发现异常

## 联系支持

如果遇到问题，请检查：
- 项目日志
- 服务器日志
- 网络连接
- 文件权限

祝部署顺利！🎮

