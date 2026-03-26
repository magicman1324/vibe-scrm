# Vibe SCRM 生产环境部署指南

## 概述

本文档提供Vibe SCRM系统的生产环境部署详细步骤，包括环境配置、部署流程、验证测试和监控设置。

## 部署架构

### 系统组件
1. **前端应用** - React + TypeScript
2. **后端API** - NestJS + TypeScript
3. **数据库** - PostgreSQL
4. **缓存** - Redis
5. **消息队列** - RabbitMQ
6. **搜索引擎** - Elasticsearch
7. **反向代理** - Nginx
8. **监控** - Prometheus + Grafana

### 网络架构
```
用户请求 → Nginx (HTTPS/80) → 前端静态文件
                     ↓
                  后端API (负载均衡)
                     ↓
    PostgreSQL    Redis    RabbitMQ    Elasticsearch
```

## 环境准备

### 1. 服务器要求
- **操作系统**: Ubuntu 20.04/22.04 LTS 或 CentOS 8+
- **CPU**: 4核以上
- **内存**: 8GB以上
- **存储**: 100GB以上 SSD
- **网络**: 公网IP，配置域名解析

### 2. 软件依赖
```bash
# 安装Docker和Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# 安装Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 3. 域名和SSL证书
- 准备域名: `vibescm.com`, `www.vibescm.com`, `api.vibescm.com`
- 申请SSL证书 (推荐使用Let's Encrypt)

## 环境配置

### 1. 配置文件
复制并编辑生产环境配置文件:
```bash
cp .env.production .env
```

编辑 `.env` 文件，更新以下配置:

#### 必要配置
```bash
# 应用配置
NODE_ENV=production
FRONTEND_URL=https://vibescm.com
BACKEND_URL=https://api.vibescm.com
CORS_ORIGIN=https://vibescm.com,https://www.vibescm.com,https://api.vibescm.com

# 数据库配置 (根据实际环境)
DB_HOST=postgres-production.xxx.rds.amazonaws.com
DB_USERNAME=your_username
DB_PASSWORD=your_secure_password
DB_DATABASE=vibe_scrm_production

# 安全配置 (必须修改)
JWT_SECRET=your-production-jwt-secret-key-change-this
JWT_REFRESH_SECRET=your-production-refresh-token-secret-change-this
```

#### 可选配置
根据实际服务提供商配置:
- Redis配置
- RabbitMQ配置
- Elasticsearch配置
- SMTP邮件服务
- AWS S3存储
- 第三方API密钥

### 2. 数据库准备
#### 云数据库 (推荐)
- 创建PostgreSQL实例 (建议版本 12+)
- 启用SSL连接
- 设置备份策略 (每日自动备份)
- 配置监控告警

#### 自建数据库
```bash
# 创建数据库和用户
sudo -u postgres psql
CREATE DATABASE vibe_scrm_production;
CREATE USER vibe_scrm_user WITH ENCRYPTED PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE vibe_scrm_production TO vibe_scrm_user;
\q
```

### 3. SSL证书配置
```bash
# 创建SSL证书目录
mkdir -p ssl

# 放置证书文件
# ssl/vibescm.com.crt  - 证书文件
# ssl/vibescm.com.key  - 私钥文件
# ssl/dhparam.pem      - DH参数文件 (可选)
```

## 部署流程

### 方法一：使用部署脚本 (推荐)

#### 1. 首次部署
```bash
# 1. 克隆代码
git clone https://github.com/your-org/vibe-scrm.git
cd vibe-scrm

# 2. 配置环境变量
cp .env.production .env
# 编辑 .env 文件，填入实际配置

# 3. 运行部署脚本
chmod +x scripts/deploy-production.sh
./scripts/deploy-production.sh production v1.0.0
```

#### 2. 更新部署
```bash
# 拉取最新代码
git pull origin main

# 重新部署
./scripts/deploy-production.sh production v1.1.0
```

### 方法二：手动部署

#### 1. 构建应用
```bash
# 构建前端
cd frontend
npm ci --only=production
npm run build
cd ..

# 构建后端
cd backend
npm ci --only=production
npm run build
cd ..
```

#### 2. 启动服务
```bash
# 使用Docker Compose
docker-compose -f docker-compose.yml up -d --build

# 或者使用生产环境变量
export $(cat .env | grep -v '^#' | xargs)
docker-compose -f docker-compose.yml up -d
```

#### 3. 数据库迁移
```bash
cd backend
export $(cat ../.env | grep -v '^#' | xargs)
npm run migration:run
cd ..
```

## 验证测试

### 1. 健康检查
```bash
# 检查服务状态
curl https://api.vibescm.com/api/v1/health

# 预期响应:
# {
#   "status": "ok",
#   "timestamp": "2026-03-25T10:00:00.000Z",
#   "uptime": 3600,
#   "services": {
#     "database": { "status": "connected", "latency": 15 },
#     "memory": { "used": 125.75, "total": 512, "percentage": 24.5 }
#   }
# }
```

### 2. CORS测试
```bash
# 运行CORS测试脚本
node scripts/test-cors.js --environment production --url https://api.vibescm.com
```

### 3. 冒烟测试
```bash
# 运行完整的冒烟测试
node scripts/smoke-test.js --environment production --url https://api.vibescm.com
```

### 4. 创建第一笔订单
```bash
# 创建象征性的"无冕之王"订单
node scripts/create-first-order.js --url https://api.vibescm.com --username admin --password your_admin_password
```

## 监控配置

### 1. 日志监控
```bash
# 查看实时日志
docker-compose logs -f backend

# 查看特定服务的日志
docker-compose logs --tail=100 backend
```

### 2. 性能监控
访问监控面板:
- **Prometheus**: http://your-server:9090
- **Grafana**: http://your-server:3002 (admin/admin)

### 3. 健康检查自动化
设置定期健康检查:
```bash
# 使用cron定时检查
*/5 * * * * curl -s -o /dev/null -w "%{http_code}" https://api.vibescm.com/api/v1/health | grep -q "200" || echo "Health check failed" | mail -s "Vibe SCRM Alert" admin@example.com
```

## 运维管理

### 1. 日常维护
```bash
# 查看容器状态
docker-compose ps

# 重启服务
docker-compose restart backend

# 更新服务
docker-compose pull && docker-compose up -d

# 清理无用镜像
docker image prune -af
```

### 2. 备份与恢复
#### 数据库备份
```bash
# 备份数据库
docker-compose exec postgres pg_dump -U postgres vibe_scrm_production > backup_$(date +%Y%m%d).sql

# 恢复数据库
cat backup_20240325.sql | docker-compose exec -T postgres psql -U postgres vibe_scrm_production
```

#### 文件备份
```bash
# 备份上传文件
tar -czf uploads_backup_$(date +%Y%m%d).tar.gz uploads/

# 备份配置文件
tar -czf config_backup_$(date +%Y%m%d).tar.gz .env docker-compose.yml
```

### 3. 故障排查
#### 常见问题

| 问题 | 检查步骤 | 解决方案 |
|------|----------|----------|
| 服务无法启动 | `docker-compose logs backend` | 检查环境变量配置 |
| 数据库连接失败 | `curl https://api.vibescm.com/api/v1/health` | 检查DB配置和网络 |
| CORS错误 | 浏览器开发者工具查看Network | 检查CORS_ORIGIN配置 |
| 内存泄漏 | `docker stats` | 重启容器，检查代码 |

#### 日志分析
```bash
# 查看错误日志
docker-compose logs backend | grep -i error

# 查看最近100行日志
docker-compose logs --tail=100 backend

# 实时监控日志
docker-compose logs -f backend
```

## 安全配置

### 1. 防火墙设置
```bash
# 仅开放必要端口
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw allow 22/tcp    # SSH
sudo ufw enable
```

### 2. Docker安全
```bash
# 使用非root用户运行容器
echo "user: \"1000:1000\"" >> docker-compose.yml

# 定期更新镜像
docker-compose pull
```

### 3. 应用安全
- 定期更新依赖: `npm audit fix`
- 使用环境变量存储敏感信息
- 启用HTTPS和HSTS
- 配置适当的CORS策略

## 扩展部署

### 1. 高可用部署
```yaml
# docker-compose.high-availability.yml
version: '3.8'
services:
  backend:
    deploy:
      mode: replicated
      replicas: 3
      restart_policy:
        condition: any
        delay: 5s
        max_attempts: 3
```

### 2. 负载均衡
使用Nginx或HAProxy进行负载均衡:
```nginx
upstream backend_servers {
    server backend1:3001;
    server backend2:3001;
    server backend3:3001;
}
```

### 3. 数据库集群
考虑使用云数据库服务或PostgreSQL集群方案。

## 附录

### A. 部署检查清单
- [ ] 环境配置文件 (.env) 已正确配置
- [ ] 数据库连接测试通过
- [ ] SSL证书已安装
- [ ] 防火墙规则已配置
- [ ] 监控系统已启动
- [ ] 备份策略已设置
- [ ] 冒烟测试通过
- [ ] 第一笔订单创建成功

### B. 紧急联系人
- 运维团队: ops@vibescm.com
- 开发团队: dev@vibescm.com
- 紧急电话: +86-138-0013-8000

### C. 相关文档
- [API文档](https://api.vibescm.com/api/docs)
- [技术架构](docs/TECH_STACK.md)
- [数据库设计](docs/DATA_MODEL.md)

---

**文档版本**: 1.0.0
**最后更新**: 2026-03-25
**部署状态**: ✅ 生产就绪