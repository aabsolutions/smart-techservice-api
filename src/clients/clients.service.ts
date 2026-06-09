import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Client, ClientDocument } from './schemas/client.schema';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { UsersService } from '../users/users.service';

@Injectable()
export class ClientsService {
  constructor(
    @InjectModel(Client.name) private clientModel: Model<ClientDocument>,
    private usersService: UsersService,
  ) {}

  async create(createClientDto: CreateClientDto): Promise<Client> {
    const existing = await this.clientModel.findOne({ cedula: createClientDto.cedula });
    if (existing) {
      throw new BadRequestException('Client with this cedula already exists');
    }

    const newUser = await this.usersService.create({
      username: createClientDto.cedula,
      password: createClientDto.cedula,
      fullName: createClientDto.fullName,
      email: createClientDto.email,
      phone: createClientDto.phone,
      roles: ['CLIENT'],
    });

    const createdClient = new this.clientModel({
      ...createClientDto,
      user: (newUser as any)._id,
    });

    return createdClient.save();
  }

  async findAll(search?: string): Promise<Client[]> {
    const query: any = { isActive: true };
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { fullName: searchRegex },
        { cedula: searchRegex },
        { phone: searchRegex },
        { email: searchRegex },
      ];
    }
    return this.clientModel.find(query).populate('user', '-password -refreshToken').exec();
  }

  async findOne(id: string): Promise<Client> {
    const client = await this.clientModel.findOne({ _id: id, isActive: true }).populate('user', '-password -refreshToken').exec();
    if (!client) {
      throw new NotFoundException('Client not found');
    }
    return client;
  }

  async update(id: string, updateClientDto: UpdateClientDto): Promise<Client> {
    const client = await this.findOne(id);
    
    // update linked user if needed
    if (updateClientDto.fullName || updateClientDto.email || updateClientDto.phone) {
      const userUpdate: any = {};
      if (updateClientDto.fullName) userUpdate.fullName = updateClientDto.fullName;
      if (updateClientDto.email) userUpdate.email = updateClientDto.email;
      if (updateClientDto.phone) userUpdate.phone = updateClientDto.phone;
      
      await this.usersService.update((client.user as any)._id.toString(), userUpdate);
    }

    const updatedClient = await this.clientModel.findByIdAndUpdate(
      id,
      updateClientDto,
      { new: true }
    ).populate('user', '-password -refreshToken').exec();

    return updatedClient!;
  }

  async remove(id: string): Promise<Client> {
    const client = await this.clientModel.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    ).exec();

    if (!client) {
      throw new NotFoundException('Client not found');
    }
    return client;
  }
}
