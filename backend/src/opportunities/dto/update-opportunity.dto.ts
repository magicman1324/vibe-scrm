import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsDateString,
  IsUUID,
  Min,
  Max,
} from 'class-validator';
import { OpportunityStage, OpportunityStatus } from '../entities/opportunity.entity';

export class UpdateOpportunityDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiProperty({ example: '年度软件服务合同', required: false })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ example: '客户需要一套完整的CRM解决方案', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: OpportunityStage, example: OpportunityStage.LEAD, required: false })
  @IsOptional()
  @IsEnum(OpportunityStage)
  stage?: OpportunityStage;

  @ApiProperty({ example: 50000.0, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  amount?: number;

  @ApiProperty({ example: 70, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  probability?: number;

  @ApiProperty({ example: '2024-06-01', required: false })
  @IsOptional()
  @IsDateString()
  expectedCloseDate?: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @IsOptional()
  @IsUUID()
  assignedTo?: string;

  @ApiProperty({ enum: OpportunityStatus, example: OpportunityStatus.ACTIVE, required: false })
  @IsOptional()
  @IsEnum(OpportunityStatus)
  status?: OpportunityStatus;
}