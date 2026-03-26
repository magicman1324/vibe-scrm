import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, FindOptionsOrder } from 'typeorm';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { Customer, CustomerSource, CustomerStatus } from './entities/customer.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponse } from '../../common/dto/response.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private readonly customersRepository: Repository<Customer>,
  ) {}

  /**
   * 创建新客户
   */
  async create(createCustomerDto: CreateCustomerDto, userId: string): Promise<Customer> {
    // 检查邮箱是否已存在（如果邮箱不为空）
    if (createCustomerDto.email) {
      const existingCustomer = await this.customersRepository.findOne({
        where: { email: createCustomerDto.email },
      });

      if (existingCustomer) {
        throw new ConflictException('Email already exists');
      }
    }

    const customer = this.customersRepository.create({
      ...createCustomerDto,
      userId, // 分配当前登录用户为客户负责人
    });

    return this.customersRepository.save(customer);
  }

  /**
   * 查找所有客户（分页）
   */
  async findAll(paginationDto: PaginationDto): Promise<PaginatedResponse<Customer>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Customer> = {};

    if (search) {
      where.name = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Customer> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [customers, total] = await this.customersRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['user', 'opportunities', 'interactions', 'orders', 'tagObjects'],
    });

    return new PaginatedResponse(
      customers,
      page,
      limit,
      total,
      '/api/v1/customers',
    );
  }

  /**
   * 根据ID查找客户
   */
  async findOne(id: string): Promise<Customer> {
    const customer = await this.customersRepository.findOne({
      where: { id },
      relations: [
        'user',
        'opportunities',
        'interactions',
        'orders',
        'tagObjects',
        'customerTags',
        'customerTags.tag',
      ],
    });

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }

    return customer;
  }

  /**
   * 根据用户ID查找客户（某个负责人的客户）
   */
  async findByUserId(userId: string, paginationDto: PaginationDto): Promise<PaginatedResponse<Customer>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Customer> = { userId };

    if (search) {
      where.name = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Customer> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [customers, total] = await this.customersRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['user', 'opportunities', 'interactions', 'orders'],
    });

    return new PaginatedResponse(
      customers,
      page,
      limit,
      total,
      `/api/v1/users/${userId}/customers`,
    );
  }

  /**
   * 根据邮箱查找客户
   */
  async findByEmail(email: string): Promise<Customer | null> {
    return this.customersRepository.findOne({
      where: { email },
    });
  }

  /**
   * 更新客户
   */
  async update(id: string, updateCustomerDto: UpdateCustomerDto): Promise<Customer> {
    const customer = await this.findOne(id);

    // 如果更新邮箱，检查是否已存在
    if (updateCustomerDto.email && updateCustomerDto.email !== customer.email) {
      const existingCustomer = await this.findByEmail(updateCustomerDto.email);
      if (existingCustomer) {
        throw new ConflictException('Email already exists');
      }
    }

    Object.assign(customer, updateCustomerDto);
    return this.customersRepository.save(customer);
  }

  /**
   * 删除客户（软删除）
   */
  async remove(id: string): Promise<void> {
    const customer = await this.findOne(id);
    await this.customersRepository.softRemove(customer);
  }

  /**
   * 更改客户状态
   */
  async changeStatus(id: string, status: CustomerStatus): Promise<Customer> {
    const customer = await this.findOne(id);
    customer.status = status;
    return this.customersRepository.save(customer);
  }

  /**
   * 更改客户负责人
   */
  async changeOwner(id: string, userId: string): Promise<Customer> {
    const customer = await this.findOne(id);
    customer.userId = userId;
    return this.customersRepository.save(customer);
  }

  /**
   * 添加标签
   */
  async addTag(id: string, tag: string): Promise<Customer> {
    const customer = await this.findOne(id);

    if (!customer.tags) {
      customer.tags = [];
    }

    if (!customer.tags.includes(tag)) {
      customer.tags.push(tag);
    }

    return this.customersRepository.save(customer);
  }

  /**
   * 移除标签
   */
  async removeTag(id: string, tag: string): Promise<Customer> {
    const customer = await this.findOne(id);

    if (customer.tags) {
      const index = customer.tags.indexOf(tag);
      if (index > -1) {
        customer.tags.splice(index, 1);
      }
    }

    return this.customersRepository.save(customer);
  }

  /**
   * 统计客户数量
   */
  async count(): Promise<{
    total: number;
    byStatus: Record<CustomerStatus, number>;
    bySource: Record<CustomerSource, number>;
  }> {
    const total = await this.customersRepository.count();
    const byStatus = {} as Record<CustomerStatus, number>;
    const bySource = {} as Record<CustomerSource, number>;

    const statuses = Object.values(CustomerStatus);
    const sources = Object.values(CustomerSource);

    for (const status of statuses) {
      byStatus[status] = await this.customersRepository.count({ where: { status } });
    }

    for (const source of sources) {
      bySource[source] = await this.customersRepository.count({ where: { source } });
    }

    return { total, byStatus, bySource };
  }

  /**
   * 获取客户增长趋势（最近30天）
   */
  async getGrowthTrend(days: number = 30): Promise<Array<{ date: string; count: number }>> {
    const result = await this.customersRepository
      .createQueryBuilder('customer')
      .select(`DATE(customer.created_at)`, 'date')
      .addSelect('COUNT(*)', 'count')
      .where(`customer.created_at >= DATE_SUB(NOW(), INTERVAL :days DAY)`, { days })
      .groupBy(`DATE(customer.created_at)`)
      .orderBy(`DATE(customer.created_at)`, 'ASC')
      .getRawMany();

    return result.map((row) => ({
      date: row.date,
      count: parseInt(row.count),
    }));
  }
}