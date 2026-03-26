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
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { Customer, CustomerStatus } from './entities/customer.entity';
import { PaginationDto, SortOrder } from '../../common/dto/pagination.dto';
import { PaginatedResponse, ApiPaginatedResponse } from '../../common/dto/response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('customers')
@Controller('customers')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '创建客户' })
  @ApiResponse({ status: 201, description: '客户创建成功' })
  @ApiResponse({ status: 409, description: '邮箱已存在' })
  async create(
    @Body() createCustomerDto: CreateCustomerDto,
    @Request() req,
  ): Promise<Customer> {
    const userId = req.user.id;
    return this.customersService.create(createCustomerDto, userId);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取客户列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Customer),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findAll(@Query() paginationDto: PaginationDto): Promise<PaginatedResponse<Customer>> {
    return this.customersService.findAll(paginationDto);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '根据ID获取客户' })
  @ApiResponse({ status: 200, description: '返回客户信息' })
  @ApiResponse({ status: 404, description: '客户不存在' })
  async findOne(@Param('id') id: string): Promise<Customer> {
    return this.customersService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更新客户' })
  @ApiResponse({ status: 200, description: '客户更新成功' })
  @ApiResponse({ status: 404, description: '客户不存在' })
  @ApiResponse({ status: 409, description: '邮箱已存在' })
  async update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
  ): Promise<Customer> {
    return this.customersService.update(id, updateCustomerDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '删除客户' })
  @ApiResponse({ status: 204, description: '客户删除成功' })
  @ApiResponse({ status: 404, description: '客户不存在' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.customersService.remove(id);
  }

  @Post(':id/status')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更改客户状态' })
  @ApiResponse({ status: 200, description: '状态更改成功' })
  @ApiResponse({ status: 404, description: '客户不存在' })
  async changeStatus(
    @Param('id') id: string,
    @Body('status') status: CustomerStatus,
  ): Promise<Customer> {
    return this.customersService.changeStatus(id, status);
  }

  @Post(':id/owner')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '更改客户负责人' })
  @ApiResponse({ status: 200, description: '负责人更改成功' })
  @ApiResponse({ status: 404, description: '客户不存在' })
  async changeOwner(
    @Param('id') id: string,
    @Body('userId') userId: string,
  ): Promise<Customer> {
    return this.customersService.changeOwner(id, userId);
  }

  @Post(':id/tags')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '添加客户标签' })
  @ApiResponse({ status: 200, description: '标签添加成功' })
  @ApiResponse({ status: 404, description: '客户不存在' })
  async addTag(
    @Param('id') id: string,
    @Body('tag') tag: string,
  ): Promise<Customer> {
    return this.customersService.addTag(id, tag);
  }

  @Delete(':id/tags/:tag')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '移除客户标签' })
  @ApiResponse({ status: 200, description: '标签移除成功' })
  @ApiResponse({ status: 404, description: '客户不存在' })
  async removeTag(
    @Param('id') id: string,
    @Param('tag') tag: string,
  ): Promise<Customer> {
    return this.customersService.removeTag(id, tag);
  }

  @Get('stats/count')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取客户统计' })
  @ApiResponse({ status: 200, description: '返回客户统计信息' })
  async countCustomers() {
    return this.customersService.count();
  }

  @Get('stats/growth')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取客户增长趋势' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: '天数，默认30天' })
  @ApiResponse({ status: 200, description: '返回客户增长趋势数据' })
  async getGrowthTrend(@Query('days') days: number = 30) {
    return this.customersService.getGrowthTrend(days);
  }

  @Get('users/:userId/customers')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取指定负责人的客户列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Customer),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findByUserId(
    @Param('userId') userId: string,
    @Query() paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Customer>> {
    return this.customersService.findByUserId(userId, paginationDto);
  }
}