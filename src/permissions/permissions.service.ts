import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Permission, PermissionDocument } from './schemas/permission.schema';

@Injectable()
export class PermissionsService {
  constructor(@InjectModel(Permission.name) private permissionModel: Model<PermissionDocument>) {}

  async create(permissionData: Partial<Permission>): Promise<Permission> {
    const createdPermission = new this.permissionModel(permissionData);
    return createdPermission.save();
  }

  async findAll(): Promise<Permission[]> {
    return this.permissionModel.find().exec();
  }

  async findByName(name: string): Promise<PermissionDocument | null> {
    return this.permissionModel.findOne({ name }).exec();
  }
}
