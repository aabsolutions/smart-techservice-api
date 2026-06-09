import { Controller, Post, Body, UseGuards, Get, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { RegisterDto } from './dto/register.dto';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthGuard } from '@nestjs/passport';

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Public()
  @UseGuards(LocalAuthGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Req() req: any) {
    return this.authService.login(req.user);
  }

  @Public()
  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    const createUserDto: CreateUserDto = {
      ...registerDto,
      roles: ['CLIENT'], // Default role
    };
    const user = await this.usersService.create(createUserDto);
    // Don't auto-login here, let them login
    return { message: 'Registration successful' };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body('refreshToken') refreshToken: string, @Req() req: any) {
    // We need to decode the token to get the user ID without verifying expiration
    // A better approach is to use a JwtRefreshGuard, but for simplicity:
    const jwtService = this.authService['jwtService'];
    let payload: any;
    try {
      payload = jwtService.verify(refreshToken, { ignoreExpiration: true });
    } catch (e) {
      throw new Error('Invalid refresh token');
    }
    return this.authService.refreshTokens(payload.sub, refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@CurrentUser() user: any) {
    await this.authService.logout(user.userId);
    return { message: 'Logged out successfully' };
  }

  @Get('profile')
  getProfile(@CurrentUser() user: any) {
    return this.authService.getProfile(user.userId);
  }
}
