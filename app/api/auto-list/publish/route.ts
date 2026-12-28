import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ListingLog, Product } from "@/lib/types";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
  }
  const db = readDb();
  return NextResponse.json(db.listingLogs || []);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
  }

  const body = await req.json();
  const items = Array.isArray(body.items) ? body.items : [];
  const allowUpdate = Boolean(body.allowUpdate);
  if (items.length === 0) {
    return NextResponse.json({ error: "Nenhum item selecionado para publicação." }, { status: 400 });
  }

  const db = readDb();
  if (!db.listingLogs) db.listingLogs = [];

  const results: ListingLog[] = [];

  for (const item of items) {
    const sku = String(item.sku || "").trim().toUpperCase();
    const name = String(item.name || "").trim();
    const categoryId = String(item.categoryId || "").trim();
    const basePrice = Number(item.basePrice) || 0;
    const moq = Number(item.moq) || 1;
    const stock = Number(item.stock) || 0;

    const cat = db.categories.find((c) => c.id === categoryId);

    const existingIdx = db.products.findIndex((p) => p.sku.toUpperCase() === sku);

    // Final server-side validation before publishing
    let failReason = "";
    if (!sku) failReason = "SKU ausente";
    else if (!name) failReason = "Nome do produto ausente";
    else if (!cat) failReason = "Categoria não selecionada ou inválida";
    else if (basePrice <= 0) failReason = "Preço base deve ser maior que zero";
    else if (existingIdx !== -1 && !allowUpdate) {
      failReason = `SKU ${sku} já está cadastrado no catálogo`;
    }

    if (failReason) {
      const log: ListingLog = {
        id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        sku: sku || "SEM-SKU",
        productName: name || "Sem título",
        categoryName: cat?.name || "Não definida",
        status: "falha",
        message: failReason,
        timestamp: new Date().toISOString(),
      };
      db.listingLogs.unshift(log);
      results.push(log);
      continue;
    }

    if (existingIdx !== -1 && allowUpdate) {
      db.products[existingIdx] = {
        ...db.products[existingIdx],
        name,
        categoryId: cat!.id,
        shortDesc: String(item.shortDesc || db.products[existingIdx].shortDesc).trim(),
        description: String(item.description || db.products[existingIdx].description).trim(),
        unit: String(item.unit || db.products[existingIdx].unit).trim(),
        moq,
        basePrice,
        priceTiers: [
          { minQty: moq, price: basePrice },
          { minQty: moq * 4, price: Number((basePrice * 0.9).toFixed(2)) },
          { minQty: moq * 10, price: Number((basePrice * 0.8).toFixed(2)) },
        ],
        stock,
        image: String(item.image || db.products[existingIdx].image).trim(),
        video: String(item.video || "").trim() || db.products[existingIdx].video,
      };

      const log: ListingLog = {
        id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        sku,
        productName: name,
        categoryName: cat!.name,
        status: "publicado",
        message: "已覆盖更新现有商品的价格、库存与信息",
        productId: db.products[existingIdx].id,
        timestamp: new Date().toISOString(),
      };
      db.listingLogs.unshift(log);
      results.push(log);
      continue;
    }

    const newProduct: Product = {
      id: `prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sku,
      name,
      categoryId: cat!.id,
      shortDesc: String(item.shortDesc || "").trim(),
      description: String(item.description || item.shortDesc || "").trim(),
      unit: String(item.unit || "caixa").trim(),
      moq,
      basePrice,
      priceTiers: [
        { minQty: moq, price: basePrice },
        { minQty: moq * 4, price: Number((basePrice * 0.9).toFixed(2)) },
        { minQty: moq * 10, price: Number((basePrice * 0.8).toFixed(2)) },
      ],
      stock,
      image:
        String(item.image || "").trim() ||
        "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80",
      video: String(item.video || "").trim() || undefined,
      specs: item.specs || {},
      featured: false,
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(newProduct);

    const log: ListingLog = {
      id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sku: newProduct.sku,
      productName: newProduct.name,
      categoryName: cat!.name,
      status: "publicado",
      message: "Publicado com sucesso no catálogo 9H Atacado",
      productId: newProduct.id,
      timestamp: new Date().toISOString(),
    };
    db.listingLogs.unshift(log);
    results.push(log);
  }

  writeDb(db);
  return NextResponse.json({ results, logs: db.listingLogs });
}
