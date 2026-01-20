import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { AuthJwtGuard } from '../guards/auth-jwt.guard.js';

export const Authorization = () => {
  return applyDecorators(UseGuards(AuthJwtGuard));
};
