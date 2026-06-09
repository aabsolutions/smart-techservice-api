import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleEnum } from '../roles/enums/role.enum';

@Controller('api/clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  @Roles(RoleEnum.RECEPTIONIST, RoleEnum.ADMIN, RoleEnum.SUPERADMIN)
  create(@Body() createClientDto: CreateClientDto) {
    return this.clientsService.create(createClientDto);
  }

  @Get()
  @Roles(RoleEnum.RECEPTIONIST, RoleEnum.TECHNICIAN, RoleEnum.ADMIN, RoleEnum.SUPERADMIN)
  findAll(@Query('search') search?: string) {
    return this.clientsService.findAll(search);
  }

  @Get(':id')
  @Roles(RoleEnum.RECEPTIONIST, RoleEnum.TECHNICIAN, RoleEnum.ADMIN, RoleEnum.SUPERADMIN)
  findOne(@Param('id') id: string) {
    return this.clientsService.findOne(id);
  }

  @Patch(':id')
  @Roles(RoleEnum.RECEPTIONIST, RoleEnum.ADMIN, RoleEnum.SUPERADMIN)
  update(@Param('id') id: string, @Body() updateClientDto: UpdateClientDto) {
    return this.clientsService.update(id, updateClientDto);
  }

  @Delete(':id')
  @Roles(RoleEnum.ADMIN, RoleEnum.SUPERADMIN)
  remove(@Param('id') id: string) {
    return this.clientsService.remove(id);
  }
}
