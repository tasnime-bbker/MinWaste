import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ItemModule } from './item/item.module';
import { StorageModule } from './storage/storage.module';
import { AiModule } from './ai/ai.module';
import { UserModule } from './user/user.module';
import { AnnonceModule } from './annonce/annonce.module';
import { BadgeModule } from './badge/badge.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';
import { ChatModule } from './chat/chat.module';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: 'schema.gql',
      path: '/graphql',
      context: ({ req }) => ({ req }),
      introspection: true,
      playground: true,
    }),
    PrismaModule,
    StorageModule,
    ItemModule,
    AiModule,
    UserModule,
    AnnonceModule,
    BadgeModule,
    LeaderboardModule,
    ChatModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
