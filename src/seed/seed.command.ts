import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { SeedService } from './seed.service';

async function bootstrap() {
  console.log('Initializing Seed Command...');
  const app = await NestFactory.createApplicationContext(AppModule);
  
  const seedService = app.get(SeedService);
  
  try {
    await seedService.seed();
    console.log('Seed command finished successfully.');
  } catch (error) {
    console.error('Seed command failed:', error);
  } finally {
    await app.close();
  }
}

bootstrap();
