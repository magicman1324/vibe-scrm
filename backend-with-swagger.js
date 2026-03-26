#!/usr/bin/env node

/**
 * Vibe SCRM 专业API服务器 with Swagger UI
 * 完整的模拟API服务，支持交互式文档和测试
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const querystring = require('querystring');

const PORT = 3001;
const FRONTEND_PORT = 3008;

// 完整的OpenAPI/Swagger规范
const swaggerSpec = {
  openapi: "3.0.0",
  info: {
    title: "Vibe SCRM API",
    description: "Vibe Social Customer Relationship Management System API Documentation",
    version: "1.0.0",
    contact: {
      name: "Vibe Team",
      email: "dev@vibescm.com"
    }
  },
  servers: [
    {
      url: `http://localhost:${PORT}`,
      description: "本地开发服务器"
    }
  ],
  tags: [
    { name: "Health", description: "健康检查和系统状态" },
    { name: "Authentication", description: "用户认证和授权" },
    { name: "Users", description: "用户管理" },
    { name: "Customers", description: "客户管理" },
    { name: "Orders", description: "订单管理" },
    { name: "Products", description: "产品管理" },
    { name: "Dashboard", description: "仪表板数据" }
  ],
  paths: {
    "/api/v1/health": {
      get: {
        tags: ["Health"],
        summary: "健康检查",
        description: "检查API服务状态和依赖服务",
        responses: {
          "200": {
            description: "服务健康",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string", example: "ok" },
                    timestamp: { type: "string", format: "date-time" },
                    version: { type: "string", example: "1.0.0" },
                    services: {
                      type: "object",
                      properties: {
                        database: {
                          type: "object",
                          properties: {
                            status: { type: "string", example: "connected" },
                            latency: { type: "number", example: 25 }
                          }
                        },
                        redis: {
                          type: "object",
                          properties: {
                            status: { type: "string", example: "connected" },
                            latency: { type: "number", example: 5 }
                          }
                        }
                      }
                    }
                  }
                },
                example: {
                  status: "ok",
                  timestamp: "2026-03-25T14:30:00Z",
                  version: "1.0.0",
                  services: {
                    database: { status: "connected", latency: 25 },
                    redis: { status: "connected", latency: 5 }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/v1/": {
      get: {
        tags: ["Health"],
        summary: "获取应用信息",
        description: "返回应用程序基本信息",
        responses: {
          "200": {
            description: "应用信息",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: { type: "string", example: "Vibe SCRM API" },
                    version: { type: "string", example: "1.0.0" },
                    environment: { type: "string", example: "development" },
                    message: { type: "string", example: "欢迎使用Vibe SCRM系统" }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/v1/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "用户登录",
        description: "使用用户名和密码进行用户认证",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["username", "password"],
                properties: {
                  username: { type: "string", example: "admin" },
                  password: { type: "string", example: "admin123" }
                }
              },
              example: {
                username: "admin",
                password: "admin123"
              }
            }
          }
        },
        responses: {
          "200": {
            description: "登录成功",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    token: { type: "string", example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
                    user: {
                      type: "object",
                      properties: {
                        id: { type: "integer", example: 1 },
                        username: { type: "string", example: "admin" },
                        email: { type: "string", example: "admin@vibescm.com" },
                        role: { type: "string", example: "admin" }
                      }
                    }
                  }
                }
              }
            }
          },
          "401": {
            description: "认证失败",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: false },
                    message: { type: "string", example: "用户名或密码错误" }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/v1/users": {
      get: {
        tags: ["Users"],
        summary: "获取用户列表",
        description: "返回系统中的所有用户",
        parameters: [
          {
            name: "page",
            in: "query",
            description: "页码",
            required: false,
            schema: { type: "integer", default: 1 }
          },
          {
            name: "limit",
            in: "query",
            description: "每页数量",
            required: false,
            schema: { type: "integer", default: 10 }
          }
        ],
        responses: {
          "200": {
            description: "用户列表",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "integer" },
                          username: { type: "string" },
                          email: { type: "string" },
                          role: { type: "string" },
                          name: { type: "string" }
                        }
                      }
                    },
                    total: { type: "integer" },
                    page: { type: "integer" },
                    limit: { type: "integer" }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/v1/customers": {
      get: {
        tags: ["Customers"],
        summary: "获取客户列表",
        description: "返回客户列表，支持搜索和分页",
        parameters: [
          {
            name: "search",
            in: "query",
            description: "搜索关键词（客户名称或邮箱）",
            required: false,
            schema: { type: "string" }
          },
          {
            name: "status",
            in: "query",
            description: "客户状态筛选",
            required: false,
            schema: {
              type: "string",
              enum: ["active", "pending", "qualified", "new"]
            }
          },
          {
            name: "page",
            in: "query",
            description: "页码",
            required: false,
            schema: { type: "integer", default: 1 }
          },
          {
            name: "limit",
            in: "query",
            description: "每页数量",
            required: false,
            schema: { type: "integer", default: 10 }
          }
        ],
        responses: {
          "200": {
            description: "客户列表",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "integer" },
                          name: { type: "string" },
                          email: { type: "string" },
                          phone: { type: "string" },
                          status: { type: "string" },
                          source: { type: "string" },
                          value: { type: "number" }
                        }
                      }
                    },
                    total: { type: "integer" },
                    page: { type: "integer" },
                    limit: { type: "integer" }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/v1/orders": {
      get: {
        tags: ["Orders"],
        summary: "获取订单列表",
        description: "返回所有订单信息，包含销售统计",
        parameters: [
          {
            name: "status",
            in: "query",
            description: "订单状态筛选",
            required: false,
            schema: {
              type: "string",
              enum: ["pending", "processing", "shipped", "paid", "cancelled"]
            }
          },
          {
            name: "startDate",
            in: "query",
            description: "开始日期 (YYYY-MM-DD)",
            required: false,
            schema: { type: "string" }
          },
          {
            name: "endDate",
            in: "query",
            description: "结束日期 (YYYY-MM-DD)",
            required: false,
            schema: { type: "string" }
          }
        ],
        responses: {
          "200": {
            description: "订单列表",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "integer" },
                          orderNo: { type: "string" },
                          customer: { type: "string" },
                          amount: { type: "number" },
                          status: { type: "string" },
                          date: { type: "string", format: "date" }
                        }
                      }
                    },
                    total: { type: "integer" },
                    summary: {
                      type: "object",
                      properties: {
                        totalRevenue: { type: "number" },
                        averageOrder: { type: "number" },
                        orderCount: { type: "integer" }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/v1/products": {
      get: {
        tags: ["Products"],
        summary: "获取产品列表",
        description: "返回所有产品信息",
        responses: {
          "200": {
            description: "产品列表",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "integer" },
                          name: { type: "string" },
                          price: { type: "number" },
                          description: { type: "string" },
                          category: { type: "string" }
                        }
                      }
                    },
                    total: { type: "integer" }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/v1/dashboard": {
      get: {
        tags: ["Dashboard"],
        summary: "获取仪表板数据",
        description: "返回仪表板需要的关键统计数据",
        responses: {
          "200": {
            description: "仪表板数据",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    summary: {
                      type: "object",
                      properties: {
                        totalCustomers: { type: "integer" },
                        totalOrders: { type: "integer" },
                        totalRevenue: { type: "number" },
                        activeUsers: { type: "integer" }
                      }
                    },
                    performance: {
                      type: "object",
                      properties: {
                        sales: {
                          type: "array",
                          items: { type: "number" }
                        },
                        customers: {
                          type: "array",
                          items: { type: "number" }
                        }
                      }
                    },
                    recentActivities: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "integer" },
                          action: { type: "string" },
                          user: { type: "string" },
                          time: { type: "string" }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      }
    }
  }
};

// Swagger UI HTML页面
const swaggerUIHTML = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>Vibe SCRM API Documentation</title>
  <link rel="stylesheet" type="text/css" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui.css">
  <link rel="icon" type="image/png" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/favicon-32x32.png">
  <style>
    html {
      box-sizing: border-box;
      overflow: -moz-scrollbars-vertical;
      overflow-y: scroll;
    }
    *,
    *:before,
    *:after {
      box-sizing: inherit;
    }
    body {
      margin: 0;
      background: #fafafa;
    }
    .swagger-ui .topbar {
      background-color: #1677ff;
      padding: 10px 0;
    }
    .swagger-ui .topbar-wrapper img {
      content: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path fill="white" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>');
      height: 40px;
    }
    .swagger-ui .topbar-wrapper a {
      color: white;
      font-size: 1.2em;
      font-weight: bold;
      text-decoration: none;
      display: flex;
      align-items: center;
    }
    .title {
      font-size: 1.2em;
      color: white;
      padding-left: 10px;
    }
    .info-section {
      padding: 20px;
      background: white;
      margin: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .quick-links {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 15px;
    }
    .quick-link {
      display: inline-block;
      padding: 8px 16px;
      background: #f0f0f0;
      border-radius: 4px;
      text-decoration: none;
      color: #333;
      border: 1px solid #ddd;
      font-size: 14px;
    }
    .quick-link:hover {
      background: #e0e0e0;
      border-color: #ccc;
    }
    #swagger-ui {
      padding: 20px;
    }
  </style>
</head>
<body>
  <div id="info-section" class="info-section">
    <h2>快速开始</h2>
    <p>欢迎使用 Vibe SCRM API 文档。这是一个交互式文档，您可以直接在页面中测试API接口。</p>

    <div class="quick-links">
      <a href="#/Health/get_api_v1_health" class="quick-link">健康检查</a>
      <a href="#/Authentication/post_api_v1_auth_login" class="quick-link">用户登录</a>
      <a href="#/Customers/get_api_v1_customers" class="quick-link">客户列表</a>
      <a href="#/Orders/get_api_v1_orders" class="quick-link">订单列表</a>
      <a href="#/Products/get_api_v1_products" class="quick-link">产品列表</a>
      <a href="#/Dashboard/get_api_v1_dashboard" class="quick-link">仪表板数据</a>
    </div>

    <h3>测试账户</h3>
    <pre style="background: #f5f5f5; padding: 10px; border-radius: 4px;">
{
  "username": "admin",
  "password": "admin123"
}</pre>

    <h3>其他链接</h3>
    <ul>
      <li><a href="http://localhost:${FRONTEND_PORT}" target="_blank">前端应用</a></li>
      <li><a href="http://localhost:${PORT}/api/v1/health" target="_blank">健康检查接口</a></li>
      <li><a href="http://localhost:${PORT}/api/v1/" target="_blank">应用信息接口</a></li>
    </ul>
  </div>

  <div id="swagger-ui"></div>

  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui-standalone-preset.js"></script>
  <script>
    window.onload = function() {
      const ui = SwaggerUIBundle({
        spec: ${JSON.stringify(swaggerSpec)},
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset
        ],
        plugins: [
          SwaggerUIBundle.plugins.DownloadUrl
        ],
        layout: "StandaloneLayout",
        docExpansion: 'list',
        filter: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
        displayRequestDuration: true,
        displayOperationId: false,
        tryItOutEnabled: true,
        requestSnippetsEnabled: true,
        defaultModelsExpandDepth: 1,
        defaultModelExpandDepth: 1,
        validatorUrl: null
      });

      window.ui = ui;

      // 添加自定义CSS调整
      setTimeout(() => {
        const topbar = document.querySelector('.topbar');
        if (topbar) {
          topbar.innerHTML = \`
            <div class="topbar-wrapper">
              <a href="#">
                <img alt="Swagger UI" height="40" />
                <span class="title">Vibe SCRM API 文档</span>
              </a>
            </div>
          \`;
        }
      }, 100);
    };
  </script>
</body>
</html>`;

// 模拟数据
const mockData = {
  users: [
    { id: 1, username: 'admin', email: 'admin@vibescm.com', role: 'admin', name: '管理员' },
    { id: 2, username: 'user1', email: 'user1@vibescm.com', role: 'user', name: '销售代表1' },
    { id: 3, username: 'user2', email: 'user2@vibescm.com', role: 'user', name: '销售代表2' }
  ],
  customers: [
    { id: 1, name: '阿里巴巴集团', status: 'active', email: 'contact@alibaba.com', phone: '13800138001', source: '推荐', value: 500000, createdAt: '2026-02-15' },
    { id: 2, name: '腾讯科技', status: 'qualified', email: 'biz@tencent.com', phone: '13800138002', source: '展会', value: 300000, createdAt: '2026-02-20' },
    { id: 3, name: '百度公司', status: 'contacted', email: 'sales@baidu.com', phone: '13800138003', source: '线上', value: 200000, createdAt: '2026-03-01' },
    { id: 4, name: '字节跳动', status: 'new', email: 'contact@bytedance.com', phone: '13800138004', source: '社交媒体', value: 400000, createdAt: '2026-03-10' },
    { id: 5, name: '京东集团', status: 'active', email: 'business@jd.com', phone: '13800138005', source: '合作伙伴', value: 350000, createdAt: '2026-03-05' }
  ],
  orders: [
    { id: 1, orderNo: 'ORD-2026-001', customer: '阿里巴巴集团', customerId: 1, amount: 150000, status: 'paid', date: '2026-03-20', items: [{ productId: 2, productName: '专业版SCRM', quantity: 1, price: 150000 }] },
    { id: 2, orderNo: 'ORD-2026-002', customer: '腾讯科技', customerId: 2, amount: 80000, status: 'shipped', date: '2026-03-18', items: [{ productId: 1, productName: '基础版SCRM', quantity: 2, price: 40000 }] },
    { id: 3, orderNo: 'ORD-2026-003', customer: '百度公司', customerId: 3, amount: 45000, status: 'processing', date: '2026-03-15', items: [{ productId: 1, productName: '基础版SCRM', quantity: 1, price: 45000 }] },
    { id: 4, orderNo: 'ORD-2026-004', customer: '字节跳动', customerId: 4, amount: 200000, status: 'pending', date: '2026-03-10', items: [{ productId: 3, productName: '企业版SCRM', quantity: 1, price: 200000 }] }
  ],
  products: [
    { id: 1, name: '基础版SCRM', price: 45000, description: '适合小型团队的基础功能', category: '软件', features: ['客户管理', '销售管道', '基础报表'], active: true },
    { id: 2, name: '专业版SCRM', price: 150000, description: '适合中型企业的完整解决方案', category: '软件', features: ['客户管理', '销售管道', '高级报表', '营销自动化', 'API集成'], active: true },
    { id: 3, name: '企业版SCRM', price: 500000, description: '适合大型企业的定制化解决方案', category: '软件', features: ['客户管理', '销售管道', '定制报表', '全渠道整合', '专属客服', '高级分析'], active: true }
  ]
};

// 主服务器
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;

  console.log(`${new Date().toISOString().substring(11, 19)} ${req.method} ${req.url}`);

  // 设置CORS头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  // 处理OPTIONS请求
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Swagger UI页面
  if (pathname === '/' || pathname === '/swagger' || pathname === '/api/docs') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(swaggerUIHTML);
    return;
  }

  // OpenAPI规范JSON
  if (pathname === '/openapi.json' || pathname === '/swagger.json') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-cache'
    });
    res.end(JSON.stringify(swaggerSpec, null, 2));
    return;
  }

  // API端点处理
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  try {
    // 健康检查
    if (pathname === '/api/v1/health') {
      res.writeHead(200);
      res.end(JSON.stringify({
        status: "ok",
        timestamp: new Date().toISOString(),
        version: "1.0.0",
        services: {
          database: { status: "connected", latency: Math.floor(Math.random() * 30) + 10 },
          redis: { status: "connected", latency: Math.floor(Math.random() * 10) + 1 },
          elasticsearch: { status: "connected", latency: Math.floor(Math.random() * 50) + 20 }
        }
      }, null, 2));
      return;
    }

    // 应用信息
    if (pathname === '/api/v1/') {
      res.writeHead(200);
      res.end(JSON.stringify({
        name: "Vibe SCRM API",
        version: "1.0.0",
        environment: "development",
        uptime: Math.floor(process.uptime()),
        documentation: "/swagger",
        message: "欢迎使用Vibe SCRM系统"
      }, null, 2));
      return;
    }

    // 用户登录
    if (pathname === '/api/v1/auth/login' && req.method === 'POST') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        try {
          const credentials = JSON.parse(body);

          if (credentials.username === 'admin' && credentials.password === 'admin123') {
            res.writeHead(200);
            res.end(JSON.stringify({
              success: true,
              token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOiJhZG1pbiIsImVtYWlsIjoiYWRtaW5AdmliZXNjbS5jb20iLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NDI5MjgxNzUsImV4cCI6MTc0MzUzMjk3NX0.mock-jwt-token-for-testing",
              user: mockData.users[0]
            }, null, 2));
          } else {
            res.writeHead(401);
            res.end(JSON.stringify({
              success: false,
              message: "用户名或密码错误",
              code: "AUTH_FAILED"
            }, null, 2));
          }
        } catch (error) {
          res.writeHead(400);
          res.end(JSON.stringify({
            success: false,
            message: "请求格式错误",
            error: error.message
          }, null, 2));
        }
      });
      return;
    }

    // 用户列表
    if (pathname === '/api/v1/users' && req.method === 'GET') {
      const page = parseInt(query.page) || 1;
      const limit = parseInt(query.limit) || 10;

      res.writeHead(200);
      res.end(JSON.stringify({
        data: mockData.users,
        total: mockData.users.length,
        page: page,
        limit: limit,
        totalPages: Math.ceil(mockData.users.length / limit)
      }, null, 2));
      return;
    }

    // 客户列表
    if (pathname === '/api/v1/customers' && req.method === 'GET') {
      let filtered = [...mockData.customers];

      // 搜索过滤
      if (query.search) {
        const searchTerm = query.search.toLowerCase();
        filtered = filtered.filter(c =>
          c.name.toLowerCase().includes(searchTerm) ||
          c.email.toLowerCase().includes(searchTerm) ||
          c.phone.includes(searchTerm)
        );
      }

      // 状态过滤
      if (query.status) {
        filtered = filtered.filter(c => c.status === query.status);
      }

      const page = parseInt(query.page) || 1;
      const limit = parseInt(query.limit) || 10;
      const startIdx = (page - 1) * limit;
      const endIdx = startIdx + limit;
      const paginated = filtered.slice(startIdx, endIdx);

      res.writeHead(200);
      res.end(JSON.stringify({
        data: paginated,
        total: filtered.length,
        page: page,
        limit: limit,
        totalPages: Math.ceil(filtered.length / limit)
      }, null, 2));
      return;
    }

    // 订单列表
    if (pathname === '/api/v1/orders' && req.method === 'GET') {
      let filtered = [...mockData.orders];

      // 状态过滤
      if (query.status) {
        filtered = filtered.filter(o => o.status === query.status);
      }

      // 日期过滤
      if (query.startDate) {
        filtered = filtered.filter(o => o.date >= query.startDate);
      }
      if (query.endDate) {
        filtered = filtered.filter(o => o.date <= query.endDate);
      }

      const totalRevenue = filtered.reduce((sum, order) => sum + order.amount, 0);
      const averageOrder = filtered.length > 0 ? totalRevenue / filtered.length : 0;

      res.writeHead(200);
      res.end(JSON.stringify({
        data: filtered,
        total: filtered.length,
        summary: {
          totalRevenue: totalRevenue,
          averageOrder: Math.round(averageOrder * 100) / 100,
          orderCount: filtered.length
        }
      }, null, 2));
      return;
    }

    // 产品列表
    if (pathname === '/api/v1/products' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify({
        data: mockData.products,
        total: mockData.products.length
      }, null, 2));
      return;
    }

    // 仪表板数据
    if (pathname === '/api/v1/dashboard' && req.method === 'GET') {
      // 模拟性能数据
      const salesData = [120, 150, 180, 210, 240, 270, 300];
      const customerData = [50, 55, 60, 65, 70, 75, 80];

      res.writeHead(200);
      res.end(JSON.stringify({
        summary: {
          totalCustomers: mockData.customers.length,
          totalOrders: mockData.orders.length,
          totalRevenue: mockData.orders.reduce((sum, order) => sum + order.amount, 0),
          activeUsers: 12,
          conversionRate: 28.5,
          customerGrowth: 15.2
        },
        performance: {
          sales: salesData,
          customers: customerData,
          revenue: salesData.map(v => v * 1000)
        },
        recentActivities: [
          { id: 1, action: '新客户注册', user: '张三', time: '2小时前', customer: '测试公司A' },
          { id: 2, action: '订单完成', user: '李四', time: '4小时前', order: 'ORD-2026-002', amount: 80000 },
          { id: 3, action: '产品更新', user: '王五', time: '1天前', product: '专业版SCRM' },
          { id: 4, action: '客户跟进', user: '赵六', time: '1天前', customer: '阿里巴巴集团' },
          { id: 5, action: '销售机会创建', user: '钱七', time: '2天前', opportunity: '百度公司提案' }
        ],
        topCustomers: mockData.customers.slice(0, 5).map(c => ({
          name: c.name,
          value: c.value,
          status: c.status
        }))
      }, null, 2));
      return;
    }

    // 未找到的API
    res.writeHead(404);
    res.end(JSON.stringify({
      error: "API端点不存在",
      path: pathname,
      method: req.method,
      timestamp: new Date().toISOString()
    }, null, 2));

  } catch (error) {
    console.error('API处理错误:', error);
    res.writeHead(500);
    res.end(JSON.stringify({
      error: "服务器内部错误",
      message: error.message,
      timestamp: new Date().toISOString()
    }, null, 2));
  }
});

// 启动服务器
server.listen(PORT, '127.0.0.1', () => {
  console.log(`
╔═══════════════════════════════════════════════╗
║        🚀 Vibe SCRM API 服务器已启动!         ║
╠═══════════════════════════════════════════════╣
║  🔗 服务地址: http://localhost:${PORT}        ║
║  📚 Swagger文档: http://localhost:${PORT}/    ║
║  🌐 前端应用: http://localhost:${FRONTEND_PORT}║
║  📊 OpenAPI规范: http://localhost:${PORT}/openapi.json ║
╠═══════════════════════════════════════════════╣
║  📋 可用API端点:                             ║
║  • GET  /api/v1/health      - 健康检查       ║
║  • GET  /api/v1/            - 应用信息       ║
║  • POST /api/v1/auth/login  - 用户登录       ║
║  • GET  /api/v1/users       - 用户列表       ║
║  • GET  /api/v1/customers   - 客户列表       ║
║  • GET  /api/v1/orders      - 订单列表       ║
║  • GET  /api/v1/products    - 产品列表       ║
║  • GET  /api/v1/dashboard   - 仪表板数据     ║
╠═══════════════════════════════════════════════╣
║  👤 测试账户:                                ║
║    用户名: admin                             ║
║    密码: admin123                            ║
╚═══════════════════════════════════════════════╝

✨ 现在您可以在浏览器中打开 http://localhost:${PORT} 来使用
   交互式Swagger文档页面，可以直接测试所有API接口！
`);
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n🔄 正在关闭API服务器...');
  server.close(() => {
    console.log('✅ API服务器已关闭');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\n🔄 收到终止信号，正在关闭服务器...');
  server.close(() => {
    console.log('✅ 服务器已关闭');
    process.exit(0);
  });
});