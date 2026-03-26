import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, FindOptionsOrder, Between, DataSource } from 'typeorm';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { Order, OrderStatus, PaymentStatus } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponse } from '../../common/dto/response.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemsRepository: Repository<OrderItem>,
    private dataSource: DataSource,
  ) {}

  /**
   * 创建新订单
   */
  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 检查订单号是否已存在
      const existingOrder = await queryRunner.manager.findOne(Order, {
        where: { orderNumber: createOrderDto.orderNumber },
      });

      if (existingOrder) {
        throw new ConflictException('Order number already exists');
      }

      // 创建订单
      const order = queryRunner.manager.create(Order, {
        ...createOrderDto,
      });

      // 如果提供了items，创建订单项
      if (createOrderDto.items && createOrderDto.items.length > 0) {
        const orderItems = createOrderDto.items.map(itemDto => {
          const item = queryRunner.manager.create(OrderItem, {
            ...itemDto,
            subtotal: itemDto.unitPrice * itemDto.quantity,
          });
          return item;
        });

        order.items = orderItems;
        order.totalAmount = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
      }

      // 计算最终金额
      order.calculateFinalAmount();

      // 检查金额是否一致（如果提供了总金额）
      if (createOrderDto.totalAmount !== undefined) {
        if (Math.abs(createOrderDto.totalAmount - order.totalAmount) > 0.01) {
          throw new BadRequestException('Provided total amount does not match calculated total amount');
        }
      }

      if (createOrderDto.finalAmount !== undefined) {
        if (Math.abs(createOrderDto.finalAmount - order.finalAmount) > 0.01) {
          throw new BadRequestException('Provided final amount does not match calculated final amount');
        }
      }

      const savedOrder = await queryRunner.manager.save(order);

      // 保存订单项
      if (order.items && order.items.length > 0) {
        for (const item of order.items) {
          item.orderId = savedOrder.id;
        }
        await queryRunner.manager.save(OrderItem, order.items);
      }

      await queryRunner.commitTransaction();
      return savedOrder;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * 查找所有订单（分页）
   */
  async findAll(paginationDto: PaginationDto): Promise<PaginatedResponse<Order>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Order> = {};

    if (search) {
      where.orderNumber = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Order> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [orders, total] = await this.ordersRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['customer', 'opportunity', 'items'],
    });

    return new PaginatedResponse(
      orders,
      page,
      limit,
      total,
      '/api/v1/orders',
    );
  }

  /**
   * 根据ID查找订单
   */
  async findOne(id: string): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { id },
      relations: ['customer', 'opportunity', 'items'],
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  /**
   * 根据客户ID查找订单
   */
  async findByCustomerId(customerId: string, paginationDto: PaginationDto): Promise<PaginatedResponse<Order>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Order> = { customerId };

    if (search) {
      where.orderNumber = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Order> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [orders, total] = await this.ordersRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['customer', 'opportunity', 'items'],
    });

    return new PaginatedResponse(
      orders,
      page,
      limit,
      total,
      `/api/v1/customers/${customerId}/orders`,
    );
  }

  /**
   * 根据订单号查找订单
   */
  async findByOrderNumber(orderNumber: string): Promise<Order | null> {
    return this.ordersRepository.findOne({
      where: { orderNumber },
      relations: ['customer', 'opportunity', 'items'],
    });
  }

  /**
   * 更新订单
   */
  async update(id: string, updateOrderDto: UpdateOrderDto): Promise<Order> {
    const order = await this.findOne(id);

    // 如果更新订单号，检查是否已存在
    if (updateOrderDto.orderNumber && updateOrderDto.orderNumber !== order.orderNumber) {
      const existingOrder = await this.findByOrderNumber(updateOrderDto.orderNumber);
      if (existingOrder) {
        throw new ConflictException('Order number already exists');
      }
    }

    Object.assign(order, updateOrderDto);

    // 重新计算金额
    if (updateOrderDto.totalAmount !== undefined ||
        updateOrderDto.taxAmount !== undefined ||
        updateOrderDto.discountAmount !== undefined) {
      order.calculateFinalAmount();
    }

    return this.ordersRepository.save(order);
  }

  /**
   * 删除订单（软删除）
   */
  async remove(id: string): Promise<void> {
    const order = await this.findOne(id);
    await this.ordersRepository.softRemove(order);
  }

  /**
   * 更改订单状态
   */
  async changeStatus(id: string, status: OrderStatus): Promise<Order> {
    const order = await this.findOne(id);
    order.status = status;
    return this.ordersRepository.save(order);
  }

  /**
   * 更改支付状态
   */
  async changePaymentStatus(id: string, paymentStatus: PaymentStatus): Promise<Order> {
    const order = await this.findOne(id);
    order.paymentStatus = paymentStatus;
    return this.ordersRepository.save(order);
  }

  /**
   * 添加订单项
   */
  async addItem(id: string, itemDto: any): Promise<Order> {
    const order = await this.findOne(id);

    const orderItem = this.orderItemsRepository.create({
      ...itemDto,
      orderId: id,
      subtotal: itemDto.unitPrice * itemDto.quantity,
    });

    const savedItem = await this.orderItemsRepository.save(orderItem);

    // 重新计算订单总金额
    order.items = [...(order.items || []), savedItem];
    order.calculateTotals();

    return this.ordersRepository.save(order);
  }

  /**
   * 更新订单项
   */
  async updateItem(orderId: string, itemId: string, updateItemDto: any): Promise<Order> {
    const order = await this.findOne(orderId);

    const item = await this.orderItemsRepository.findOne({
      where: { id: itemId, orderId },
    });

    if (!item) {
      throw new NotFoundException(`Order item with ID ${itemId} not found`);
    }

    Object.assign(item, updateItemDto);

    // 重新计算小计
    if (updateItemDto.unitPrice !== undefined || updateItemDto.quantity !== undefined) {
      const unitPrice = updateItemDto.unitPrice !== undefined ? updateItemDto.unitPrice : item.unitPrice;
      const quantity = updateItemDto.quantity !== undefined ? updateItemDto.quantity : item.quantity;
      item.subtotal = unitPrice * quantity;
    }

    await this.orderItemsRepository.save(item);

    // 重新计算订单总金额
    order.calculateTotals();

    return this.ordersRepository.save(order);
  }

  /**
   * 删除订单项
   */
  async removeItem(orderId: string, itemId: string): Promise<Order> {
    const order = await this.findOne(orderId);

    const item = await this.orderItemsRepository.findOne({
      where: { id: itemId, orderId },
    });

    if (!item) {
      throw new NotFoundException(`Order item with ID ${itemId} not found`);
    }

    await this.orderItemsRepository.remove(item);

    // 从订单的items数组中移除
    if (order.items) {
      order.items = order.items.filter(item => item.id !== itemId);
    }

    // 重新计算订单总金额
    order.calculateTotals();

    return this.ordersRepository.save(order);
  }

  /**
   * 统计订单数量
   */
  async count(): Promise<{
    total: number;
    byStatus: Record<OrderStatus, number>;
    byPaymentStatus: Record<PaymentStatus, number>;
  }> {
    const total = await this.ordersRepository.count();
    const byStatus = {} as Record<OrderStatus, number>;
    const byPaymentStatus = {} as Record<PaymentStatus, number>;

    const statuses = Object.values(OrderStatus);
    const paymentStatuses = Object.values(PaymentStatus);

    for (const status of statuses) {
      byStatus[status] = await this.ordersRepository.count({ where: { status } });
    }

    for (const paymentStatus of paymentStatuses) {
      byPaymentStatus[paymentStatus] = await this.ordersRepository.count({ where: { paymentStatus } });
    }

    return { total, byStatus, byPaymentStatus };
  }

  /**
   * 获取收入统计
   */
  async getRevenueStats(timeRange: 'day' | 'week' | 'month' | 'year' = 'month'): Promise<{
    totalRevenue: number;
    averageOrderValue: number;
    orderCount: number;
    trend: Array<{ period: string; revenue: number; orders: number }>;
  }> {
    // 计算时间段
    const now = new Date();
    let startDate = new Date();

    switch (timeRange) {
      case 'day':
        startDate.setDate(now.getDate() - 1);
        break;
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
    }

    // 获取该时间段内的订单
    const orders = await this.ordersRepository.find({
      where: {
        createdAt: Between(startDate, now),
        status: OrderStatus.COMPLETED,
        paymentStatus: PaymentStatus.PAID,
      },
    });

    const totalRevenue = orders.reduce((sum, order) => sum + order.finalAmount, 0);
    const orderCount = orders.length;
    const averageOrderValue = orderCount > 0 ? totalRevenue / orderCount : 0;

    // 按时间段分组计算趋势（简化版，实际实现可能需要更复杂的时间分组）
    const trend = [
      {
        period: 'Current',
        revenue: totalRevenue,
        orders: orderCount,
      },
      {
        period: 'Previous',
        revenue: totalRevenue * 0.8, // 模拟数据，实际应该查询历史数据
        orders: Math.round(orderCount * 0.8),
      },
    ];

    return { totalRevenue, averageOrderValue, orderCount, trend };
  }

  /**
   * 获取最近创建的订单
   */
  async getRecentOrders(limit: number = 10): Promise<Order[]> {
    return this.ordersRepository.find({
      order: { createdAt: 'DESC' },
      take: limit,
      relations: ['customer'],
    });
  }

  /**
   * 生成订单号（如果客户端没有提供）
   */
  generateOrderNumber(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');

    return `ORD-${year}${month}${day}-${random}`;
  }
}