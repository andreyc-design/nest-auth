import { createParamDecorator } from '@nestjs/common';
import { User } from '../../db/generated/prisma/client.js';
import type { Request } from 'express';

export const Authorized = createParamDecorator((key: keyof User, context) => {
  const request = context.switchToHttp().getRequest() as Request;

  const user = request.user as User;
  return key ? user[key] : user;
});
