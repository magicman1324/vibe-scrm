import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  MaxLength,
  Matches,
} from 'class-validator';

export class UpdateTagDto {
  @ApiProperty({ example: 'VIP', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  name?: string;

  @ApiProperty({ example: '#FF0000', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(7)
  @Matches(/^#[0-9A-Fa-f]{6}$/, {
    message: 'Color must be a valid hex color code (e.g., #FF0000)',
  })
  color?: string;

  @ApiProperty({ example: '客户等级', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  category?: string;
}