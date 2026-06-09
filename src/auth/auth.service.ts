import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UserDocument } from '../users/schemas/user.schema';
import { TokenResponse } from './dto/token-response.dto';
import { Types } from 'mongoose';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async validateUser(username: string, pass: string): Promise<UserDocument | null> {
    try {
      const user = await this.usersService.findByUsername(username);
      if (user && user.isActive) {
        const isMatch = await bcrypt.compare(pass, user.password);
        if (isMatch) {
          return user;
        }
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  async login(user: UserDocument): Promise<TokenResponse> {
    const roles = (user.roles as any[]).map((r) => r.name);
    const payload = { username: user.username, sub: user._id as Types.ObjectId, roles };
    
    const accessToken = this.jwtService.sign(payload);
    
    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION', '7d') as any,
    });

    await this.usersService.updateRefreshToken(user._id!.toString(), refreshToken);
    await this.usersService.updateLastLogin(user._id!.toString());

    // Get fresh user without sensitive info
    const freshUser = await this.usersService.findById(user._id!.toString());

    return {
      accessToken,
      refreshToken,
      user: freshUser,
    };
  }

  async refreshTokens(userId: string, refreshToken: string): Promise<TokenResponse> {
    const user = await this.usersService.findById(userId);
    if (!user || !user.refreshToken) {
      throw new UnauthorizedException('Access Denied');
    }

    const refreshTokenMatches = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!refreshTokenMatches) {
      throw new UnauthorizedException('Access Denied');
    }

    // Generate new tokens
    const roles = (user.roles as any[]).map((r) => r.name);
    const payload = { username: user.username, sub: user._id as Types.ObjectId, roles };
    
    const newAccessToken = this.jwtService.sign(payload);
    const newRefreshToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION', '7d') as any,
    });

    await this.usersService.updateRefreshToken(user._id!.toString(), newRefreshToken);

    const freshUser = await this.usersService.findById(user._id!.toString());

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      user: freshUser,
    };
  }

  async logout(userId: string): Promise<void> {
    await this.usersService.updateRefreshToken(userId, null);
  }

  async getProfile(userId: string): Promise<UserDocument> {
    return this.usersService.findById(userId);
  }
}
