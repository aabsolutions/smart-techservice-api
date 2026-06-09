import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { RoleEnum } from '../enums/role.enum';

export type RoleDocument = Role & Document;

@Schema({ timestamps: true })
export class Role {
  @Prop({ required: true, unique: true, enum: RoleEnum })
  name: string;

  @Prop()
  description: string;

  @Prop({ required: true })
  priority: number;

  @Prop([String])
  permissions: string[];

  @Prop({ default: true })
  isSystem: boolean;
}

export const RoleSchema = SchemaFactory.createForClass(Role);
