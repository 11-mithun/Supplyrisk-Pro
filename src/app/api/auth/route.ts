import { NextRequest, NextResponse } from "next/server";

const DEMO_USERS = [
  { username: "demo", password: "demo123", role: "analyst", name: "Demo Analyst" },
  { username: "admin", password: "admin123", role: "admin", name: "Admin User" },
  { username: "scm", password: "scm123", role: "scm", name: "SCM Manager" },
];

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { username, password } = body;

  const user = DEMO_USERS.find(
    (u) => u.username === username && u.password === password
  );

  if (!user) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const session = Buffer.from(
    JSON.stringify({ username: user.username, role: user.role, name: user.name, ts: Date.now() })
  ).toString("base64");

  const res = NextResponse.json({ ok: true, name: user.name, role: user.role });
  res.cookies.set("ss_session", session, {
    httpOnly: true,
    maxAge: 60 * 60 * 24, // 24h
    path: "/",
    sameSite: "lax",
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("ss_session", "", { maxAge: 0, path: "/" });
  return res;
}
