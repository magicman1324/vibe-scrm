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
import { TagsService } from './tags.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { Tag } from './entities/tag.entity';
import { Customer } from '../customers/entities/customer.entity';
import { PaginationDto, SortOrder } from '../../common/dto/pagination.dto';
import { PaginatedResponse, ApiPaginatedResponse } from '../../common/dto/response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('tags')
@Controller('tags')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '创建标签' })
  @ApiResponse({ status: 201, description: '标签创建成功' })
  @ApiResponse({ status: 409, description: '标签名称已存在' })
  async create(@Body() createTagDto: CreateTagDto): Promise<Tag> {
    return this.tagsService.create(createTagDto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取标签列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Tag),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findAll(@Query() paginationDto: PaginationDto): Promise<PaginatedResponse<Tag>> {
    return this.tagsService.findAll(paginationDto);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '根据ID获取标签' })
  @ApiResponse({ status: 200, description: '返回标签信息' })
  @ApiResponse({ status: 404, description: '标签不存在' })
  async findOne(@Param('id') id: string): Promise<Tag> {
    return this.tagsService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '更新标签信息' })
  @ApiResponse({ status: 200, description: '标签更新成功' })
  @ApiResponse({ status: 404, description: '标签不存在' })
  @ApiResponse({ status: 409, description: '标签名称已存在' })
  async update(
    @Param('id') id: string,
    @Body() updateTagDto: UpdateTagDto,
  ): Promise<Tag> {
    return this.tagsService.update(id, updateTagDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '删除标签' })
  @ApiResponse({ status: 204, description: '标签删除成功' })
  @ApiResponse({ status: 404, description: '标签不存在' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.tagsService.remove(id);
  }

  @Post(':id/customers/:customerId')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '为客户打标签' })
  @ApiResponse({ status: 201, description: '标签添加成功' })
  @ApiResponse({ status: 404, description: '标签或客户不存在' })
  @ApiResponse({ status: 409, description: '客户已有此标签' })
  async tagCustomer(
    @Param('id') id: string,
    @Param('customerId') customerId: string,
    @Request() req,
  ) {
    const assignedBy = req.user.id;
    return this.tagsService.tagCustomer(id, customerId, assignedBy);
  }

  @Delete(':id/customers/:customerId')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '移除客户标签' })
  @ApiResponse({ status: 204, description: '标签移除成功' })
  @ApiResponse({ status: 404, description: '标签或客户不存在，或客户没有此标签' })
  async untagCustomer(
    @Param('id') id: string,
    @Param('customerId') customerId: string,
  ): Promise<void> {
    return this.tagsService.untagCustomer(id, customerId);
  }

  @Get(':id/customers')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取标签的客户列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Customer),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async getTagCustomers(
    @Param('id') id: string,
    @Query() paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Customer>> {
    return this.tagsService.getTagCustomers(id, paginationDto);
  }

  @Get('category/:category')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '根据分类获取标签' })
  @ApiResponse({ status: 200, description: '返回分类下的标签列表' })
  async findByCategory(@Param('category') category: string) {
    return this.tagsService.findByCategory(category);
  }

  @Get('stats/count')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取标签统计' })
  @ApiResponse({ status: 200, description: '返回标签统计信息' })
  async countTags() {
    return this.tagsService.count();
  }

  @Post('batch/create')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '批量创建标签' })
  @ApiResponse({ status: 201, description: '批量创建成功' })
  async batchCreate(@Body('tagNames') tagNames: string[]) {
    return this.tagsService.batchCreate(tagNames);
  }
}