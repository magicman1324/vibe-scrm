import { Controller, Get, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { MetricsService } from './metrics.service';

@ApiTags('metrics')
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get()
  @ApiOperation({ summary: '获取应用指标数据 (Prometheus格式)' })
  @ApiResponse({
    status: 200,
    description: '返回Prometheus格式的指标数据',
    content: {
      'text/plain': {
        schema: {
          type: 'string',
          example: '# HELP vibe_scrm_http_requests_total Total number of HTTP requests\n# TYPE vibe_scrm_http_requests_total counter\nvibe_scrm_http_requests_total{method="GET",route="/api/v1/health",status="200"} 123'
        }
      }
    }
  })
  async getMetrics(@Res() response: Response) {
    const metrics = await this.metricsService.getMetricsAsText();

    response.header('Content-Type', 'text/plain; version=0.0.4');
    response.send(metrics);
  }

  @Get('health')
  @ApiOperation({ summary: '获取指标服务的健康状态' })
  @ApiResponse({ status: 200, description: '指标服务运行正常' })
  getHealth() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'metrics',
      version: '1.0.0',
    };
  }

  @Get('info')
  @ApiOperation({ summary: '获取指标服务信息' })
  @ApiResponse({ status: 200, description: '返回指标服务信息' })
  getInfo() {
    return {
      name: 'Vibe SCRM Metrics Service',
      description: 'Prometheus metrics endpoint for monitoring',
      version: '1.0.0',
      endpoints: {
        metrics: '/api/v1/metrics',
        health: '/api/v1/metrics/health',
        info: '/api/v1/metrics/info',
      },
      metrics: [
        'vibe_scrm_http_requests_total',
        'vibe_scrm_http_request_duration_seconds',
        'vibe_scrm_http_errors_total',
        'vibe_scrm_database_status',
        'vibe_scrm_database_latency_seconds',
        'vibe_scrm_memory_usage_bytes',
        'vibe_scrm_memory_total_bytes',
        'vibe_scrm_order_creation_total',
        'vibe_scrm_order_creation_failed_total',
        'vibe_scrm_active_users',
      ],
      supports: ['Prometheus text format 0.0.4'],
      updatedAt: new Date().toISOString(),
    };
  }
}