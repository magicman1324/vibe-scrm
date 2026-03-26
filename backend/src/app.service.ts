import { Injectable, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from './database/database.service';
import { MetricsService } from './common/metrics/metrics.service';

export interface AppInfo {
  name: string;
  version: string;
  environment: string;
  timestamp: string;
  uptime: number;
  status: string;
}

export interface HealthCheckResult {
  status: 'ok' | 'error';
  timestamp: string;
  uptime: number;
  services: {
    database: {
      status: 'connected' | 'disconnected';
      latency?: number;
      error?: string;
    };
    memory: {
      used: number;
      total: number;
      percentage: number;
    };
  };
}

@Injectable()
export class AppService {
  private readonly startTime: number;

  constructor(
    private readonly configService: ConfigService,
    private readonly databaseService: DatabaseService,
    @Inject(MetricsService)
    private readonly metricsService: MetricsService,
  ) {
    this.startTime = Date.now();
  }

  getAppInfo(): AppInfo {
    return {
      name: this.configService.get('APP_NAME', 'Vibe SCRM'),
      version: this.configService.get('APP_VERSION', '1.0.0'),
      environment: this.configService.get('NODE_ENV', 'development'),
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      status: 'running',
    };
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    let dbStatus: 'connected' | 'disconnected' = 'disconnected';
    let dbLatency: number | undefined;
    let dbError: string | undefined;

    try {
      const isConnected = await this.databaseService.checkConnection();
      dbLatency = Date.now() - startTime;
      dbStatus = isConnected ? 'connected' : 'disconnected';

      // 更新数据库连接状态指标
      try {
        this.metricsService.updateDatabaseStatus(isConnected);
        if (dbLatency !== undefined) {
          this.metricsService.trackDatabaseQuery(dbLatency);
        }
      } catch (metricError) {
        console.warn(`Failed to update database metrics: ${metricError.message}`);
      }
    } catch (error) {
      dbStatus = 'disconnected';
      dbError = error instanceof Error ? error.message : 'Unknown database error';

      // 更新数据库连接失败指标
      try {
        this.metricsService.updateDatabaseStatus(false);
      } catch (metricError) {
        console.warn(`Failed to update database failure metrics: ${metricError.message}`);
      }
    }

    // 内存使用情况
    const memoryUsage = process.memoryUsage();
    const usedMemory = memoryUsage.heapUsed / 1024 / 1024; // MB
    const totalMemory = memoryUsage.heapTotal / 1024 / 1024; // MB
    const memoryPercentage = (usedMemory / totalMemory) * 100;

    const overallStatus = dbStatus === 'connected' ? 'ok' : 'error';

    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        database: {
          status: dbStatus,
          latency: dbLatency,
          error: dbError,
        },
        memory: {
          used: Math.round(usedMemory * 100) / 100,
          total: Math.round(totalMemory * 100) / 100,
          percentage: Math.round(memoryPercentage * 100) / 100,
        },
      },
    };
  }

  getVersion() {
    return {
      version: this.configService.get('APP_VERSION', '1.0.0'),
      build: this.configService.get('BUILD_NUMBER', 'local'),
      commit: this.configService.get('COMMIT_HASH', 'unknown'),
    };
  }
}