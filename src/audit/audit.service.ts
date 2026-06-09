import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';

@Injectable()
export class AuditService {
  constructor(@InjectModel(AuditLog.name) private auditLogModel: Model<AuditLogDocument>) {}

  async log(
    action: string,
    performedBy: string | Types.ObjectId,
    targetUser?: string | Types.ObjectId,
    details?: any,
    ip?: string,
  ): Promise<AuditLog> {
    const logEntry = new this.auditLogModel({
      action,
      performedBy: typeof performedBy === 'string' ? new Types.ObjectId(performedBy) : performedBy,
      targetUser: targetUser ? (typeof targetUser === 'string' ? new Types.ObjectId(targetUser) : targetUser) : undefined,
      details,
      ip,
    });
    return logEntry.save();
  }

  async findAll(filters: any = {}): Promise<AuditLog[]> {
    return this.auditLogModel
      .find(filters)
      .populate('performedBy', 'username email firstName lastName')
      .populate('targetUser', 'username email firstName lastName')
      .sort({ timestamp: -1 })
      .exec();
  }

  async findByUser(userId: string): Promise<AuditLog[]> {
    return this.findAll({ targetUser: new Types.ObjectId(userId) });
  }
}
