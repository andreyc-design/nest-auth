import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterReqDto } from './dto/register.dto.js';
import { LoginReqDto } from './dto/login.dto.js';
import type { Request, Response } from 'express';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { AuthResponseDto } from './dto/auth.dto.js';
import { Authorization } from './decorators/authorization.decorator.js';
import { Authorized } from './decorators/authorized.decorator.js';
import * as client from '../db/generated/prisma/client.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({
    summary: 'User account creation',
    description: 'create a new user account',
  })
  @Post('register')
  @ApiOkResponse({
    type: AuthResponseDto,
  })
  @ApiConflictResponse({
    description: 'User with this email address is already existed',
  })
  @ApiBadRequestResponse({
    description: 'Bad request',
  })
  @HttpCode(HttpStatus.CREATED)
  public register(
    @Res({ passthrough: true }) res: Response,
    @Body() dto: RegisterReqDto,
  ) {
    return this.authService.register(res, dto);
  }

  @ApiOperation({
    summary: 'Login',
    description: 'Login user and get token',
  })
  @ApiOkResponse({
    type: AuthResponseDto,
  })
  @ApiNotFoundResponse({
    description: `User with this email address isn't existed or password is wrong`,
  })
  @Post('login')
  async login(
    @Res({ passthrough: true }) res: Response,
    @Body() dto: LoginReqDto,
  ) {
    return this.authService.login(res, dto);
  }

  @ApiOperation({
    summary: 'Refresh token',
    description: 'Refresh and get new access token',
  })
  @ApiOkResponse({
    type: AuthResponseDto,
  })
  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.refresh(req, res);
  }

  @ApiOperation({
    summary: 'Logout',
  })
  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    return this.authService.logout(res);
  }

  @Authorization()
  @Get('profile')
  getProfile(@Authorized('id') user: client.User) {
    return { user };
  }
}
