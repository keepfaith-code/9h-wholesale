"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Shield,
  Smartphone,
  Zap,
  Headphones,
  Package,
  Plus,
  Check,
  X,
  ArrowRight,
  Layers,
  Truck,
  BadgePercent,
} from "lucide-react";
import { Category, Product } from "@/lib/types";
import { useRfq } from "@/components/RfqContext";

function formatBRL(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
}

function CategoryIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case "Shield":
      return <Shield className={className} />;
    case "Smartphone":
      return <Smartphone className={className} />;
    case "Zap":
      return <Zap className={className} />;
    case "Headphones":
      return <Headphones className={className} />;
    default:
      return <Package className={className} />;
  }
}

export default function StorefrontPage() {
  const { addItem, lang } = useRfq();
  const isZh = lang === "zh";
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [catRes, prodRes] = await Promise.all([
        fetch("/api/categories"),
        fetch(
          `/api/products?category=${encodeURIComponent(selectedCat)}&q=${encodeURIComponent(search)}`
        ),
      ]);
      setCategories(await catRes.json());
      setProducts(await prodRes.json());
      setLoading(false);
    }
    load();
  }, [selectedCat, search]);

  function handleQuickAdd(product: Product) {
    addItem(product, product.moq);
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1500);
  }

  return (
    <div>
      {/* Hero B2B */}
      <section className="bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-semibold">
              <span>{isZh ? "9H 巴西批发官方门户" : "PORTAL DE ATACADO 9H"}</span>
              <span>•</span>
              <span>{isZh ? "巴西本土现货" : "ESTOQUE NO BRASIL"}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              {isZh
                ? "面向零售商与分销商的 9H 源头批发独立站"
                : "Fornecimento Direto em Atacado para Lojistas e Distribuidores"}
            </h1>
            <p className="text-slate-300 text-base sm:text-lg max-w-2xl">
              {isZh
                ? "按品类清晰分类，支持阶梯批发价、透明起订量（MOQ）及在线询盘报价单（RFQ）一键提交。"
                : "Explore nosso catálogo organizado por categorias com preços escalonados por volume, pedido mínimo transparente (MOQ) e envio rápido de cotação online (RFQ)."}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#catalogo"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition shadow-lg shadow-blue-600/25"
              >
                {isZh ? "浏览商品目录" : "Explorar Catálogo"}
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                href="/rfq"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold transition"
              >
                {isZh ? "在线询盘报价 (RFQ)" : "Montar Cotação (RFQ)"}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
              <BadgePercent className="w-6 h-6 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-sm">Preços Escalonados</div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Quanto maior o volume de caixas, menor o custo unitário automático.
                </p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
              <Layers className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-sm">Múltiplas Categorias</div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Películas 9H, capas, carregadores GaN, áudio TWS e acessórios em um só lugar.
                </p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
              <Truck className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-sm">Despacho Rápido + NF-e</div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Faturamento para CNPJ e envio via transportadora para todo o Brasil.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categorias */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            onClick={() => setSelectedCat("all")}
            className={`p-4 rounded-2xl border text-left transition shadow-sm ${
              selectedCat === "all"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-slate-800 border-slate-200 hover:border-blue-300"
            }`}
          >
            <Layers
              className={`w-5 h-5 mb-2 ${
                selectedCat === "all" ? "text-white" : "text-blue-600"
              }`}
            />
            <div className="font-bold text-sm">
              {isZh ? "全部品类" : "Todas as Categorias"}
            </div>
            <div
              className={`text-xs mt-0.5 ${
                selectedCat === "all" ? "text-blue-100" : "text-slate-500"
              }`}
            >
              {isZh ? "查看完整目录" : "Catálogo completo"}
            </div>
          </button>

          {categories.map((cat) => {
            const active = selectedCat === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCat(cat.id)}
                className={`p-4 rounded-2xl border text-left transition shadow-sm ${
                  active
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-800 border-slate-200 hover:border-blue-300"
                }`}
              >
                <CategoryIcon
                  name={cat.icon}
                  className={`w-5 h-5 mb-2 ${active ? "text-white" : "text-blue-600"}`}
                />
                <div className="font-bold text-sm line-clamp-1">{cat.name}</div>
                <div
                  className={`text-xs mt-0.5 line-clamp-1 ${
                    active ? "text-blue-100" : "text-slate-500"
                  }`}
                >
                  Ver atacado
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Busca e Grade de Produtos */}
      <section id="catalogo" className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {selectedCat === "all"
                ? isZh
                  ? "全部批发商品目录"
                  : "Catálogo Geral de Atacado"
                : categories.find((c) => c.id === selectedCat)?.name || "Produtos"}
            </h2>
            <p className="text-sm text-slate-500">
              {isZh
                ? `共 ${products.length} 款现货商品可供询盘报价`
                : `${products.length} ${products.length === 1 ? "item disponível" : "itens disponíveis"} para cotação imediata`}
            </p>
          </div>

          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isZh
                  ? "搜索商品名称、货号 SKU（如 9H-GLS）..."
                  : "Buscar por nome, SKU (ex: 9H-GLS)..."
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-96 rounded-2xl bg-slate-200/70 animate-pulse border border-slate-200"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
            <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">Nenhum produto encontrado</p>
            <p className="text-sm text-slate-500 mt-1">
              Tente limpar a busca ou selecionar outra categoria.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => {
              const lowestPrice =
                product.priceTiers.length > 0
                  ? Math.min(...product.priceTiers.map((t) => t.price))
                  : product.basePrice;
              const catName =
                categories.find((c) => c.id === product.categoryId)?.name || "Atacado";

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg transition flex flex-col"
                >
                  <div
                    onClick={() => setActiveProduct(product)}
                    className="relative h-48 bg-slate-100 cursor-pointer overflow-hidden group"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-[11px] font-semibold">
                      {catName}
                    </span>
                    <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-white/90 text-slate-700 text-[11px] font-mono font-semibold">
                      {product.sku}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    <h3
                      onClick={() => setActiveProduct(product)}
                      className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 cursor-pointer hover:text-blue-600 transition"
                    >
                      {product.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{product.shortDesc}</p>

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-slate-500">A partir de</span>
                        <span className="text-lg font-extrabold text-blue-700">
                          {formatBRL(lowestPrice)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>MOQ: {product.moq} {product.unit}</span>
                        <span className="text-emerald-600 font-medium">
                          Estoque: {product.stock}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setActiveProduct(product)}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition"
                      >
                        {isZh ? "查看详情" : "Detalhes"}
                      </button>
                      <button
                        onClick={() => handleQuickAdd(product)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold transition inline-flex items-center justify-center gap-1 ${
                          addedId === product.id
                            ? "bg-emerald-600 text-white"
                            : "bg-blue-600 hover:bg-blue-700 text-white"
                        }`}
                      >
                        {addedId === product.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> {isZh ? "已加入" : "Adicionado"}
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" /> {isZh ? "加入询盘" : "Cotar"}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal de Detalhes do Produto */}
      {activeProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-slate-500">{activeProduct.sku}</span>
                <h3 className="font-bold text-slate-900 text-lg">{activeProduct.name}</h3>
              </div>
              <button
                onClick={() => setActiveProduct(null)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <img
                  src={activeProduct.image}
                  alt={activeProduct.name}
                  className="w-full h-64 object-cover rounded-xl border border-slate-200"
                />
                {activeProduct.video && (
                  <div className="mt-3">
                    <div className="text-xs font-semibold text-slate-600 mb-1">
                      {isZh ? "商品演示视频" : "Vídeo do Produto"}
                    </div>
                    <video
                      src={activeProduct.video}
                      controls
                      className="w-full max-h-56 rounded-xl border border-slate-200 bg-black"
                    />
                  </div>
                )}
                <div className="mt-4 bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Tabela de Preço Escalonado (BRL)
                  </div>
                  <div className="space-y-2">
                    {activeProduct.priceTiers.map((tier, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded-lg border border-slate-200"
                      >
                        <span className="text-slate-600">
                          A partir de <strong>{tier.minQty}</strong> {activeProduct.unit}
                        </span>
                        <span className="font-bold text-blue-700">{formatBRL(tier.price)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between space-y-4">
                <div>
                  <h4 className="font-semibold text-slate-900 text-sm mb-1.5">Descrição Comercial</h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {activeProduct.description}
                  </p>

                  {Object.keys(activeProduct.specs || {}).length > 0 && (
                    <div className="mt-4">
                      <h4 className="font-semibold text-slate-900 text-sm mb-2">
                        Especificações Técnicas
                      </h4>
                      <dl className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                        {Object.entries(activeProduct.specs).map(([k, v]) => (
                          <div key={k} className="grid grid-cols-3 bg-white px-3 py-2">
                            <dt className="font-semibold text-slate-500">{k}</dt>
                            <dd className="col-span-2 text-slate-800">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                  <button
                    onClick={() => {
                      addItem(activeProduct, activeProduct.moq);
                      setActiveProduct(null);
                    }}
                    className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
                  >
                    Adicionar à Lista de Cotação (MOQ: {activeProduct.moq})
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
