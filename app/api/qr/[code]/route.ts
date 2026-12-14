import QRCode from "qrcode";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/qr/[code]">,
) {
  const { code } = await params;

  if (!/^BK-\d{6}$/.test(code)) {
    return Response.json({ message: "Kode tidak valid" }, { status: 400 });
  }

  const svg = await QRCode.toString(code, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 4,
    width: 240,
    color: { dark: "#000000", light: "#ffffff" },
  });

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
