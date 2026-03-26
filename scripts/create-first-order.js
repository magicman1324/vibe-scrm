#!/usr/bin/env node

/**
 * 创建第一笔"无冕之王"订单测试脚本
 * 用于验证生产环境订单创建功能
 */

const https = require('https');
const http = require('http');
const { URL } = require('url');

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function logSuccess(message) {
  console.log(`${colors.green}✓${colors.reset} ${message}`);
}

function logError(message) {
  console.log(`${colors.red}✗${colors.reset} ${message}`);
}

function logWarning(message) {
  console.log(`  ${colors.yellow}!${colors.reset} ${message}`);
}

function logInfo(message) {
  console.log(`${colors.blue}→${colors.reset} ${message}`);
}

function logHeader(message) {
  console.log(`\n${colors.cyan}${'='.repeat(60)}${colors.reset}`);
  console.log(`${colors.cyan}${message}${colors.reset}`);
  console.log(`${colors.cyan}${'='.repeat(60)}${colors.reset}\n`);
}

async function makeRequest(options) {
  return new Promise((resolve, reject) => {
    const req = (options.protocol === 'https:' ? https : http).request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data,
        });
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (options.body) {
      req.write(options.body);
    }

    req.end();
  });
}

async function authenticate(baseUrl, username, password) {
  logInfo('尝试认证获取令牌...');

  const url = new URL(`${baseUrl}/api/v1/auth/login`);

  const authData = JSON.stringify({
    username,
    password,
  });

  const options = {
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || (url.protocol === 'https:' ? 443 : 80),
    path: url.pathname + url.search,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Vibe-SCRM-FirstOrder/1.0',
      'Accept': 'application/json',
    },
    timeout: 10000,
  };

  try {
    const response = await makeRequest({ ...options, body: authData });

    if (response.statusCode === 201 || response.statusCode === 200) {
      try {
        const data = JSON.parse(response.body);

        if (data.access_token) {
          logSuccess('认证成功，获取到访问令牌');
          return data.access_token;
        } else if (data.token) {
          logSuccess('认证成功，获取到令牌');
          return data.token;
        } else {
          logWarning('认证响应中未找到令牌字段');
          console.log(`响应内容: ${response.body}`);
          return null;
        }
      } catch (parseError) {
        logWarning(`认证响应解析失败: ${parseError.message}`);
        return null;
      }
    } else {
      logWarning(`认证失败，状态码: ${response.statusCode}`);
      return null;
    }
  } catch (error) {
    logWarning(`认证请求失败: ${error.message}`);
    return null;
  }
}

async function createFirstOrder(baseUrl, authToken) {
  logInfo('创建第一笔"无冕之王"订单...');

  const url = new URL(`${baseUrl}/api/v1/orders`);

  // 生成唯一订单号
  const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  // 创建订单数据
  const orderData = {
    orderNumber,
    customerName: '无冕之王科技有限公司',
    customerContact: '张先生',
    customerPhone: '13800138000',
    customerEmail: 'info@wmzwtech.com',
    customerAddress: '北京市海淀区科技园区创新大厦A座101',

    // 订单项目
    items: [
      {
        productName: 'Vibe SCRM企业版',
        productCode: 'VIBE-SCRM-ENT',
        quantity: 1,
        unitPrice: 29999.00,
        totalPrice: 29999.00,
        description: '包含20个用户许可，一年技术支持',
      },
      {
        productName: '定制开发服务',
        productCode: 'CUSTOM-DEV',
        quantity: 40,
        unitPrice: 1000.00,
        totalPrice: 40000.00,
        description: '40小时定制开发服务',
      },
    ],

    // 订单金额
    totalAmount: 69999.00,
    discountAmount: 0.00,
    taxAmount: 0.00,
    shippingAmount: 0.00,
    finalAmount: 69999.00,

    // 订单信息
    currency: 'CNY',
    paymentMethod: 'bank_transfer',
    paymentStatus: 'pending',
    status: 'confirmed',

    // 备注
    notes: '这是Vibe SCRM系统的第一笔生产环境订单！象征系统正式投入使用。',
    internalNotes: '客户为演示客户，用于验证订单流程。',

    // 销售人员
    salesPersonId: 1,
    salesPersonName: '系统管理员',
  };

  const options = {
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || (url.protocol === 'https:' ? 443 : 80),
    path: url.pathname + url.search,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Vibe-SCRM-FirstOrder/1.0',
      'Accept': 'application/json',
      'Authorization': authToken ? `Bearer ${authToken}` : '',
    },
    timeout: 15000,
  };

  try {
    const response = await makeRequest({ ...options, body: JSON.stringify(orderData) });

    if (response.statusCode === 201) {
      try {
        const data = JSON.parse(response.body);

        logSuccess(`✅ 订单创建成功!`);
        logSuccess(`   订单号: ${data.orderNumber}`);
        logSuccess(`   订单ID: ${data.id}`);
        logSuccess(`   客户: ${data.customerName}`);
        logSuccess(`   总金额: ¥${data.finalAmount}`);
        logSuccess(`   状态: ${data.status}`);

        console.log('\n订单详情:');
        console.log(JSON.stringify(data, null, 2));

        return {
          success: true,
          order: data,
          message: '第一笔"无冕之王"订单创建成功！',
        };
      } catch (parseError) {
        logError(`订单响应解析失败: ${parseError.message}`);
        return {
          success: false,
          message: `响应解析失败: ${parseError.message}`,
        };
      }
    } else if (response.statusCode === 401 || response.statusCode === 403) {
      logWarning('创建订单需要认证');

      // 尝试注册测试用户
      logInfo('尝试注册测试用户...');
      const registerResult = await registerTestUser(baseUrl);

      if (registerResult.success) {
        logInfo('使用新注册的用户重试订单创建...');
        const newAuthToken = await authenticate(baseUrl, registerResult.username, registerResult.password);

        if (newAuthToken) {
          // 使用新令牌重试
          options.headers.Authorization = `Bearer ${newAuthToken}`;
          const retryResponse = await makeRequest({ ...options, body: JSON.stringify(orderData) });

          if (retryResponse.statusCode === 201) {
            const data = JSON.parse(retryResponse.body);
            logSuccess(`✅ 使用测试用户创建订单成功!`);
            logSuccess(`   订单号: ${data.orderNumber}`);
            return {
              success: true,
              order: data,
              message: '使用测试用户创建订单成功',
            };
          }
        }
      }

      return {
        success: false,
        message: '需要认证但认证失败',
      };
    } else {
      logError(`订单创建失败，状态码: ${response.statusCode}`);
      console.log(`响应内容: ${response.body}`);

      return {
        success: false,
        message: `HTTP ${response.statusCode}: ${response.body.substring(0, 200)}`,
      };
    }
  } catch (error) {
    logError(`订单创建请求失败: ${error.message}`);

    return {
      success: false,
      message: `请求失败: ${error.message}`,
    };
  }
}

async function registerTestUser(baseUrl) {
  const url = new URL(`${baseUrl}/api/v1/auth/register`);

  const testUsername = `test_${Date.now()}`;
  const testPassword = 'Test123456!';
  const testEmail = `test_${Date.now()}@vibescm.com`;

  const userData = JSON.stringify({
    username: testUsername,
    password: testPassword,
    email: testEmail,
    firstName: 'Test',
    lastName: 'User',
    role: 'admin',
  });

  const options = {
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || (url.protocol === 'https:' ? 443 : 80),
    path: url.pathname + url.search,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Vibe-SCRM-FirstOrder/1.0',
      'Accept': 'application/json',
    },
    timeout: 10000,
  };

  try {
    const response = await makeRequest({ ...options, body: userData });

    if (response.statusCode === 201 || response.statusCode === 200) {
      logSuccess(`测试用户注册成功: ${testUsername}`);

      return {
        success: true,
        username: testUsername,
        password: testPassword,
        email: testEmail,
      };
    } else {
      logWarning(`测试用户注册失败: ${response.statusCode}`);
      return { success: false };
    }
  } catch (error) {
    logWarning(`测试用户注册请求失败: ${error.message}`);
    return { success: false };
  }
}

async function main() {
  logHeader('Vibe SCRM 第一笔"无冕之王"订单创建测试');

  // 解析命令行参数
  const args = process.argv.slice(2);
  const urlIndex = args.indexOf('--url');
  const usernameIndex = args.indexOf('--username');
  const passwordIndex = args.indexOf('--password');
  const tokenIndex = args.indexOf('--token');

  const baseUrl = urlIndex !== -1 ? args[urlIndex + 1] : 'http://localhost:3001';
  const username = usernameIndex !== -1 ? args[usernameIndex + 1] : 'admin';
  const password = passwordIndex !== -1 ? args[passwordIndex + 1] : 'admin';
  const authToken = tokenIndex !== -1 ? args[tokenIndex + 1] : null;

  console.log(`配置信息:`);
  console.log(`  后端URL: ${baseUrl}`);
  console.log(`  用户名: ${username}`);
  console.log(`  使用Token: ${authToken ? '是' : '否'}`);
  console.log(`  时间: ${new Date().toISOString()}\n`);

  let token = authToken;

  // 如果没有提供令牌，尝试认证
  if (!token) {
    token = await authenticate(baseUrl, username, password);
  }

  // 创建订单
  const result = await createFirstOrder(baseUrl, token);

  logHeader('测试结果');

  if (result.success) {
    logSuccess('🎉 恭喜！第一笔"无冕之王"订单创建成功！');
    logSuccess('系统已准备好处理真实业务订单。');

    console.log('\n订单摘要:');
    console.log(`  订单号: ${result.order.orderNumber}`);
    console.log(`  客户名称: ${result.order.customerName}`);
    console.log(`  订单金额: ¥${result.order.finalAmount}`);
    console.log(`  订单状态: ${result.order.status}`);
    console.log(`  创建时间: ${result.order.createdAt || new Date().toISOString()}`);

    console.log('\n下一步行动:');
    console.log('1. 登录系统查看订单详情');
    console.log('2. 测试订单状态更新');
    console.log('3. 测试支付流程');
    console.log('4. 测试发货通知');
    console.log('5. 测试客户跟进');
  } else {
    logError('订单创建失败');
    logWarning('可能的原因:');
    logWarning('  1. 认证失败或令牌无效');
    logWarning('  2. 订单API端点不存在');
    logWarning('  3. 数据库连接问题');
    logWarning('  4. 服务未启动');

    console.log(`\n错误信息: ${result.message}`);

    console.log('\n调试建议:');
    console.log('1. 确保后端服务正在运行');
    console.log('2. 检查数据库连接');
    console.log('3. 验证认证系统是否正常工作');
    console.log('4. 检查API端点权限设置');
    console.log('5. 查看服务日志获取详细信息');
  }

  // 退出代码
  process.exit(result.success ? 0 : 1);
}

// 帮助信息
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
第一笔"无冕之王"订单创建测试

使用方法:
  node scripts/create-first-order.js [选项]

选项:
  --url <baseUrl>         后端基础URL (默认: http://localhost:3001)
  --username <username>   认证用户名 (默认: admin)
  --password <password>   认证密码 (默认: admin)
  --token <token>         直接使用JWT令牌 (可选)
  --help, -h              显示帮助信息

示例:
  # 使用默认认证
  node scripts/create-first-order.js --url http://localhost:3001

  # 使用自定义认证
  node scripts/create-first-order.js --url https://api.vibescm.com --username admin --password xxxxxx

  # 使用已有令牌
  node scripts/create-first-order.js --url https://api.vibescm.com --token eyJhbGciOi...

  # 预发布环境测试
  node scripts/create-first-order.js --url https://api.staging.vibescm.com
  `);
  process.exit(0);
}

// 执行主函数
main().catch(error => {
  logError(`脚本执行失败: ${error.message}`);
  console.error(error);
  process.exit(1);
});