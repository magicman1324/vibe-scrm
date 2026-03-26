import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, FindOptionsOrder, DataSource } from 'typeorm';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { Team, TeamStatus } from './entities/team.entity';
import { TeamMember, TeamMemberRole } from './entities/team-member.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponse } from '../../common/dto/response.dto';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team)
    private readonly teamsRepository: Repository<Team>,
    @InjectRepository(TeamMember)
    private readonly teamMembersRepository: Repository<TeamMember>,
    private dataSource: DataSource,
  ) {}

  /**
   * 创建新团队
   */
  async create(createTeamDto: CreateTeamDto): Promise<Team> {
    // 检查团队名称是否已存在
    const existingTeam = await this.teamsRepository.findOne({
      where: { name: createTeamDto.name },
    });

    if (existingTeam) {
      throw new ConflictException('Team name already exists');
    }

    const team = this.teamsRepository.create(createTeamDto);
    return this.teamsRepository.save(team);
  }

  /**
   * 查找所有团队（分页）
   */
  async findAll(paginationDto: PaginationDto): Promise<PaginatedResponse<Team>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Team> = {};

    if (search) {
      where.name = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Team> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [teams, total] = await this.teamsRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['manager', 'members', 'members.user'],
    });

    return new PaginatedResponse(
      teams,
      page,
      limit,
      total,
      '/api/v1/teams',
    );
  }

  /**
   * 根据ID查找团队
   */
  async findOne(id: string): Promise<Team> {
    const team = await this.teamsRepository.findOne({
      where: { id },
      relations: ['manager', 'members', 'members.user'],
    });

    if (!team) {
      throw new NotFoundException(`Team with ID ${id} not found`);
    }

    return team;
  }

  /**
   * 更新团队
   */
  async update(id: string, updateTeamDto: UpdateTeamDto): Promise<Team> {
    const team = await this.findOne(id);

    // 如果更新团队名称，检查是否已存在
    if (updateTeamDto.name && updateTeamDto.name !== team.name) {
      const existingTeam = await this.teamsRepository.findOne({
        where: { name: updateTeamDto.name },
      });
      if (existingTeam) {
        throw new ConflictException('Team name already exists');
      }
    }

    Object.assign(team, updateTeamDto);
    return this.teamsRepository.save(team);
  }

  /**
   * 删除团队（软删除）
   */
  async remove(id: string): Promise<void> {
    const team = await this.findOne(id);
    await this.teamsRepository.softRemove(team);
  }

  /**
   * 更改团队状态
   */
  async changeStatus(id: string, status: TeamStatus): Promise<Team> {
    const team = await this.findOne(id);
    team.status = status;
    return this.teamsRepository.save(team);
  }

  /**
   * 添加团队成员
   */
  async addMember(teamId: string, userId: string, role: TeamMemberRole = TeamMemberRole.MEMBER): Promise<Team> {
    const team = await this.findOne(teamId);

    // 检查是否已是成员
    const existingMember = await this.teamMembersRepository.findOne({
      where: { teamId, userId },
    });

    if (existingMember) {
      throw new ConflictException('User is already a member of this team');
    }

    const teamMember = this.teamMembersRepository.create({
      teamId,
      userId,
      role,
    });

    await this.teamMembersRepository.save(teamMember);

    // 重新加载团队以获取更新后的成员列表
    return this.findOne(teamId);
  }

  /**
   * 移除团队成员
   */
  async removeMember(teamId: string, userId: string): Promise<Team> {
    const team = await this.findOne(teamId);

    const member = await this.teamMembersRepository.findOne({
      where: { teamId, userId },
    });

    if (!member) {
      throw new NotFoundException('User is not a member of this team');
    }

    // 如果是团队经理，不能移除
    if (team.managerId === userId) {
      throw new BadRequestException('Cannot remove team manager. Change manager first.');
    }

    await this.teamMembersRepository.remove(member);

    return this.findOne(teamId);
  }

  /**
   * 更改团队成员角色
   */
  async changeMemberRole(teamId: string, userId: string, role: TeamMemberRole): Promise<Team> {
    const team = await this.findOne(teamId);

    const member = await this.teamMembersRepository.findOne({
      where: { teamId, userId },
    });

    if (!member) {
      throw new NotFoundException('User is not a member of this team');
    }

    member.role = role;
    await this.teamMembersRepository.save(member);

    return this.findOne(teamId);
  }

  /**
   * 设置团队经理
   */
  async setManager(teamId: string, userId: string): Promise<Team> {
    const team = await this.findOne(teamId);

    // 确保用户是团队成员
    const member = await this.teamMembersRepository.findOne({
      where: { teamId, userId },
    });

    if (!member) {
      throw new BadRequestException('User must be a team member before becoming manager');
    }

    team.managerId = userId;
    return this.teamsRepository.save(team);
  }

  /**
   * 获取用户所属的团队
   */
  async getUserTeams(userId: string, paginationDto: PaginationDto): Promise<PaginatedResponse<Team>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    // 首先获取用户所在的团队ID
    const teamMembers = await this.teamMembersRepository.find({
      where: { userId },
      select: ['teamId'],
    });

    const teamIds = teamMembers.map(tm => tm.teamId);

    if (teamIds.length === 0) {
      return new PaginatedResponse([], page, limit, 0, `/api/v1/users/${userId}/teams`);
    }

    const where: FindOptionsWhere<Team> = { id: teamIds };

    if (search) {
      where.name = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Team> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [teams, total] = await this.teamsRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
      relations: ['manager', 'members'],
    });

    return new PaginatedResponse(
      teams,
      page,
      limit,
      total,
      `/api/v1/users/${userId}/teams`,
    );
  }

  /**
   * 统计团队数量
   */
  async count(): Promise<{
    total: number;
    byStatus: Record<TeamStatus, number>;
    activeTeams: number;
    inactiveTeams: number;
  }> {
    const total = await this.teamsRepository.count();
    const byStatus = {} as Record<TeamStatus, number>;

    const statuses = Object.values(TeamStatus);

    for (const status of statuses) {
      byStatus[status] = await this.teamsRepository.count({ where: { status } });
    }

    const activeTeams = byStatus[TeamStatus.ACTIVE] || 0;
    const inactiveTeams = byStatus[TeamStatus.INACTIVE] || 0;

    return { total, byStatus, activeTeams, inactiveTeams };
  }

  /**
   * 获取团队绩效（简化版，实际应关联销售数据）
   */
  async getTeamPerformance(teamId: string, timeRange: 'month' | 'quarter' | 'year' = 'month'): Promise<{
    teamId: string;
    teamName: string;
    memberCount: number;
    activeMembers: number;
    performanceScore: number;
    metrics: {
      opportunitiesCreated: number;
      opportunitiesClosed: number;
      revenueGenerated: number;
      customerSatisfaction: number;
    };
  }> {
    const team = await this.findOne(teamId);

    // 这里简化实现，实际应该查询关联的销售数据
    // 模拟绩效数据
    const performanceScore = 85; // 模拟绩效分数
    const activeMembers = team.members ? team.members.length : 0;

    return {
      teamId: team.id,
      teamName: team.name,
      memberCount: activeMembers,
      activeMembers,
      performanceScore,
      metrics: {
        opportunitiesCreated: 25, // 模拟数据
        opportunitiesClosed: 18,
        revenueGenerated: 150000,
        customerSatisfaction: 4.2,
      },
    };
  }

  /**
   * 获取所有团队绩效概览
   */
  async getAllTeamsPerformance(): Promise<Array<{
    teamId: string;
    teamName: string;
    managerName: string;
    memberCount: number;
    performanceScore: number;
    status: TeamStatus;
  }>> {
    const teams = await this.teamsRepository.find({
      relations: ['manager', 'members'],
    });

    return teams.map(team => ({
      teamId: team.id,
      teamName: team.name,
      managerName: team.manager ? team.manager.fullName || team.manager.username : '未设置',
      memberCount: team.members ? team.members.length : 0,
      performanceScore: 70 + Math.random() * 30, // 随机模拟60-100分
      status: team.status,
    }));
  }
}