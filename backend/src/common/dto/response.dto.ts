import { ApiProperty } from '@nestjs/swagger';

export class SuccessResponse<T> {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty()
  data: T;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', required: false })
  timestamp?: string;

  @ApiProperty({ example: '/api/v1/users', required: false })
  path?: string;

  @ApiProperty({ example: 'Operation successful', required: false })
  message?: string;

  constructor(data: T, message?: string, path?: string) {
    this.success = true;
    this.data = data;
    this.timestamp = new Date().toISOString();
    if (path) this.path = path;
    if (message) this.message = message;
  }
}

export class PaginatedResponse<T> {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ type: [Object] })
  data: T[];

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 5 })
  totalPages: number;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  timestamp: string;

  @ApiProperty({ example: '/api/v1/users' })
  path: string;

  constructor(
    data: T[],
    page: number,
    limit: number,
    total: number,
    path: string,
  ) {
    this.success = true;
    this.data = data;
    this.page = page;
    this.limit = limit;
    this.total = total;
    this.totalPages = Math.ceil(total / limit);
    this.timestamp = new Date().toISOString();
    this.path = path;
  }
}

export class ErrorResponse {
  @ApiProperty({ example: false })
  success: boolean;

  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({ example: 'Bad Request' })
  message: string;

  @ApiProperty({ example: 'VALIDATION_ERROR', required: false })
  errorCode?: string;

  @ApiProperty({ example: '/api/v1/users' })
  path: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  timestamp: string;

  @ApiProperty({ required: false })
  errors?: any;

  constructor(
    statusCode: number,
    message: string,
    path: string,
    errorCode?: string,
    errors?: any,
  ) {
    this.success = false;
    this.statusCode = statusCode;
    this.message = message;
    this.timestamp = new Date().toISOString();
    this.path = path;
    if (errorCode) this.errorCode = errorCode;
    if (errors) this.errors = errors;
  }
}

// 用于Swagger文档的通用响应包装
export function ApiSuccessResponse<T>(type: any, description?: string) {
  class WrappedSuccessResponse extends SuccessResponse<T> {
    @ApiProperty({ type })
    data: T;
  }

  return WrappedSuccessResponse;
}

export function ApiPaginatedResponse<T>(type: any, description?: string) {
  class WrappedPaginatedResponse extends PaginatedResponse<T> {
    @ApiProperty({ type: [type] })
    data: T[];
  }

  return WrappedPaginatedResponse;
}