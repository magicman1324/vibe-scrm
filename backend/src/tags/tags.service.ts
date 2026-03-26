import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, FindOptionsOrder, In } from 'typeorm';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { Tag } from './entities/tag.entity';
import { CustomerTag } from '../customers/entities/customer-tag.entity';
import { Customer } from '../customers/entities/customer.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponse } from '../../common/dto/response.dto';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private readonly tagsRepository: Repository<Tag>,
    @InjectRepository(CustomerTag)
    private readonly customerTagsRepository: Repository<CustomerTag>,
    @InjectRepository(Customer)
    private readonly customersRepository: Repository<Customer>,
  ) {}

  /**
   * 创建新标签
   */
  async create(createTagDto: CreateTagDto): Promise<Tag> {
    // 检查标签名称是否已存在
    const existingTag = await this.tagsRepository.findOne({
      where: { name: createTagDto.name },
    });

    if (existingTag) {
      throw new ConflictException('Tag name already exists');
    }

    const tag = this.tagsRepository.create(createTagDto);
    return this.tagsRepository.save(tag);
  }

  /**
   * 查找所有标签（分页）
   */
  async findAll(paginationDto: PaginationDto): Promise<PaginatedResponse<Tag>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Tag> = {};

    if (search) {
      where.name = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Tag> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [tags, total] = await this.tagsRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['customers'],
    });

    return new PaginatedResponse(
      tags,
      page,
      limit,
      total,
      '/api/v1/tags',
    );
  }

  /**
   * 根据ID查找标签
   */
  async findOne(id: string): Promise<Tag> {
    const tag = await this.tagsRepository.findOne({
      where: { id },
      relations: ['customers', 'customerTags'],
    });

    if (!tag) {
      throw new NotFoundException(`Tag with ID ${id} not found`);
    }

    return tag;
  }

  /**
   * 根据名称查找标签
   */
  async findByName(name: string): Promise<Tag | null> {
    return this.tagsRepository.findOne({
      where: { name },
    });
  }

  /**
   * 更新标签
   */
  async update(id: string, updateTagDto: UpdateTagDto): Promise<Tag> {
    const tag = await this.findOne(id);

    // 如果更新标签名称，检查是否已存在
    if (updateTagDto.name && updateTagDto.name !== tag.name) {
      const existingTag = await this.findByName(updateTagDto.name);
      if (existingTag) {
        throw new ConflictException('Tag name already exists');
      }
    }

    Object.assign(tag, updateTagDto);
    return this.tagsRepository.save(tag);
  }

  /**
   * 删除标签
   */
  async remove(id: string): Promise<void> {
    const tag = await this.findOne(id);
    await this.tagsRepository.remove(tag);
  }

  /**
   * 为客户打标签
   */
  async tagCustomer(tagId: string, customerId: string, assignedBy?: string): Promise<CustomerTag> {
    // 检查标签是否存在
    const tag = await this.findOne(tagId);

    // 检查客户是否存在
    const customer = await this.customersRepository.findOne({
      where: { id: customerId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${customerId} not found`);
    }

    // 检查是否已经打过此标签
    const existingCustomerTag = await this.customerTagsRepository.findOne({
      where: { tagId, customerId },
    });

    if (existingCustomerTag) {
      throw new ConflictException('Customer already has this tag');
    }

    const customerTag = this.customerTagsRepository.create({
      tagId,
      customerId,
      assignedBy,
    });

    return this.customerTagsRepository.save(customerTag);
  }

  /**
   * 移除客户标签
   */
  async untagCustomer(tagId: string, customerId: string): Promise<void> {
    const customerTag = await this.customerTagsRepository.findOne({
      where: { tagId, customerId },
    });

    if (!customerTag) {
      throw new NotFoundException('Customer does not have this tag');
    }

    await this.customerTagsRepository.remove(customerTag);
  }

  /**
   * 获取标签的客户列表（分页）
   */
  async getTagCustomers(tagId: string, paginationDto: PaginationDto): Promise<PaginatedResponse<Customer>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    // 首先获取打有此标签的客户ID
    const customerTags = await this.customerTagsRepository.find({
      where: { tagId },
      select: ['customerId'],
    });

    const customerIds = customerTags.map(ct => ct.customerId);

    if (customerIds.length === 0) {
      return new PaginatedResponse([], page, limit, 0, `/api/v1/tags/${tagId}/customers`);
    }

    const where: FindOptionsWhere<Customer> = { id: In(customerIds) };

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
      relations: ['user'],
    });

    return new PaginatedResponse(
      customers,
      page,
      limit,
      total,
      `/api/v1/tags/${tagId}/customers`,
    );
  }

  /**
   * 根据分类获取标签
   */
  async findByCategory(category: string): Promise<Tag[]> {
    return this.tagsRepository.find({
      where: { category },
      order: { name: 'ASC' },
    });
  }

  /**
   * 统计标签数量
   */
  async count(): Promise<{
    total: number;
    byCategory: Record<string, number>;
    topTags: Array<{ tag: Tag; customerCount: number }>;
  }> {
    const total = await this.tagsRepository.count();
    const byCategory = {} as Record<string, number>;

    // 按分类统计
    const categoryResult = await this.tagsRepository
      .createQueryBuilder('tag')
      .select('tag.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .where('tag.category IS NOT NULL')
      .groupBy('tag.category')
      .getRawMany();

    categoryResult.forEach(row => {
      byCategory[row.category] = parseInt(row.count);
    });

    // 获取最常用的标签（客户数最多的前10个）
    const topTagsRaw = await this.customerTagsRepository
      .createQueryBuilder('customer_tag')
      .select('customer_tag.tag_id', 'tagId')
      .addSelect('COUNT(*)', 'customerCount')
      .groupBy('customer_tag.tag_id')
      .orderBy('COUNT(*)', 'DESC')
      .limit(10)
      .getRawMany();

    const topTags = [];
    for (const raw of topTagsRaw) {
      const tag = await this.tagsRepository.findOne({
        where: { id: raw.tagId },
      });
      if (tag) {
        topTags.push({
          tag,
          customerCount: parseInt(raw.customerCount),
        });
      }
    }

    return { total, byCategory, topTags };
  }

  /**
   * 批量创建标签
   */
  async batchCreate(tagNames: string[]): Promise<Tag[]> {
    const existingTags = await this.tagsRepository.find({
      where: { name: In(tagNames) },
    });

    const existingNames = existingTags.map(tag => tag.name);
    const newTagNames = tagNames.filter(name => !existingNames.includes(name));

    const newTags = newTagNames.map(name =>
      this.tagsRepository.create({ name }),
    );

    return this.tagsRepository.save(newTags);
  }
}