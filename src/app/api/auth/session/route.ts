import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const cookie = req.cookies.get("ss_session");
  if (!cookie?.value) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  try {
    const data = JSON.parse(Buffer.from(cookie.value, "base64").toString());
    return NextResponse.json({ authenticated: true, ...data });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
