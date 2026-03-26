import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: '获取应用信息' })
  @ApiResponse({ status: 200, description: '返回应用基本信息' })
  getAppInfo(): any {
    return this.appService.getAppInfo();
  }

  @Get('health')
  @ApiOperation({ summary: '健康检查' })
  @ApiResponse({ status: 200, description: '服务健康状态' })
  @ApiResponse({ status: 503, description: '服务不健康' })
  healthCheck(): any {
    return this.appService.healthCheck();
  }

  @Get('version')
  @ApiOperation({ summary: '获取版本信息' })
  @ApiResponse({ status: 200, description: '返回应用版本信息' })
  getVersion(): any {
    return this.appService.getVersion();
  }
}