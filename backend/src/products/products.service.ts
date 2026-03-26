import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, FindOptionsOrder, Between, In } from 'typeorm';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product, ProductStatus } from './entities/product.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponse } from '../../common/dto/response.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
  ) {}

  /**
   * 创建新产品
   */
  async create(createProductDto: CreateProductDto): Promise<Product> {
    // 检查SKU是否已存在
    const existingProduct = await this.productsRepository.findOne({
      where: { sku: createProductDto.sku },
    });

    if (existingProduct) {
      throw new ConflictException('SKU already exists');
    }

    const product = this.productsRepository.create(createProductDto);
    return this.productsRepository.save(product);
  }

  /**
   * 查找所有产品（分页）
   */
  async findAll(paginationDto: PaginationDto): Promise<PaginatedResponse<Product>> {
    const { page = 1, limit = 20, search, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Product> = {
      status: ProductStatus.ACTIVE, // 默认只显示活跃产品
    };

    if (search) {
      where.name = Like(`%${search}%`);
    }

    const order: FindOptionsOrder<Product> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [products, total] = await this.productsRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
    });

    return new PaginatedResponse(
      products,
      page,
      limit,
      total,
      '/api/v1/products',
    );
  }

  /**
   * 根据ID查找产品
   */
  async findOne(id: string): Promise<Product> {
    const product = await this.productsRepository.findOne({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }

  /**
   * 根据SKU查找产品
   */
  async findBySku(sku: string): Promise<Product | null> {
    return this.productsRepository.findOne({
      where: { sku },
    });
  }

  /**
   * 根据ID数组查找多个产品
   */
  async findByIds(ids: string[]): Promise<Product[]> {
    return this.productsRepository.find({
      where: { id: In(ids) },
    });
  }

  /**
   * 搜索产品
   */
  async search(query: string, paginationDto: PaginationDto): Promise<PaginatedResponse<Product>> {
    const { page = 1, limit = 20, sortBy, sortOrder } = paginationDto;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Product> = {
      status: ProductStatus.ACTIVE,
    };

    // 搜索名称、SKU或描述
    if (query) {
      where.name = Like(`%${query}%`);
      // 如果需要同时搜索多个字段，可以使用OR条件
    }

    const order: FindOptionsOrder<Product> = {};
    if (sortBy) {
      order[sortBy] = sortOrder || 'ASC';
    } else {
      order.createdAt = 'DESC';
    }

    const [products, total] = await this.productsRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
    });

    return new PaginatedResponse(
      products,
      page,
      limit,
      total,
      `/api/v1/products/search?query=${encodeURIComponent(query)}`,
    );
  }

  /**
   * 更新产品
   */
  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);

    // 如果更新SKU，检查是否已存在
    if (updateProductDto.sku && updateProductDto.sku !== product.sku) {
      const existingProduct = await this.findBySku(updateProductDto.sku);
      if (existingProduct) {
        throw new ConflictException('SKU already exists');
      }
    }

    Object.assign(product, updateProductDto);
    return this.productsRepository.save(product);
  }

  /**
   * 删除产品（软删除）
   */
  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    await this.productsRepository.softRemove(product);
  }

  /**
   * 更新产品库存
   */
  async updateStock(id: string, quantity: number, operation: 'add' | 'subtract' | 'set' = 'set'): Promise<Product> {
    const product = await this.findOne(id);

    let newQuantity = product.stockQuantity;

    switch (operation) {
      case 'add':
        newQuantity += quantity;
        break;
      case 'subtract':
        newQuantity -= quantity;
        if (newQuantity < 0) {
          throw new BadRequestException('Insufficient stock');
        }
        break;
      case 'set':
        if (quantity < 0) {
          throw new BadRequestException('Stock quantity cannot be negative');
        }
        newQuantity = quantity;
        break;
    }

    product.stockQuantity = newQuantity;
    return this.productsRepository.save(product);
  }

  /**
   * 更改产品状态
   */
  async changeStatus(id: string, status: ProductStatus): Promise<Product> {
    const product = await this.findOne(id);
    product.status = status;
    return this.productsRepository.save(product);
  }

  /**
   * 检查产品库存是否充足
   */
  async checkStock(productId: string, quantity: number): Promise<boolean> {
    const product = await this.findOne(productId);
    return product.stockQuantity >= quantity;
  }

  /**
   * 减少产品库存（用于订单处理）
   */
  async reduceStock(productId: string, quantity: number): Promise<Product> {
    return this.updateStock(productId, quantity, 'subtract');
  }

  /**
   * 增加产品库存（用于补货）
   */
  async increaseStock(productId: string, quantity: number): Promise<Product> {
    return this.updateStock(productId, quantity, 'add');
  }

  /**
   * 统计产品数量
   */
  async count(): Promise<{
    total: number;
    byStatus: Record<ProductStatus, number>;
    byCategory: Record<string, number>;
  }> {
    const total = await this.productsRepository.count();
    const byStatus = {} as Record<ProductStatus, number>;
    const byCategory = {} as Record<string, number>;

    const statuses = Object.values(ProductStatus);

    for (const status of statuses) {
      byStatus[status] = await this.productsRepository.count({ where: { status } });
    }

    // 按分类统计（需要查询数据库获取所有分类）
    const categoryResult = await this.productsRepository
      .createQueryBuilder('product')
      .select('product.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .where('product.category IS NOT NULL')
      .groupBy('product.category')
      .getRawMany();

    categoryResult.forEach(row => {
      byCategory[row.category] = parseInt(row.count);
    });

    return { total, byStatus, byCategory };
  }

  /**
   * 获取低库存产品（库存低于阈值）
   */
  async getLowStockProducts(threshold: number = 10): Promise<Product[]> {
    return this.productsRepository.find({
      where: {
        stockQuantity: Between(1, threshold),
        status: ProductStatus.ACTIVE,
      },
      order: { stockQuantity: 'ASC' },
      take: 20,
    });
  }

  /**
   * 获取热销产品（最近30天销量最高）
   */
  async getTopSellingProducts(limit: number = 10): Promise<Product[]> {
    // 这里简化实现，实际应该关联订单项统计销量
    // 目前返回库存最少的（模拟热销）
    return this.productsRepository.find({
      where: { status: ProductStatus.ACTIVE },
      order: { stockQuantity: 'ASC' },
      take: limit,
    });
  }

  /**
   * 批量更新产品价格（按百分比）
   */
  async batchUpdatePrice(percentage: number, category?: string): Promise<{ updated: number }> {
    const query = this.productsRepository.createQueryBuilder('product');

    if (category) {
      query.where('product.category = :category', { category });
    }

    const products = await query.getMany();
    let updatedCount = 0;

    for (const product of products) {
      const newPrice = product.unitPrice * (1 + percentage / 100);
      product.unitPrice = parseFloat(newPrice.toFixed(2));
      await this.productsRepository.save(product);
      updatedCount++;
    }

    return { updated: updatedCount };
  }
}