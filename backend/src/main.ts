import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global validation pipe with transformation
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, // Transforme les strings en types définis dans DTO
      whitelist: true, // Enlève les propriétés non définis dans DTO
      forbidNonWhitelisted: true, // Lève une erreur si propriétés non-whitelisted
    }),
  );

  // Enable CORS for Angular frontend
  app.enableCors({
    origin: [
      'http://localhost:4200',      // Local Angular dev server
      'http://localhost:3000',      // Local backend
      'http://127.0.0.1:4200',
      process.env.FRONTEND_URL || 'http://localhost:4200',
    ],
    credentials: true,              // Allow cookies/credentials
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  await app.listen(process.env.PORT ?? 3000);
  console.log(`🚀 Server started on port ${process.env.PORT ?? 3000}`);
}
bootstrap();
