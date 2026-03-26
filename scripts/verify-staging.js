#!/usr/bin/env node

/**
 * 预发布环境验证脚本
 * 用于验证跨域配置和数据库连接
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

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

async function main() {
  logHeader('Vibe SCRM 预发布环境验证');

  // 1. 检查环境配置文件
  logInfo('1. 检查环境配置文件...');
  const envFiles = [
    '.env.staging',
    '.env.example'
  ];

  for (const envFile of envFiles) {
    if (fs.existsSync(path.join(__dirname, '..', envFile))) {
      logSuccess(`找到环境文件: ${envFile}`);

      // 读取关键配置
      if (envFile === '.env.staging') {
        const content = fs.readFileSync(path.join(__dirname, '..', envFile), 'utf8');

        // 检查关键配置
        const checks = [
          { key: 'NODE_ENV', expected: 'staging' },
          { key: 'CORS_ORIGIN', description: '已设置CORS源' },
          { key: 'DB_HOST', description: '数据库主机' },
          { key: 'DB_SSL', expected: 'true', description: '数据库SSL连接' },
          { key: 'DEBUG', expected: 'false', description: '调试模式关闭' },
        ];

        for (const check of checks) {
          const regex = new RegExp(`^${check.key}=(.+)$`, 'm');
          const match = content.match(regex);

          if (match) {
            const value = match[1].trim();
            if (check.expected) {
              if (value === check.expected) {
                logSuccess(`${check.key}=${value} (符合预期)`);
              } else {
                logWarning(`${check.key}=${value} (预期: ${check.expected})`);
              }
            } else {
              logSuccess(`${check.key}=${value} (${check.description})`);
            }
          } else {
            logWarning(`未找到配置: ${check.key}`);
          }
        }
      }
    } else {
      logWarning(`未找到环境文件: ${envFile}`);
    }
  }

  // 2. 检查Docker Compose配置
  logInfo('2. 检查Docker Compose配置...');
  const dockerComposeFile = path.join(__dirname, '..', 'docker-compose.yml');
  if (fs.existsSync(dockerComposeFile)) {
    logSuccess('找到docker-compose.yml文件');

    const content = fs.readFileSync(dockerComposeFile, 'utf8');
    if (content.includes('CORS_ORIGIN')) {
      logSuccess('Docker Compose中包含CORS配置');
    }

    // 检查端口配置
    const portRegex = /"(\d+):(\d+)"/g;
    const ports = [];
    let match;
    while ((match = portRegex.exec(content)) !== null) {
      ports.push(`${match[1]}:${match[2]}`);
    }

    if (ports.length > 0) {
      logSuccess(`监听的端口: ${ports.join(', ')}`);
    }
  } else {
    logWarning('未找到docker-compose.yml文件');
  }

  // 3. 检查后端CORS配置
  logInfo('3. 检查后端CORS配置...');
  const mainTsFile = path.join(__dirname, '..', 'backend', 'src', 'main.ts');
  if (fs.existsSync(mainTsFile)) {
    const content = fs.readFileSync(mainTsFile, 'utf8');

    if (content.includes('app.enableCors')) {
      logSuccess('找到CORS配置 (app.enableCors)');

      // 检查CORS配置项
      const corsChecks = [
        { pattern: /origin:/, description: '配置了origin' },
        { pattern: /credentials: true/, description: '启用了凭据' },
        { pattern: /methods: \[/, description: '配置了HTTP方法' },
        { pattern: /allowedHeaders: \[/, description: '配置了允许的头部' },
      ];

      for (const check of corsChecks) {
        if (check.pattern.test(content)) {
          logSuccess(check.description);
        } else {
          logWarning(`未找到: ${check.description}`);
        }
      }

      // 提取CORS配置字符串
      const corsConfigMatch = content.match(/app\.enableCors\({([\s\S]*?)}\);/);
      if (corsConfigMatch) {
        logSuccess('CORS配置详情:');
        console.log(corsConfigMatch[0].replace(/app\.enableCors\({/, '  {').replace(/}\);/, '  }'));
      }
    } else {
      logError('未找到CORS配置');
    }
  } else {
    logError('未找到main.ts文件');
  }

  // 4. 检查数据库连接配置
  logInfo('4. 检查数据库连接配置...');
  const configFile = path.join(__dirname, '..', 'backend', 'src', 'config', 'configuration.ts');
  if (fs.existsSync(configFile)) {
    const content = fs.readFileSync(configFile, 'utf8');

    if (content.includes('database:')) {
      logSuccess('找到数据库配置');

      const dbChecks = [
        { pattern: /host: process\.env\.DB_HOST/, description: '数据库主机配置' },
        { pattern: /port: parseInt\(process\.env\.DB_PORT/, description: '数据库端口配置' },
        { pattern: /ssl: process\.env\.DB_SSL === 'true'/, description: 'SSL配置' },
      ];

      for (const check of dbChecks) {
        if (check.pattern.test(content)) {
          logSuccess(check.description);
        }
      }
    }
  }

  // 5. 检查健康检查端点
  logInfo('5. 检查健康检查端点...');
  const appControllerFile = path.join(__dirname, '..', 'backend', 'src', 'app.controller.ts');
  if (fs.existsSync(appControllerFile)) {
    const content = fs.readFileSync(appControllerFile, 'utf8');

    if (content.includes('@Get(\'health\')')) {
      logSuccess('找到健康检查端点 (/health)');
    } else {
      logWarning('未找到健康检查端点');
    }
  }

  // 6. 检查数据库连接测试
  logInfo('6. 检查数据库连接测试...');
  const databaseServiceFile = path.join(__dirname, '..', 'backend', 'src', 'database', 'database.service.ts');
  if (fs.existsSync(databaseServiceFile)) {
    const content = fs.readFileSync(databaseServiceFile, 'utf8');

    if (content.includes('checkConnection()')) {
      logSuccess('找到数据库连接检查方法');
    } else {
      logWarning('未找到数据库连接检查方法');
    }
  }

  // 7. 生成验证报告
  logInfo('7. 生成验证建议...');
  console.log('\n预发布环境验证建议：');
  console.log('1. 确保数据库连接字符串正确配置');
  console.log('2. 在生产环境中使用强密码和密钥');
  console.log('3. 配置正确的CORS源（前端域名）');
  console.log('4. 启用数据库SSL连接');
  console.log('5. 设置适当的日志级别和格式');
  console.log('6. 配置监控和告警');
  console.log('7. 测试数据库连接是否正常');
  console.log('8. 验证前端能够正常访问后端API');

  logHeader('验证完成');
  console.log('请根据以上检查结果配置预发布环境。');
  console.log('运行以下命令测试数据库连接：');
  console.log('  cd backend && npm run start:dev');
  console.log('然后访问 http://localhost:3001/api/v1/health 检查服务状态');
}

// 错误处理
main().catch(error => {
  logError(`验证过程出错: ${error.message}`);
  console.error(error);
  process.exit(1);
});