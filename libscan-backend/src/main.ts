import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/http-exception.filter";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix("api");
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      // PRD-001 FR-8: field asing (mis. role/status saat register) ditolak 400.
      forbidNonWhitelisted: true,
    }),
  );

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  app.enableCors({ origin: [appUrl], credentials: false });

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`LibScan backend jalan di http://localhost:${port}`);
}

void bootstrap();
