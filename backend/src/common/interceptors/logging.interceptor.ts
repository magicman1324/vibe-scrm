import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
  Inject,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  constructor(
    @Inject(MetricsService)
    private readonly metricsService: MetricsService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, ip, headers } = request;
    const userAgent = headers['user-agent'] || '';
    const requestId = headers['x-request-id'] || this.generateRequestId();

    // 记录请求开始
    const startTime = Date.now();
    this.logger.log(
      `[${requestId}] Incoming ${method} ${url} from ${ip} - User-Agent: ${userAgent}`,
    );

    // 添加请求ID到响应头
    const response = context.switchToHttp().getResponse();
    response.setHeader('X-Request-ID', requestId);

    return next.handle().pipe(
      tap({
        next: (data) => {
          const duration = Date.now() - startTime;
          const responseSize = JSON.stringify(data)?.length || 0;
          const statusCode = response.statusCode || 200;

          // 跟踪HTTP请求指标
          try {
            this.metricsService.trackHttpRequest(
              method,
              url,
              statusCode,
              duration,
            );
          } catch (metricError) {
            this.logger.warn(`Failed to track request metrics: ${metricError.message}`);
          }

          this.logger.log(
            `[${requestId}] ${method} ${url} completed in ${duration}ms - Status: ${statusCode} - Size: ${responseSize} bytes`,
          );
        },
        error: (error) => {
          const duration = Date.now() - startTime;
          const statusCode = error.status || 500;

          // 跟踪HTTP错误指标（错误也会被HttpExceptionFilter跟踪，这里作为备用）
          try {
            this.metricsService.trackHttpRequest(
              method,
              url,
              statusCode,
              duration,
            );
          } catch (metricError) {
            this.logger.warn(`Failed to track error metrics: ${metricError.message}`);
          }

          this.logger.error(
            `[${requestId}] ${method} ${url} failed in ${duration}ms - Status: ${statusCode} - Error: ${error.message}`,
            error.stack,
          );
        },
      }),
    );
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}