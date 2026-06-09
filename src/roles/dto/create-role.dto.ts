import { IsString, IsEnum, IsArray, IsOptional, IsNumber, IsBoolean } from 'class-validator';
import { RoleEnum } from '../enums/role.enum';

export class CreateRoleDto {
  @IsEnum(RoleEnum)
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  priority: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  permissions?: string[];

  @IsBoolean()
  @IsOptional()
  isSystem?: boolean;
}
