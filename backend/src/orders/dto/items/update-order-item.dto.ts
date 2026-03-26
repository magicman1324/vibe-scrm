import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsNumber,
  IsUUID,
  Min,
} from 'class-validator';

export class UpdateOrderItemDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiProperty({ example: 'CRM软件企业版', required: false })
  @IsOptional()
  @IsString()
  productName?: string;

  @ApiProperty({ example: 'CRM-ENT-001', required: false })
  @IsOptional()
  @IsString()
  productSku?: string;

  @ApiProperty({ example: 2, required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  quantity?: number;

  @ApiProperty({ example: 500.0, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  unitPrice?: number;

  @ApiProperty({ example: '需要额外的技术支持', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}