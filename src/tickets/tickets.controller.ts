import { Controller, Get, Post, Body, Patch, Param, Delete, Request } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleEnum } from '../roles/enums/role.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { TicketStatus } from './enums/ticket-status.enum';

@Controller('api/tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post()
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN, RoleEnum.RECEPTIONIST)
  create(@Body() createTicketDto: CreateTicketDto, @CurrentUser() currentUser: any) {
    return this.ticketsService.create(createTicketDto, currentUser.userId);
  }

  @Get()
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN, RoleEnum.RECEPTIONIST, RoleEnum.TECHNICIAN)
  findAll() {
    return this.ticketsService.findAll();
  }

  @Get(':id')
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN, RoleEnum.RECEPTIONIST, RoleEnum.TECHNICIAN, RoleEnum.CLIENT)
  findOne(@Param('id') id: string) {
    return this.ticketsService.findOne(id);
  }

  @Patch(':id')
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN, RoleEnum.RECEPTIONIST, RoleEnum.TECHNICIAN)
  update(@Param('id') id: string, @Body() updateTicketDto: UpdateTicketDto) {
    return this.ticketsService.update(id, updateTicketDto);
  }

  @Patch(':id/status')
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN, RoleEnum.RECEPTIONIST, RoleEnum.TECHNICIAN)
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: TicketStatus,
    @Body('notes') notes: string,
    @Body('photos') photos: string[],
    @CurrentUser() currentUser: any
  ) {
    return this.ticketsService.updateStatus(id, status, currentUser.userId, notes, photos);
  }

  @Delete(':id')
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN)
  remove(@Param('id') id: string) {
    return this.ticketsService.remove(id);
  }

  @Delete(':id/history/:historyId')
  @Roles(RoleEnum.SUPERADMIN, RoleEnum.ADMIN, RoleEnum.RECEPTIONIST, RoleEnum.TECHNICIAN)
  removeHistory(
    @Param('id') id: string,
    @Param('historyId') historyId: string,
    @CurrentUser() currentUser: any
  ) {
    return this.ticketsService.removeHistory(id, historyId, currentUser);
  }
}
