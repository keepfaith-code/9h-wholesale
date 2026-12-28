import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const db = readDb();
  return NextResponse.json(db.categories);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
  }

  const body = await req.json();
  const { name, description, icon } = body;
  if (!name?.trim()) {
    return NextResponse.json({ error: "Nome da categoria é obrigatório." }, { status: 400 });
  }

  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const db = readDb();
  const newCategory = {
    id: `cat-${Date.now()}`,
    slug: slug || `cat-${Date.now()}`,
    name: name.trim(),
    description: (description || "").trim(),
    icon: icon || "Package",
  };

  db.categories.push(newCategory);
  writeDb(db);
  return NextResponse.json(newCategory, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID da categoria é obrigatório." }, { status: 400 });
  }

  const db = readDb();
  db.categories = db.categories.filter((c) => c.id !== id);
  writeDb(db);
  return NextResponse.json({ ok: true });
}
