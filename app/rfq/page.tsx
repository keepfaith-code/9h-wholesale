"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, Send, CheckCircle2, ArrowLeft, ShoppingBag, MessageCircle, Printer } from "lucide-react";
import { useRfq, getTierPrice } from "@/components/RfqContext";

function formatBRL(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
}

export default function RfqPage() {
  const { items, updateQty, removeItem, clearCart, user, lang } = useRfq();
  const isZh = lang === "zh";
  const [companyName, setCompanyName] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setCompanyName((prev) => prev || user.companyName || "");
      setCnpj((prev) => prev || user.cnpj || "");
      setContactName((prev) => prev || user.name || "");
      setEmail((prev) => prev || user.email || "");
    }
  }, [user]);

  const estimatedTotal = items.reduce((sum, item) => {
    const unitPrice = getTierPrice(item.product, item.quantity);
    return sum + unitPrice * item.quantity;
  }, 0);

  function buildWhatsAppUrl() {
    const lines = [
      "Olá equipe 9H Atacado Brasil! Gostaria de solicitar uma cotação B2B:",
      companyName ? `Empresa: ${companyName}${cnpj ? ` (CNPJ: ${cnpj})` : ""}` : "",
      "",
      ...items.map((i) => {
        const up = getTierPrice(i.product, i.quantity);
        return `• ${i.product.sku} | ${i.product.name} | Qtd: ${i.quantity} ${i.product.unit} x ${formatBRL(up)} = ${formatBRL(up * i.quantity)}`;
      }),
      "",
      `Total estimado: ${formatBRL(estimatedTotal)}`,
      notes ? `Obs: ${notes}` : "",
    ].filter(Boolean);
    return `https://wa.me/551140028922?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const payloadItems = items.map((i) => {
        const unitPrice = getTierPrice(i.product, i.quantity);
        return {
          productId: i.product.id,
          sku: i.product.sku,
          name: i.product.name,
          quantity: i.quantity,
          unitPrice,
          subtotal: unitPrice * i.quantity,
        };
      });

      const res = await fetch("/api/rfq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          cnpj,
          contactName,
          email,
          phone,
          notes,
          items: payloadItems,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao enviar cotação.");
      } else {
        setSubmittedId(data.id);
        clearCart();
      }
    } catch {
      setError("Falha de conexão ao enviar cotação.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedId) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl border border-slate-200 p-10 shadow-sm">
          <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto mb-4" />
          <h1 className="text-2xl font-extrabold text-slate-900">
            Solicitação de Cotação Enviada!
          </h1>
          <p className="text-slate-600 mt-2">
            Recebemos seu pedido de orçamento sob o protocolo{" "}
            <strong className="font-mono text-blue-700">{submittedId}</strong>. Nossa equipe
            comercial B2B retornará em até 2 horas úteis com a proposta formal e frete.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
            >
              Voltar ao Catálogo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-600 mb-2"
        >
          <ArrowLeft className="w-4 h-4" />{" "}
          {isZh ? "继续浏览商品目录" : "Continuar explorando o catálogo"}
        </Link>
        <h1 className="text-3xl font-extrabold text-slate-900">
          {isZh ? "询盘报价单 (RFQ)" : "Lista de Cotação (RFQ)"}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {isZh
            ? "调整采购数量可自动解锁更低阶梯批发价，支持在线提交、WhatsApp 一键发送或导出 PDF 报价单。"
            : "Ajuste as quantidades para desbloquear faixas de desconto por volume e envie sua cotação para a equipe 9H Atacado."}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="font-bold text-slate-800 text-lg">Sua lista de cotação está vazia</h2>
          <p className="text-sm text-slate-500 mt-1">
            Adicione produtos do catálogo para montar seu orçamento de atacado.
          </p>
          <Link
            href="/"
            className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition"
          >
            Ver Catálogo de Produtos
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {items.map(({ product, quantity }) => {
              const unitPrice = getTierPrice(product, quantity);
              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-20 h-20 rounded-xl object-cover border border-slate-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-mono text-slate-400">{product.sku}</div>
                    <div className="font-bold text-slate-900 text-sm">{product.name}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      Preço na faixa atual:{" "}
                      <strong className="text-blue-700">{formatBRL(unitPrice)}</strong> /{" "}
                      {product.unit}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div>
                      <label className="block text-[10px] uppercase text-slate-400 font-semibold">
                        Qtd (MOQ {product.moq})
                      </label>
                      <input
                        type="number"
                        min={product.moq}
                        value={quantity}
                        onChange={(e) => updateQty(product.id, Number(e.target.value))}
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm font-semibold text-center"
                      />
                    </div>
                    <div className="text-right min-w-[95px]">
                      <div className="text-[10px] uppercase text-slate-400 font-semibold">
                        Subtotal
                      </div>
                      <div className="font-bold text-slate-900 text-sm">
                        {formatBRL(unitPrice * quantity)}
                      </div>
                    </div>
                    <button
                      onClick={() => removeItem(product.id)}
                      className="p-2 text-slate-400 hover:text-red-600 transition"
                      title="Remover"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-400 uppercase font-semibold">
                  {isZh ? "预估报价总计" : "Total Estimado da Cotação"}
                </div>
                <div className="text-xs text-slate-400">
                  {isZh
                    ? "最终金额以确认运费及税费 (ST/ICMS) 为准"
                    : "Sujeito a confirmação de frete e impostos (ST/ICMS)"}
                </div>
              </div>
              <div className="text-2xl font-extrabold">{formatBRL(estimatedTotal)}</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 print:hidden">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                {isZh ? "WhatsApp 一键发送报价单" : "Enviar Cotação via WhatsApp"}
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
              >
                <Printer className="w-4 h-4" />
                {isZh ? "导出 / 打印 PDF 报价单" : "Exportar / Imprimir PDF"}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm"
            >
              <h2 className="font-bold text-lg text-slate-900">
                {isZh ? "采购商信息 (B2B)" : "Dados do Comprador (B2B)"}
              </h2>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isZh ? "公司名称 / 店铺名称 *" : "Razão Social / Nome da Loja *"}
                </label>
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ex: CellPlus Eletrônicos Ltda"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isZh ? "税号 (CNPJ)" : "CNPJ"}
                  </label>
                  <input
                    value={cnpj}
                    onChange={(e) => setCnpj(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isZh ? "WhatsApp / 联系电话 *" : "WhatsApp / Telefone *"}
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isZh ? "联系人姓名 *" : "Nome do Responsável *"}
                  </label>
                  <input
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder={isZh ? "您的姓名" : "Seu nome"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isZh ? "商务邮箱 *" : "E-mail Comercial *"}
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="compras@empresa.com.br"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isZh
                    ? "备注说明（收货城市、混批型号要求、交期等）"
                    : "Observações (cidade de entrega, grade de modelos, prazo)"}
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isZh
                      ? "请填写收货地址、型号配比或指定物流方式..."
                      : "Informe detalhes sobre modelos desejados ou transportadora de preferência..."
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
              >
                <Send className="w-4 h-4" />
                {submitting
                  ? isZh
                    ? "正在提交询盘..."
                    : "Enviando Cotação..."
                  : isZh
                  ? "提交在线询盘申请"
                  : "Enviar Solicitação de Cotação"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
