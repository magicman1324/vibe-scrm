#!/usr/bin/env node

/**
 * Vibe SCRM 冒烟测试脚本
 * 用于验证生产/预发布环境的基本功能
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
  console.log(`${colors.yellow}!${colors.reset} ${message}`);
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

async function testHealthCheck(baseUrl) {
  logInfo('测试健康检查端点...');
  const url = new URL(`${baseUrl}/api/v1/health`);

  const options = {
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || (url.protocol === 'https:' ? 443 : 80),
    path: url.pathname + url.search,
    method: 'GET',
    headers: {
      'User-Agent': 'Vibe-SCRM-SmokeTest/1.0',
      'Accept': 'application/json',
    },
    timeout: 10000,
  };

  try {
    const response = await makeRequest(options);

    if (response.statusCode === 200) {
      try {
        const data = JSON.parse(response.body);

        if (data.status === 'ok') {
          logSuccess(`健康检查通过: ${data.status}`);

          // 检查数据库连接
          if (data.services?.database?.status === 'connected') {
            logSuccess(`数据库连接正常 (延迟: ${data.services.database.latency}ms)`);
          } else {
            logError(`数据库连接失败: ${data.services?.database?.error || '未知错误'}`);
            return false;
          }

          // 检查内存使用
          if (data.services?.memory) {
            logSuccess(`内存使用: ${data.services.memory.used}MB / ${data.services.memory.total}MB (${data.services.memory.percentage}%)`);
          }

          return true;
        } else {
          logError(`健康状态异常: ${data.status}`);
          return false;
        }
      } catch (parseError) {
        logError(`响应解析失败: ${parseError.message}`);
        return false;
      }
    } else {
      logError(`HTTP状态码异常: ${response.statusCode}`);
      return false;
    }
  } catch (error) {
    logError(`健康检查请求失败: ${error.message}`);
    return false;
  }
}

async function testAppInfo(baseUrl) {
  logInfo('测试应用信息端点...');
  const url = new URL(`${baseUrl}/api/v1/`);

  const options = {
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || (url.protocol === 'https:' ? 443 : 80),
    path: url.pathname + url.search,
    method: 'GET',
    headers: {
      'User-Agent': 'Vibe-SCRM-SmokeTest/1.0',
      'Accept': 'application/json',
    },
    timeout: 10000,
  };

  try {
    const response = await makeRequest(options);

    if (response.statusCode === 200) {
      try {
        const data = JSON.parse(response.body);

        if (data.name && data.version) {
          logSuccess(`应用信息: ${data.name} v${data.version}`);
          logSuccess(`环境: ${data.environment} | 运行时间: ${data.uptime}秒`);
          return true;
        } else {
          logError('应用信息响应缺少必要字段');
          return false;
        }
      } catch (parseError) {
        logError(`响应解析失败: ${parseError.message}`);
        return false;
      }
    } else {
      logError(`HTTP状态码异常: ${response.statusCode}`);
      return false;
    }
  } catch (error) {
    logError(`应用信息请求失败: ${error.message}`);
    return false;
  }
}

async function testCors(baseUrl, allowedOrigin) {
  logInfo('测试CORS配置...');
  const url = new URL(`${baseUrl}/api/v1/health`);

  const options = {
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || (url.protocol === 'https:' ? 443 : 80),
    path: url.pathname + url.search,
    method: 'OPTIONS',
    headers: {
      'Origin': allowedOrigin,
      'User-Agent': 'Vibe-SCRM-SmokeTest/1.0',
      'Access-Control-Request-Method': 'GET',
      'Access-Control-Request-Headers': 'Content-Type, Authorization',
    },
    timeout: 10000,
  };

  try {
    const response = await makeRequest(options);

    const accessControlAllowOrigin = response.headers['access-control-allow-origin'];
    const accessControlAllowMethods = response.headers['access-control-allow-methods'];
    const accessControlAllowCredentials = response.headers['access-control-allow-credentials'];

    if (accessControlAllowOrigin === allowedOrigin || accessControlAllowOrigin === '*') {
      logSuccess(`CORS源允许: ${accessControlAllowOrigin}`);
    } else if (accessControlAllowOrigin) {
      logWarning(`CORS源不匹配: 期望 ${allowedOrigin}, 实际 ${accessControlAllowOrigin}`);
    } else {
      logError('缺少Access-Control-Allow-Origin头');
      return false;
    }

    if (accessControlAllowMethods && accessControlAllowMethods.includes('GET')) {
      logSuccess(`允许的HTTP方法: ${accessControlAllowMethods}`);
    }

    if (accessControlAllowCredentials === 'true') {
      logSuccess('凭据允许: true');
    }

    return true;
  } catch (error) {
    logError(`CORS测试失败: ${error.message}`);
    return false;
  }
}

async function testDatabaseConnection(baseUrl) {
  logInfo('测试数据库连接...');
  const url = new URL(`${baseUrl}/api/v1/health`);

  const options = {
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || (url.protocol === 'https:' ? 443 : 80),
    path: url.pathname + url.search,
    method: 'GET',
    headers: {
      'User-Agent': 'Vibe-SCRM-SmokeTest/1.0',
      'Accept': 'application/json',
    },
    timeout: 15000, // 数据库连接可能需要更长时间
  };

  try {
    const response = await makeRequest(options);

    if (response.statusCode === 200) {
      try {
        const data = JSON.parse(response.body);

        if (data.services?.database?.status === 'connected') {
          logSuccess(`数据库连接成功 (延迟: ${data.services.database.latency || '未知'}ms)`);
          return true;
        } else {
          const errorMsg = data.services?.database?.error || '未知错误';
          logError(`数据库连接失败: ${errorMsg}`);
          return false;
        }
      } catch (parseError) {
        logError(`响应解析失败: ${parseError.message}`);
        return false;
      }
    } else {
      logError(`HTTP状态码异常: ${response.statusCode}`);
      return false;
    }
  } catch (error) {
    logError(`数据库连接测试失败: ${error.message}`);
    return false;
  }
}

async function testOrderApi(baseUrl) {
  logInfo('测试订单API (简化测试)...');

  // 由于需要认证，这里只测试API端点是否存在
  // 在实际使用时应该使用有效的JWT令牌

  const endpoints = [
    '/api/v1/orders',
    '/api/v1/customers',
    '/api/v1/products',
  ];

  let allEndpointsAccessible = true;

  for (const endpoint of endpoints) {
    const url = new URL(`${baseUrl}${endpoint}`);

    const options = {
      protocol: url.protocol,
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + url.search,
      method: 'GET',
      headers: {
        'User-Agent': 'Vibe-SCRM-SmokeTest/1.0',
        'Accept': 'application/json',
      },
      timeout: 10000,
    };

    try {
      const response = await makeRequest(options);

      // 对于需要认证的端点，期望返回401或403
      if (response.statusCode === 401 || response.statusCode === 403) {
        logSuccess(`${endpoint}: 端点存在 (需要认证)`);
      } else if (response.statusCode === 200) {
        logSuccess(`${endpoint}: 端点可访问`);
      } else {
        logWarning(`${endpoint}: 返回非预期状态码 ${response.statusCode}`);
        allEndpointsAccessible = false;
      }
    } catch (error) {
      logWarning(`${endpoint}: 请求失败 - ${error.message}`);
      allEndpointsAccessible = false;
    }
  }

  return allEndpointsAccessible;
}

async function runSmokeTest(environment, baseUrl, allowedOrigin) {
  logHeader(`Vibe SCRM 冒烟测试 - ${environment} 环境`);

  console.log(`测试配置:`);
  console.log(`  环境: ${environment}`);
  console.log(`  基础URL: ${baseUrl}`);
  console.log(`  允许的源: ${allowedOrigin}`);
  console.log(`  时间: ${new Date().toISOString()}\n`);

  const testResults = [];

  // 运行测试
  testResults.push(await testHealthCheck(baseUrl));
  testResults.push(await testAppInfo(baseUrl));
  testResults.push(await testCors(baseUrl, allowedOrigin));
  testResults.push(await testDatabaseConnection(baseUrl));
  testResults.push(await testOrderApi(baseUrl));

  // 生成报告
  const passedTests = testResults.filter(result => result === true).length;
  const totalTests = testResults.length;

  logHeader('冒烟测试结果');

  console.log(`测试总数: ${totalTests}`);
  console.log(`通过数量: ${passedTests}`);
  console.log(`失败数量: ${totalTests - passedTests}`);

  if (passedTests === totalTests) {
    logSuccess('✅ 所有冒烟测试通过!');
    console.log('\n系统基本功能正常，可以进行业务操作。');
  } else {
    logError(`❌ 冒烟测试失败: ${totalTests - passedTests} 个测试未通过`);
    console.log('\n请检查失败的项目并修复问题。');
  }

  // 建议的下一步测试
  console.log('\n建议的下一步测试:');
  console.log('1. 用户认证测试 (登录/注册)');
  console.log('2. 创建真实客户记录');
  console.log('3. 创建销售机会');
  console.log('4. 创建产品目录');
  console.log('5. 创建并完成一笔订单 (关键业务路径)');
  console.log('6. 测试支付集成');
  console.log('7. 测试邮件通知');

  return passedTests === totalTests;
}

// 命令行参数解析
const args = process.argv.slice(2);
const envIndex = args.indexOf('--environment');
const urlIndex = args.indexOf('--url');
const originIndex = args.indexOf('--origin');

const environment = envIndex !== -1 ? args[envIndex + 1] : 'production';
const baseUrl = urlIndex !== -1 ? args[urlIndex + 1] : 'http://localhost:3001';
const allowedOrigin = originIndex !== -1 ? args[originIndex + 1] : baseUrl.replace(/:\d+/, ':3000');

// 主函数
async function main() {
  try {
    const success = await runSmokeTest(environment, baseUrl, allowedOrigin);

    if (!success) {
      process.exit(1);
    }
  } catch (error) {
    logError(`冒烟测试执行失败: ${error.message}`);
    console.error(error);
    process.exit(1);
  }
}

// 使用示例
if (args.includes('--help') || args.includes('-h')) {
  console.log(`
Vibe SCRM 冒烟测试脚本

使用方法:
  node scripts/smoke-test.js [选项]

选项:
  --environment <env>     测试环境 (默认: production)
  --url <baseUrl>         后端基础URL (默认: http://localhost:3001)
  --origin <origin>       允许的CORS源 (默认: 前端URL)
  --help, -h              显示帮助信息

示例:
  node scripts/smoke-test.js --environment staging --url https://api.staging.vibescm.com
  node scripts/smoke-test.js --environment production --url https://api.vibescm.com
  node scripts/smoke-test.js --url http://localhost:3001 --origin http://localhost:3000
  `);
  process.exit(0);
}

main();