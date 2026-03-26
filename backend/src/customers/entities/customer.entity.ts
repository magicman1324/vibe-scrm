import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  ManyToOne,
  OneToMany,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Transform } from 'class-transformer';
import { User } from '../../users/entities/user.entity';
import { Opportunity } from '../../opportunities/entities/opportunity.entity';
import { Interaction } from '../../interactions/entities/interaction.entity';
import { Order } from '../../orders/entities/order.entity';
import { Tag } from '../../tags/entities/tag.entity';
import { CustomerTag } from './customer-tag.entity';

export enum CustomerSource {
  WECHAT = 'wechat',
  WEIBO = 'weibo',
  DOUYIN = 'douyin',
  REFERRAL = 'referral',
  WEBSITE = 'website',
  OTHER = 'other',
}

export enum CustomerStatus {
  LEAD = 'lead',
  PROSPECT = 'prospect',
  CUSTOMER = 'customer',
  INACTIVE = 'inactive',
  LOST = 'lost',
}

@Entity('customers')
export class Customer {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @Column({ type: 'uuid' })
  @Index()
  userId: string;

  @ManyToOne(() => User, (user) => user.customers, { onDelete: 'RESTRICT' })
  user: User;

  @ApiProperty({ example: '张三' })
  @Column({ type: 'varchar', length: 100 })
  name: string;

  @ApiProperty({ example: 'ABC科技有限公司', required: false })
  @Column({ type: 'varchar', length: 200, nullable: true })
  company: string;

  @ApiProperty({ example: '+8613800138000', required: false })
  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @ApiProperty({ example: 'zhangsan@example.com', required: false })
  @Column({ type: 'varchar', length: 100, nullable: true })
  @Index({ unique: true, where: 'email IS NOT NULL' })
  email: string;

  @ApiProperty({ example: 'wx123456', required: false })
  @Column({ type: 'varchar', length: 100, nullable: true })
  wechatId: string;

  @ApiProperty({ example: 'wb123456', required: false })
  @Column({ type: 'varchar', length: 100, nullable: true })
  weiboId: string;

  @ApiProperty({ example: 'dy123456', required: false })
  @Column({ type: 'varchar', length: 100, nullable: true })
  douyinId: string;

  @ApiProperty({ example: '科技', required: false })
  @Column({ type: 'varchar', length: 100, nullable: true })
  industry: string;

  @ApiProperty({ enum: CustomerSource, example: CustomerSource.WECHAT })
  @Column({
    type: 'enum',
    enum: CustomerSource,
    default: CustomerSource.OTHER,
  })
  @Index()
  source: CustomerSource;

  @ApiProperty({ enum: CustomerStatus, example: CustomerStatus.LEAD })
  @Column({
    type: 'enum',
    enum: CustomerStatus,
    default: CustomerStatus.LEAD,
  })
  @Index()
  status: CustomerStatus;

  @ApiProperty({ example: ['VIP', '潜在客户'], required: false })
  @Column({ type: 'json', nullable: true })
  @Transform(({ value }) => value || [])
  tags: string[];

  @ApiProperty({ example: '重要客户，需重点跟进', required: false })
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

  @OneToMany(() => Opportunity, (opportunity) => opportunity.customer)
  opportunities: Opportunity[];

  @OneToMany(() => Interaction, (interaction) => interaction.customer)
  interactions: Interaction[];

  @OneToMany(() => Order, (order) => order.customer)
  orders: Order[];

  @ManyToMany(() => Tag, (tag) => tag.customers)
  @JoinTable({
    name: 'customer_tags',
    joinColumn: { name: 'customer_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tag_id', referencedColumnName: 'id' },
  })
  tagObjects: Tag[];

  @OneToMany(() => CustomerTag, (customerTag) => customerTag.customer)
  customerTags: CustomerTag[];

  // 计算属性

  get isActive(): boolean {
    return this.status === CustomerStatus.CUSTOMER || this.status === CustomerStatus.PROSPECT;
  }

  get isLead(): boolean {
    return this.status === CustomerStatus.LEAD;
  }

  get isLost(): boolean {
    return this.status === CustomerStatus.LOST;
  }

  // 方法

  promoteToCustomer(): void {
    this.status = CustomerStatus.CUSTOMER;
    this.updatedAt = new Date();
  }

  markAsLost(): void {
    this.status = CustomerStatus.LOST;
    this.updatedAt = new Date();
  }

  markAsInactive(): void {
    this.status = CustomerStatus.INACTIVE;
    this.updatedAt = new Date();
  }

  updateInfo(data: Partial<Customer>): void {
    Object.assign(this, data);
    this.updatedAt = new Date();
  }

  addTag(tag: string): void {
    if (!this.tags) {
      this.tags = [];
    }
    if (!this.tags.includes(tag)) {
      this.tags.push(tag);
      this.updatedAt = new Date();
    }
  }

  removeTag(tag: string): void {
    if (this.tags) {
      const index = this.tags.indexOf(tag);
      if (index > -1) {
        this.tags.splice(index, 1);
        this.updatedAt = new Date();
      }
    }
  }
}