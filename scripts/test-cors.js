#!/usr/bin/env node

/**
 * CORS配置测试脚本
 * 验证后端API的CORS配置是否正确
 */

const http = require('http');
const https = require('https');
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

async function testCors(endpoint, origin, method = 'GET') {
  const url = new URL(endpoint);

  const options = {
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || (url.protocol === 'https:' ? 443 : 80),
    path: url.pathname + url.search,
    method,
    headers: {
      'Origin': origin,
      'User-Agent': 'Vibe-SCRM-CORS-Tester/1.0',
    },
  };

  if (method === 'OPTIONS') {
    options.headers['Access-Control-Request-Method'] = 'GET';
    options.headers['Access-Control-Request-Headers'] = 'Content-Type, Authorization';
  }

  try {
    const response = await makeRequest(options);
    return response;
  } catch (error) {
    throw error;
  }
}

async function main() {
  logHeader('Vibe SCRM CORS配置测试');

  // 测试配置
  const tests = [
    {
      name: '本地开发环境',
      endpoint: 'http://localhost:3001/api/v1/health',
      origins: [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://127.0.0.1:3000',
        'https://malicious-site.com',
      ],
    },
    {
      name: '预发布环境示例',
      endpoint: 'https://api.staging.vibescm.com/api/v1/health',
      origins: [
        'https://staging.vibescm.com',
        'https://api.staging.vibescm.com',
        'http://localhost:3000', // 应该被拒绝
      ],
    },
  ];

  for (const test of tests) {
    logInfo(`测试: ${test.name}`);
    logInfo(`端点: ${test.endpoint}`);

    for (const origin of test.origins) {
      console.log(`\n  测试源: ${origin}`);

      // 1. 测试OPTIONS预检请求
      try {
        logInfo('  发送OPTIONS预检请求...');
        const preflightResponse = await testCors(test.endpoint, origin, 'OPTIONS');

        const accessControlAllowOrigin = preflightResponse.headers['access-control-allow-origin'];
        const accessControlAllowMethods = preflightResponse.headers['access-control-allow-methods'];
        const accessControlAllowHeaders = preflightResponse.headers['access-control-allow-headers'];
        const accessControlAllowCredentials = preflightResponse.headers['access-control-allow-credentials'];

        console.log(`    状态码: ${preflightResponse.statusCode}`);
        console.log(`    Access-Control-Allow-Origin: ${accessControlAllowOrigin || '(无)'}`);
        console.log(`    Access-Control-Allow-Methods: ${accessControlAllowMethods || '(无)'}`);
        console.log(`    Access-Control-Allow-Headers: ${accessControlAllowHeaders || '(无)'}`);
        console.log(`    Access-Control-Allow-Credentials: ${accessControlAllowCredentials || '(无)'}`);

        // 检查CORS响应头
        if (accessControlAllowOrigin === origin || accessControlAllowOrigin === '*') {
          logSuccess('    CORS预检请求被允许');
        } else if (accessControlAllowOrigin) {
          logWarning(`    CORS源不匹配: 期望 ${origin}, 实际 ${accessControlAllowOrigin}`);
        } else {
          logError('    缺少Access-Control-Allow-Origin头');
        }

        if (accessControlAllowMethods && accessControlAllowMethods.includes('GET')) {
          logSuccess('    GET方法被允许');
        } else {
          logWarning('    GET方法可能未被允许');
        }

        if (accessControlAllowCredentials === 'true') {
          logSuccess('    凭据被允许');
        } else {
          logWarning('    凭据未被允许（需要时可能有问题）');
        }

      } catch (error) {
        logError(`    OPTIONS请求失败: ${error.message}`);
      }

      // 2. 测试实际GET请求
      try {
        logInfo('  发送GET请求...');
        const getResponse = await testCors(test.endpoint, origin, 'GET');

        const accessControlAllowOrigin = getResponse.headers['access-control-allow-origin'];
        const accessControlAllowCredentials = getResponse.headers['access-control-allow-credentials'];

        console.log(`    状态码: ${getResponse.statusCode}`);
        console.log(`    Access-Control-Allow-Origin: ${accessControlAllowOrigin || '(无)'}`);
        console.log(`    Access-Control-Allow-Credentials: ${accessControlAllowCredentials || '(无)'}`);

        if (getResponse.statusCode === 200) {
          try {
            const data = JSON.parse(getResponse.body);
            if (data.status) {
              logSuccess(`    API响应正常: ${data.status}`);
            }
          } catch {
            logSuccess(`    API响应正常 (状态码: ${getResponse.statusCode})`);
          }

          if (accessControlAllowOrigin === origin || accessControlAllowOrigin === '*') {
            logSuccess('    CORS GET请求被允许');
          } else if (accessControlAllowOrigin) {
            logWarning(`    CORS源不匹配但请求成功: ${accessControlAllowOrigin}`);
          }
        } else {
          logWarning(`    API返回非200状态码: ${getResponse.statusCode}`);
        }

      } catch (error) {
        logError(`    GET请求失败: ${error.message}`);
      }
    }
  }

  // 生成CORS配置建议
  logInfo('CORS配置建议:');
  console.log(`
1. 生产环境配置:
   - 设置具体的CORS_ORIGIN而不是使用 '*'
   - 包含所有需要的前端域名
   - 考虑使用环境变量动态设置

2. 开发环境配置:
   - 可以暂时使用 'http://localhost:3000,http://localhost:3001'
   - 或者使用 '*' 但注意安全风险

3. 预发布环境:
   - https://staging.yourdomain.com
   - https://api.staging.yourdomain.com

4. 生产环境:
   - https://yourdomain.com
   - https://www.yourdomain.com
   - https://api.yourdomain.com

5. 其他建议:
   - 启用credentials: true 如果需要传递Cookie/认证头
   - 配置适当的HTTP方法 (GET, POST, PUT, DELETE, PATCH, OPTIONS)
   - 配置允许的头部 (Content-Type, Authorization, X-Requested-With)
  `);

  logHeader('CORS测试完成');
  console.log('注意: 上述测试可能需要根据实际环境调整端点URL。');
  console.log('如果测试远程服务器，请确保服务正在运行且可访问。');
}

// 错误处理
main().catch(error => {
  logError(`测试过程出错: ${error.message}`);
  console.error(error);
  process.exit(1);
});