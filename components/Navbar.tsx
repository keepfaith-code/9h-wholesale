"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, User as UserIcon, ShieldCheck, LogOut, LayoutDashboard } from "lucide-react";
import { useRfq } from "./RfqContext";

export default function Navbar() {
  const pathname = usePathname();
  const { items, user, logout, lang, setLang } = useRfq();
  const isZh = lang === "zh";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="bg-slate-900 text-slate-200 text-xs py-1.5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2">
          <span>
            {isZh
              ? "🇧🇷 9H 巴西官方批发站 — 巴西全境发货，支持正规发票 (NF-e)"
              : "🇧🇷 Atacado Oficial 9H Brasil — Envio para todo o país com Nota Fiscal"}
          </span>
          <span>
            {isZh
              ? "B2B 客服：周一至周五 08:30-18:00 | WhatsApp: (11) 4002-8922"
              : "Atendimento B2B: Seg a Sex, 08h30 às 18h00 | WhatsApp: (11) 4002-8922"}
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-black text-lg flex items-center justify-center shadow-sm group-hover:bg-blue-700 transition">
            9H
          </div>
          <div>
            <div className="font-bold text-slate-900 leading-tight text-base">
              {isZh ? "9H 巴西批发" : "9H Atacado"}
            </div>
            <div className="text-[11px] text-slate-500 font-medium tracking-wide uppercase">
              {isZh ? "B2B 独立站与分销门户" : "Portal B2B & Distribuição"}
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link
            href="/"
            className={
              pathname === "/"
                ? "text-blue-600 font-semibold"
                : "text-slate-600 hover:text-slate-900 transition"
            }
          >
            {isZh ? "品类商品目录" : "Catálogo por Categoria"}
          </Link>
          <Link
            href="/rfq"
            className={
              pathname === "/rfq"
                ? "text-blue-600 font-semibold"
                : "text-slate-600 hover:text-slate-900 transition"
            }
          >
            {isZh ? "询盘报价单 (RFQ)" : "Lista de Cotação (RFQ)"}
          </Link>
          <Link
            href="/admin"
            className={
              pathname === "/admin"
                ? "text-blue-600 font-semibold flex items-center gap-1.5"
                : "text-slate-600 hover:text-slate-900 transition flex items-center gap-1.5"
            }
          >
            <LayoutDashboard className="w-4 h-4" />
            {isZh ? "管理后台 (AI上架)" : "Painel Admin (IA)"}
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {/* 中 / 葡双语切换器 */}
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setLang("pt")}
              className={`px-2.5 py-1 rounded-md transition ${
                lang === "pt"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              🇧🇷 PT
            </button>
            <button
              type="button"
              onClick={() => setLang("zh")}
              className={`px-2.5 py-1 rounded-md transition ${
                lang === "zh"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              🇨🇳 中文
            </button>
          </div>

          <Link
            href="/rfq"
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-sm font-semibold transition"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">{isZh ? "询盘车" : "Cotação"}</span>
            {items.length > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-blue-600 text-white text-xs font-bold">
                {items.length}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href={user.role === "admin" ? "/admin" : "/login"}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 transition"
              >
                {user.role === "admin" ? (
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                ) : (
                  <UserIcon className="w-4 h-4 text-slate-500" />
                )}
                <span className="hidden sm:inline max-w-[120px] truncate">{user.name}</span>
              </Link>
              <button
                onClick={logout}
                title="Sair"
                className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-sm font-semibold transition"
            >
              <UserIcon className="w-4 h-4" />
              <span>Entrar</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
