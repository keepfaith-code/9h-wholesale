"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Package, Layers, FileText, ShieldAlert, Sparkles } from "lucide-react";
import { Category, Product, RfqSubmission } from "@/lib/types";
import { useRfq } from "@/components/RfqContext";
import AutoListWorkbench from "@/components/AutoListWorkbench";

function formatBRL(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
}

export default function AdminPage() {
  const { user } = useRfq();
  const [tab, setTab] = useState<"products" | "categories" | "rfqs" | "autolist">("autolist");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [rfqs, setRfqs] = useState<RfqSubmission[]>([]);

  // New product form
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [unit, setUnit] = useState("caixa (20 un.)");
  const [moq, setMoq] = useState(5);
  const [basePrice, setBasePrice] = useState(150);
  const [stock, setStock] = useState(100);
  const [image, setImage] = useState("");

  // New category form
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");

  async function loadAll() {
    const [pRes, cRes, rRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/categories"),
      fetch("/api/rfq"),
    ]);
    const prods = await pRes.json();
    const cats = await cRes.json();
    setProducts(Array.isArray(prods) ? prods : []);
    setCategories(Array.isArray(cats) ? cats : []);
    if (Array.isArray(cats) && cats.length > 0 && !categoryId) {
      setCategoryId(cats[0].id);
    }
    if (rRes.ok) {
      setRfqs(await rRes.json());
    }
  }

  useEffect(() => {
    if (user?.role === "admin") {
      loadAll();
    }
  }, [user]);

  if (!user || user.role !== "admin") {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl border border-slate-200 p-8">
          <ShieldAlert className="w-12 h-12 text-amber-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-slate-900">Área Restrita ao Administrador</h1>
          <p className="text-sm text-slate-500 mt-1">
            Faça login com a conta de administrador (<code>admin@9h.com.br</code>) para gerenciar
            produtos, categorias e cotações.
          </p>
          <Link
            href="/login"
            className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700"
          >
            Ir para Login
          </Link>
        </div>
      </div>
    );
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku,
        name,
        categoryId,
        shortDesc,
        unit,
        moq,
        basePrice,
        stock,
        image,
      }),
    });
    if (res.ok) {
      setSku("");
      setName("");
      setShortDesc("");
      setImage("");
      await loadAll();
    }
  }

  async function handleDeleteProduct(id: string) {
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    await loadAll();
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: catName, description: catDesc }),
    });
    if (res.ok) {
      setCatName("");
      setCatDesc("");
      await loadAll();
    }
  }

  async function handleDeleteCategory(id: string) {
    await fetch(`/api/categories?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadAll();
  }

  async function handleUpdateRfqStatus(id: string, status: RfqSubmission["status"]) {
    await fetch("/api/rfq", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await loadAll();
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">9H 批发独立站管理后台</h1>
          <p className="text-sm text-slate-500">
            中文后台管理：AI 自动上架工作台、商品库、品类与巴西客户询盘单（RFQ）。
          </p>
        </div>

        <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-xl border border-slate-200">
          <button
            onClick={() => setTab("autolist")}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
              tab === "autolist" ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Sparkles className="w-4 h-4" /> AI 自动上架
          </button>
          <button
            onClick={() => setTab("products")}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
              tab === "products" ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Package className="w-4 h-4" /> 商品管理 ({products.length})
          </button>
          <button
            onClick={() => setTab("categories")}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
              tab === "categories" ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Layers className="w-4 h-4" /> 品类管理 ({categories.length})
          </button>
          <button
            onClick={() => setTab("rfqs")}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
              tab === "rfqs" ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <FileText className="w-4 h-4" /> 客户询盘 ({rfqs.length})
          </button>
        </div>
      </div>

      {tab === "autolist" && (
        <AutoListWorkbench categories={categories} onPublished={loadAll} />
      )}

      {tab === "products" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleCreateProduct}
            className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-3.5 h-fit"
          >
            <h2 className="font-bold text-slate-900">Adicionar Novo Produto</h2>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do produto *"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="SKU (ex: 9H-099)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="Descrição curta"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">Preço Base (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">MOQ</label>
                <input
                  type="number"
                  value={moq}
                  onChange={(e) => setMoq(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">Estoque</label>
                <input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
            <input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Unidade (ex: caixa 50 un.)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="URL da imagem (opcional)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Cadastrar Produto
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-14 h-14 rounded-xl object-cover border border-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-slate-400">{p.sku}</div>
                    <div className="font-bold text-slate-900 text-sm truncate">{p.name}</div>
                    <div className="text-xs text-slate-500">
                      Base: <strong>{formatBRL(p.basePrice)}</strong> • MOQ: {p.moq} • Estoque:{" "}
                      {p.stock}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteProduct(p.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                  title="Excluir produto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "categories" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleCreateCategory}
            className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-3.5 h-fit"
          >
            <h2 className="font-bold text-slate-900">Nova Categoria</h2>
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Nome da categoria *"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <textarea
              rows={3}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Descrição da categoria"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Criar Categoria
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {categories.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">{c.description}</div>
                </div>
                <button
                  onClick={() => handleDeleteCategory(c.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "rfqs" && (
        <div className="space-y-4">
          {rfqs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
              Nenhuma cotação recebida ainda.
            </div>
          ) : (
            rfqs.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-700 text-sm">{r.id}</span>
                      <span className="text-xs text-slate-400">
                        {new Date(r.createdAt).toLocaleString("pt-BR")}
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 mt-1">
                      {r.companyName} {r.cnpj && <span className="text-xs font-normal text-slate-500">({r.cnpj})</span>}
                    </div>
                    <div className="text-xs text-slate-500">
                      {r.contactName} • {r.email} • {r.phone}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-[10px] uppercase text-slate-400 font-semibold">Total Estimado</div>
                      <div className="font-extrabold text-slate-900">{formatBRL(r.estimatedTotal)}</div>
                    </div>
                    <select
                      value={r.status}
                      onChange={(e) =>
                        handleUpdateRfqStatus(r.id, e.target.value as RfqSubmission["status"])
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-slate-50"
                    >
                      <option value="novo">Novo</option>
                      <option value="em_analise">Em Análise</option>
                      <option value="cotado">Cotado</option>
                      <option value="fechado">Fechado</option>
                    </select>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  {r.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-slate-700">
                      <span>
                        <strong>{it.quantity}x</strong> {it.name} ({it.sku})
                      </span>
                      <span className="font-semibold">{formatBRL(it.subtotal)}</span>
                    </div>
                  ))}
                </div>
                {r.notes && (
                  <div className="mt-3 p-2.5 rounded-lg bg-slate-50 text-xs text-slate-600">
                    <strong>Obs:</strong> {r.notes}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
