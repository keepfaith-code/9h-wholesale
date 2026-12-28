import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Product } from "@/lib/types";

export async function GET(req: NextRequest) {
  const db = readDb();
  const category = req.nextUrl.searchParams.get("category");
  const q = req.nextUrl.searchParams.get("q")?.toLowerCase().trim();

  let items = db.products;

  if (category && category !== "all") {
    const catObj = db.categories.find((c) => c.id === category || c.slug === category);
    if (catObj) {
      items = items.filter((p) => p.categoryId === catObj.id);
    } else {
      items = items.filter((p) => p.categoryId === category);
    }
  }

  if (q) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.shortDesc.toLowerCase().includes(q)
    );
  }

  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
  }

  const body = await req.json();
  const db = readDb();

  const basePrice = Number(body.basePrice) || 0;
  const moq = Number(body.moq) || 1;

  const newProduct: Product = {
    id: `prod-${Date.now()}`,
    sku: (body.sku || `9H-${Date.now().toString().slice(-5)}`).trim(),
    name: (body.name || "").trim(),
    categoryId: body.categoryId || db.categories[0]?.id || "cat-peliculas",
    shortDesc: (body.shortDesc || "").trim(),
    description: (body.description || body.shortDesc || "").trim(),
    unit: (body.unit || "caixa").trim(),
    moq,
    basePrice,
    priceTiers:
      Array.isArray(body.priceTiers) && body.priceTiers.length > 0
        ? body.priceTiers
        : [
            { minQty: moq, price: basePrice },
            { minQty: moq * 4, price: Number((basePrice * 0.9).toFixed(2)) },
            { minQty: moq * 10, price: Number((basePrice * 0.8).toFixed(2)) },
          ],
    stock: Number(body.stock) || 100,
    image:
      (body.image || "").trim() ||
      "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80",
    video: (body.video || "").trim() || undefined,
    specs: body.specs || {},
    featured: Boolean(body.featured),
    createdAt: new Date().toISOString(),
  };

  if (!newProduct.name) {
    return NextResponse.json({ error: "Nome do produto é obrigatório." }, { status: 400 });
  }

  db.products.unshift(newProduct);
  writeDb(db);
  return NextResponse.json(newProduct, { status: 201 });
}
