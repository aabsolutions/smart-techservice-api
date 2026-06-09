import { Controller, Get, UseGuards } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleEnum } from '../roles/enums/role.enum';

@Controller('api/permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  @Roles(RoleEnum.SUPERADMIN)
  findAll() {
    return this.permissionsService.findAll();
  }
}
