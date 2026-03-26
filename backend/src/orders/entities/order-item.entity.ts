import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Order } from './order.entity';
import { Product } from '../../products/entities/product.entity';

@Entity('order_items')
@Index(['orderId', 'productId'])
export class OrderItem {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @Column({ type: 'uuid' })
  orderId: string;

  @ManyToOne(() => Order, (order) => order.items, {
    onDelete: 'CASCADE',
  })
  order: Order;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @Column({ type: 'uuid', nullable: true })
  productId: string;

  @ManyToOne(() => Product, { onDelete: 'SET NULL' })
  product: Product;

  @ApiProperty({ example: 'CRM软件企业版' })
  @Column({ type: 'varchar', length: 200 })
  productName: string;

  @ApiProperty({ example: 'CRM-ENT-001', required: false })
  @Column({ type: 'varchar', length: 100, nullable: true })
  productSku: string;

  @ApiProperty({ example: 2 })
  @Column({ type: 'integer' })
  quantity: number;

  @ApiProperty({ example: 500.0 })
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  unitPrice: number;

  @ApiProperty({ example: 1000.0 })
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  subtotal: number;

  @ApiProperty({ example: '需要额外的技术支持', required: false })
  @Column({ type: 'text', nullable: true })
  notes: string;

  // 计算属性

  get total(): number {
    return this.subtotal;
  }

  // 方法

  updateQuantity(quantity: number): void {
    if (quantity < 1) {
      throw new Error('Quantity must be at least 1');
    }
    this.quantity = quantity;
    this.calculateSubtotal();
  }

  updateUnitPrice(price: number): void {
    if (price < 0) {
      throw new Error('Unit price cannot be negative');
    }
    this.unitPrice = price;
    this.calculateSubtotal();
  }

  calculateSubtotal(): void {
    this.subtotal = this.unitPrice * this.quantity;
  }

  updateProductInfo(name: string, sku?: string): void {
    this.productName = name;
    if (sku) {
      this.productSku = sku;
    }
  }
}