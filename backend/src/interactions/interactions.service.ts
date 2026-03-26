import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, FindOptionsOrder, Between } from 'typeorm';
import { CreateInteractionDto } from './dto/create-interaction.dto';
import { UpdateInteractionDto } from './dto/update-interaction.dto';
import {
  Interaction,
  InteractionType,
  InteractionChannel,
  Sentiment,
} from './entities/interaction.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponse } from '../../common/dto/response.dto';

@Injectable()
export class InteractionsService {
  constructor(
    @InjectRepository(Interaction)
    private readonly interactionsRepository: Repository<Interaction>,
  ) {}

  /**
   * 创建新交互记录
   */
  async create(createInteractionDto: CreateInteractionDto): Promise<Interaction> {
    const interaction = this.interactionsRepository.create(createInteractionDto);
    return this.interactionsRepository.save(interaction);
  }

  /**
   * 查找所有交互记录（分页）
   */
  async findAll(paginationDto: PaginationDto): Promise<PaginatedResponse<Interaction>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Interaction> = {};

    if (search) {
      where.content = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Interaction> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [interactions, total] = await this.interactionsRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['customer', 'user'],
    });

    return new PaginatedResponse(
      interactions,
      page,
      limit,
      total,
      '/api/v1/interactions',
    );
  }

  /**
   * 根据ID查找交互记录
   */
  async findOne(id: string): Promise<Interaction> {
    const interaction = await this.interactionsRepository.findOne({
      where: { id },
      relations: ['customer', 'user'],
    });

    if (!interaction) {
      throw new NotFoundException(`Interaction with ID ${id} not found`);
    }

    return interaction;
  }

  /**
   * 根据客户ID查找交互记录（分页）
   */
  async findByCustomerId(customerId: string, paginationDto: PaginationDto): Promise<PaginatedResponse<Interaction>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Interaction> = { customerId };

    if (search) {
      where.content = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Interaction> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [interactions, total] = await this.interactionsRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['customer', 'user'],
    });

    return new PaginatedResponse(
      interactions,
      page,
      limit,
      total,
      `/api/v1/customers/${customerId}/interactions`,
    );
  }

  /**
   * 根据用户ID查找交互记录（分页）
   */
  async findByUserId(userId: string, paginationDto: PaginationDto): Promise<PaginatedResponse<Interaction>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Interaction> = { userId };

    if (search) {
      where.content = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Interaction> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [interactions, total] = await this.interactionsRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['customer', 'user'],
    });

    return new PaginatedResponse(
      interactions,
      page,
      limit,
      total,
      `/api/v1/users/${userId}/interactions`,
    );
  }

  /**
   * 更新交互记录
   */
  async update(id: string, updateInteractionDto: UpdateInteractionDto): Promise<Interaction> {
    const interaction = await this.findOne(id);
    Object.assign(interaction, updateInteractionDto);
    return this.interactionsRepository.save(interaction);
  }

  /**
   * 删除交互记录
   */
  async remove(id: string): Promise<void> {
    const interaction = await this.findOne(id);
    await this.interactionsRepository.remove(interaction);
  }

  /**
   * 更新交互记录情感分析
   */
  async updateSentiment(id: string, sentiment: Sentiment): Promise<Interaction> {
    const interaction = await this.findOne(id);
    interaction.sentiment = sentiment;
    return this.interactionsRepository.save(interaction);
  }

  /**
   * 统计交互记录数量
   */
  async count(): Promise<{
    total: number;
    byType: Record<InteractionType, number>;
    byChannel: Record<InteractionChannel, number>;
    bySentiment: Record<Sentiment | 'unknown', number>;
  }> {
    const total = await this.interactionsRepository.count();
    const byType = {} as Record<InteractionType, number>;
    const byChannel = {} as Record<InteractionChannel, number>;
    const bySentiment = {} as Record<Sentiment | 'unknown', number>;

    const types = Object.values(InteractionType);
    const channels = Object.values(InteractionChannel);
    const sentiments = Object.values(Sentiment);

    for (const type of types) {
      byType[type] = await this.interactionsRepository.count({ where: { type } });
    }

    for (const channel of channels) {
      byChannel[channel] = await this.interactionsRepository.count({ where: { channel } });
    }

    // 按情感统计
    for (const sentiment of sentiments) {
      bySentiment[sentiment] = await this.interactionsRepository.count({ where: { sentiment } });
    }

    // 统计未设置情感的数量
    bySentiment['unknown'] = await this.interactionsRepository.count({ where: { sentiment: null } });

    return { total, byType, byChannel, bySentiment };
  }

  /**
   * 获取情感分析统计
   */
  async getSentimentStats(timeRange: 'day' | 'week' | 'month' | 'year' = 'month'): Promise<{
    positive: number;
    neutral: number;
    negative: number;
    unknown: number;
    total: number;
    positiveRate: number;
    negativeRate: number;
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

    // 获取该时间段内的交互记录
    const interactions = await this.interactionsRepository.find({
      where: {
        createdAt: Between(startDate, now),
      },
      select: ['sentiment'],
    });

    let positive = 0;
    let neutral = 0;
    let negative = 0;
    let unknown = 0;

    interactions.forEach(interaction => {
      if (!interaction.sentiment) {
        unknown++;
      } else if (interaction.sentiment === Sentiment.POSITIVE) {
        positive++;
      } else if (interaction.sentiment === Sentiment.NEUTRAL) {
        neutral++;
      } else if (interaction.sentiment === Sentiment.NEGATIVE) {
        negative++;
      }
    });

    const total = interactions.length;
    const positiveRate = total > 0 ? (positive / total) * 100 : 0;
    const negativeRate = total > 0 ? (negative / total) * 100 : 0;

    return {
      positive,
      neutral,
      negative,
      unknown,
      total,
      positiveRate,
      negativeRate,
    };
  }

  /**
   * 获取最近的交互记录
   */
  async getRecentInteractions(limit: number = 20): Promise<Interaction[]> {
    return this.interactionsRepository.find({
      order: { createdAt: 'DESC' },
      take: limit,
      relations: ['customer', 'user'],
    });
  }

  /**
   * 获取客户交互时间线
   */
  async getCustomerTimeline(customerId: string, limit: number = 50): Promise<Interaction[]> {
    return this.interactionsRepository.find({
      where: { customerId },
      order: { createdAt: 'DESC' },
      take: limit,
      relations: ['user'],
    });
  }

  /**
   * 批量更新交互记录情感
   */
  async batchUpdateSentiment(ids: string[], sentiment: Sentiment): Promise<{ updated: number }> {
    const result = await this.interactionsRepository
      .createQueryBuilder()
      .update(Interaction)
      .set({ sentiment })
      .where('id IN (:...ids)', { ids })
      .execute();

    return { updated: result.affected || 0 };
  }
}