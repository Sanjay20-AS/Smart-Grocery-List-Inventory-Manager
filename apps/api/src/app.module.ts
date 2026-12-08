import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaService } from './prisma.service';
import { AuthController } from './auth.controller';
import { HouseholdsController } from './households.controller';
import { InventoryController } from './inventory.controller';
import { ListsController } from './lists.controller';
import { SuggestionsController } from './suggestions.controller';
import { RecipesController } from './recipes.controller';
import { PricesController } from './prices.controller';
import { ImportController } from './import.controller';
import { JobsController } from './jobs.controller';
import { DigestService } from './digest.service';
@Module({
  imports: [JwtModule.register({ secret: process.env.JWT_SECRET || 'local-demo-secret-change-me', signOptions: { expiresIn: '7d' } })],
  controllers: [AuthController, HouseholdsController, InventoryController, ListsController,
    SuggestionsController, RecipesController, PricesController, ImportController, JobsController],
  providers: [PrismaService, DigestService]
})
export class AppModule {}
