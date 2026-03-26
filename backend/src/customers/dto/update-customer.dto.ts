import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsEmail,
  IsEnum,
  IsArray,
  MaxLength,
  MinLength,
  Matches,
} from 'class-validator';
import { CustomerSource, CustomerStatus } from '../entities/customer.entity';

export class UpdateCustomerDto {
  @ApiProperty({ example: '张三', required: false })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @ApiProperty({ example: 'ABC科技有限公司', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  company?: string;

  @ApiProperty({ example: '+8613800138000', required: false })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[1-9]\d{1,14}$/, {
    message: 'Phone number must be a valid E.164 format',
  })
  phone?: string;

  @ApiProperty({ example: 'zhangsan@example.com', required: false })
  @IsOptional()
  @IsEmail()
  @MaxLength(100)
  email?: string;

  @ApiProperty({ example: 'wx123456', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  wechatId?: string;

  @ApiProperty({ example: 'wb123456', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  weiboId?: string;

  @ApiProperty({ example: 'dy123456', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  douyinId?: string;

  @ApiProperty({ example: '科技', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  industry?: string;

  @ApiProperty({ enum: CustomerSource, example: CustomerSource.WECHAT, required: false })
  @IsOptional()
  @IsEnum(CustomerSource)
  source?: CustomerSource;

  @ApiProperty({ enum: CustomerStatus, example: CustomerStatus.LEAD, required: false })
  @IsOptional()
  @IsEnum(CustomerStatus)
  status?: CustomerStatus;

  @ApiProperty({ example: ['VIP', '潜在客户'], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiProperty({ example: '重要客户，需重点跟进', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}