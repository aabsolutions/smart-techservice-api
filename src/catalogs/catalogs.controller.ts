import { Controller, Get, Post, Body, Param, Delete, Query } from '@nestjs/common';
import { CatalogsService } from './catalogs.service';
import { CreateCatalogDto } from './dto/create-catalog.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleEnum } from '../roles/enums/role.enum';

@Controller('api/catalogs')
export class CatalogsController {
  constructor(private readonly catalogsService: CatalogsService) {}

  @Post()
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN, RoleEnum.RECEPTIONIST)
  create(@Body() createCatalogDto: CreateCatalogDto) {
    return this.catalogsService.create(createCatalogDto);
  }

  @Get()
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN, RoleEnum.RECEPTIONIST, RoleEnum.TECHNICIAN)
  findByCategory(@Query('category') category: string) {
    return this.catalogsService.findByCategory(category);
  }

  @Delete(':id')
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN)
  remove(@Param('id') id: string) {
    return this.catalogsService.remove(id);
  }
}
