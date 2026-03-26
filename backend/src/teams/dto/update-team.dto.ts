import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsEnum,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { TeamStatus } from '../entities/team.entity';

export class UpdateTeamDto {
  @ApiProperty({ example: '销售一部', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiProperty({ example: '负责华北地区销售业务', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @IsOptional()
  @IsUUID()
  managerId?: string;

  @ApiProperty({ enum: TeamStatus, example: TeamStatus.ACTIVE, required: false })
  @IsOptional()
  @IsEnum(TeamStatus)
  status?: TeamStatus;
}