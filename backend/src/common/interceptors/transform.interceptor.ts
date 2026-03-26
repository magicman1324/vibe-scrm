import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Response } from 'express';

export interface ResponseFormat<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
  path: string;
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ResponseFormat<T>>
{
  intercept(context: ExecutionContext, next: CallHandler): Observable<ResponseFormat<T>> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((data) => {
        const responseData = {
          success: response.statusCode >= 200 && response.statusCode < 300,
          data: data || null,
          timestamp: new Date().toISOString(),
          path: request.url,
        };

        // 如果数据中有message字段，提取出来
        if (data && typeof data === 'object' && data.message) {
          responseData['message'] = data.message;
          delete responseData.data.message;
        }

        // 如果数据是分页格式，标准化响应
        if (data && typeof data === 'object' && Array.isArray(data.data)) {
          return {
            success: true,
            ...data,
            timestamp: new Date().toISOString(),
            path: request.url,
          };
        }

        return responseData;
      }),
    );
  }
}