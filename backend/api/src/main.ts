import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    cors: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // API prefix
  app.setGlobalPrefix('api/v1');

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Oasis Wallet Monitoring System API')
    .setDescription('API for monitoring crypto wallet transactions and reconciliation')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('health', 'Health check endpoints')
    .addTag('auth', 'Authentication endpoints')
    .addTag('transactions', 'Transaction management')
    .addTag('wallets', 'Wallet management')
    .addTag('reconciliation', 'Reconciliation management')
    .addTag('alerts', 'Alert management')
    .addTag('uploads', 'File upload endpoints')
    .addTag('analytics', 'Analytics and reports')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.API_PORT || 4000;
  await app.listen(port, '0.0.0.0');

  console.log(`
  ┌─────────────────────────────────────────────────┐
  │  Oasis Wallet Monitoring System API Started     │
  ├─────────────────────────────────────────────────┤
  │  Port: ${port}
  │  Environment: ${process.env.NODE_ENV || 'development'}
  │  API Docs: http://localhost:${port}/api/docs
  │  Health: http://localhost:${port}/api/v1/health
  └─────────────────────────────────────────────────┘
  `);
}

bootstrap();
