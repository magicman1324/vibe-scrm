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
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product, ProductStatus } from './entities/product.entity';
import { PaginationDto, SortOrder } from '../../common/dto/pagination.dto';
import { PaginatedResponse, ApiPaginatedResponse } from '../../common/dto/response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('products')
@Controller('products')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '创建产品' })
  @ApiResponse({ status: 201, description: '产品创建成功' })
  @ApiResponse({ status: 409, description: 'SKU已存在' })
  async create(@Body() createProductDto: CreateProductDto): Promise<Product> {
    return this.productsService.create(createProductDto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '获取产品列表' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Product),
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async findAll(@Query() paginationDto: PaginationDto): Promise<PaginatedResponse<Product>> {
    return this.productsService.findAll(paginationDto);
  }

  @Get('search')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '搜索产品' })
  @ApiResponse({
    status: 200,
    type: ApiPaginatedResponse(Product),
  })
  @ApiQuery({ name: 'query', required: true, type: String, description: '搜索关键词' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: SortOrder })
  async search(
    @Query('query') query: string,
    @Query() paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Product>> {
    return this.productsService.search(query, paginationDto);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER, UserRole.CUSTOMER_SERVICE)
  @ApiOperation({ summary: '根据ID获取产品' })
  @ApiResponse({ status: 200, description: '返回产品信息' })
  @ApiResponse({ status: 404, description: '产品不存在' })
  async findOne(@Param('id') id: string): Promise<Product> {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '更新产品信息' })
  @ApiResponse({ status: 200, description: '产品更新成功' })
  @ApiResponse({ status: 404, description: '产品不存在' })
  @ApiResponse({ status: 409, description: 'SKU已存在' })
  async update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    return this.productsService.update(id, updateProductDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '删除产品' })
  @ApiResponse({ status: 204, description: '产品删除成功' })
  @ApiResponse({ status: 404, description: '产品不存在' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.productsService.remove(id);
  }

  @Post(':id/stock')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '更新产品库存' })
  @ApiQuery({ name: 'operation', required: false, type: String, enum: ['add', 'subtract', 'set'], description: '操作类型，默认set' })
  @ApiResponse({ status: 200, description: '库存更新成功' })
  @ApiResponse({ status: 404, description: '产品不存在' })
  @ApiResponse({ status: 400, description: '库存不足或负数' })
  async updateStock(
    @Param('id') id: string,
    @Body('quantity') quantity: number,
    @Query('operation') operation: 'add' | 'subtract' | 'set' = 'set',
  ): Promise<Product> {
    return this.productsService.updateStock(id, quantity, operation);
  }

  @Post(':id/status')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '更改产品状态' })
  @ApiResponse({ status: 200, description: '状态更改成功' })
  @ApiResponse({ status: 404, description: '产品不存在' })
  async changeStatus(
    @Param('id') id: string,
    @Body('status') status: ProductStatus,
  ): Promise<Product> {
    return this.productsService.changeStatus(id, status);
  }

  @Get('stats/count')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取产品统计' })
  @ApiResponse({ status: 200, description: '返回产品统计信息' })
  async countProducts() {
    return this.productsService.count();
  }

  @Get('stats/low-stock')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '获取低库存产品' })
  @ApiQuery({ name: 'threshold', required: false, type: Number, description: '库存阈值，默认10' })
  @ApiResponse({ status: 200, description: '返回低库存产品列表' })
  async getLowStockProducts(@Query('threshold') threshold: number = 10) {
    return this.productsService.getLowStockProducts(threshold);
  }

  @Get('stats/top-selling')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.MANAGER)
  @ApiOperation({ summary: '获取热销产品' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '数量限制，默认10' })
  @ApiResponse({ status: 200, description: '返回热销产品列表' })
  async getTopSellingProducts(@Query('limit') limit: number = 10) {
    return this.productsService.getTopSellingProducts(limit);
  }

  @Post('batch/price')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: '批量更新产品价格' })
  @ApiQuery({ name: 'category', required: false, type: String, description: '产品分类，可选' })
  @ApiResponse({ status: 200, description: '批量更新成功' })
  async batchUpdatePrice(
    @Body('percentage') percentage: number,
    @Query('category') category?: string,
  ): Promise<{ updated: number }> {
    return this.productsService.batchUpdatePrice(percentage, category);
  }
}