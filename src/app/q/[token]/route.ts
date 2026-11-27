import { NextRequest, NextResponse } from "next/server";
import { activateQrToken } from "@/services/server.service";
import { QR_COOKIE_NAME } from "@/utils/constants";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const waiterStaffId = request.nextUrl.searchParams.get("w") ?? undefined;

  try {
    const backendRes = await activateQrToken(token, waiterStaffId);

    if (!backendRes.ok) {
      const blockedUrl = new URL("/scan-required?reason=invalid", request.url);
      const res = NextResponse.redirect(blockedUrl);
      res.cookies.delete(QR_COOKIE_NAME);
      return res;
    }

    const menuUrl = new URL("/menu", request.url);
    const response = NextResponse.redirect(menuUrl);

    for (const cookie of backendRes.headers.getSetCookie()) {
      response.headers.append("set-cookie", cookie);
    }

    return response;
  } catch {
    const blockedUrl = new URL("/scan-required?reason=invalid", request.url);
    return NextResponse.redirect(blockedUrl);
  }
}
