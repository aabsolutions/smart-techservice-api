import { IsString, IsNotEmpty, IsEnum } from 'class-validator';

export class CreateCatalogDto {
  @IsEnum(['BRAND', 'EQUIPMENT_TYPE'])
  category: string;

  @IsString()
  @IsNotEmpty()
  name: string;
}
