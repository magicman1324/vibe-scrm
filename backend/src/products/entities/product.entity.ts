import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { OrderItem } from '../../orders/entities/order-item.entity';

export enum ProductStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  DISCONTINUED = 'discontinued',
}

@Entity('products')
export class Product {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'CRM-ENT-001' })
  @Column({ type: 'varchar', length: 100, unique: true })
  @Index({ unique: true })
  sku: string;

  @ApiProperty({ example: 'CRM软件企业版' })
  @Column({ type: 'varchar', length: 200 })
  name: string;

  @ApiProperty({ example: '企业级客户关系管理软件', required: false })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({ example: '软件', required: false })
  @Column({ type: 'varchar', length: 100, nullable: true })
  category: string;

  @ApiProperty({ example: 500.0 })
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  unitPrice: number;

  @ApiProperty({ example: 300.0, required: false })
  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  costPrice: number;

  @ApiProperty({ example: 100 })
  @Column({ type: 'integer', default: 0 })
  stockQuantity: number;

  @ApiProperty({ enum: ProductStatus, example: ProductStatus.ACTIVE })
  @Column({
    type: 'enum',
    enum: ProductStatus,
    default: ProductStatus.ACTIVE,
  })
  @Index()
  status: ProductStatus;

  @ApiProperty({ example: 'https://example.com/product.jpg', required: false })
  @Column({ type: 'varchar', length: 500, nullable: true })
  imageUrl: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ type: 'timestamp' })
  @Index()
  createdAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', required: false })
  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  @Index()
  deletedAt: Date;

  // 关系定义

  @OneToMany(() => OrderItem, (orderItem) => orderItem.product)
  orderItems: OrderItem[];

  // 计算属性

  get profitMargin(): number | null {
    if (this.costPrice && this.unitPrice > 0) {
      return ((this.unitPrice - this.costPrice) / this.unitPrice) * 100;
    }
    return null;
  }

  get totalValue(): number {
    return this.unitPrice * this.stockQuantity;
  }

  get isAvailable(): boolean {
    return this.status === ProductStatus.ACTIVE && this.stockQuantity > 0;
  }

  // 方法

  updateStock(quantity: number, operation: 'add' | 'subtract' | 'set' = 'set'): void {
    let newQuantity = this.stockQuantity;

    switch (operation) {
      case 'add':
        newQuantity += quantity;
        break;
      case 'subtract':
        newQuantity -= quantity;
        if (newQuantity < 0) {
          throw new Error('Insufficient stock');
        }
        break;
      case 'set':
        if (quantity < 0) {
          throw new Error('Stock quantity cannot be negative');
        }
        newQuantity = quantity;
        break;
    }

    this.stockQuantity = newQuantity;
    this.updatedAt = new Date();
  }

  updatePrice(newPrice: number): void {
    if (newPrice < 0) {
      throw new Error('Price cannot be negative');
    }
    this.unitPrice = newPrice;
    this.updatedAt = new Date();
  }

  updateCostPrice(newCostPrice: number): void {
    if (newCostPrice < 0) {
      throw new Error('Cost price cannot be negative');
    }
    this.costPrice = newCostPrice;
    this.updatedAt = new Date();
  }

  activate(): void {
    this.status = ProductStatus.ACTIVE;
    this.updatedAt = new Date();
  }

  deactivate(): void {
    this.status = ProductStatus.INACTIVE;
    this.updatedAt = new Date();
  }

  discontinue(): void {
    this.status = ProductStatus.DISCONTINUED;
    this.updatedAt = new Date();
  }

  updateInfo(data: Partial<Product>): void {
    Object.assign(this, data);
    this.updatedAt = new Date();
  }
}