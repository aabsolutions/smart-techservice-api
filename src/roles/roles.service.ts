import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role, RoleDocument } from './schemas/role.schema';
import { CreateRoleDto } from './dto/create-role.dto';

@Injectable()
export class RolesService {
  constructor(@InjectModel(Role.name) private roleModel: Model<RoleDocument>) {}

  async create(createRoleDto: CreateRoleDto): Promise<Role> {
    const existingRole = await this.roleModel.findOne({ name: createRoleDto.name });
    if (existingRole) {
      throw new BadRequestException('Role already exists');
    }
    const createdRole = new this.roleModel(createRoleDto);
    return createdRole.save();
  }

  async findAll(): Promise<Role[]> {
    return this.roleModel.find().exec();
  }

  async findByName(name: string): Promise<RoleDocument> {
    const role = await this.roleModel.findOne({ name }).exec();
    if (!role) {
      throw new NotFoundException(`Role ${name} not found`);
    }
    return role;
  }

  async findById(id: string): Promise<Role> {
    const role = await this.roleModel.findById(id).exec();
    if (!role) {
      throw new NotFoundException(`Role not found`);
    }
    return role;
  }

  async update(id: string, updateData: Partial<CreateRoleDto>): Promise<Role> {
    const role = await this.roleModel.findByIdAndUpdate(id, updateData, { new: true }).exec();
    if (!role) {
      throw new NotFoundException(`Role not found`);
    }
    return role;
  }

  async remove(id: string): Promise<Role> {
    const role = await this.findById(id);
    if (role.isSystem) {
      throw new BadRequestException('Cannot delete system roles');
    }
    await this.roleModel.findByIdAndDelete(id).exec();
    return role;
  }

  async addPermission(id: string, permission: string): Promise<Role> {
    const role = await this.roleModel.findByIdAndUpdate(
      id,
      { $addToSet: { permissions: permission } },
      { new: true }
    ).exec();
    if (!role) {
      throw new NotFoundException('Role not found');
    }
    return role;
  }

  async removePermission(id: string, permission: string): Promise<Role> {
    const role = await this.roleModel.findByIdAndUpdate(
      id,
      { $pull: { permissions: permission } },
      { new: true }
    ).exec();
    if (!role) {
      throw new NotFoundException('Role not found');
    }
    return role;
  }
}
