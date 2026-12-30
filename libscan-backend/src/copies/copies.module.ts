import { Module } from "@nestjs/common";
import { CopiesController } from "./copies.controller";
import { CopiesService } from "./copies.service";
import { OptionalJwtGuard } from "../auth/optional-jwt.guard";

@Module({
  controllers: [CopiesController],
  providers: [CopiesService, OptionalJwtGuard],
})
export class CopiesModule {}
