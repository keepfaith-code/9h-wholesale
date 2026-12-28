import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const product = db.products.find((p) => p.id === id);
  if (!product) {
    return NextResponse.json({ error: "Produto não encontrado." }, { status: 404 });
  }
  return NextResponse.json(product);
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const db = readDb();
  const idx = db.products.findIndex((p) => p.id === id);

  if (idx === -1) {
    return NextResponse.json({ error: "Produto não encontrado." }, { status: 404 });
  }

  db.products[idx] = {
    ...db.products[idx],
    ...body,
    id,
  };

  writeDb(db);
  return NextResponse.json(db.products[idx]);
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
  }

  const { id } = await context.params;
  const db = readDb();
  db.products = db.products.filter((p) => p.id !== id);
  writeDb(db);
  return NextResponse.json({ ok: true });
}
