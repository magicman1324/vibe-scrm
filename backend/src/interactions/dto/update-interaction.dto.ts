import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsEnum,
  IsUUID,
  IsObject,
} from 'class-validator';
import {
  InteractionType,
  InteractionChannel,
  InteractionDirection,
  Sentiment,
} from '../entities/interaction.entity';

export class UpdateInteractionDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiProperty({ enum: InteractionType, example: InteractionType.MESSAGE, required: false })
  @IsOptional()
  @IsEnum(InteractionType)
  type?: InteractionType;

  @ApiProperty({ enum: InteractionChannel, example: InteractionChannel.WECHAT, required: false })
  @IsOptional()
  @IsEnum(InteractionChannel)
  channel?: InteractionChannel;

  @ApiProperty({ enum: InteractionDirection, example: InteractionDirection.INBOUND, required: false })
  @IsOptional()
  @IsEnum(InteractionDirection)
  direction?: InteractionDirection;

  @ApiProperty({ example: '您好，我想了解产品的价格。', required: false })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiProperty({ enum: Sentiment, example: Sentiment.NEUTRAL, required: false })
  @IsOptional()
  @IsEnum(Sentiment)
  sentiment?: Sentiment;

  @ApiProperty({ example: { 'message_id': '12345', 'reply_to': '67890' }, required: false })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}