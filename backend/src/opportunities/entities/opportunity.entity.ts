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
import { User } from '../../users/entities/user.entity';
import { Order } from '../../orders/entities/order.entity';

export enum OpportunityStage {
  LEAD = 'lead',
  QUALIFICATION = 'qualification',
  PROPOSAL = 'proposal',
  NEGOTIATION = 'negotiation',
  CLOSED_WON = 'closed_won',
  CLOSED_LOST = 'closed_lost',
}

export enum OpportunityStatus {
  ACTIVE = 'active',
  WON = 'won',
  LOST = 'lost',
  ABANDONED = 'abandoned',
}

@Entity('opportunities')
export class Opportunity {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @Column({ type: 'uuid' })
  @Index()
  customerId: string;

  @ManyToOne(() => Customer, (customer) => customer.opportunities, {
    onDelete: 'RESTRICT',
  })
  customer: Customer;

  @ApiProperty({ example: '年度软件服务合同' })
  @Column({ type: 'varchar', length: 200 })
  title: string;

  @ApiProperty({ example: '客户需要一套完整的CRM解决方案', required: false })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({ enum: OpportunityStage, example: OpportunityStage.LEAD })
  @Column({
    type: 'enum',
    enum: OpportunityStage,
    default: OpportunityStage.LEAD,
  })
  @Index()
  stage: OpportunityStage;

  @ApiProperty({ example: 50000.0, required: false })
  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  amount: number;

  @ApiProperty({ example: 70, required: false })
  @Column({ type: 'integer', nullable: true })
  probability: number;

  @ApiProperty({ example: '2024-06-01', required: false })
  @Column({ type: 'date', nullable: true })
  @Index()
  expectedCloseDate: Date;

  @ApiProperty({ example: '2024-05-15', required: false })
  @Column({ type: 'date', nullable: true })
  actualCloseDate: Date;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @Column({ type: 'uuid', nullable: true })
  @Index()
  assignedTo: string;

  @ManyToOne(() => User, (user) => user.assignedOpportunities, {
    onDelete: 'SET NULL',
  })
  assignedUser: User;

  @ApiProperty({ enum: OpportunityStatus, example: OpportunityStatus.ACTIVE })
  @Column({
    type: 'enum',
    enum: OpportunityStatus,
    default: OpportunityStatus.ACTIVE,
  })
  @Index()
  status: OpportunityStatus;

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

  @OneToOne(() => Order, (order) => order.opportunity)
  order: Order;

  // 计算属性

  get isClosed(): boolean {
    return this.status === OpportunityStatus.WON || this.status === OpportunityStatus.LOST;
  }

  get isWon(): boolean {
    return this.status === OpportunityStatus.WON;
  }

  get isActive(): boolean {
    return this.status === OpportunityStatus.ACTIVE;
  }

  // 方法

  win(): void {
    this.status = OpportunityStatus.WON;
    this.stage = OpportunityStage.CLOSED_WON;
    this.actualCloseDate = new Date();
    this.updatedAt = new Date();
  }

  lose(): void {
    this.status = OpportunityStatus.LOST;
    this.stage = OpportunityStage.CLOSED_LOST;
    this.actualCloseDate = new Date();
    this.updatedAt = new Date();
  }

  abandon(): void {
    this.status = OpportunityStatus.ABANDONED;
    this.updatedAt = new Date();
  }

  updateStage(stage: OpportunityStage): void {
    this.stage = stage;
    this.updatedAt = new Date();
  }

  updateProbability(probability: number): void {
    if (probability < 0 || probability > 100) {
      throw new Error('Probability must be between 0 and 100');
    }
    this.probability = probability;
    this.updatedAt = new Date();
  }

  assignTo(userId: string): void {
    this.assignedTo = userId;
    this.updatedAt = new Date();
  }

  updateAmount(amount: number): void {
    this.amount = amount;
    this.updatedAt = new Date();
  }
}