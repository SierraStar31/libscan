import { BadRequestException, Controller, Get, Param, Res } from "@nestjs/common";
import type { Response } from "express";
import * as QRCode from "qrcode";

@Controller("api/qr")
export class QrController {
  @Get(":code")
  async qr(@Param("code") code: string, @Res() res: Response) {
    if (!/^BK-\d{6}$/.test(code)) {
      throw new BadRequestException({ message: "Kode tidak valid" });
    }

    const svg = await QRCode.toString(code, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 4,
      width: 240,
      color: { dark: "#000000", light: "#ffffff" },
    });

    res.set({
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=31536000, immutable",
    });
    res.send(svg);
  }
}
