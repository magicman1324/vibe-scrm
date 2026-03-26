import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToMany,
  OneToMany,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Customer } from '../../customers/entities/customer.entity';
import { CustomerTag } from '../../customers/entities/customer-tag.entity';

@Entity('tags')
export class Tag {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'VIP' })
  @Column({ type: 'varchar', length: 50, unique: true })
  @Index({ unique: true })
  name: string;

  @ApiProperty({ example: '#FF0000', required: false })
  @Column({ type: 'varchar', length: 7, nullable: true })
  color: string;

  @ApiProperty({ example: '客户等级', required: false })
  @Column({ type: 'varchar', length: 50, nullable: true })
  category: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  // 关系定义

  @ManyToMany(() => Customer, (customer) => customer.tagObjects)
  customers: Customer[];

  @OneToMany(() => CustomerTag, (customerTag) => customerTag.tag)
  customerTags: CustomerTag[];

  // 计算属性

  get customerCount(): number {
    return this.customers ? this.customers.length : 0;
  }

  // 方法

  updateInfo(data: Partial<Tag>): void {
    Object.assign(this, data);
  }

  getColorOrDefault(defaultColor: string = '#6B7280'): string {
    return this.color || defaultColor;
  }
}