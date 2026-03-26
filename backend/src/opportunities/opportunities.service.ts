import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, FindOptionsOrder, Between } from 'typeorm';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { Opportunity, OpportunityStage, OpportunityStatus } from './entities/opportunity.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponse } from '../../common/dto/response.dto';

@Injectable()
export class OpportunitiesService {
  constructor(
    @InjectRepository(Opportunity)
    private readonly opportunitiesRepository: Repository<Opportunity>,
  ) {}

  /**
   * 创建新销售机会
   */
  async create(createOpportunityDto: CreateOpportunityDto): Promise<Opportunity> {
    const opportunity = this.opportunitiesRepository.create(createOpportunityDto);
    return this.opportunitiesRepository.save(opportunity);
  }

  /**
   * 查找所有销售机会（分页）
   */
  async findAll(paginationDto: PaginationDto): Promise<PaginatedResponse<Opportunity>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Opportunity> = {};

    if (search) {
      where.title = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Opportunity> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [opportunities, total] = await this.opportunitiesRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['customer', 'assignedUser', 'order'],
    });

    return new PaginatedResponse(
      opportunities,
      page,
      limit,
      total,
      '/api/v1/opportunities',
    );
  }

  /**
   * 根据ID查找销售机会
   */
  async findOne(id: string): Promise<Opportunity> {
    const opportunity = await this.opportunitiesRepository.findOne({
      where: { id },
      relations: ['customer', 'assignedUser', 'order'],
    });

    if (!opportunity) {
      throw new NotFoundException(`Opportunity with ID ${id} not found`);
    }

    return opportunity;
  }

  /**
   * 根据客户ID查找销售机会
   */
  async findByCustomerId(customerId: string, paginationDto: PaginationDto): Promise<PaginatedResponse<Opportunity>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Opportunity> = { customerId };

    if (search) {
      where.title = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Opportunity> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [opportunities, total] = await this.opportunitiesRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['customer', 'assignedUser', 'order'],
    });

    return new PaginatedResponse(
      opportunities,
      page,
      limit,
      total,
      `/api/v1/customers/${customerId}/opportunities`,
    );
  }

  /**
   * 根据负责人ID查找销售机会
   */
  async findByAssignedTo(userId: string, paginationDto: PaginationDto): Promise<PaginatedResponse<Opportunity>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Opportunity> = { assignedTo: userId };

    if (search) {
      where.title = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Opportunity> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [opportunities, total] = await this.opportunitiesRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['customer', 'assignedUser', 'order'],
    });

    return new PaginatedResponse(
      opportunities,
      page,
      limit,
      total,
      `/api/v1/users/${userId}/opportunities`,
    );
  }

  /**
   * 更新销售机会
   */
  async update(id: string, updateOpportunityDto: UpdateOpportunityDto): Promise<Opportunity> {
    const opportunity = await this.findOne(id);

    // 如果更新状态为赢单或输单，设置实际关闭日期
    if (updateOpportunityDto.status) {
      if (updateOpportunityDto.status === OpportunityStatus.WON || updateOpportunityDto.status === OpportunityStatus.LOST) {
        opportunity.actualCloseDate = new Date();
      }
    }

    Object.assign(opportunity, updateOpportunityDto);
    return this.opportunitiesRepository.save(opportunity);
  }

  /**
   * 删除销售机会（软删除）
   */
  async remove(id: string): Promise<void> {
    const opportunity = await this.findOne(id);
    await this.opportunitiesRepository.softRemove(opportunity);
  }

  /**
   * 更改销售机会阶段
   */
  async changeStage(id: string, stage: OpportunityStage): Promise<Opportunity> {
    const opportunity = await this.findOne(id);
    opportunity.stage = stage;
    return this.opportunitiesRepository.save(opportunity);
  }

  /**
   * 更改销售机会状态
   */
  async changeStatus(id: string, status: OpportunityStatus): Promise<Opportunity> {
    const opportunity = await this.findOne(id);
    opportunity.status = status;

    if (status === OpportunityStatus.WON || status === OpportunityStatus.LOST) {
      opportunity.actualCloseDate = new Date();
    }

    return this.opportunitiesRepository.save(opportunity);
  }

  /**
   * 分配销售机会给用户
   */
  async assignTo(id: string, userId: string): Promise<Opportunity> {
    const opportunity = await this.findOne(id);
    opportunity.assignedTo = userId;
    return this.opportunitiesRepository.save(opportunity);
  }

  /**
   * 更新销售机会金额
   */
  async updateAmount(id: string, amount: number): Promise<Opportunity> {
    if (amount < 0) {
      throw new BadRequestException('Amount cannot be negative');
    }

    const opportunity = await this.findOne(id);
    opportunity.amount = amount;
    return this.opportunitiesRepository.save(opportunity);
  }

  /**
   * 更新销售机会成功率
   */
  async updateProbability(id: string, probability: number): Promise<Opportunity> {
    if (probability < 0 || probability > 100) {
      throw new BadRequestException('Probability must be between 0 and 100');
    }

    const opportunity = await this.findOne(id);
    opportunity.probability = probability;
    return this.opportunitiesRepository.save(opportunity);
  }

  /**
   * 统计销售机会数量
   */
  async count(): Promise<{
    total: number;
    byStage: Record<OpportunityStage, number>;
    byStatus: Record<OpportunityStatus, number>;
  }> {
    const total = await this.opportunitiesRepository.count();
    const byStage = {} as Record<OpportunityStage, number>;
    const byStatus = {} as Record<OpportunityStatus, number>;

    const stages = Object.values(OpportunityStage);
    const statuses = Object.values(OpportunityStatus);

    for (const stage of stages) {
      byStage[stage] = await this.opportunitiesRepository.count({ where: { stage } });
    }

    for (const status of statuses) {
      byStatus[status] = await this.opportunitiesRepository.count({ where: { status } });
    }

    return { total, byStage, byStatus };
  }

  /**
   * 获取销售管道分析
   */
  async getPipelineAnalysis(): Promise<{
    totalValue: number;
    weightedValue: number;
    stageValues: Record<OpportunityStage, number>;
    stageCounts: Record<OpportunityStage, number>;
  }> {
    const opportunities = await this.opportunitiesRepository.find({
      where: { status: OpportunityStatus.ACTIVE },
      select: ['stage', 'amount', 'probability'],
    });

    const stageValues = {} as Record<OpportunityStage, number>;
    const stageCounts = {} as Record<OpportunityStage, number>;
    let totalValue = 0;
    let weightedValue = 0;

    // 初始化
    Object.values(OpportunityStage).forEach(stage => {
      stageValues[stage] = 0;
      stageCounts[stage] = 0;
    });

    opportunities.forEach(opp => {
      const amount = opp.amount || 0;
      const probability = opp.probability || 0;

      totalValue += amount;
      weightedValue += amount * (probability / 100);
      stageValues[opp.stage] += amount;
      stageCounts[opp.stage] += 1;
    });

    return { totalValue, weightedValue, stageValues, stageCounts };
  }

  /**
   * 获取即将关闭的机会（未来30天）
   */
  async getUpcomingOpportunities(days: number = 30): Promise<Opportunity[]> {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);

    return this.opportunitiesRepository.find({
      where: {
        expectedCloseDate: Between(startDate, endDate),
        status: OpportunityStatus.ACTIVE,
      },
      relations: ['customer', 'assignedUser'],
      order: { expectedCloseDate: 'ASC' },
      take: 100,
    });
  }
}