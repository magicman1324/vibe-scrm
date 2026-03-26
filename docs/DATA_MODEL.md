# Vibe SCRM 数据模型设计

## 设计原则
1. **规范化设计**：遵循数据库第三范式，减少数据冗余
2. **扩展性**：支持未来功能扩展，预留字段和扩展表
3. **性能**：合理索引设计，支持大数据量查询
4. **安全性**：敏感数据加密存储，访问权限控制

## 核心实体关系图

```
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│    用户         │      │    客户         │      │   销售机会      │
├─────────────────┤      ├─────────────────┤      ├─────────────────┤
│ id              │◄────┤ user_id         │      │ customer_id     │
│ username        │      │ id              │      │ id              │
│ email           │      │ name            │      │ title           │
│ password_hash   │      │ phone           │      │ stage           │
│ role            │      │ email           │      │ amount          │
│ status          │      │ company         │      │ probability     │
└─────────────────┘      │ source          │      │ expected_close  │
        │                │ social_accounts │      │ assigned_to     │
        │                └─────────────────┘      └─────────────────┘
        │                         │                        │
        │                         │                        │
        ▼                         ▼                        ▼
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│   团队          │      │   交互记录      │      │    订单         │
├─────────────────┤      ├─────────────────┤      ├─────────────────┤
│ id              │      │ id              │      │ id              │
│ name            │      │ customer_id     │      │ opportunity_id  │
│ manager_id      │      │ user_id         │      │ customer_id     │
│ description     │      │ type            │      │ order_number    │
└─────────────────┘      │ channel         │      │ total_amount    │
        │                │ content         │      │ status          │
        │                │ timestamp       │      │ created_at      │
        │                └─────────────────┘      └─────────────────┘
        │                                                │
        │                                                │
        ▼                                                ▼
┌─────────────────┐                            ┌─────────────────┐
│ 团队-用户关系   │                            │   订单项        │
├─────────────────┤                            ├─────────────────┤
│ team_id         │                            │ id              │
│ user_id         │                            │ order_id        │
│ role            │                            │ product_id      │
└─────────────────┘                            │ quantity        │
                                               │ unit_price      │
                                               └─────────────────┘
```

## 详细表结构设计

### 1. 用户表 (users)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | UUID | PRIMARY KEY | 用户ID |
| username | VARCHAR(50) | UNIQUE, NOT NULL | 用户名 |
| email | VARCHAR(100) | UNIQUE, NOT NULL | 邮箱 |
| password_hash | VARCHAR(255) | NOT NULL | 密码哈希 |
| full_name | VARCHAR(100) | NULL | 全名 |
| phone | VARCHAR(20) | NULL | 电话 |
| avatar_url | VARCHAR(500) | NULL | 头像URL |
| role | ENUM('admin','sales','marketing','customer_service','manager') | NOT NULL | 角色 |
| status | ENUM('active','inactive','suspended') | DEFAULT 'active' | 状态 |
| last_login_at | TIMESTAMP | NULL | 最后登录时间 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

### 2. 客户表 (customers)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | UUID | PRIMARY KEY | 客户ID |
| user_id | UUID | FOREIGN KEY REFERENCES users(id) | 所属用户(负责人) |
| name | VARCHAR(100) | NOT NULL | 客户姓名 |
| company | VARCHAR(200) | NULL | 公司名称 |
| phone | VARCHAR(20) | NULL | 电话 |
| email | VARCHAR(100) | NULL | 邮箱 |
| wechat_id | VARCHAR(100) | NULL | 微信ID |
| weibo_id | VARCHAR(100) | NULL | 微博ID |
| douyin_id | VARCHAR(100) | NULL | 抖音ID |
| industry | VARCHAR(100) | NULL | 行业 |
| source | ENUM('wechat','weibo','douyin','referral','website','other') | DEFAULT 'other' | 来源 |
| status | ENUM('lead','prospect','customer','inactive','lost') | DEFAULT 'lead' | 状态 |
| tags | JSON | NULL | 标签数组 |
| notes | TEXT | NULL | 备注 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

### 3. 销售机会表 (opportunities)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | UUID | PRIMARY KEY | 机会ID |
| customer_id | UUID | FOREIGN KEY REFERENCES customers(id) NOT NULL | 客户ID |
| title | VARCHAR(200) | NOT NULL | 机会标题 |
| description | TEXT | NULL | 描述 |
| stage | ENUM('lead','qualification','proposal','negotiation','closed_won','closed_lost') | DEFAULT 'lead' | 阶段 |
| amount | DECIMAL(15,2) | NULL | 预期金额 |
| probability | INTEGER | CHECK (0 <= probability <= 100) | 成功概率(%) |
| expected_close_date | DATE | NULL | 预计成交日期 |
| actual_close_date | DATE | NULL | 实际成交日期 |
| assigned_to | UUID | FOREIGN KEY REFERENCES users(id) | 负责人 |
| status | ENUM('active','won','lost','abandoned') | DEFAULT 'active' | 状态 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

### 4. 订单表 (orders)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | UUID | PRIMARY KEY | 订单ID |
| opportunity_id | UUID | FOREIGN KEY REFERENCES opportunities(id) NULL | 关联机会 |
| customer_id | UUID | FOREIGN KEY REFERENCES customers(id) NOT NULL | 客户ID |
| order_number | VARCHAR(50) | UNIQUE, NOT NULL | 订单号 |
| total_amount | DECIMAL(15,2) | NOT NULL | 订单总额 |
| tax_amount | DECIMAL(15,2) | DEFAULT 0 | 税额 |
| discount_amount | DECIMAL(15,2) | DEFAULT 0 | 折扣金额 |
| final_amount | DECIMAL(15,2) | NOT NULL | 最终金额 |
| currency | VARCHAR(3) | DEFAULT 'CNY' | 货币 |
| status | ENUM('draft','pending','processing','shipped','delivered','completed','cancelled','refunded') | DEFAULT 'draft' | 状态 |
| payment_status | ENUM('unpaid','partial','paid','refunded') | DEFAULT 'unpaid' | 支付状态 |
| shipping_address | TEXT | NULL | 配送地址 |
| billing_address | TEXT | NULL | 账单地址 |
| notes | TEXT | NULL | 备注 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

### 5. 订单项表 (order_items)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | UUID | PRIMARY KEY | 订单项ID |
| order_id | UUID | FOREIGN KEY REFERENCES orders(id) NOT NULL | 订单ID |
| product_id | UUID | FOREIGN KEY REFERENCES products(id) NOT NULL | 产品ID |
| product_name | VARCHAR(200) | NOT NULL | 产品名称(快照) |
| product_sku | VARCHAR(100) | NULL | 产品SKU(快照) |
| quantity | INTEGER | NOT NULL | 数量 |
| unit_price | DECIMAL(15,2) | NOT NULL | 单价 |
| subtotal | DECIMAL(15,2) | NOT NULL | 小计 |
| notes | TEXT | NULL | 备注 |

### 6. 产品表 (products)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | UUID | PRIMARY KEY | 产品ID |
| sku | VARCHAR(100) | UNIQUE, NOT NULL | SKU编码 |
| name | VARCHAR(200) | NOT NULL | 产品名称 |
| description | TEXT | NULL | 描述 |
| category | VARCHAR(100) | NULL | 分类 |
| unit_price | DECIMAL(15,2) | NOT NULL | 单价 |
| cost_price | DECIMAL(15,2) | NULL | 成本价 |
| stock_quantity | INTEGER | DEFAULT 0 | 库存数量 |
| status | ENUM('active','inactive','discontinued') | DEFAULT 'active' | 状态 |
| image_url | VARCHAR(500) | NULL | 图片URL |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

### 7. 交互记录表 (interactions)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | UUID | PRIMARY KEY | 交互ID |
| customer_id | UUID | FOREIGN KEY REFERENCES customers(id) NOT NULL | 客户ID |
| user_id | UUID | FOREIGN KEY REFERENCES users(id) NULL | 用户ID |
| type | ENUM('message','comment','mention','call','meeting','email','social_media') | NOT NULL | 交互类型 |
| channel | ENUM('wechat','weibo','douyin','phone','email','in_person','other') | NOT NULL | 渠道 |
| direction | ENUM('inbound','outbound') | DEFAULT 'inbound' | 方向 |
| content | TEXT | NOT NULL | 内容 |
| sentiment | ENUM('positive','neutral','negative') | NULL | 情感分析 |
| metadata | JSON | NULL | 元数据 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 创建时间 |

### 8. 团队表 (teams)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | UUID | PRIMARY KEY | 团队ID |
| name | VARCHAR(100) | NOT NULL | 团队名称 |
| description | TEXT | NULL | 描述 |
| manager_id | UUID | FOREIGN KEY REFERENCES users(id) | 经理ID |
| status | ENUM('active','inactive') | DEFAULT 'active' | 状态 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

### 9. 团队-用户关系表 (team_members)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| team_id | UUID | FOREIGN KEY REFERENCES teams(id) NOT NULL | 团队ID |
| user_id | UUID | FOREIGN KEY REFERENCES users(id) NOT NULL | 用户ID |
| role | ENUM('member','leader','manager') | DEFAULT 'member' | 角色 |
| joined_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 加入时间 |
| PRIMARY KEY (team_id, user_id) | | | 复合主键 |

### 10. 标签表 (tags)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | UUID | PRIMARY KEY | 标签ID |
| name | VARCHAR(50) | UNIQUE, NOT NULL | 标签名称 |
| color | VARCHAR(7) | NULL | 颜色代码 |
| category | VARCHAR(50) | NULL | 分类 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 创建时间 |

### 11. 客户-标签关系表 (customer_tags)
| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| customer_id | UUID | FOREIGN KEY REFERENCES customers(id) NOT NULL | 客户ID |
| tag_id | UUID | FOREIGN KEY REFERENCES tags(id) NOT NULL | 标签ID |
| assigned_by | UUID | FOREIGN KEY REFERENCES users(id) | 分配人 |
| assigned_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 分配时间 |
| PRIMARY KEY (customer_id, tag_id) | | | 复合主键 |

## 索引设计

### 用户表索引
- `idx_users_email` ON users(email)
- `idx_users_username` ON users(username)
- `idx_users_role_status` ON users(role, status)

### 客户表索引
- `idx_customers_user_id` ON customers(user_id)
- `idx_customers_status` ON customers(status)
- `idx_customers_created_at` ON customers(created_at)
- `idx_customers_source` ON customers(source)

### 销售机会索引
- `idx_opportunities_customer_id` ON opportunities(customer_id)
- `idx_opportunities_stage_status` ON opportunities(stage, status)
- `idx_opportunities_assigned_to` ON opportunities(assigned_to)
- `idx_opportunities_expected_close_date` ON opportunities(expected_close_date)

### 订单表索引
- `idx_orders_customer_id` ON orders(customer_id)
- `idx_orders_order_number` ON orders(order_number)
- `idx_orders_status` ON orders(status)
- `idx_orders_created_at` ON orders(created_at)

### 交互记录索引
- `idx_interactions_customer_id` ON interactions(customer_id)
- `idx_interactions_user_id` ON interactions(user_id)
- `idx_interactions_created_at` ON interactions(created_at)
- `idx_interactions_type_channel` ON interactions(type, channel)

## 数据完整性约束

### 外键约束
所有外键关系都使用`ON DELETE RESTRICT`和`ON UPDATE CASCADE`策略，确保数据完整性。

### 检查约束
- `opportunities.probability`：0到100之间的整数
- `order_items.quantity`：大于0的整数
- `products.stock_quantity`：大于等于0的整数

### 唯一约束
- `users.username`：用户名唯一
- `users.email`：邮箱唯一
- `customers.email`：客户邮箱可以为空，不为空时需唯一
- `orders.order_number`：订单号唯一
- `products.sku`：产品SKU唯一
- `tags.name`：标签名称唯一

## 数据保留策略
- 活跃数据：永久保留
- 删除记录：软删除，使用`deleted_at`字段标记
- 审计日志：保留至少7年
- 备份策略：每日全量备份，每小时增量备份

## 扩展性考虑
1. **分表策略**：交互记录表按月份分表
2. **读写分离**：主数据库写，从数据库读
3. **缓存策略**：Redis缓存热点数据
4. **ES集成**：交互记录全文检索使用Elasticsearch

---
*设计版本：v1.0*
*创建日期：2026-03-24*
*最后更新：2026-03-24*
*维护者：数据架构团队*