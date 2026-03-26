# Vibe SCRM 日志配置指南

## 概述

本文档说明Vibe SCRM系统的日志配置和使用方法，包括错误拦截器、结构化日志、日志级别配置和日志管理。

## 日志架构

### 1. 日志组件
- **HttpExceptionFilter** - 全局异常过滤器，记录所有HTTP异常
- **Logger** - 自定义日志服务，支持结构化日志
- **LoggingInterceptor** - 请求/响应日志拦截器
- **DatabaseLogger** - 数据库查询日志

### 2. 日志级别
- **ERROR** (4) - 错误，需要立即关注
- **WARN** (3) - 警告，需要监控但无需立即处理
- **INFO** (2) - 信息，常规操作记录
- **DEBUG** (1) - 调试，开发环境使用
- **VERBOSE** (0) - 详细，最详细的日志级别

## 配置说明

### 1. 环境变量配置
在 `.env` 文件中配置日志相关参数：

```bash
# 日志级别 (error, warn, info, debug, verbose)
LOG_LEVEL=info

# 日志格式 (simple, json, combined)
LOG_FORMAT=json

# 日志目录
LOG_DIR=./logs

# 是否启用结构化日志
LOG_STRUCTURED=true

# 是否记录请求体 (生产环境建议关闭敏感字段)
LOG_REQUEST_BODY=false

# 是否记录响应体
LOG_RESPONSE_BODY=false

# 日志文件最大大小 (MB)
LOG_MAX_SIZE=100

# 日志文件保留天数
LOG_RETENTION_DAYS=30
```

### 2. 生产环境推荐配置
```bash
LOG_LEVEL=warn
LOG_FORMAT=json
LOG_DIR=/var/log/vibe-scrm
LOG_STRUCTURED=true
LOG_REQUEST_BODY=false
LOG_MAX_SIZE=500
LOG_RETENTION_DAYS=90
```

### 3. 开发环境推荐配置
```bash
LOG_LEVEL=debug
LOG_FORMAT=simple
LOG_DIR=./logs
LOG_STRUCTURED=false
LOG_REQUEST_BODY=true
LOG_RETENTION_DAYS=7
```

## 日志使用

### 1. 基本日志记录
```typescript
import { Logger } from './common/utils/logger';

const logger = new Logger('AppService');

// 不同级别的日志
logger.log('这是一个信息日志');
logger.warn('这是一个警告日志');
logger.error('这是一个错误日志', error.stack);
logger.debug('这是一个调试日志');
logger.verbose('这是一个详细日志');
```

### 2. 结构化日志记录
```typescript
// 记录结构化日志（推荐用于生产环境）
logger.logStructured({
  event: 'user_login',
  userId: '12345',
  username: 'john.doe',
  ipAddress: '192.168.1.100',
  userAgent: 'Mozilla/5.0...',
  timestamp: new Date().toISOString(),
  duration: 150, // 毫秒
  success: true,
});

// 错误结构化日志
logger.errorStructured({
  event: 'payment_failed',
  userId: '12345',
  orderId: 'ORD-20240325-001',
  errorCode: 'PAYMENT_GATEWAY_ERROR',
  errorMessage: 'Payment gateway timeout',
  amount: 299.99,
  paymentMethod: 'credit_card',
  timestamp: new Date().toISOString(),
}, error.stack);
```

### 3. 全局异常过滤器日志
`HttpExceptionFilter` 自动记录所有HTTP异常，包含以下信息：

```json
{
  "timestamp": "2026-03-25T10:15:30.123Z",
  "pid": 12345,
  "level": "ERROR",
  "method": "POST",
  "url": "/api/v1/orders",
  "statusCode": 500,
  "clientIp": "192.168.1.100",
  "userAgent": "Mozilla/5.0...",
  "userId": "12345",
  "userEmail": "john.doe@example.com",
  "errorMessage": "Database connection failed",
  "errorCode": "DB_CONNECTION_ERROR",
  "requestBody": {
    "customerName": "Test Customer",
    "items": [...],
    "password": "***"  // 敏感字段自动脱敏
  },
  "queryParams": {},
  "routeParams": {},
  "exception": {
    "name": "DatabaseError",
    "message": "Connection timeout",
    "stack": "Error: Connection timeout..."
  },
  "logLevel": "ERROR",
  "alert": true
}
```

### 4. 日志拦截器
`LoggingInterceptor` 记录请求和响应信息：

```typescript
// 请求日志
{
  "timestamp": "2026-03-25T10:15:30.123Z",
  "level": "INFO",
  "type": "request",
  "method": "POST",
  "url": "/api/v1/orders",
  "userId": "12345",
  "ip": "192.168.1.100",
  "userAgent": "Mozilla/5.0...",
  "contentLength": 2048,
  "duration": 150
}

// 响应日志
{
  "timestamp": "2026-03-25T10:15:30.273Z",
  "level": "INFO",
  "type": "response",
  "method": "POST",
  "url": "/api/v1/orders",
  "statusCode": 201,
  "userId": "12345",
  "contentLength": 512,
  "duration": 150
}
```

## 敏感信息处理

### 1. 自动脱敏字段
以下字段在日志中会自动脱敏：
- `password`, `token`, `secret`, `key`, `authorization`
- `creditCard`, `cvv`, `ssn`, `socialSecurity`, `passport`
- 包含以上关键词的任何字段

### 2. 脱敏示例
原始数据：
```json
{
  "username": "john.doe",
  "password": "MySecretPassword123!",
  "creditCard": "4111111111111111",
  "cvv": "123"
}
```

日志中的脱敏数据：
```json
{
  "username": "john.doe",
  "password": "MyS***23!",
  "creditCard": "411***1111",
  "cvv": "***"
}
```

### 3. 自定义脱敏字段
要添加自定义脱敏字段，修改 `HttpExceptionFilter` 中的 `sensitiveFields` 数组。

## 日志管理

### 1. 日志轮转
生产环境建议配置日志轮转：

```bash
# 使用logrotate配置
cat > /etc/logrotate.d/vibe-scrm << EOF
/var/log/vibe-scrm/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 root root
    sharedscripts
    postrotate
        docker-compose -f /opt/vibe-scrm/docker-compose.yml restart backend
    endscript
}
EOF
```

### 2. 日志监控
#### ELK Stack (推荐)
- **Elasticsearch** - 日志存储和检索
- **Logstash** - 日志收集和处理
- **Kibana** - 日志可视化和分析

#### 配置示例
```bash
# Logstash配置
input {
  file {
    path => "/var/log/vibe-scrm/*.log"
    codec => json
  }
}

filter {
  # 解析结构化日志
  if [message] {
    json {
      source => "message"
    }
  }
}

output {
  elasticsearch {
    hosts => ["localhost:9200"]
    index => "vibe-scrm-logs-%{+YYYY.MM.dd}"
  }
}
```

### 3. 云日志服务
#### AWS CloudWatch
```javascript
// 配置CloudWatch日志
const winston = require('winston');
const WinstonCloudWatch = require('winston-cloudwatch');

const logger = winston.createLogger({
  transports: [
    new WinstonCloudWatch({
      logGroupName: 'vibe-scrm',
      logStreamName: 'backend',
      awsRegion: 'us-east-1',
    }),
  ],
});
```

#### 其他选项
- **Google Cloud Logging**
- **Azure Monitor**
- **Datadog**
- **Splunk**

## 错误告警配置

### 1. 基于日志的告警
```bash
# 监控错误日志并发送告警
tail -f /var/log/vibe-scrm/error.log | grep --line-buffered 'ERROR.*alert.*true' | \
while read line; do
  # 发送邮件告警
  echo "Error alert: $line" | mail -s "Vibe SCRM Error Alert" admin@example.com

  # 发送Slack通知
  curl -X POST -H 'Content-type: application/json' \
    --data "{\"text\":\"🚨 Vibe SCRM Error: $line\"}" \
    https://hooks.slack.com/services/YOUR/WEBHOOK/URL
done
```

### 2. Prometheus告警规则
```yaml
# prometheus.yml
groups:
  - name: vibe-scrm-alerts
    rules:
      - alert: HighErrorRate
        expr: rate(vibe_scrm_http_errors_total[5m]) > 0.1
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value }} per second"

      - alert: DatabaseConnectionError
        expr: vibe_scrm_database_status == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "Database connection lost"
          description: "Database connection has been down for 1 minute"
```

### 3. 关键指标监控
```bash
# 错误率监控
vibe_scrm_http_errors_total{status="500"}
vibe_scrm_http_errors_total{status="400"}

# 响应时间监控
vibe_scrm_http_request_duration_seconds{quantile="0.95"}
vibe_scrm_http_request_duration_seconds{quantile="0.99"}

# 数据库连接监控
vibe_scrm_database_status
vibe_scrm_database_latency_seconds

# 内存使用监控
vibe_scrm_memory_usage_bytes
```

## 性能优化

### 1. 日志采样
高流量环境下，可以启用日志采样：

```typescript
// 采样率配置 (10%的请求记录详细日志)
const LOG_SAMPLING_RATE = 0.1;

if (Math.random() < LOG_SAMPLING_RATE) {
  logger.debug('Detailed request logging', requestDetails);
}
```

### 2. 异步日志记录
对于性能敏感的日志，使用异步记录：

```typescript
import { promisify } from 'util';
import { writeFile } from 'fs';

const writeFileAsync = promisify(writeFile);

async function logAsync(level: string, message: string) {
  await writeFileAsync(
    `/var/log/vibe-scrm/${level}.log`,
    `${new Date().toISOString()} ${message}\n`,
    { flag: 'a' }
  );
}
```

### 3. 日志级别动态调整
支持运行时动态调整日志级别：

```typescript
// 通过API动态调整日志级别
@Post('logs/level')
setLogLevel(@Body() body: { level: string }) {
  process.env.LOG_LEVEL = body.level;
  logger.log(`Log level changed to ${body.level}`);
  return { success: true, level: body.level };
}
```

## 故障排查

### 1. 常见日志问题
| 问题 | 可能原因 | 解决方案 |
|------|----------|----------|
| 没有日志输出 | LOG_LEVEL设置过高 | 降低LOG_LEVEL级别 |
| 日志文件太大 | 没有配置日志轮转 | 配置logrotate |
| 敏感信息泄露 | 脱敏配置不当 | 检查sensitiveFields配置 |
| 日志格式错误 | JSON解析失败 | 检查日志格式一致性 |

### 2. 日志分析命令
```bash
# 查看最新错误
tail -100 /var/log/vibe-scrm/error.log | grep ERROR

# 统计错误类型
grep -o '"errorCode":"[^"]*"' /var/log/vibe-scrm/error.log | sort | uniq -c

# 查找特定用户的日志
grep '"userId":"12345"' /var/log/vibe-scrm/*.log

# 分析响应时间分布
grep -o '"duration":[0-9]*' /var/log/vibe-scrm/info.log | cut -d: -f2 | sort -n

# 生产环境实时监控
tail -f /var/log/vibe-scrm/error.log | jq '. | select(.level == "ERROR")'
```

### 3. 日志调试技巧
```bash
# 临时启用详细日志
export LOG_LEVEL=debug
docker-compose restart backend

# 查看容器日志
docker-compose logs -f --tail=100 backend

# 跟踪特定请求
grep 'correlation-id=abc123' /var/log/vibe-scrm/*.log

# 性能分析
grep '"duration":[5-9][0-9][0-9][0-9]' /var/log/vibe-scrm/info.log
```

## 附录

### A. 日志字段说明
| 字段 | 说明 | 示例 |
|------|------|------|
| timestamp | 日志时间戳 | "2026-03-25T10:15:30.123Z" |
| level | 日志级别 | "ERROR", "WARN", "INFO" |
| method | HTTP方法 | "GET", "POST", "PUT" |
| url | 请求URL | "/api/v1/orders" |
| statusCode | HTTP状态码 | 200, 404, 500 |
| userId | 用户ID | "12345" |
| clientIp | 客户端IP | "192.168.1.100" |
| duration | 请求耗时(ms) | 150 |
| errorCode | 错误代码 | "DB_CONNECTION_ERROR" |
| errorMessage | 错误消息 | "Database connection failed" |

### B. 推荐告警规则
1. **5分钟内错误率超过10%** - 立即调查
2. **数据库连接连续失败1分钟** - 立即处理
3. **95%响应时间超过2秒** - 性能优化
4. **内存使用超过80%** - 容量规划

### C. 相关配置示例
完整配置文件示例请参考：
- `.env.production` - 生产环境配置
- `docker-compose.yml` - 容器日志配置
- `prometheus.yml` - 监控告警配置

---

**文档版本**: 1.0.0
**最后更新**: 2026-03-25
**适用环境**: ✅ 开发 ✅ 测试 ✅ 预发布 ✅ 生产