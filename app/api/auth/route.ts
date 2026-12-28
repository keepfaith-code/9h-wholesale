import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getCurrentUser, SESSION_COOKIE } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { action, email, password, name, companyName, cnpj } = body;
  const db = readDb();

  if (action === "register") {
    if (!email || !password || !name || !companyName) {
      return NextResponse.json(
        { error: "Preencha nome, empresa, e-mail e senha." },
        { status: 400 }
      );
    }
    const exists = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      return NextResponse.json({ error: "Este e-mail já está cadastrado." }, { status: 409 });
    }
    const newUser = {
      id: `user-${Date.now()}`,
      email: email.trim().toLowerCase(),
      password,
      name: name.trim(),
      companyName: companyName.trim(),
      cnpj: (cnpj || "").trim(),
      role: "wholesaler" as const,
    };
    db.users.push(newUser);
    writeDb(db);

    const { password: _, ...safeUser } = newUser;
    const res = NextResponse.json({ user: safeUser }, { status: 201 });
    res.cookies.set(SESSION_COOKIE, newUser.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  }

  // Login
  const user = db.users.find(
    (u) => u.email.toLowerCase() === (email || "").toLowerCase() && u.password === password
  );

  if (!user) {
    return NextResponse.json({ error: "E-mail ou senha inválidos." }, { status: 401 });
  }

  const { password: _, ...safeUser } = user;
  const res = NextResponse.json({ user: safeUser });
  res.cookies.set(SESSION_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
