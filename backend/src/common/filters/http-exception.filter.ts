import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
  Inject,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { MetricsService } from '../metrics/metrics.service';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  constructor(
    @Inject(MetricsService)
    private readonly metricsService: MetricsService,
  ) {}

  // 敏感字段列表（这些字段的值会被脱敏）
  private readonly sensitiveFields = [
    'password',
    'token',
    'secret',
    'key',
    'authorization',
    'creditCard',
    'cvv',
    'ssn',
    'socialSecurity',
    'passport',
  ];

  // 脱敏请求体中的敏感信息
  private sanitizeRequestBody(body: any): any {
    if (!body || typeof body !== 'object') {
      return body;
    }

    const sanitized = { ...body };

    for (const key of Object.keys(sanitized)) {
      const keyLower = key.toLowerCase();

      // 检查是否为敏感字段
      const isSensitive = this.sensitiveFields.some(field =>
        keyLower.includes(field.toLowerCase())
      );

      if (isSensitive && sanitized[key]) {
        // 脱敏处理
        if (typeof sanitized[key] === 'string') {
          const value = sanitized[key] as string;
          if (value.length <= 8) {
            sanitized[key] = '***';
          } else {
            sanitized[key] = `${value.substring(0, 3)}***${value.substring(value.length - 2)}`;
          }
        } else {
          sanitized[key] = '***';
        }
      }

      // 递归处理嵌套对象
      if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
        sanitized[key] = this.sanitizeRequestBody(sanitized[key]);
      }
    }

    return sanitized;
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errorCode: string | undefined;
    let errors: any;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || exception.message;
        errorCode = responseObj.errorCode;
        errors = responseObj.errors;
      } else {
        message = exception.message;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      errorCode = 'INTERNAL_ERROR';
    }

    // 获取用户信息（如果存在）
    const user = (request as any).user;
    const userId = user?.id || user?.userId || 'anonymous';
    const userEmail = user?.email || user?.username || 'unknown';

    // 获取客户端IP
    const clientIp = request.ip ||
                    request.headers['x-forwarded-for']?.toString() ||
                    request.socket?.remoteAddress ||
                    'unknown';

    // 敏感信息脱敏的请求体（仅记录非敏感字段）
    const safeBody = this.sanitizeRequestBody(request.body);

    // 构建详细错误上下文
    const errorContext = {
      timestamp: new Date().toISOString(),
      method: request.method,
      url: request.url,
      statusCode: status,
      clientIp,
      userAgent: request.headers['user-agent'] || 'unknown',
      userId,
      userEmail,
      errorMessage: message,
      errorCode,
      requestBody: safeBody,
      queryParams: request.query,
      routeParams: request.params,
    };

    // 记录结构化错误日志
    if (status >= 500) {
      // 服务器错误 - ERROR级别
      this.logger.error({
        ...errorContext,
        exception: exception instanceof Error ? {
          name: exception.name,
          message: exception.message,
          stack: exception.stack,
        } : { unknownException: true },
        logLevel: 'ERROR',
        alert: true, // 标记需要告警
      });
    } else if (status >= 400) {
      // 客户端错误 - WARN级别
      this.logger.warn({
        ...errorContext,
        logLevel: 'WARN',
        alert: false,
      });
    } else {
      // 其他错误 - INFO级别
      this.logger.log({
        ...errorContext,
        logLevel: 'INFO',
        alert: false,
      });
    }

    // 也保留原始日志格式便于阅读
    this.logger.error(
      `[${status}] ${request.method} ${request.url} - User: ${userId} (${userEmail}) - IP: ${clientIp} - Error: ${message}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    // 跟踪错误指标
    try {
      this.metricsService.getMetrics().httpErrorsTotal.inc({
        method: request.method,
        route: request.url,
        status: status.toString(),
      });
    } catch (metricError) {
      this.logger.warn(`Failed to track error metrics: ${metricError.message}`);
    }

    // 生产环境隐藏内部错误详情
    const isProduction = process.env.NODE_ENV === 'production';
    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message: isProduction && status >= 500 ? 'Internal server error' : message,
      ...(errorCode && { errorCode }),
      ...(errors && { errors }),
      ...(!isProduction && exception instanceof Error && { stack: exception.stack }),
    };

    response.status(status).json(errorResponse);
  }
}