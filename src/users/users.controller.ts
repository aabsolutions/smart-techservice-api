import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleEnum } from '../roles/enums/role.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles(RoleEnum.SUPERADMIN)
  create(@Body() createUserDto: CreateUserDto, @CurrentUser() currentUser: any) {
    return this.usersService.create(createUserDto, currentUser?.userId);
  }

  @Get()
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN, RoleEnum.RECEPTIONIST)
  findAll(@Query() query: QueryUserDto) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN, RoleEnum.RECEPTIONIST)
  findOne(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Patch(':id')
  @Roles(RoleEnum.SUPERADMIN)
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto, @CurrentUser() currentUser: any) {
    return this.usersService.update(id, updateUserDto, currentUser?.userId);
  }

  @Delete(':id')
  @Roles(RoleEnum.SUPERADMIN)
  remove(@Param('id') id: string, @CurrentUser() currentUser: any) {
    return this.usersService.remove(id, currentUser?.userId);
  }

  @Patch(':id/roles')
  @Roles(RoleEnum.SUPERADMIN)
  assignRoles(@Param('id') id: string, @Body('roles') roles: string[], @CurrentUser() currentUser: any) {
    return this.usersService.assignRoles(id, roles, currentUser?.userId);
  }
}
