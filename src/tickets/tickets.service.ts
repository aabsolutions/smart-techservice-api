import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Ticket, TicketDocument } from './schemas/ticket.schema';
import { TicketStatus } from './enums/ticket-status.enum';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';

@Injectable()
export class TicketsService {
  constructor(
    @InjectModel(Ticket.name) private ticketModel: Model<TicketDocument>,
  ) {}

  async create(createTicketDto: CreateTicketDto, createdBy: string): Promise<Ticket> {
    const newTicket = new this.ticketModel({
      ...createTicketDto,
      client: createTicketDto.clientId,
      assignedTechnician: createTicketDto.assignedTechnicianId,
      createdBy,
      statusHistory: [{
        status: TicketStatus.RECEIVED,
        changedBy: createdBy,
        notes: 'Orden registrada en el sistema'
      }]
    });
    return newTicket.save();
  }

  async findAll(): Promise<Ticket[]> {
    return this.ticketModel
      .find()
      .populate('client', 'fullName phone email cedula')
      .populate('assignedTechnician', 'fullName username')
      .populate('createdBy', 'fullName username')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string): Promise<Ticket> {
    const ticket = await this.ticketModel
      .findById(id)
      .populate('client', 'fullName phone email cedula')
      .populate('assignedTechnician', 'fullName username')
      .populate('createdBy', 'fullName username')
      .exec();
    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }
    return ticket;
  }

  async update(id: string, updateTicketDto: UpdateTicketDto): Promise<Ticket> {
    const updateData: any = { ...updateTicketDto };
    if (updateTicketDto.clientId) updateData.client = updateTicketDto.clientId;
    if (updateTicketDto.assignedTechnicianId) updateData.assignedTechnician = updateTicketDto.assignedTechnicianId;

    const ticket = await this.ticketModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .populate('client', 'fullName phone email cedula')
      .populate('assignedTechnician', 'fullName username')
      .populate('createdBy', 'fullName username')
      .exec();

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }
    return ticket;
  }

  async remove(id: string): Promise<void> {
    const result = await this.ticketModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException('Ticket not found');
    }
  }

  async updateStatus(id: string, newStatus: TicketStatus, changedBy: string, notes?: string, photos?: string[]): Promise<Ticket> {
    const ticket = await this.ticketModel.findById(id);
    if (!ticket) throw new NotFoundException('Ticket not found');

    ticket.status = newStatus;
    ticket.statusHistory.push({
      status: newStatus,
      changedBy: changedBy as any,
      notes,
      photos: photos || []
    });

    return ticket.save();
  }

  async removeHistory(ticketId: string, historyId: string, user: any): Promise<Ticket> {
    const ticket = await this.ticketModel.findById(ticketId);
    if (!ticket) throw new NotFoundException('Ticket not found');

    const historyIndex = ticket.statusHistory.findIndex(h => (h as any)._id?.toString() === historyId);
    if (historyIndex === -1) throw new NotFoundException('History record not found');

    const historyEntry = ticket.statusHistory[historyIndex];
    const isCreator = historyEntry.changedBy.toString() === user.userId;
    const isAdmin = user.roles.some((r: any) => r.name === 'SUPERADMIN' || r.name === 'ADMIN');

    if (historyEntry.status === 'REGISTRADO') {
      throw new ForbiddenException('No se puede eliminar la bitácora inicial de registro');
    }

    if (!isCreator && !isAdmin) {
      throw new ForbiddenException('No tienes permiso para eliminar este registro');
    }

    ticket.statusHistory.splice(historyIndex, 1);
    return ticket.save();
  }
}
