"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Building2, LogIn, UserPlus } from "lucide-react";
import { useRfq } from "@/components/RfqContext";

export default function LoginPage() {
  const router = useRouter();
  const { user, refreshUser } = useRfq();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          email,
          password,
          name,
          companyName,
          cnpj,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro na autenticação.");
      } else {
        await refreshUser();
        if (data.user?.role === "admin") {
          router.push("/admin");
        } else {
          router.push("/");
        }
      }
    } catch {
      setError("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-black text-xl flex items-center justify-center mx-auto mb-3">
            9H
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {mode === "login" ? "Acesso Atacadista & Admin" : "Cadastro de Lojista B2B"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {mode === "login"
              ? "Entre para acompanhar cotações ou gerenciar o catálogo."
              : "Crie sua conta empresarial para agilizar seus pedidos."}
          </p>
        </div>

        {user && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            Conectado como <strong>{user.name}</strong> ({user.companyName}).
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-6 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`py-2 rounded-lg transition ${
              mode === "login" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`py-2 rounded-lg transition ${
              mode === "register" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            Criar Conta B2B
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome Completo *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome da Empresa / Loja *
                </label>
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">CNPJ</label>
                <input
                  value={cnpj}
                  onChange={(e) => setCnpj(e.target.value)}
                  placeholder="00.000.000/0001-00"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail *</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com.br"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Senha *</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
          >
            {mode === "login" ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {loading ? "Processando..." : mode === "login" ? "Entrar no Portal" : "Cadastrar Empresa"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 space-y-2 text-xs text-slate-500">
          <div className="font-semibold text-slate-700">Contas de Demonstração:</div>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setEmail("admin@9h.com.br");
              setPassword("admin123");
            }}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 transition text-left"
          >
            <span className="flex items-center gap-2 font-medium text-slate-700">
              <ShieldCheck className="w-4 h-4 text-blue-600" /> Admin (Gestor 9H)
            </span>
            <span className="font-mono text-[11px]">admin@9h.com.br / admin123</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setEmail("compras@lojista.com.br");
              setPassword("atacado123");
            }}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 transition text-left"
          >
            <span className="flex items-center gap-2 font-medium text-slate-700">
              <Building2 className="w-4 h-4 text-emerald-600" /> Lojista B2B
            </span>
            <span className="font-mono text-[11px]">compras@lojista.com.br / atacado123</span>
          </button>
        </div>
      </div>
    </div>
  );
}
