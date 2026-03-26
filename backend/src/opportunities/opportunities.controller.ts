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
import { OpportunitiesService } from './opportunities.service';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { Opportunity, OpportunityStage, OpportunityStatus } from './entities/opportunity.entity';
import { PaginationDto, SortOrder } from '../../common/dto/pagination.dto';
import { PaginatedResponse, ApiPaginatedResponse } from '../../common/dto/response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('opportunities')
@Controller('opportunities')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OpportunitiesController {
  constructor(private readonly opportunitiesService: OpportunitiesService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '创建销售机会' })
  @ApiResponse({ status: 201, description: '销售机会创建成功' })
  async create(@Body() createOpportunityDto: CreateOpportunityDto): Promise<Opportunity> {
    return this.opportunitiesService.create(createOpportunityDto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '获取销售机会列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Opportunity),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findAll(@Query() paginationDto: PaginationDto): Promise<PaginatedResponse<Opportunity>> {
    return this.opportunitiesService.findAll(paginationDto);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '根据ID获取销售机会' })
  @ApiResponse({ status: 200, description: '返回销售机会信息' })
  @ApiResponse({ status: 404, description: '销售机会不存在' })
  async findOne(@Param('id') id: string): Promise<Opportunity> {
    return this.opportunitiesService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更新销售机会' })
  @ApiResponse({ status: 200, description: '销售机会更新成功' })
  @ApiResponse({ status: 404, description: '销售机会不存在' })
  async update(
    @Param('id') id: string,
    @Body() updateOpportunityDto: UpdateOpportunityDto,
  ): Promise<Opportunity> {
    return this.opportunitiesService.update(id, updateOpportunityDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '删除销售机会' })
  @ApiResponse({ status: 204, description: '销售机会删除成功' })
  @ApiResponse({ status: 404, description: '销售机会不存在' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.opportunitiesService.remove(id);
  }

  @Post(':id/stage')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更改销售机会阶段' })
  @ApiResponse({ status: 200, description: '阶段更改成功' })
  @ApiResponse({ status: 404, description: '销售机会不存在' })
  async changeStage(
    @Param('id') id: string,
    @Body('stage') stage: OpportunityStage,
  ): Promise<Opportunity> {
    return this.opportunitiesService.changeStage(id, stage);
  }

  @Post(':id/status')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更改销售机会状态' })
  @ApiResponse({ status: 200, description: '状态更改成功' })
  @ApiResponse({ status: 404, description: '销售机会不存在' })
  async changeStatus(
    @Param('id') id: string,
    @Body('status') status: OpportunityStatus,
  ): Promise<Opportunity> {
    return this.opportunitiesService.changeStatus(id, status);
  }

  @Post(':id/assign')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '分配销售机会给用户' })
  @ApiResponse({ status: 200, description: '分配成功' })
  @ApiResponse({ status: 404, description: '销售机会不存在' })
  async assignTo(
    @Param('id') id: string,
    @Body('userId') userId: string,
  ): Promise<Opportunity> {
    return this.opportunitiesService.assignTo(id, userId);
  }

  @Post(':id/amount')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更新销售机会金额' })
  @ApiResponse({ status: 200, description: '金额更新成功' })
  @ApiResponse({ status: 404, description: '销售机会不存在' })
  async updateAmount(
    @Param('id') id: string,
    @Body('amount') amount: number,
  ): Promise<Opportunity> {
    return this.opportunitiesService.updateAmount(id, amount);
  }

  @Post(':id/probability')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更新销售机会成功率' })
  @ApiResponse({ status: 200, description: '成功率更新成功' })
  @ApiResponse({ status: 404, description: '销售机会不存在' })
  async updateProbability(
    @Param('id') id: string,
    @Body('probability') probability: number,
  ): Promise<Opportunity> {
    return this.opportunitiesService.updateProbability(id, probability);
  }

  @Get('stats/count')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取销售机会统计' })
  @ApiResponse({ status: 200, description: '返回销售机会统计信息' })
  async countOpportunities() {
    return this.opportunitiesService.count();
  }

  @Get('stats/pipeline')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取销售管道分析' })
  @ApiResponse({ status: 200, description: '返回销售管道分析数据' })
  async getPipelineAnalysis() {
    return this.opportunitiesService.getPipelineAnalysis();
  }

  @Get('stats/upcoming')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '获取即将关闭的机会' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: '天数，默认30天' })
  @ApiResponse({ status: 200, description: '返回即将关闭的机会列表' })
  async getUpcomingOpportunities(@Query('days') days: number = 30) {
    return this.opportunitiesService.getUpcomingOpportunities(days);
  }

  @Get('customers/:customerId/opportunities')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '获取指定客户的销售机会列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Opportunity),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findByCustomerId(
    @Param('customerId') customerId: string,
    @Query() paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Opportunity>> {
    return this.opportunitiesService.findByCustomerId(customerId, paginationDto);
  }

  @Get('users/:userId/opportunities')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '获取指定负责人的销售机会列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Opportunity),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findByAssignedTo(
    @Param('userId') userId: string,
    @Query() paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Opportunity>> {
    return this.opportunitiesService.findByAssignedTo(userId, paginationDto);
  }
}