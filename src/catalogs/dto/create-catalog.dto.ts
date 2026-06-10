import { IsString, IsNotEmpty, IsEnum } from 'class-validator';

export class CreateCatalogDto {
  @IsEnum(['BRAND', 'EQUIPMENT_TYPE', 'PART_CATEGORY'])
  category: string;

  @IsString()
  @IsNotEmpty()
  name: string;
}
