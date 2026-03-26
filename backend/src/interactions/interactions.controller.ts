import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { InteractionsService } from './interactions.service';
import { CreateInteractionDto } from './dto/create-interaction.dto';
import { UpdateInteractionDto } from './dto/update-interaction.dto';
import { Interaction, Sentiment } from './entities/interaction.entity';
import { PaginationDto, SortOrder } from '../../common/dto/pagination.dto';
import { PaginatedResponse, ApiPaginatedResponse } from '../../common/dto/response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('interactions')
@Controller('interactions')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InteractionsController {
  constructor(private readonly interactionsService: InteractionsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '创建交互记录' })
  @ApiResponse({ status: 201, description: '交互记录创建成功' })
  async create(@Body() createInteractionDto: CreateInteractionDto): Promise<Interaction> {
    return this.interactionsService.create(createInteractionDto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取交互记录列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Interaction),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findAll(@Query() paginationDto: PaginationDto): Promise<PaginatedResponse<Interaction>> {
    return this.interactionsService.findAll(paginationDto);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '根据ID获取交互记录' })
  @ApiResponse({ status: 200, description: '返回交互记录信息' })
  @ApiResponse({ status: 404, description: '交互记录不存在' })
  async findOne(@Param('id') id: string): Promise<Interaction> {
    return this.interactionsService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '更新交互记录' })
  @ApiResponse({ status: 200, description: '交互记录更新成功' })
  @ApiResponse({ status: 404, description: '交互记录不存在' })
  async update(
    @Param('id') id: string,
    @Body() updateInteractionDto: UpdateInteractionDto,
  ): Promise<Interaction> {
    return this.interactionsService.update(id, updateInteractionDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '删除交互记录' })
  @ApiResponse({ status: 204, description: '交互记录删除成功' })
  @ApiResponse({ status: 404, description: '交互记录不存在' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.interactionsService.remove(id);
  }

  @Post(':id/sentiment')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '更新交互记录情感分析' })
  @ApiResponse({ status: 200, description: '情感分析更新成功' })
  @ApiResponse({ status: 404, description: '交互记录不存在' })
  async updateSentiment(
    @Param('id') id: string,
    @Body('sentiment') sentiment: Sentiment,
  ): Promise<Interaction> {
    return this.interactionsService.updateSentiment(id, sentiment);
  }

  @Post('batch/sentiment')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '批量更新交互记录情感' })
  @ApiResponse({ status: 200, description: '批量更新成功' })
  async batchUpdateSentiment(
    @Body('ids') ids: string[],
    @Body('sentiment') sentiment: Sentiment,
  ): Promise<{ updated: number }> {
    return this.interactionsService.batchUpdateSentiment(ids, sentiment);
  }

  @Get('stats/sentiment')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取情感分析统计' })
  @ApiQuery({ name: 'timeRange', required: false, type: String, enum: ['day', 'week', 'month', 'year'], description: '时间范围，默认month' })
  @ApiResponse({ status: 200, description: '返回情感分析统计数据' })
  async getSentimentStats(@Query('timeRange') timeRange: 'day' | 'week' | 'month' | 'year' = 'month') {
    return this.interactionsService.getSentimentStats(timeRange);
  }

  @Get('stats/count')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取交互记录统计' })
  @ApiResponse({ status: 200, description: '返回交互记录统计信息' })
  async countInteractions() {
    return this.interactionsService.count();
  }

  @Get('stats/recent')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取最近的交互记录' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '数量限制，默认20' })
  @ApiResponse({ status: 200, description: '返回最近的交互记录列表' })
  async getRecentInteractions(@Query('limit') limit: number = 20) {
    return this.interactionsService.getRecentInteractions(limit);
  }

  @Get('customers/:customerId/interactions')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取客户的交互记录' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Interaction),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findByCustomerId(
    @Param('customerId') customerId: string,
    @Query() paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Interaction>> {
    return this.interactionsService.findByCustomerId(customerId, paginationDto);
  }

  @Get('customers/:customerId/timeline')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取客户交互时间线' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '数量限制，默认50' })
  @ApiResponse({ status: 200, description: '返回客户交互时间线' })
  async getCustomerTimeline(
    @Param('customerId') customerId: string,
    @Query('limit') limit: number = 50,
  ) {
    return this.interactionsService.getCustomerTimeline(customerId, limit);
  }

  @Get('users/:userId/interactions')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取用户的交互记录' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Interaction),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findByUserId(
    @Param('userId') userId: string,
    @Query() paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Interaction>> {
    return this.interactionsService.findByUserId(userId, paginationDto);
  }
}