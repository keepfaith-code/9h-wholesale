import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { RfqSubmission } from "@/lib/types";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Faça login para visualizar cotações." }, { status: 401 });
  }

  const db = readDb();
  if (user.role === "admin") {
    return NextResponse.json(db.rfqs);
  }
  const mine = db.rfqs.filter((r) => r.userId === user.id || r.email === user.email);
  return NextResponse.json(mine);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const body = await req.json();

  const { companyName, cnpj, contactName, email, phone, notes, items } = body;
  if (!companyName || !contactName || !email || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json(
      { error: "Preencha os dados da empresa e adicione ao menos um item à cotação." },
      { status: 400 }
    );
  }

  const estimatedTotal = items.reduce(
    (sum: number, item: { subtotal: number }) => sum + Number(item.subtotal || 0),
    0
  );

  const db = readDb();
  const newRfq: RfqSubmission = {
    id: `RFQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    companyName: companyName.trim(),
    cnpj: (cnpj || "").trim(),
    contactName: contactName.trim(),
    email: email.trim(),
    phone: (phone || "").trim(),
    notes: (notes || "").trim(),
    items,
    estimatedTotal,
    status: "novo",
    createdAt: new Date().toISOString(),
    userId: user?.id,
  };

  db.rfqs.unshift(newRfq);
  writeDb(db);
  return NextResponse.json(newRfq, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
  }

  const body = await req.json();
  const { id, status } = body;
  const db = readDb();
  const rfq = db.rfqs.find((r) => r.id === id);
  if (!rfq) {
    return NextResponse.json({ error: "Cotação não encontrada." }, { status: 404 });
  }

  rfq.status = status;
  writeDb(db);
  return NextResponse.json(rfq);
}
