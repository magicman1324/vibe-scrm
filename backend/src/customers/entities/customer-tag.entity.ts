import {
  Entity,
  PrimaryColumn,
  ManyToOne,
  CreateDateColumn,
  Index,
  Column,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Customer } from './customer.entity';
import { Tag } from '../../tags/entities/tag.entity';
import { User } from '../../users/entities/user.entity';

@Entity('customer_tags')
@Index(['customerId', 'tagId'], { unique: true })
export class CustomerTag {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryColumn({ type: 'uuid' })
  customerId: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryColumn({ type: 'uuid' })
  tagId: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @Column({ type: 'uuid', nullable: true })
  assignedBy: string;

  @ManyToOne(() => Customer, (customer) => customer.customerTags, {
    onDelete: 'CASCADE',
  })
  customer: Customer;

  @ManyToOne(() => Tag, (tag) => tag.customerTags, {
    onDelete: 'CASCADE',
  })
  tag: Tag;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  assignedByUser: User;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ type: 'timestamp' })
  assignedAt: Date;
}