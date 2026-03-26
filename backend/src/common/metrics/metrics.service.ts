import { Injectable, OnModuleInit } from '@nestjs/common';
import * as client from 'prom-client';

export interface Metrics {
  httpRequestsTotal: client.Counter<string>;
  httpRequestDurationSeconds: client.Histogram<string>;
  httpErrorsTotal: client.Counter<string>;
  databaseStatus: client.Gauge<string>;
  databaseLatencySeconds: client.Histogram<string>;
  memoryUsageBytes: client.Gauge<string>;
  memoryTotalBytes: client.Gauge<string>;
  orderCreationTotal: client.Counter<string>;
  orderCreationFailedTotal: client.Counter<string>;
  activeUsers: client.Gauge<string>;
}

@Injectable()
export class MetricsService implements OnModuleInit {
  private metrics: Metrics;

  constructor() {
    this.initializeMetrics();
  }

  onModuleInit() {
    this.collectDefaultMetrics();
  }

  private initializeMetrics() {
    // 创建registry
    const register = new client.Registry();
    client.collectDefaultMetrics({ register });

    this.metrics = {
      // HTTP请求指标
      httpRequestsTotal: new client.Counter({
        name: 'vibe_scrm_http_requests_total',
        help: 'Total number of HTTP requests',
        labelNames: ['method', 'route', 'status'],
        registers: [register],
      }),

      // HTTP请求持续时间
      httpRequestDurationSeconds: new client.Histogram({
        name: 'vibe_scrm_http_request_duration_seconds',
        help: 'HTTP request duration in seconds',
        labelNames: ['method', 'route', 'status'],
        buckets: [0.1, 0.5, 1, 2, 5, 10],
        registers: [register],
      }),

      // HTTP错误指标
      httpErrorsTotal: new client.Counter({
        name: 'vibe_scrm_http_errors_total',
        help: 'Total number of HTTP errors',
        labelNames: ['method', 'route', 'status'],
        registers: [register],
      }),

      // 数据库状态
      databaseStatus: new client.Gauge({
        name: 'vibe_scrm_database_status',
        help: 'Database connection status (1 = connected, 0 = disconnected)',
        registers: [register],
      }),

      // 数据库延迟
      databaseLatencySeconds: new client.Histogram({
        name: 'vibe_scrm_database_latency_seconds',
        help: 'Database query latency in seconds',
        buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
        registers: [register],
      }),

      // 内存使用
      memoryUsageBytes: new client.Gauge({
        name: 'vibe_scrm_memory_usage_bytes',
        help: 'Memory usage in bytes',
        registers: [register],
      }),

      // 内存总量
      memoryTotalBytes: new client.Gauge({
        name: 'vibe_scrm_memory_total_bytes',
        help: 'Total memory in bytes',
        registers: [register],
      }),

      // 订单创建指标
      orderCreationTotal: new client.Counter({
        name: 'vibe_scrm_order_creation_total',
        help: 'Total number of orders created',
        labelNames: ['status'],
        registers: [register],
      }),

      // 订单创建失败
      orderCreationFailedTotal: new client.Counter({
        name: 'vibe_scrm_order_creation_failed_total',
        help: 'Total number of failed order creations',
        registers: [register],
      }),

      // 活跃用户
      activeUsers: new client.Gauge({
        name: 'vibe_scrm_active_users',
        help: 'Number of active users',
        registers: [register],
      }),
    };

    this.metricsRegistry = register;
  }

  private metricsRegistry: client.Registry;

  private collectDefaultMetrics() {
    // 定期收集内存指标
    setInterval(() => {
      const memoryUsage = process.memoryUsage();
      this.metrics.memoryUsageBytes.set(memoryUsage.heapUsed);
      this.metrics.memoryTotalBytes.set(memoryUsage.heapTotal);
    }, 15000); // 每15秒收集一次
  }

  getMetrics(): Metrics {
    return this.metrics;
  }

  async getMetricsAsText(): Promise<string> {
    return await this.metricsRegistry.metrics();
  }

  // HTTP请求跟踪
  trackHttpRequest(method: string, route: string, status: number, duration: number) {
    this.metrics.httpRequestsTotal.inc({ method, route, status: status.toString() });
    this.metrics.httpRequestDurationSeconds.observe({ method, route, status: status.toString() }, duration / 1000);

    if (status >= 400) {
      this.metrics.httpErrorsTotal.inc({ method, route, status: status.toString() });
    }
  }

  // 数据库连接状态更新
  updateDatabaseStatus(connected: boolean) {
    this.metrics.databaseStatus.set(connected ? 1 : 0);
  }

  // 数据库查询跟踪
  trackDatabaseQuery(latency: number) {
    this.metrics.databaseLatencySeconds.observe(latency / 1000);
  }

  // 订单创建跟踪
  trackOrderCreation(success: boolean) {
    this.metrics.orderCreationTotal.inc({ status: success ? 'success' : 'failed' });
    if (!success) {
      this.metrics.orderCreationFailedTotal.inc();
    }
  }

  // 活跃用户更新
  updateActiveUsers(count: number) {
    this.metrics.activeUsers.set(count);
  }
}