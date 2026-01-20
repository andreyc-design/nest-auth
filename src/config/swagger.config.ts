import { DocumentBuilder } from '@nestjs/swagger';

export function getSwaggerConfig() {
  return new DocumentBuilder()
    .setTitle('Nest Course API')
    .setDescription('Api Doc')
    .setVersion('1.0.0')
    .addBearerAuth()
    .setContact('Andrey', 'http://localhost:8080', 'gmail.com')
    .build();
}