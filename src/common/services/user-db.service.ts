import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../db/prisma/prisma.service.js';

@Injectable()
export class UserDbService {
  constructor(private readonly prismaService: PrismaService) {}

  public getUserByEmail(email: string) {
    return this.prismaService.user.findUnique({
      where: { email },
    });
  }

  public getUserById(id: string) {
    return this.prismaService.user.findUnique({
      where: { id },
    });
  }
}
