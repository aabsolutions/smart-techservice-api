import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Catalog, CatalogDocument } from './schemas/catalog.schema';
import { CreateCatalogDto } from './dto/create-catalog.dto';

@Injectable()
export class CatalogsService {
  constructor(@InjectModel(Catalog.name) private catalogModel: Model<CatalogDocument>) {}

  async create(createCatalogDto: CreateCatalogDto): Promise<Catalog> {
    try {
      const newCatalog = new this.catalogModel(createCatalogDto);
      return await newCatalog.save();
    } catch (error: any) {
      if (error.code === 11000) {
        throw new ConflictException(`${createCatalogDto.category} with this name already exists`);
      }
      throw error;
    }
  }

  async findByCategory(category: string): Promise<Catalog[]> {
    return this.catalogModel.find({ category }).sort({ name: 1 }).exec();
  }

  async remove(id: string): Promise<void> {
    const result = await this.catalogModel.findByIdAndDelete(id).exec();
    if (!result) throw new NotFoundException('Item not found');
  }
}
