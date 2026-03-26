#!/usr/bin/env node

/**
 * 简化的Vibe SCRM后端服务器
 * 用于演示和前端开发
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;
const FRONTEND_PORT = 3008;

// 模拟数据
const mockData = {
  users: [
    { id: 1, username: 'admin', email: 'admin@vibescm.com', role: 'admin', name: '管理员' },
    { id: 2, username: 'user1', email: 'user1@vibescm.com', role: 'user', name: '销售代表1' }
  ],
  customers: [
    { id: 1, name: '阿里巴巴集团', status: 'active', email: 'contact@alibaba.com', source: '推荐', value: 500000 },
    { id: 2, name: '腾讯科技', status: 'qualified', email: 'biz@tencent.com', source: '展会', value: 300000 },
    { id: 3, name: '百度公司', status: 'contacted', email: 'sales@baidu.com', source: '线上', value: 200000 },
    { id: 4, name: '字节跳动', status: 'new', email: 'contact@bytedance.com', source: '社交媒体', value: 400000 }
  ],
  orders: [
    { id: 1, orderNo: 'ORD-2026-001', customer: '阿里巴巴集团', amount: 150000, status: 'paid', date: '2026-03-20' },
    { id: 2, orderNo: 'ORD-2026-002', customer: '腾讯科技', amount: 80000, status: 'shipped', date: '2026-03-18' },
    { id: 3, orderNo: 'ORD-2026-003', customer: '百度公司', amount: 45000, status: 'processing', date: '2026-03-15' }
  ],
  products: [
    { id: 1, name: '基础版SCRM', price: 4999, description: '适合小型团队的基础功能' },
    { id: 2, name: '专业版SCRM', price: 14999, description: '适合中型企业的完整解决方案' },
    { id: 3, name: '企业版SCRM', price: 49999, description: '适合大型企业的定制化解决方案' }
  ]
};

// 创建HTTP服务器
const server = http.createServer((req, res) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);

  // 设置CORS头
  res.setHeader('Access-Control-Allow-Origin', `http://localhost:${FRONTEND_PORT}`);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  // 处理OPTIONS预检请求
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // 解析URL
  const url = req.url;

  // 健康检查
  if (url === '/api/v1/health' || url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    }, null, 2));
    return;
  }

  // 应用信息
  if (url === '/api/v1/' || url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      name: 'Vibe SCRM API',
      version: '1.0.0',
      environment: 'development',
      message: '欢迎使用Vibe SCRM系统'
    }, null, 2));
    return;
  }

  // 登录接口
  if (url === '/api/v1/auth/login' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);

        if (data.username && data.password) {
          // 模拟登录验证
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: true,
            token: 'mock-jwt-token-for-demo',
            user: mockData.users[0]
          }, null, 2));
        } else {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: '用户名或密码错误'
          }));
        }
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: false,
          message: '请求格式错误'
        }));
      }
    });
    return;
  }

  // 用户管理
  if (url === '/api/v1/users' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      data: mockData.users,
      total: mockData.users.length
    }, null, 2));
    return;
  }

  // 客户管理
  if (url === '/api/v1/customers' && req.method === 'GET') {
    const query = new URLSearchParams(req.url.split('?')[1] || '');
    const search = query.get('search') || '';

    let filteredCustomers = mockData.customers;
    if (search) {
      filteredCustomers = mockData.customers.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.email.toLowerCase().includes(search.toLowerCase())
      );
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      data: filteredCustomers,
      total: filteredCustomers.length
    }, null, 2));
    return;
  }

  // 订单管理
  if (url === '/api/v1/orders' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      data: mockData.orders,
      total: mockData.orders.length,
      summary: {
        totalRevenue: mockData.orders.reduce((sum, order) => sum + order.amount, 0),
        averageOrder: Math.round(mockData.orders.reduce((sum, order) => sum + order.amount, 0) / mockData.orders.length)
      }
    }, null, 2));
    return;
  }

  // 产品管理
  if (url === '/api/v1/products' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      data: mockData.products,
      total: mockData.products.length
    }, null, 2));
    return;
  }

  // 仪表板数据
  if (url === '/api/v1/dashboard' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      summary: {
        totalCustomers: mockData.customers.length,
        totalOrders: mockData.orders.length,
        totalRevenue: mockData.orders.reduce((sum, order) => sum + order.amount, 0),
        activeUsers: 12
      },
      recentActivities: [
        { id: 1, action: '新客户注册', user: '张三', time: '2小时前' },
        { id: 2, action: '订单完成', user: '李四', time: '4小时前' },
        { id: 3, action: '产品更新', user: '王五', time: '1天前' }
      ],
      performance: {
        sales: [120, 150, 180, 210, 240, 270, 300],
        customers: [50, 55, 60, 65, 70, 75, 80]
      }
    }, null, 2));
    return;
  }

  // API文档
  if (url === '/api/docs') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Vibe SCRM API 文档</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; max-width: 1000px; }
          h1 { color: #1677ff; border-bottom: 2px solid #1677ff; padding-bottom: 10px; }
          .api-endpoint { background: #f6f6f6; padding: 15px; margin: 10px 0; border-radius: 5px; }
          .method { display: inline-block; padding: 4px 8px; border-radius: 4px; font-weight: bold; margin-right: 10px; }
          .get { background: #52c41a; color: white; }
          .post { background: #1890ff; color: white; }
          .endpoint { font-family: monospace; font-size: 16px; }
        </style>
      </head>
      <body>
        <h1>Vibe SCRM API 文档</h1>
        <p>这是Vibe SCRM系统的模拟API接口文档。所有接口都返回模拟数据用于演示。</p>

        <h2>基础接口</h2>
        <div class="api-endpoint">
          <span class="method get">GET</span>
          <span class="endpoint">/api/v1/health</span>
          <p>健康检查接口</p>
        </div>

        <div class="api-endpoint">
          <span class="method get">GET</span>
          <span class="endpoint">/api/v1/</span>
          <p>获取应用信息</p>
        </div>

        <h2>用户认证</h2>
        <div class="api-endpoint">
          <span class="method post">POST</span>
          <span class="endpoint">/api/v1/auth/login</span>
          <p>用户登录接口，需要username和password参数</p>
        </div>

        <h2>业务接口</h2>
        <div class="api-endpoint">
          <span class="method get">GET</span>
          <span class="endpoint">/api/v1/users</span>
          <p>获取用户列表</p>
        </div>

        <div class="api-endpoint">
          <span class="method get">GET</span>
          <span class="endpoint">/api/v1/customers</span>
          <p>获取客户列表，支持search查询参数</p>
        </div>

        <div class="api-endpoint">
          <span class="method get">GET</span>
          <span class="endpoint">/api/v1/orders</span>
          <p>获取订单列表，包含销售统计信息</p>
        </div>

        <div class="api-endpoint">
          <span class="method get">GET</span>
          <span class="endpoint">/api/v1/products</span>
          <p>获取产品列表</p>
        </div>

        <div class="api-endpoint">
          <span class="method get">GET</span>
          <span class="endpoint">/api/v1/dashboard</span>
          <p>获取仪表板数据，包含统计信息和图表数据</p>
        </div>

        <h2>访问地址</h2>
        <ul>
          <li><strong>前端应用</strong>: <a href="http://localhost:${FRONTEND_PORT}">http://localhost:${FRONTEND_PORT}</a></li>
          <li><strong>后端API</strong>: <a href="http://localhost:${PORT}">http://localhost:${PORT}</a></li>
          <li><strong>API文档</strong>: <a href="http://localhost:${PORT}/api/docs">http://localhost:${PORT}/api/docs</a></li>
        </ul>
      </body>
      </html>
    `);
    return;
  }

  // 默认返回404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    error: '接口不存在',
    path: url
  }));
});

// 启动服务器
server.listen(PORT, '127.0.0.1', () => {
  console.log(`
==========================================
🚀 Vibe SCRM 模拟后端服务已启动！
📡 服务地址: http://localhost:${PORT}
🌐 前端地址: http://localhost:${FRONTEND_PORT}
📚 API文档: http://localhost:${PORT}/api/docs
==========================================

可用接口:
  GET  /api/v1/health      - 健康检查
  GET  /api/v1/            - 应用信息
  POST /api/v1/auth/login  - 用户登录
  GET  /api/v1/users       - 用户管理
  GET  /api/v1/customers   - 客户管理
  GET  /api/v1/orders      - 订单管理
  GET  /api/v1/products    - 产品管理
  GET  /api/v1/dashboard   - 仪表板数据

请确保前端应用正在运行在 http://localhost:${FRONTEND_PORT}
`);
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n正在关闭服务器...');
  server.close(() => {
    console.log('服务器已关闭');
    process.exit(0);
  });
});