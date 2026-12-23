import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { QrModule } from "./qr/qr.module";
import { PrismaModule } from "./prisma/prisma.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    QrModule,
  ],
})
export class AppModule {}
