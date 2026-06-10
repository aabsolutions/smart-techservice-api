import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type CatalogDocument = Catalog & Document;

@Schema({ timestamps: true })
export class Catalog {
  @Prop({ required: true, enum: ['BRAND', 'EQUIPMENT_TYPE', 'PART_CATEGORY'] })
  category: string;

  @Prop({ required: true })
  name: string;
}

export const CatalogSchema = SchemaFactory.createForClass(Catalog);
// Unique compound index
CatalogSchema.index({ category: 1, name: 1 }, { unique: true });
