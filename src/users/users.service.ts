import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { Role, RoleDocument } from '../roles/schemas/role.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { AuditService } from '../audit/audit.service';
import { RoleEnum } from '../roles/enums/role.enum';

@Injectable()
export class UsersService {
  private readonly superadminMaxCount: number;

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    private configService: ConfigService,
    private auditService: AuditService,
  ) {
    this.superadminMaxCount = this.configService.get<number>('SUPERADMIN_MAX_COUNT', 3);
  }

  async create(createUserDto: CreateUserDto, createdBy?: Types.ObjectId): Promise<User> {
    // Check if user exists
    const orClauses: any[] = [{ username: createUserDto.username }];
    if (createUserDto.email) {
      orClauses.push({ email: createUserDto.email });
    }
    
    const existing = await this.userModel.findOne({ $or: orClauses });
    if (existing) {
      throw new BadRequestException('Username or email already exists');
    }

    // Resolve roles
    let roleIds: Types.ObjectId[] = [];
    if (createUserDto.roles && createUserDto.roles.length > 0) {
      if (createUserDto.roles.includes(RoleEnum.SUPERADMIN)) {
        const count = await this.countByRole(RoleEnum.SUPERADMIN);
        if (count >= this.superadminMaxCount) {
          throw new ForbiddenException(`Maximum SUPERADMIN limit (${this.superadminMaxCount}) reached`);
        }
      }

      const roles = await this.roleModel.find({ name: { $in: createUserDto.roles } });
      roleIds = roles.map((r) => r._id as Types.ObjectId);
    } else {
      // Default to CLIENT
      const clientRole = await this.roleModel.findOne({ name: RoleEnum.CLIENT });
      if (clientRole) {
        roleIds = [clientRole._id as Types.ObjectId];
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(createUserDto.password, 12);

    const newUser = new this.userModel({
      ...createUserDto,
      password: hashedPassword,
      roles: roleIds,
      createdBy,
    });

    const savedUser = await newUser.save();

    if (createdBy) {
      await this.auditService.log('USER_CREATED', createdBy, savedUser._id as Types.ObjectId, { username: savedUser.username });
    }

    return savedUser;
  }

  async findAll(queryDto: QueryUserDto): Promise<User[]> {
    const query: any = {};

    if (queryDto.isActive !== undefined) {
      query.isActive = queryDto.isActive;
    }

    if (queryDto.search) {
      const searchRegex = new RegExp(queryDto.search, 'i');
      query.$or = [
        { username: searchRegex },
        { email: searchRegex },
        { fullName: searchRegex },
      ];
    }

    let result = this.userModel.find(query).populate('roles', 'name priority permissions').exec();

    // In-memory filter for role if provided (since roles are referenced)
    if (queryDto.role) {
      const users = await result;
      return users.filter((u) => u.roles && (u.roles as any[]).some((r) => r.name === queryDto.role));
    }

    return result;
  }

  async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id).populate('roles', 'name priority permissions').exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findByUsername(username: string): Promise<UserDocument> {
    const user = await this.userModel.findOne({ username }).populate('roles').exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async update(id: string, updateDto: UpdateUserDto, updatedBy?: Types.ObjectId): Promise<User> {
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (updateDto.password) {
      updateDto.password = await bcrypt.hash(updateDto.password, 12);
    }

    let roleIds: Types.ObjectId[] | undefined;
    if (updateDto.roles) {
      if (updateDto.roles.includes(RoleEnum.SUPERADMIN)) {
        const currentIsSuperadmin = (await user.populate('roles')).roles?.some((r: any) => r.name === RoleEnum.SUPERADMIN);
        if (!currentIsSuperadmin) {
          const count = await this.countByRole(RoleEnum.SUPERADMIN);
          if (count >= this.superadminMaxCount) {
            throw new ForbiddenException(`Maximum SUPERADMIN limit (${this.superadminMaxCount}) reached`);
          }
        }
      }

      const roles = await this.roleModel.find({ name: { $in: updateDto.roles } });
      roleIds = roles.map((r) => r._id as Types.ObjectId);
    }

    const updateData: any = { ...updateDto };
    if (roleIds) {
      updateData.roles = roleIds;
    }

    const updatedUser = await this.userModel.findByIdAndUpdate(id, updateData, { new: true }).populate('roles').exec();

    if (updatedBy) {
      await this.auditService.log('USER_UPDATED', updatedBy, updatedUser!._id as Types.ObjectId, { fields: Object.keys(updateDto) });
    }

    return updatedUser!;
  }

  async remove(id: string, removedBy?: Types.ObjectId): Promise<User> {
    const user = await this.userModel.findByIdAndUpdate(id, { isActive: false }, { new: true }).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (removedBy) {
      await this.auditService.log('USER_DEACTIVATED', removedBy, user._id as Types.ObjectId);
    }
    return user;
  }

  async assignRoles(userId: string, roleNames: string[], assignedBy: Types.ObjectId): Promise<User> {
    const user = await this.userModel.findById(userId).populate('roles');
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const currentRoleNames = (user.roles as any[]).map((r) => r.name);
    const isCurrentlySuperadmin = currentRoleNames.includes(RoleEnum.SUPERADMIN);
    const willBeSuperadmin = roleNames.includes(RoleEnum.SUPERADMIN);

    if (!isCurrentlySuperadmin && willBeSuperadmin) {
      const count = await this.countByRole(RoleEnum.SUPERADMIN);
      if (count >= this.superadminMaxCount) {
        throw new ForbiddenException(`Maximum SUPERADMIN limit (${this.superadminMaxCount}) reached`);
      }
    }

    const roles = await this.roleModel.find({ name: { $in: roleNames } });
    const roleIds = roles.map((r) => r._id);

    user.roles = roleIds as any;
    await user.save();

    const updated = await this.userModel.findById(userId).populate('roles').exec();

    if (willBeSuperadmin && !isCurrentlySuperadmin) {
      await this.auditService.log('SUPERADMIN_PROMOTED', assignedBy, user._id as Types.ObjectId);
    }
    await this.auditService.log('ROLE_CHANGED', assignedBy, user._id as Types.ObjectId, { oldRoles: currentRoleNames, newRoles: roleNames });

    return updated!;
  }

  async updateRefreshToken(userId: string, refreshToken: string | null): Promise<void> {
    if (refreshToken) {
      const hashedToken = await bcrypt.hash(refreshToken, 10);
      await this.userModel.findByIdAndUpdate(userId, { refreshToken: hashedToken });
    } else {
      await this.userModel.findByIdAndUpdate(userId, { refreshToken: null });
    }
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, { lastLogin: new Date() });
  }

  async countByRole(roleName: string): Promise<number> {
    const role = await this.roleModel.findOne({ name: roleName });
    if (!role) return 0;
    return this.userModel.countDocuments({ roles: role._id, isActive: true });
  }
}
