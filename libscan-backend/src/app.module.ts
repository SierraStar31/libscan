import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AdminModule } from "./admin/admin.module";
import { AuthModule } from "./auth/auth.module";
import { BooksModule } from "./books/books.module";
import { CopiesModule } from "./copies/copies.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { FinesModule } from "./fines/fines.module";
import { LoansModule } from "./loans/loans.module";
import { ReservationsModule } from "./reservations/reservations.module";
import { QrModule } from "./qr/qr.module";
import { PrismaModule } from "./prisma/prisma.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    BooksModule,
    CopiesModule,
    FinesModule,
    LoansModule,
    ReservationsModule,
    DashboardModule,
    AdminModule,
    QrModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
