import { IsString, IsNotEmpty, IsEnum, IsOptional, ValidateNested, IsArray } from 'class-validator';
import { Type } from 'class-transformer';
import { TicketStatus } from '../enums/ticket-status.enum';
import { ServiceType, RepairType } from '../enums/service-type.enum';

export class DeviceItemDto {
  @IsString() @IsNotEmpty() brand: string;
  @IsString() @IsNotEmpty() equipmentType: string;
  @IsString() @IsNotEmpty() model: string;
  @IsString() @IsOptional() serialNumber?: string;
  @IsString() @IsNotEmpty() issueDescription: string;
  @IsString() @IsOptional() accessories?: string;
  @IsEnum(ServiceType) @IsNotEmpty() serviceType: ServiceType;
  @IsEnum(RepairType) @IsNotEmpty() repairType: RepairType;
  @IsString() @IsOptional() observations?: string;
}

export class CreateTicketDto {
  @IsString() @IsNotEmpty() clientId: string;
  @IsString() @IsOptional() assignedTechnicianId?: string;
  @IsString() @IsOptional() physicalOrder?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DeviceItemDto)
  devices: DeviceItemDto[];

  @IsArray() @IsString({ each: true }) @IsOptional() photos?: string[];

  @IsEnum(TicketStatus) @IsOptional() status?: TicketStatus;
  @IsArray() @IsString({ each: true }) @IsOptional() internalNotes?: string[];
}
