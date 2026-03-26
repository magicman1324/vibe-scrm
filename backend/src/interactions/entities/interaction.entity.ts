import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Customer } from '../../customers/entities/customer.entity';
import { User } from '../../users/entities/user.entity';

export enum InteractionType {
  MESSAGE = 'message',
  COMMENT = 'comment',
  MENTION = 'mention',
  CALL = 'call',
  MEETING = 'meeting',
  EMAIL = 'email',
  SOCIAL_MEDIA = 'social_media',
}

export enum InteractionChannel {
  WECHAT = 'wechat',
  WEIBO = 'weibo',
  DOUYIN = 'douyin',
  PHONE = 'phone',
  EMAIL = 'email',
  IN_PERSON = 'in_person',
  OTHER = 'other',
}

export enum InteractionDirection {
  INBOUND = 'inbound',
  OUTBOUND = 'outbound',
}

export enum Sentiment {
  POSITIVE = 'positive',
  NEUTRAL = 'neutral',
  NEGATIVE = 'negative',
}

@Entity('interactions')
export class Interaction {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @Column({ type: 'uuid' })
  @Index()
  customerId: string;

  @ManyToOne(() => Customer, (customer) => customer.interactions, {
    onDelete: 'CASCADE',
  })
  customer: Customer;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @Column({ type: 'uuid', nullable: true })
  @Index()
  userId: string;

  @ManyToOne(() => User, (user) => user.interactions, {
    onDelete: 'SET NULL',
  })
  user: User;

  @ApiProperty({ enum: InteractionType, example: InteractionType.MESSAGE })
  @Column({
    type: 'enum',
    enum: InteractionType,
  })
  @Index()
  type: InteractionType;

  @ApiProperty({ enum: InteractionChannel, example: InteractionChannel.WECHAT })
  @Column({
    type: 'enum',
    enum: InteractionChannel,
  })
  @Index()
  channel: InteractionChannel;

  @ApiProperty({ enum: InteractionDirection, example: InteractionDirection.INBOUND })
  @Column({
    type: 'enum',
    enum: InteractionDirection,
    default: InteractionDirection.INBOUND,
  })
  direction: InteractionDirection;

  @ApiProperty({ example: '您好，我想了解产品的价格。' })
  @Column({ type: 'text' })
  content: string;

  @ApiProperty({ enum: Sentiment, example: Sentiment.NEUTRAL, required: false })
  @Column({
    type: 'enum',
    enum: Sentiment,
    nullable: true,
  })
  sentiment: Sentiment;

  @ApiProperty({ example: { 'message_id': '12345', 'reply_to': '67890' }, required: false })
  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any>;

  @ApiProperty({ example: '2024-01-01T10:00:00.000Z' })
  @CreateDateColumn({ type: 'timestamp' })
  @Index()
  createdAt: Date;

  // 计算属性

  get isInbound(): boolean {
    return this.direction === InteractionDirection.INBOUND;
  }

  get isOutbound(): boolean {
    return this.direction === InteractionDirection.OUTBOUND;
  }

  get isPositive(): boolean {
    return this.sentiment === Sentiment.POSITIVE;
  }

  get isNegative(): boolean {
    return this.sentiment === Sentiment.NEGATIVE;
  }

  // 方法

  updateSentiment(sentiment: Sentiment): void {
    this.sentiment = sentiment;
  }

  updateContent(content: string): void {
    this.content = content;
  }

  assignTo(userId: string): void {
    this.userId = userId;
  }

  updateMetadata(metadata: Record<string, any>): void {
    this.metadata = { ...this.metadata, ...metadata };
  }

  getMessageSummary(maxLength: number = 100): string {
    if (this.content.length <= maxLength) {
      return this.content;
    }
    return this.content.substring(0, maxLength) + '...';
  }
}