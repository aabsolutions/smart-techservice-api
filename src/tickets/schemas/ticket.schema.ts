import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Client } from '../../clients/schemas/client.schema';
import { TicketStatus } from '../enums/ticket-status.enum';

export type TicketDocument = Ticket & Document;

@Schema()
export class DeviceItem {
  @Prop({ required: true }) brand: string;
  @Prop({ required: true }) equipmentType: string;
  @Prop({ required: true }) model: string;
  @Prop() serialNumber?: string;
  @Prop({ required: true }) issueDescription: string;
  @Prop() accessories?: string;
  @Prop({ required: true }) serviceType: string;
  @Prop({ required: true }) repairType: string;
  @Prop() observations?: string;
}
export const DeviceItemSchema = SchemaFactory.createForClass(DeviceItem);

@Schema({ timestamps: true })
export class StatusHistory {
  @Prop({ enum: TicketStatus, required: true })
  status: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  changedBy: User | MongooseSchema.Types.ObjectId;

  @Prop()
  notes?: string;

  @Prop([String])
  photos?: string[];
}
export const StatusHistorySchema = SchemaFactory.createForClass(StatusHistory);

@Schema({ timestamps: true })
export class Ticket {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Client', required: true })
  client: Client | MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  assignedTechnician?: User | MongooseSchema.Types.ObjectId;

  @Prop()
  physicalOrder?: string;

  @Prop({ type: [DeviceItemSchema], required: true })
  devices: DeviceItem[];

  @Prop([String])
  photos?: string[];

  @Prop()
  uploadToken?: string; // Para subir fotos externamente por QR

  @Prop({ enum: TicketStatus, default: TicketStatus.RECEIVED })
  status: string;

  @Prop({ type: [StatusHistorySchema], default: [] })
  statusHistory: StatusHistory[];

  @Prop([String])
  internalNotes?: string[];

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  createdBy: User | MongooseSchema.Types.ObjectId;
}

export const TicketSchema = SchemaFactory.createForClass(Ticket);
