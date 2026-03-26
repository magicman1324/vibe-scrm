# Vibe SCRM API 规范文档

## 概述
本文档描述了 Vibe SCRM 系统的 RESTful API 接口规范。所有 API 都需要使用 JWT 认证，并遵循标准的 HTTP 状态码和错误处理机制。

## 基础信息
- **基础URL**: `/api/v1`
- **认证**: Bearer Token (JWT)
- **内容类型**: `application/json`
- **响应格式**: 统一响应格式，包含 `data`、`meta`、`links` 字段

## 统一响应格式
```typescript
{
  "data": any | any[],           // 主要数据
  "meta": {                     // 分页/元数据
    "page": number,
    "limit": number,
    "total": number,
    "totalPages": number
  },
  "links": {                    // 分页链接
    "first": string,
    "last": string,
    "prev": string | null,
    "next": string | null
  }
}
```

## 错误响应格式
```typescript
{
  "statusCode": number,
  "message": string,
  "error": string,
  "timestamp": string,
  "path": string
}
```

## 分页参数
所有列表接口支持以下分页参数：
- `page`: 页码（默认：1）
- `limit`: 每页数量（默认：20，最大：100）
- `search`: 搜索关键词
- `sortBy`: 排序字段
- `sortOrder`: 排序方式（ASC/DESC）

## API 端点概览

### 认证模块 (Auth)
| 方法 | 端点 | 描述 | 权限 |
|------|------|------|------|
| POST | `/auth/login` | 用户登录 | 公开 |
| POST | `/auth/register` | 用户注册 | 公开 |
| POST | `/auth/refresh` | 刷新令牌 | 需要刷新令牌 |
| POST | `/auth/logout` | 用户登出 | 需要认证 |
| GET | `/auth/profile` | 获取当前用户信息 | 需要认证 |

### 用户管理 (Users)
| 方法 | 端点 | 描述 | 权限 |
|------|------|------|------|
| GET | `/users` | 获取用户列表 | admin, manager |
| POST | `/users` | 创建用户 | admin |
| GET | `/users/:id` | 获取用户详情 | admin, manager, 本人 |
| PATCH | `/users/:id` | 更新用户信息 | admin, manager, 本人 |
| DELETE | `/users/:id` | 删除用户 | admin |
| POST | `/users/:id/role` | 更改用户角色 | admin |
| POST | `/users/:id/status` | 更改用户状态 | admin |
| GET | `/users/stats/count` | 用户统计 | admin |
| GET | `/users/:userId/customers` | 获取负责人的客户 | admin, sales, manager |

### 客户管理 (Customers)
| 方法 | 端点 | 描述 | 权限 |
|------|------|------|------|
| GET | `/customers` | 获取客户列表 | admin, sales, manager, cs |
| POST | `/customers` | 创建客户 | admin, sales, manager |
| GET | `/customers/:id` | 获取客户详情 | admin, sales, manager, cs |
| PATCH | `/customers/:id` | 更新客户信息 | admin, sales, manager |
| DELETE | `/customers/:id` | 删除客户 | admin, manager |
| POST | `/customers/:id/status` | 更改客户状态 | admin, sales, manager |
| POST | `/customers/:id/owner` | 更改客户负责人 | admin, manager |
| POST | `/customers/:id/tags` | 添加客户标签 | admin, sales, manager |
| DELETE | `/customers/:id/tags/:tag` | 移除客户标签 | admin, sales, manager |
| GET | `/customers/stats/count` | 客户统计 | admin, manager |
| GET | `/customers/stats/growth` | 客户增长趋势 | admin, manager |
| GET | `/customers/users/:userId/customers` | 获取指定负责人的客户 | admin, sales, manager, cs |

### 销售机会 (Opportunities)
| 方法 | 端点 | 描述 | 权限 |
|------|------|------|------|
| GET | `/opportunities` | 获取销售机会列表 | admin, sales, manager |
| POST | `/opportunities` | 创建销售机会 | admin, sales, manager |
| GET | `/opportunities/:id` | 获取销售机会详情 | admin, sales, manager |
| PATCH | `/opportunities/:id` | 更新销售机会 | admin, sales, manager |
| DELETE | `/opportunities/:id` | 删除销售机会 | admin, manager |
| POST | `/opportunities/:id/stage` | 更改销售阶段 | admin, sales, manager |
| POST | `/opportunities/:id/status` | 更改销售状态 | admin, sales, manager |
| POST | `/opportunities/:id/assign` | 分配销售机会 | admin, manager |
| POST | `/opportunities/:id/amount` | 更新销售金额 | admin, sales, manager |
| POST | `/opportunities/:id/probability` | 更新成功率 | admin, sales, manager |
| GET | `/opportunities/stats/count` | 销售机会统计 | admin, manager |
| GET | `/opportunities/stats/pipeline` | 销售管道分析 | admin, manager |
| GET | `/opportunities/stats/upcoming` | 即将关闭的机会 | admin, sales, manager |
| GET | `/opportunities/customers/:customerId/opportunities` | 获取客户的机会 | admin, sales, manager |
| GET | `/opportunities/users/:userId/opportunities` | 获取负责人的机会 | admin, sales, manager |

### 订单管理 (Orders)
| 方法 | 端点 | 描述 | 权限 |
|------|------|------|------|
| GET | `/orders` | 获取订单列表 | admin, sales, manager, cs |
| POST | `/orders` | 创建订单 | admin, sales, manager |
| GET | `/orders/:id` | 获取订单详情 | admin, sales, manager, cs |
| PATCH | `/orders/:id` | 更新订单 | admin, sales, manager |
| DELETE | `/orders/:id` | 删除订单 | admin, manager |
| POST | `/orders/:id/status` | 更改订单状态 | admin, sales, manager |
| POST | `/orders/:id/payment` | 更改支付状态 | admin, sales, manager |
| POST | `/orders/:id/items` | 添加订单项 | admin, sales, manager |
| PATCH | `/orders/:id/items/:itemId` | 更新订单项 | admin, sales, manager |
| DELETE | `/orders/:id/items/:itemId` | 删除订单项 | admin, sales, manager |
| GET | `/orders/stats/count` | 订单统计 | admin, manager |
| GET | `/orders/stats/revenue` | 收入统计 | admin, manager |
| GET | `/orders/customers/:customerId/orders` | 获取客户的订单 | admin, sales, manager, cs |

### 产品管理 (Products)
| 方法 | 端点 | 描述 | 权限 |
|------|------|------|------|
| GET | `/products` | 获取产品列表 | admin, sales, manager, cs |
| POST | `/products` | 创建产品 | admin, manager |
| GET | `/products/:id` | 获取产品详情 | admin, sales, manager, cs |
| PATCH | `/products/:id` | 更新产品信息 | admin, manager |
| DELETE | `/products/:id` | 删除产品 | admin, manager |
| POST | `/products/:id/stock` | 更新库存 | admin, manager |
| GET | `/products/stats/count` | 产品统计 | admin, manager |
| GET | `/products/search` | 搜索产品 | admin, sales, manager, cs |

### 交互记录 (Interactions)
| 方法 | 端点 | 描述 | 权限 |
|------|------|------|------|
| GET | `/interactions` | 获取交互记录列表 | admin, sales, manager, cs |
| POST | `/interactions` | 创建交互记录 | admin, sales, manager, cs |
| GET | `/interactions/:id` | 获取交互记录详情 | admin, sales, manager, cs |
| PATCH | `/interactions/:id` | 更新交互记录 | admin, sales, manager |
| DELETE | `/interactions/:id` | 删除交互记录 | admin, manager |
| GET | `/interactions/customers/:customerId/interactions` | 获取客户的交互记录 | admin, sales, manager, cs |
| GET | `/interactions/stats/sentiment` | 情感分析统计 | admin, manager |

### 团队管理 (Teams)
| 方法 | 端点 | 描述 | 权限 |
|------|------|------|------|
| GET | `/teams` | 获取团队列表 | admin, manager |
| POST | `/teams` | 创建团队 | admin, manager |
| GET | `/teams/:id` | 获取团队详情 | admin, manager |
| PATCH | `/teams/:id` | 更新团队信息 | admin, manager |
| DELETE | `/teams/:id` | 删除团队 | admin |
| POST | `/teams/:id/members` | 添加团队成员 | admin, manager |
| DELETE | `/teams/:id/members/:userId` | 移除团队成员 | admin, manager |
| POST | `/teams/:id/members/:userId/role` | 更改成员角色 | admin, manager |
| GET | `/teams/:id/performance` | 团队绩效 | admin, manager |

### 标签管理 (Tags)
| 方法 | 端点 | 描述 | 权限 |
|------|------|------|------|
| GET | `/tags` | 获取标签列表 | admin, sales, manager, cs |
| POST | `/tags` | 创建标签 | admin, manager |
| GET | `/tags/:id` | 获取标签详情 | admin, sales, manager, cs |
| PATCH | `/tags/:id` | 更新标签信息 | admin, manager |
| DELETE | `/tags/:id` | 删除标签 | admin, manager |
| POST | `/tags/:id/customers/:customerId` | 为客户打标签 | admin, sales, manager |
| DELETE | `/tags/:id/customers/:customerId` | 移除客户标签 | admin, sales, manager |

## 数据结构

### 用户 (User)
```typescript
{
  "id": "uuid",
  "username": "string",
  "email": "string",
  "fullName": "string",
  "phone": "string | null",
  "avatarUrl": "string | null",
  "role": "admin | sales | marketing | customer_service | manager",
  "status": "active | inactive | suspended",
  "lastLoginAt": "ISO日期字符串 | null",
  "createdAt": "ISO日期字符串",
  "updatedAt": "ISO日期字符串"
}
```

### 客户 (Customer)
```typescript
{
  "id": "uuid",
  "userId": "uuid",
  "name": "string",
  "company": "string | null",
  "phone": "string | null",
  "email": "string | null",
  "wechatId": "string | null",
  "weiboId": "string | null",
  "douyinId": "string | null",
  "industry": "string | null",
  "source": "wechat | weibo | douyin | referral | website | other",
  "status": "lead | prospect | customer | inactive | lost",
  "tags": "string[]",
  "notes": "string | null",
  "createdAt": "ISO日期字符串",
  "updatedAt": "ISO日期字符串",
  "user": "User",
  "opportunities": "Opportunity[]",
  "interactions": "Interaction[]",
  "orders": "Order[]"
}
```

### 销售机会 (Opportunity)
```typescript
{
  "id": "uuid",
  "customerId": "uuid",
  "title": "string",
  "description": "string | null",
  "stage": "lead | qualification | proposal | negotiation | closed_won | closed_lost",
  "amount": "number | null",
  "probability": "number | null",
  "expectedCloseDate": "ISO日期字符串 | null",
  "actualCloseDate": "ISO日期字符串 | null",
  "assignedTo": "uuid | null",
  "status": "active | won | lost | abandoned",
  "createdAt": "ISO日期字符串",
  "updatedAt": "ISO日期字符串",
  "customer": "Customer",
  "assignedUser": "User | null",
  "order": "Order | null"
}
```

### 订单 (Order)
```typescript
{
  "id": "uuid",
  "opportunityId": "uuid | null",
  "customerId": "uuid",
  "orderNumber": "string",
  "totalAmount": "number",
  "taxAmount": "number",
  "discountAmount": "number",
  "finalAmount": "number",
  "currency": "string",
  "status": "draft | pending | processing | shipped | delivered | completed | cancelled | refunded",
  "paymentStatus": "unpaid | partial | paid | refunded",
  "shippingAddress": "string | null",
  "billingAddress": "string | null",
  "notes": "string | null",
  "createdAt": "ISO日期字符串",
  "updatedAt": "ISO日期字符串",
  "customer": "Customer",
  "opportunity": "Opportunity | null",
  "items": "OrderItem[]"
}
```

### 订单项 (OrderItem)
```typescript
{
  "id": "uuid",
  "orderId": "uuid",
  "productId": "uuid | null",
  "productName": "string",
  "productSku": "string | null",
  "quantity": "number",
  "unitPrice": "number",
  "subtotal": "number",
  "notes": "string | null"
}
```

### 产品 (Product)
```typescript
{
  "id": "uuid",
  "sku": "string",
  "name": "string",
  "description": "string | null",
  "category": "string | null",
  "unitPrice": "number",
  "costPrice": "number | null",
  "stockQuantity": "number",
  "status": "active | inactive | discontinued",
  "imageUrl": "string | null",
  "createdAt": "ISO日期字符串",
  "updatedAt": "ISO日期字符串"
}
```

### 交互记录 (Interaction)
```typescript
{
  "id": "uuid",
  "customerId": "uuid",
  "userId": "uuid | null",
  "type": "message | comment | mention | call | meeting | email | social_media",
  "channel": "wechat | weibo | douyin | phone | email | in_person | other",
  "direction": "inbound | outbound",
  "content": "string",
  "sentiment": "positive | neutral | negative | null",
  "metadata": "object | null",
  "createdAt": "ISO日期字符串",
  "customer": "Customer",
  "user": "User | null"
}
```

### 团队 (Team)
```typescript
{
  "id": "uuid",
  "name": "string",
  "description": "string | null",
  "managerId": "uuid | null",
  "status": "active | inactive",
  "createdAt": "ISO日期字符串",
  "updatedAt": "ISO日期字符串",
  "manager": "User | null",
  "members": "TeamMember[]"
}
```

### 团队成员 (TeamMember)
```typescript
{
  "teamId": "uuid",
  "userId": "uuid",
  "role": "member | leader | manager",
  "joinedAt": "ISO日期字符串",
  "team": "Team",
  "user": "User"
}
```

### 标签 (Tag)
```typescript
{
  "id": "uuid",
  "name": "string",
  "color": "string | null",
  "category": "string | null",
  "createdAt": "ISO日期字符串"
}
```

## 权限说明
- **admin**: 系统管理员，拥有所有权限
- **manager**: 部门经理，可以管理团队和下属数据
- **sales**: 销售人员，可以管理客户、销售机会和订单
- **marketing**: 市场营销人员，可以查看客户数据和创建营销活动
- **customer_service**: 客服人员，可以查看客户数据和创建交互记录

## 认证流程
1. 使用 `/auth/login` 获取访问令牌和刷新令牌
2. 在请求头中添加 `Authorization: Bearer <access_token>`
3. 访问令牌过期后，使用 `/auth/refresh` 刷新令牌
4. 登出时调用 `/auth/logout` 使令牌失效

## 示例请求

### 用户登录
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "username": "john.doe",
  "password": "Password123!"
}
```

### 创建客户
```http
POST /api/v1/customers
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "张三",
  "company": "ABC科技有限公司",
  "phone": "+8613800138000",
  "email": "zhangsan@example.com",
  "source": "wechat",
  "tags": ["VIP", "潜在客户"]
}
```

### 创建销售机会
```http
POST /api/v1/opportunities
Authorization: Bearer <token>
Content-Type: application/json

{
  "customerId": "123e4567-e89b-12d3-a456-426614174000",
  "title": "年度软件服务合同",
  "description": "客户需要一套完整的CRM解决方案",
  "stage": "qualification",
  "amount": 50000,
  "probability": 70,
  "expectedCloseDate": "2024-06-01"
}
```

### 创建订单
```http
POST /api/v1/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "customerId": "123e4567-e89b-12d3-a456-426614174000",
  "orderNumber": "ORD-20240324-001",
  "currency": "CNY",
  "shippingAddress": "北京市朝阳区某某街道",
  "billingAddress": "北京市朝阳区某某街道",
  "items": [
    {
      "productName": "CRM软件企业版",
      "productSku": "CRM-ENT-001",
      "quantity": 2,
      "unitPrice": 500.0
    }
  ]
}
```

## 状态码说明
- `200`: 请求成功
- `201`: 创建成功
- `204`: 删除成功，无返回内容
- `400`: 请求参数错误
- `401`: 未授权，需要认证
- `403`: 禁止访问，权限不足
- `404`: 资源不存在
- `409`: 资源冲突（如唯一约束冲突）
- `422`: 验证失败
- `500`: 服务器内部错误

## 更新日志
- **v1.0 (2026-03-24)**: 初始版本，包含核心模块API规范

---
*文档版本：v1.0*
*创建日期：2026-03-24*
*最后更新：2026-03-24*
*维护者：开发团队*