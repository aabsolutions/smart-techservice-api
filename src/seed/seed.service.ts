import { Injectable, Logger } from '@nestjs/common';
import { RolesService } from '../roles/roles.service';
import { PermissionsService } from '../permissions/permissions.service';
import { UsersService } from '../users/users.service';
import { RoleEnum } from '../roles/enums/role.enum';
import { Types } from 'mongoose';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private rolesService: RolesService,
    private permissionsService: PermissionsService,
    private usersService: UsersService,
  ) {}

  async seed() {
    this.logger.log('Starting seed process...');
    await this.seedPermissions();
    await this.seedRoles();
    await this.seedSuperadmin();
    this.logger.log('Seed process completed successfully.');
  }

  private async seedPermissions() {
    const defaultPermissions = [
      { name: 'users:create', description: 'Create users', module: 'users', action: 'create' },
      { name: 'users:read', description: 'Read users', module: 'users', action: 'read' },
      { name: 'users:update', description: 'Update users', module: 'users', action: 'update' },
      { name: 'users:delete', description: 'Delete users', module: 'users', action: 'delete' },
      { name: 'roles:manage', description: 'Manage roles', module: 'roles', action: 'manage' },
      { name: 'service-orders:create', description: 'Create service orders', module: 'service-orders', action: 'create' },
      { name: 'service-orders:read', description: 'Read service orders', module: 'service-orders', action: 'read' },
      { name: 'service-orders:update', description: 'Update service orders', module: 'service-orders', action: 'update' },
      { name: 'service-orders:delete', description: 'Delete service orders', module: 'service-orders', action: 'delete' },
      { name: 'service-orders:assign', description: 'Assign service orders', module: 'service-orders', action: 'assign' },
      { name: 'clients:create', description: 'Create clients', module: 'clients', action: 'create' },
      { name: 'clients:read', description: 'Read clients', module: 'clients', action: 'read' },
      { name: 'clients:update', description: 'Update clients', module: 'clients', action: 'update' },
      { name: 'clients:delete', description: 'Delete clients', module: 'clients', action: 'delete' },
      { name: 'inventory:create', description: 'Create inventory items', module: 'inventory', action: 'create' },
      { name: 'inventory:read', description: 'Read inventory items', module: 'inventory', action: 'read' },
      { name: 'inventory:update', description: 'Update inventory items', module: 'inventory', action: 'update' },
      { name: 'inventory:delete', description: 'Delete inventory items', module: 'inventory', action: 'delete' },
      { name: 'invoices:create', description: 'Create invoices', module: 'invoices', action: 'create' },
      { name: 'invoices:read', description: 'Read invoices', module: 'invoices', action: 'read' },
      { name: 'invoices:update', description: 'Update invoices', module: 'invoices', action: 'update' },
      { name: 'invoices:delete', description: 'Delete invoices', module: 'invoices', action: 'delete' },
      { name: 'reports:view', description: 'View reports', module: 'reports', action: 'view' },
      { name: 'reports:export', description: 'Export reports', module: 'reports', action: 'export' },
      { name: 'settings:manage', description: 'Manage settings', module: 'settings', action: 'manage' },
    ];

    for (const perm of defaultPermissions) {
      const existing = await this.permissionsService.findByName(perm.name);
      if (!existing) {
        await this.permissionsService.create(perm);
        this.logger.log(`Created permission: ${perm.name}`);
      }
    }
  }

  private async seedRoles() {
    const rolesConfig = [
      {
        name: RoleEnum.SUPERADMIN,
        description: 'Super Administrator with full access',
        priority: 1,
        permissions: [], // Will be handled dynamically or gets all
        isSystem: true,
      },
      {
        name: RoleEnum.ADMIN,
        description: 'Branch Manager',
        priority: 2,
        permissions: [
          'users:create', 'users:read', 'users:update',
          'service-orders:create', 'service-orders:read', 'service-orders:update', 'service-orders:delete', 'service-orders:assign',
          'clients:create', 'clients:read', 'clients:update', 'clients:delete',
          'inventory:create', 'inventory:read', 'inventory:update', 'inventory:delete',
          'invoices:create', 'invoices:read', 'invoices:update', 'invoices:delete',
          'reports:view', 'reports:export'
        ],
        isSystem: true,
      },
      {
        name: RoleEnum.TECHNICIAN,
        description: 'Repair Technician',
        priority: 3,
        permissions: ['service-orders:read', 'service-orders:update', 'inventory:read', 'clients:read'],
        isSystem: true,
      },
      {
        name: RoleEnum.RECEPTIONIST,
        description: 'Front Desk Receptionist',
        priority: 4,
        permissions: ['service-orders:create', 'service-orders:read', 'clients:create', 'clients:read', 'clients:update', 'invoices:create', 'invoices:read'],
        isSystem: true,
      },
      {
        name: RoleEnum.CLIENT,
        description: 'Client portal access',
        priority: 5,
        permissions: ['service-orders:read'],
        isSystem: true,
      },
    ];

    const allPerms = await this.permissionsService.findAll();
    const allPermNames = allPerms.map(p => p.name);

    for (const roleData of rolesConfig) {
      try {
        const existing = await this.rolesService.findByName(roleData.name);
        // Ensure permissions are updated if needed
        if (existing) {
          const permsToSet = roleData.name === RoleEnum.SUPERADMIN ? allPermNames : roleData.permissions;
          await this.rolesService.update(existing._id!.toString(), { permissions: permsToSet });
        }
      } catch (e) {
        // Not found, create it
        const permsToSet = roleData.name === RoleEnum.SUPERADMIN ? allPermNames : roleData.permissions;
        await this.rolesService.create({ ...roleData, permissions: permsToSet });
        this.logger.log(`Created role: ${roleData.name}`);
      }
    }
  }

  private async seedSuperadmin() {
    try {
      await this.usersService.findByUsername('superadmin');
      this.logger.log('Superadmin user already exists.');
    } catch (e) {
      this.logger.log('Creating default superadmin user...');
      try {
        await this.usersService.create({
          username: 'superadmin',
          password: 'Super@dmin123',
          fullName: 'System Administrator',
          roles: [RoleEnum.SUPERADMIN],
        });
        this.logger.log('Default superadmin user created. (superadmin / Super@dmin123)');
      } catch (err) {
        this.logger.error('Failed to create superadmin', err);
      }
    }
  }
}
