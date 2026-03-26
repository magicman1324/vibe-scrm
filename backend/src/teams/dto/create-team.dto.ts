import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { TeamStatus } from '../entities/team.entity';

export class CreateTeamDto {
  @ApiProperty({ example: '销售一部' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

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