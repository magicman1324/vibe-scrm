# Vibe SCRM (Social Customer Relationship Management)

## 项目概述

Vibe SCRM 是一个面向中小企业的社交客户关系管理系统，整合了社交媒体客户交互、销售管道管理、订单处理和数据分析等功能。

## 功能特性

### 核心功能
- 📱 **多渠道客户管理**：整合微信、微博、抖音等社交媒体客户
- 📊 **销售管道可视化**：跟踪销售机会从潜在客户到成交的全过程
- 🛒 **订单管理**：订单创建、跟踪、发货、收款一体化
- 🤖 **营销自动化**：自动化工作流和客户旅程设计
- 📈 **数据分析**：实时仪表板和可定制报告
- 👥 **团队协作**：多角色权限管理和团队协作

### 技术特性
- ⚡ **高性能**：微服务架构，支持水平扩展
- 🔒 **安全可靠**：JWT认证、RBAC权限控制、数据加密
- 📱 **响应式设计**：支持桌面和移动端
- 🚀 **现代化技术栈**：React 18 + TypeScript + NestJS
- 🐳 **容器化部署**：Docker + Kubernetes 支持

## 技术栈

### 前端
- **框架**：React 18 + TypeScript
- **状态管理**：Redux Toolkit + React Query
- **UI库**：Ant Design 5.x
- **构建工具**：Vite 5
- **路由**：React Router 6
- **测试**：Jest + React Testing Library

### 后端
- **框架**：NestJS + TypeScript
- **数据库**：PostgreSQL 15 + Redis 7
- **ORM**：TypeORM
- **消息队列**：RabbitMQ
- **搜索**：Elasticsearch
- **认证**：JWT + OAuth 2.0

### 基础设施
- **容器化**：Docker + Docker Compose
- **编排**：Kubernetes
- **监控**：Prometheus + Grafana
- **日志**：ELK Stack
- **CI/CD**：GitHub Actions

## 项目结构

```
vibe-scrm/
├── backend/              # 后端服务
│   ├── src/
│   │   ├── auth/        # 认证模块
│   │   ├── users/       # 用户管理
│   │   ├── customers/   # 客户管理
│   │   ├── opportunities/ # 销售机会
│   │   ├── orders/      # 订单管理
│   │   ├── products/    # 产品管理
│   │   ├── interactions/# 交互记录
│   │   ├── teams/       # 团队管理
│   │   ├── tags/        # 标签管理
│   │   ├── common/      # 公共模块
│   │   ├── config/      # 配置管理
│   │   └── database/    # 数据库模块
│   ├── test/           # 测试代码
│   └── Dockerfile.dev  # 开发环境Docker配置
│
├── frontend/            # 前端应用
│   ├── src/
│   │   ├── components/  # 公共组件
│   │   ├── pages/       # 页面组件
│   │   ├── layouts/     # 布局组件
│   │   ├── hooks/       # 自定义Hooks
│   │   ├── utils/       # 工具函数
│   │   ├── services/    # API服务层
│   │   ├── store/       # 状态管理
│   │   ├── styles/      # 样式文件
│   │   ├── types/       # TypeScript类型定义
│   │   └── assets/      # 静态资源
│   └── Dockerfile.dev  # 开发环境Docker配置
│
├── database/           # 数据库脚本
├── migrations/         # 数据库迁移
├── docs/              # 项目文档
├── docker-compose.yml # Docker编排配置
├── package.json       # 根package.json
└── README.md          # 项目说明
```

## 快速开始

### 环境要求
- Node.js 18+
- Docker 20+
- PostgreSQL 15+
- Redis 7+

### 使用Docker快速启动

```bash
# 克隆项目
git clone https://github.com/your-org/vibe-scrm.git
cd vibe-scrm

# 复制环境变量文件
cp .env.example .env

# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 访问地址
- 前端应用：http://localhost:3000
- 后端API：http://localhost:3001
- API文档：http://localhost:3001/api/docs
- RabbitMQ管理：http://localhost:15672 (guest/guest)
- Kibana：http://localhost:5601
- Grafana：http://localhost:3002 (admin/admin)

### 手动启动开发环境

```bash
# 1. 启动基础设施
docker-compose up -d postgres redis rabbitmq elasticsearch

# 2. 安装依赖
npm install

# 3. 启动后端
cd backend && npm install && npm run start:dev

# 4. 启动前端 (新终端)
cd frontend && npm install && npm run dev
```

## 开发指南

### 数据库迁移

```bash
# 生成迁移文件
cd backend
npm run migration:generate -- -n CreateUserTable

# 运行迁移
npm run migration:run

# 回滚迁移
npm run migration:revert

# 查看迁移状态
npm run migration:show

# 数据种子
npm run seed:run
```

### API开发

```bash
# 生成新的资源模块
cd backend
nest generate module users
nest generate controller users
nest generate service users

# 生成实体
nest generate class users/entities/user.entity

# 生成DTO
nest generate class users/dto/create-user.dto
nest generate class users/dto/update-user.dto
```

### 测试

```bash
# 运行单元测试
npm run test

# 运行E2E测试
npm run test:e2e

# 生成测试覆盖率报告
npm run test:cov

# 监听模式运行测试
npm run test:watch
```

## 部署

### 生产环境部署

```bash
# 构建生产镜像
docker build -t vibe-scrm-backend:latest -f backend/Dockerfile.prod ./backend
docker build -t vibe-scrm-frontend:latest -f frontend/Dockerfile.prod ./frontend

# 使用生产配置启动
docker-compose -f docker-compose.prod.yml up -d
```

### Kubernetes部署

```bash
# 应用Kubernetes配置
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmaps/
kubectl apply -f k8s/secrets/
kubectl apply -f k8s/deployments/
kubectl apply -f k8s/services/
kubectl apply -f k8s/ingress/
```

## API文档

启动服务后访问：http://localhost:3001/api/docs

主要API端点：
- `GET /api/v1/health` - 健康检查
- `POST /api/v1/auth/login` - 用户登录
- `GET /api/v1/users` - 用户列表
- `GET /api/v1/customers` - 客户列表
- `GET /api/v1/opportunities` - 销售机会列表
- `GET /api/v1/orders` - 订单列表

## 环境变量配置

复制 `.env.example` 到 `.env` 并修改配置：

```bash
# 应用配置
NODE_ENV=development
PORT=3001
CORS_ORIGIN=http://localhost:3000

# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=vibe_scrm

# JWT配置
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379

# 更多配置参考 .env.example 文件
```

## 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 开启 Pull Request

### 开发规范

- 使用 TypeScript 严格模式
- 遵循 ESLint 和 Prettier 代码规范
- 编写单元测试，覆盖率不低于 80%
- 提交信息遵循 Conventional Commits 规范
- 更新相关文档

## 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 联系方式

- 项目主页：https://github.com/your-org/vibe-scrm
- 问题反馈：https://github.com/your-org/vibe-scrm/issues
- 文档：https://docs.vibescm.com

## 致谢

感谢以下开源项目：
- [NestJS](https://nestjs.com/) - 渐进式 Node.js 框架
- [React](https://reactjs.org/) - 用户界面库
- [Ant Design](https://ant.design/) - 企业级 UI 设计语言
- [TypeORM](https://typeorm.io/) - TypeScript ORM
- [PostgreSQL](https://www.postgresql.org/) - 开源关系数据库

---
*项目版本：1.0.0*
*最后更新：2026-03-24*