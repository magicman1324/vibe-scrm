import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  ManyToOne,
  OneToOne,
  OneToMany,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Customer } from '../../customers/entities/customer.entity';
import { Opportunity } from '../../opportunities/entities/opportunity.entity';
import { OrderItem } from './order-item.entity';

export enum OrderStatus {
  DRAFT = 'draft',
  PENDING = 'pending',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export enum PaymentStatus {
  UNPAID = 'unpaid',
  PARTIAL = 'partial',
  PAID = 'paid',
  REFUNDED = 'refunded',
}

@Entity('orders')
export class Order {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @Column({ type: 'uuid', nullable: true })
  @Index()
  opportunityId: string;

  @OneToOne(() => Opportunity, (opportunity) => opportunity.order, {
    onDelete: 'SET NULL',
  })
  opportunity: Opportunity;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @Column({ type: 'uuid' })
  @Index()
  customerId: string;

  @ManyToOne(() => Customer, (customer) => customer.orders, {
    onDelete: 'RESTRICT',
  })
  customer: Customer;

  @ApiProperty({ example: 'ORD-20240324-001' })
  @Column({ type: 'varchar', length: 50, unique: true })
  @Index({ unique: true })
  orderNumber: string;

  @ApiProperty({ example: 1000.0 })
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  totalAmount: number;

  @ApiProperty({ example: 150.0, required: false })
  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  taxAmount: number;

  @ApiProperty({ example: 50.0, required: false })
  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  discountAmount: number;

  @ApiProperty({ example: 1100.0 })
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  finalAmount: number;

  @ApiProperty({ example: 'CNY', required: false })
  @Column({ type: 'varchar', length: 3, default: 'CNY' })
  currency: string;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.DRAFT })
  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.DRAFT,
  })
  @Index()
  status: OrderStatus;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.UNPAID })
  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.UNPAID,
  })
  @Index()
  paymentStatus: PaymentStatus;

  @ApiProperty({ example: '北京市朝阳区某某街道', required: false })
  @Column({ type: 'text', nullable: true })
  shippingAddress: string;

  @ApiProperty({ example: '北京市朝阳区某某街道', required: false })
  @Column({ type: 'text', nullable: true })
  billingAddress: string;

  @ApiProperty({ example: '客户要求尽快发货', required: false })
  @Column({ type: 'text', nullable: true })
  notes: string;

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

  @OneToMany(() => OrderItem, (orderItem) => orderItem.order, {
    cascade: true,
  })
  items: OrderItem[];

  // 计算属性

  get isPaid(): boolean {
    return this.paymentStatus === PaymentStatus.PAID;
  }

  get isCancelled(): boolean {
    return this.status === OrderStatus.CANCELLED;
  }

  get isCompleted(): boolean {
    return this.status === OrderStatus.COMPLETED;
  }

  // 方法

  calculateFinalAmount(): void {
    this.finalAmount = this.totalAmount + this.taxAmount - this.discountAmount;
    if (this.finalAmount < 0) {
      this.finalAmount = 0;
    }
  }

  addItem(item: OrderItem): void {
    if (!this.items) {
      this.items = [];
    }
    this.items.push(item);
    this.calculateTotals();
  }

  removeItem(itemId: string): void {
    if (this.items) {
      this.items = this.items.filter((item) => item.id !== itemId);
      this.calculateTotals();
    }
  }

  calculateTotals(): void {
    if (!this.items) {
      this.totalAmount = 0;
    } else {
      this.totalAmount = this.items.reduce((sum, item) => sum + item.subtotal, 0);
    }
    this.calculateFinalAmount();
    this.updatedAt = new Date();
  }

  updateStatus(status: OrderStatus): void {
    this.status = status;
    this.updatedAt = new Date();
  }

  updatePaymentStatus(status: PaymentStatus): void {
    this.paymentStatus = status;
    this.updatedAt = new Date();
  }

  applyDiscount(amount: number): void {
    this.discountAmount = amount;
    this.calculateFinalAmount();
    this.updatedAt = new Date();
  }

  applyTax(amount: number): void {
    this.taxAmount = amount;
    this.calculateFinalAmount();
    this.updatedAt = new Date();
  }
}