# Vibe SCRM 技术栈选型

## 选型原则
1. **成熟稳定**：选择经过生产环境验证的技术
2. **社区活跃**：确保有足够的社区支持和持续更新
3. **开发效率**：提高团队开发效率和维护性
4. **性能可扩展**：支持业务增长和性能扩展
5. **团队熟悉度**：优先考虑团队已有技术栈

## 前端技术栈

### 核心框架
- **选择**：React 18 + TypeScript
- **理由**：
  - React生态成熟，社区活跃，组件化开发模式适合复杂管理后台
  - TypeScript提供类型安全，减少运行时错误，提高代码可维护性
  - React 18并发特性支持更好的用户体验
- **备选方案**：Vue 3 + TypeScript

### 构建工具
- **选择**：Vite 5
- **理由**：
  - 开发环境启动快，热更新迅速
  - 生产构建优化好，支持现代ES模块
  - 配置简单，插件生态丰富
- **备选方案**：Webpack 5

### 状态管理
- **选择**：Redux Toolkit + React Query
- **理由**：
  - Redux Toolkit简化Redux使用，提供最佳实践
  - React Query处理服务器状态，缓存和同步数据
  - 组合使用覆盖客户端和服务器状态管理需求
- **备选方案**：Zustand + SWR

### UI组件库
- **选择**：Ant Design 5.x
- **理由**：
  - 企业级设计语言，适合管理后台
  - 组件丰富，文档完善
  - 中国团队开发，中文支持好
- **备选方案**：Material-UI (MUI)

### 路由管理
- **选择**：React Router 6
- **理由**：
  - React生态标准路由解决方案
  - 支持嵌套路由、懒加载等特性
  - API设计简洁直观

### 样式方案
- **选择**：CSS Modules + Sass
- **理由**：
  - CSS Modules提供局部作用域，避免样式冲突
  - Sass提供变量、混合等高级功能
  - 与Ant Design样式体系兼容

### 开发工具
- **选择**：
  - ESLint：代码规范检查
  - Prettier：代码格式化
  - Husky + lint-staged：Git钩子
  - Jest + React Testing Library：单元测试
  - Cypress：E2E测试

## 后端技术栈

### 核心框架
- **选择**：NestJS + TypeScript
- **理由**：
  - 渐进式Node.js框架，支持TypeScript
  - 模块化架构，依赖注入，适合大型应用
  - 集成Express/Fastify，灵活性高
  - 企业级特性完善（认证、验证、日志等）
- **备选方案**：Express + TypeScript

### API设计
- **选择**：RESTful API + 部分GraphQL
- **理由**：
  - RESTful用于标准CRUD操作，成熟稳定
  - GraphQL用于复杂数据查询，提高前端灵活性
  - 渐进式采用，降低复杂度

### 数据库
- **主数据库**：PostgreSQL 15
  - 功能丰富，支持JSONB、全文搜索等
  - ACID事务保证，可靠性高
  - 扩展性好，支持分区、复制等
- **缓存数据库**：Redis 7
  - 会话存储
  - 缓存热点数据
  - 分布式锁

### ORM/ODM
- **选择**：TypeORM 0.3.x
- **理由**：
  - 支持TypeScript，类型安全
  - 支持Active Record和Data Mapper模式
  - 迁移管理完善
  - 多数据库支持
- **备选方案**：Prisma

### 认证授权
- **选择**：JWT + OAuth 2.0
- **实现**：
  - Passport.js 策略集成
  - JWT无状态认证
  - OAuth 2.0支持第三方登录

### API文档
- **选择**：Swagger/OpenAPI 3.0
- **理由**：
  - 行业标准，工具生态丰富
  - 自动生成API文档
  - 支持代码生成和测试

### 消息队列
- **选择**：RabbitMQ
- **理由**：
  - 成熟稳定，功能丰富
  - 支持多种消息模式
  - 管理界面完善
- **备选方案**：Apache Kafka（大数据量场景）

### 搜索引擎
- **选择**：Elasticsearch 8.x
- **理由**：
  - 全文检索能力强大
  - 实时数据分析
  - 日志聚合和分析

## 基础设施

### 容器化
- **选择**：Docker + Docker Compose
- **理由**：
  - 标准化部署环境
  - 简化依赖管理
  - 开发和生产环境一致性

### 编排工具
- **选择**：Kubernetes
- **理由**：
  - 行业标准容器编排平台
  - 自动扩缩容、服务发现、负载均衡
  - 多云部署支持

### 云平台
- **选择**：阿里云
- **服务**：
  - 云服务器 ECS
  - 云数据库 PostgreSQL
  - 云数据库 Redis
  - 对象存储 OSS
  - 负载均衡 SLB
- **备选方案**：腾讯云、AWS

### CI/CD
- **选择**：GitHub Actions
- **理由**：
  - 与GitHub生态集成好
  - 配置简单，社区Actions丰富
  - 免费额度足够中小项目使用
- **备选方案**：Jenkins

### 监控告警
- **选择**：
  - 应用监控：Prometheus + Grafana
  - 日志聚合：ELK Stack (Elasticsearch, Logstash, Kibana)
  - 错误追踪：Sentry
  - 性能监控：阿里云ARMS

### 域名与证书
- **选择**：
  - 域名注册：阿里云万网
  - SSL证书：Let's Encrypt（免费）或阿里云SSL证书服务

## 开发环境

### 本地开发
- **Node.js**：18.x LTS
- **包管理**：pnpm（推荐）或 npm/yarn
- **数据库**：Docker运行PostgreSQL、Redis
- **IDE**：VS Code（推荐）或 WebStorm

### VS Code扩展推荐
- **必装扩展**：
  - TypeScript扩展
  - ESLint
  - Prettier
  - REST Client（API测试）
  - Docker
  - GitLens

### 代码规范
- **TypeScript配置**：严格模式
- **代码风格**：Airbnb JavaScript风格指南
- **提交规范**：Conventional Commits
- **分支策略**：Git Flow或GitHub Flow

## 部署架构

```
┌─────────────────────────────────────────────────────────────┐
│                   负载均衡 (SLB/Nginx)                       │
├─────────────────────────────────────────────────────────────┤
│  Web服务 (React)   │   API服务 (NestJS)   │   静态资源 (OSS)  │
├─────────────────────────────────────────────────────────────┤
│                 缓存层 (Redis Cluster)                        │
├─────────────────────────────────────────────────────────────┤
│                    数据库 (PostgreSQL)                        │
├─────────────────────────────────────────────────────────────┤
│                    搜索 (Elasticsearch)                       │
├─────────────────────────────────────────────────────────────┤
│                    消息队列 (RabbitMQ)                        │
└─────────────────────────────────────────────────────────────┘
```

## 技术决策记录

### 决策1：使用TypeScript而非JavaScript
- **日期**：2026-03-24
- **状态**：已决定
- **背景**：项目复杂度高，需要类型安全
- **决策**：全栈TypeScript
- **结果**：提高代码质量，减少运行时错误

### 决策2：选择NestJS而非Express
- **日期**：2026-03-24
- **状态**：已决定
- **背景**：需要企业级框架特性
- **决策**：使用NestJS提供结构化架构
- **结果**：更好的可维护性和扩展性

### 决策3：PostgreSQL而非MySQL
- **日期**：2026-03-24
- **状态**：已决定
- **背景**：需要JSON支持和更好的扩展性
- **决策**：使用PostgreSQL
- **结果**：支持半结构化数据，功能更丰富

### 决策4：微服务而非单体架构
- **日期**：2026-03-24
- **状态**：暂定
- **背景**：项目初期，团队规模小
- **决策**：初期采用模块化单体，预留微服务拆分能力
- **结果**：降低初期复杂度，保留扩展性

## 技术债务管理

### 高优先级
1. **数据库索引优化**：上线后根据查询模式优化
2. **API响应缓存**：提高高频接口性能
3. **前端代码分包**：优化首屏加载速度

### 中优先级
1. **GraphQL迁移**：部分复杂查询迁移到GraphQL
2. **微服务拆分**：按业务域拆分服务
3. **国际化支持**：多语言方案实现

### 低优先级
1. **PWA支持**：离线功能
2. **实时协作**：WebSocket集成
3. **移动端应用**：React Native开发

## 学习资源

### 前端
- [React官方文档](https://react.dev/)
- [TypeScript手册](https://www.typescriptlang.org/docs/)
- [Ant Design文档](https://ant.design/docs/react/introduce-cn)

### 后端
- [NestJS文档](https://docs.nestjs.com/)
- [TypeORM文档](https://typeorm.io/)
- [PostgreSQL文档](https://www.postgresql.org/docs/)

### 基础设施
- [Docker文档](https://docs.docker.com/)
- [Kubernetes文档](https://kubernetes.io/docs/)
- [阿里云文档](https://help.aliyun.com/)

---
*文档版本：v1.0*
*创建日期：2026-03-24*
*最后更新：2026-03-24*
*维护者：技术架构团队*