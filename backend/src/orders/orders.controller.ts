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
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { CreateOrderItemDto } from './dto/items/create-order-item.dto';
import { UpdateOrderItemDto } from './dto/items/update-order-item.dto';
import { Order, OrderStatus, PaymentStatus } from './entities/order.entity';
import { PaginationDto, SortOrder } from '../../common/dto/pagination.dto';
import { PaginatedResponse, ApiPaginatedResponse } from '../../common/dto/response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('orders')
@Controller('orders')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '创建订单' })
  @ApiResponse({ status: 201, description: '订单创建成功' })
  @ApiResponse({ status: 409, description: '订单号已存在' })
  async create(@Body() createOrderDto: CreateOrderDto): Promise<Order> {
    return this.ordersService.create(createOrderDto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取订单列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Order),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findAll(@Query() paginationDto: PaginationDto): Promise<PaginatedResponse<Order>> {
    return this.ordersService.findAll(paginationDto);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '根据ID获取订单' })
  @ApiResponse({ status: 200, description: '返回订单信息' })
  @ApiResponse({ status: 404, description: '订单不存在' })
  async findOne(@Param('id') id: string): Promise<Order> {
    return this.ordersService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更新订单' })
  @ApiResponse({ status: 200, description: '订单更新成功' })
  @ApiResponse({ status: 404, description: '订单不存在' })
  @ApiResponse({ status: 409, description: '订单号已存在' })
  async update(
    @Param('id') id: string,
    @Body() updateOrderDto: UpdateOrderDto,
  ): Promise<Order> {
    return this.ordersService.update(id, updateOrderDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '删除订单' })
  @ApiResponse({ status: 204, description: '订单删除成功' })
  @ApiResponse({ status: 404, description: '订单不存在' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.ordersService.remove(id);
  }

  @Post(':id/status')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更改订单状态' })
  @ApiResponse({ status: 200, description: '状态更改成功' })
  @ApiResponse({ status: 404, description: '订单不存在' })
  async changeStatus(
    @Param('id') id: string,
    @Body('status') status: OrderStatus,
  ): Promise<Order> {
    return this.ordersService.changeStatus(id, status);
  }

  @Post(':id/payment')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更改支付状态' })
  @ApiResponse({ status: 200, description: '支付状态更改成功' })
  @ApiResponse({ status: 404, description: '订单不存在' })
  async changePaymentStatus(
    @Param('id') id: string,
    @Body('paymentStatus') paymentStatus: PaymentStatus,
  ): Promise<Order> {
    return this.ordersService.changePaymentStatus(id, paymentStatus);
  }

  @Post(':id/items')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '添加订单项' })
  @ApiResponse({ status: 200, description: '订单项添加成功' })
  @ApiResponse({ status: 404, description: '订单不存在' })
  async addItem(
    @Param('id') id: string,
    @Body() createOrderItemDto: CreateOrderItemDto,
  ): Promise<Order> {
    return this.ordersService.addItem(id, createOrderItemDto);
  }

  @Patch(':id/items/:itemId')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '更新订单项' })
  @ApiResponse({ status: 200, description: '订单项更新成功' })
  @ApiResponse({ status: 404, description: '订单或订单项不存在' })
  async updateItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body() updateOrderItemDto: UpdateOrderItemDto,
  ): Promise<Order> {
    return this.ordersService.updateItem(id, itemId, updateOrderItemDto);
  }

  @Delete(':id/items/:itemId')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '删除订单项' })
  @ApiResponse({ status: 200, description: '订单项删除成功' })
  @ApiResponse({ status: 404, description: '订单或订单项不存在' })
  async removeItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
  ): Promise<Order> {
    return this.ordersService.removeItem(id, itemId);
  }

  @Get('stats/count')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取订单统计' })
  @ApiResponse({ status: 200, description: '返回订单统计信息' })
  async countOrders() {
    return this.ordersService.count();
  }

  @Get('stats/revenue')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取收入统计' })
  @ApiQuery({ name: 'timeRange', required: false, type: String, enum: ['day', 'week', 'month', 'year'], description: '时间范围，默认month' })
  @ApiResponse({ status: 200, description: '返回收入统计数据' })
  async getRevenueStats(@Query('timeRange') timeRange: 'day' | 'week' | 'month' | 'year' = 'month') {
    return this.ordersService.getRevenueStats(timeRange);
  }

  @Get('stats/recent')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '获取最近订单' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '数量限制，默认10' })
  @ApiResponse({ status: 200, description: '返回最近订单列表' })
  async getRecentOrders(@Query('limit') limit: number = 10) {
    return this.ordersService.getRecentOrders(limit);
  }

  @Get('customers/:customerId/orders')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取客户的订单列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Order),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findByCustomerId(
    @Param('customerId') customerId: string,
    @Query() paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Order>> {
    return this.ordersService.findByCustomerId(customerId, paginationDto);
  }

  @Post('generate/number')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '生成订单号' })
  @ApiResponse({ status: 200, description: '返回生成的订单号' })
  async generateOrderNumber(): Promise<{ orderNumber: string }> {
    const orderNumber = this.ordersService.generateOrderNumber();
    return { orderNumber };
  }
}