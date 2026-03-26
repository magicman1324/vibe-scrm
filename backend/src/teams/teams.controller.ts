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
import { TeamsService } from './teams.service';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { Team, TeamStatus } from './entities/team.entity';
import { TeamMemberRole } from './entities/team-member.entity';
import { PaginationDto, SortOrder } from '../../common/dto/pagination.dto';
import { PaginatedResponse, ApiPaginatedResponse } from '../../common/dto/response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('teams')
@Controller('teams')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '创建团队' })
  @ApiResponse({ status: 201, description: '团队创建成功' })
  @ApiResponse({ status: 409, description: '团队名称已存在' })
  async create(@Body() createTeamDto: CreateTeamDto): Promise<Team> {
    return this.teamsService.create(createTeamDto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取团队列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Team),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findAll(@Query() paginationDto: PaginationDto): Promise<PaginatedResponse<Team>> {
    return this.teamsService.findAll(paginationDto);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '根据ID获取团队' })
  @ApiResponse({ status: 200, description: '返回团队信息' })
  @ApiResponse({ status: 404, description: '团队不存在' })
  async findOne(@Param('id') id: string): Promise<Team> {
    return this.teamsService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '更新团队信息' })
  @ApiResponse({ status: 200, description: '团队更新成功' })
  @ApiResponse({ status: 404, description: '团队不存在' })
  @ApiResponse({ status: 409, description: '团队名称已存在' })
  async update(
    @Param('id') id: string,
    @Body() updateTeamDto: UpdateTeamDto,
  ): Promise<Team> {
    return this.teamsService.update(id, updateTeamDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '删除团队' })
  @ApiResponse({ status: 204, description: '团队删除成功' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.teamsService.remove(id);
  }

  @Post(':id/status')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '更改团队状态' })
  @ApiResponse({ status: 200, description: '状态更改成功' })
  @ApiResponse({ status: 404, description: '团队不存在' })
  async changeStatus(
    @Param('id') id: string,
    @Body('status') status: TeamStatus,
  ): Promise<Team> {
    return this.teamsService.changeStatus(id, status);
  }

  @Post(':id/members')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '添加团队成员' })
  @ApiQuery({ name: 'role', required: false, type: String, enum: TeamMemberRole, description: '成员角色，默认member' })
  @ApiResponse({ status: 200, description: '成员添加成功' })
  @ApiResponse({ status: 404, description: '团队不存在' })
  @ApiResponse({ status: 409, description: '用户已是团队成员' })
  async addMember(
    @Param('id') id: string,
    @Body('userId') userId: string,
    @Query('role') role: TeamMemberRole = TeamMemberRole.MEMBER,
  ): Promise<Team> {
    return this.teamsService.addMember(id, userId, role);
  }

  @Delete(':id/members/:userId')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '移除团队成员' })
  @ApiResponse({ status: 200, description: '成员移除成功' })
  @ApiResponse({ status: 404, description: '团队不存在或用户不是成员' })
  async removeMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
  ): Promise<Team> {
    return this.teamsService.removeMember(id, userId);
  }

  @Post(':id/members/:userId/role')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '更改团队成员角色' })
  @ApiResponse({ status: 200, description: '角色更改成功' })
  @ApiResponse({ status: 404, description: '团队不存在或用户不是成员' })
  async changeMemberRole(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body('role') role: TeamMemberRole,
  ): Promise<Team> {
    return this.teamsService.changeMemberRole(id, userId, role);
  }

  @Post(':id/manager')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '设置团队经理' })
  @ApiResponse({ status: 200, description: '经理设置成功' })
  @ApiResponse({ status: 404, description: '团队不存在' })
  @ApiResponse({ status: 400, description: '用户必须是团队成员' })
  async setManager(
    @Param('id') id: string,
    @Body('userId') userId: string,
  ): Promise<Team> {
    return this.teamsService.setManager(id, userId);
  }

  @Get(':id/performance')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取团队绩效' })
  @ApiQuery({ name: 'timeRange', required: false, type: String, enum: ['month', 'quarter', 'year'], description: '时间范围，默认month' })
  @ApiResponse({ status: 200, description: '返回团队绩效数据' })
  async getTeamPerformance(
    @Param('id') id: string,
    @Query('timeRange') timeRange: 'month' | 'quarter' | 'year' = 'month',
  ) {
    return this.teamsService.getTeamPerformance(id, timeRange);
  }

  @Get('stats/count')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取团队统计' })
  @ApiResponse({ status: 200, description: '返回团队统计信息' })
  async countTeams() {
    return this.teamsService.count();
  }

  @Get('stats/performance')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取所有团队绩效概览' })
  @ApiResponse({ status: 200, description: '返回所有团队绩效数据' })
  async getAllTeamsPerformance() {
    return this.teamsService.getAllTeamsPerformance();
  }

  @Get('users/:userId/teams')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取用户所属的团队' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Team),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async getUserTeams(
    @Param('userId') userId: string,
    @Query() paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Team>> {
    return this.teamsService.getUserTeams(userId, paginationDto);
  }
}