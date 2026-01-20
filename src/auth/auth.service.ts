import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../db/prisma/prisma.service.js';
import { RegisterReqDto } from './dto/register.dto.js';
import { UserDbService } from '../common/services/user-db.service.js';
import { hash, verify } from 'argon2';
import { ConfigService } from '@nestjs/config';
import { IJwtPayload } from './types/jwt.interface.js';
import { JwtService } from '@nestjs/jwt';
import { LoginReqDto } from './dto/login.dto.js';

import type { Response, Request } from 'express';
import { isDev } from '../common/utils/is-dev.util.js';

@Injectable()
export class AuthService {
  private readonly jwtAccessTokenTTL!: string;
  private readonly jwtRefreshTokenTTL: string;
  private readonly cookieDomain!: string;

  constructor(
    private readonly prismaService: PrismaService,
    private readonly userDBService: UserDbService,
    private readonly jwtService: JwtService,
    readonly configService: ConfigService,
  ) {
    this.jwtRefreshTokenTTL = configService.getOrThrow('JWT_REFRESH_TOKEN_TTL');
    this.jwtAccessTokenTTL = configService.getOrThrow('JWT_ACCESS_TOKEN_TTL');
    this.cookieDomain = configService.getOrThrow('COOKIE_DOMAIN');
  }

  public async register(res: Response, dto: RegisterReqDto) {
    const { name, email, password } = dto;

    const existUser = await this.userDBService.getUserByEmail(email);

    if (existUser) {
      throw new ConflictException('User already exists');
    }

    const user = await this.prismaService.user.create({
      data: {
        name,
        email,
        password: await hash(password),
      },
    });

    return this.auth(res, user.id);
  }

  private generateTokens(id: string) {
    const payload: IJwtPayload = { id };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.jwtAccessTokenTTL as any,
    });

    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: this.jwtRefreshTokenTTL as any,
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  public async login(res: Response, dto: LoginReqDto) {
    const { email, password } = dto;

    const existUser = await this.userDBService.getUserByEmail(email);

    if (!existUser) {
      throw new NotFoundException();
    }

    const isValidPass = await verify(existUser.password, password);

    if (!isValidPass) {
      throw new NotFoundException();
    }

    return this.auth(res, existUser.id);
  }

  private setCookie(res: Response, token: string, expiresIn: Date) {
    res.cookie('refreshToken', token, {
      httpOnly: true,
      domain: this.cookieDomain,
      expires: expiresIn,
      secure: !isDev(this.configService),
      sameSite: isDev(this.configService) ? 'none' : 'lax',
    });
  }

  private auth(res: Response, id: string) {
    const { accessToken, refreshToken } = this.generateTokens(id);
    this.setCookie(
      res,
      refreshToken,
      new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
    );

    return { accessToken };
  }

  public async refresh(req: Request, res: Response) {
    const refreshToken = req.cookies['refreshToken'] as string;

    if (!refreshToken) {
      throw new UnauthorizedException();
    }
    const payload: IJwtPayload =
      await this.jwtService.verifyAsync(refreshToken);

    if (!payload) {
      throw new UnauthorizedException();
    }

    const user = await this.userDBService.getUserById(payload.id);

    if (!user) {
      throw new NotFoundException();
    }

    return this.auth(res, user.id);
  }

  public logout(res: Response) {
    this.setCookie(res, '', new Date(0));
    return { result: true };
  }

  public async validate(id: string) {
    const user = await this.userDBService.getUserById(id);

    if (!user) {
      throw new NotFoundException();
    }

    return user;
  }
}
