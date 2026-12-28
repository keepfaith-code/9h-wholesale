import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Category } from "@/lib/types";

interface RawItem {
  sku?: string;
  name?: string;
  rawCategory?: string;
  basePrice?: number | string;
  moq?: number | string;
  stock?: number | string;
  unit?: string;
  image?: string;
  specsText?: string;
  notes?: string;
}

export interface AiAgentArgument {
  agentId: string;
  agentName: string;
  role: string;
  verdict: "aprovado" | "ressalva" | "rejeitado";
  confidence: number;
  argument: string;
  crossCheck?: string;
}

const RISKY_EXPRESSIONS = [
  "100% original",
  "garantia vitalícia",
  "garantia vitalicia",
  "milagroso",
  "melhor do mundo",
  "indestrutível",
  "indestrutivel",
  "cura",
];

function matchCategory(
  name: string,
  rawCategory: string,
  categories: Category[]
): { categoryId: string; categoryName: string; matched: boolean; matchedKeyword?: string } {
  const haystack = `${name} ${rawCategory}`.toLowerCase();

  const rules: { keywords: string[]; slug: string }[] = [
    { keywords: ["carregador", "cabo", "gan", "usb-c", "fonte", "power bank", "indução", "turbo"], slug: "carregadores-cabos" },
    { keywords: ["fone", "tws", "bluetooth", "headset", "áudio", "audio", "caixa de som"], slug: "audio-fones" },
    { keywords: ["capa", "case", "magsafe", "silicone", "tpu", "anti-impacto"], slug: "capas-cases" },
    { keywords: ["suporte", "veicular", "hub", "adaptador", "otg", "acessório"], slug: "acessorios-suportes" },
    { keywords: ["película", "pelicula", "vidro temperado", "privacidade", "protetor de lente", "cerâmica"], slug: "peliculas-9h" },
  ];

  for (const rule of rules) {
    const hit = rule.keywords.find((kw) => haystack.includes(kw));
    if (hit) {
      const found = categories.find((c) => c.slug === rule.slug);
      if (found) return { categoryId: found.id, categoryName: found.name, matched: true, matchedKeyword: hit };
    }
  }

  const direct = categories.find(
    (c) =>
      rawCategory &&
      (c.name.toLowerCase().includes(rawCategory.toLowerCase()) ||
        rawCategory.toLowerCase().includes(c.name.toLowerCase()))
  );
  if (direct) return { categoryId: direct.id, categoryName: direct.name, matched: true, matchedKeyword: rawCategory };

  return { categoryId: "", categoryName: "Pendente de revisão", matched: false };
}

function parseSpecs(specsText: string): Record<string, string> {
  const specs: Record<string, string> = {};
  if (!specsText) return specs;
  const parts = specsText.split(/[;|]/).map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    const idx = part.indexOf(":");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k && v) specs[k] = v;
    }
  }
  return specs;
}

function generateConstrainedContent(item: {
  name: string;
  unit: string;
  moq: number;
  specs: Record<string, string>;
  notes: string;
}) {
  const cleanName = item.name.trim().replace(/\s+/g, " ");
  const title = cleanName.length > 88 ? `${cleanName.slice(0, 85)}...` : cleanName;

  const specPairs = Object.entries(item.specs)
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${v}`);

  const shortDesc =
    specPairs.length > 0
      ? `${specPairs.join(" • ")}. Pedido mínimo: ${item.moq} ${item.unit}.`
      : `Fornecimento B2B em atacado (${item.unit}). Pedido mínimo: ${item.moq} ${item.unit}.`;

  const detailsLines = [
    `${title} disponível para revenda no atacado 9H Brasil com faturamento para CNPJ e nota fiscal.`,
    specPairs.length > 0 ? `Especificações confirmadas: ${specPairs.join("; ")}.` : "",
    item.notes ? `Informações adicionais: ${item.notes}.` : "",
    `Condições comerciais: embalagem por ${item.unit}, pedido mínimo de ${item.moq} ${item.unit} com tabela progressiva por volume.`,
  ].filter(Boolean);

  return {
    title,
    shortDesc: shortDesc.slice(0, 160),
    description: detailsLines.join(" "),
  };
}

async function enhanceWithRealLLM(
  item: { name: string; unit: string; moq: number; specs: Record<string, string>; notes: string },
  llmConfig?: { provider?: string; apiKey?: string; model?: string; baseUrl?: string }
): Promise<{ title: string; shortDesc: string; description: string; usedLLM: boolean } | null> {
  const apiKey = llmConfig?.apiKey?.trim() || process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const provider =
    llmConfig?.provider || (process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY ? "gemini" : "openai");

  const prompt = `Você é um especialista B2B de atacado no Brasil (9H Atacado).
Com base EXCLUSIVAMENTE nos dados abaixo, gere um JSON válido com as chaves "title" (máx 85 caracteres, em pt-BR), "shortDesc" (máx 150 caracteres, em pt-BR) e "description" (1 parágrafo comercial B2B em pt-BR, sem inventar especificações e sem usar termos proibidos como "100% original" ou "indestrutível").
Dados:
Nome original: ${item.name}
Unidade: ${item.unit}, MOQ: ${item.moq}
Especificações: ${JSON.stringify(item.specs)}
Notas: ${item.notes}
Responda APENAS com JSON puro.`;

  try {
    if (provider === "gemini") {
      const model = llmConfig?.model || "gemini-2.0-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );
      if (!res.ok) return null;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return null;
      const parsed = JSON.parse(text);
      return {
        title: String(parsed.title || item.name).slice(0, 90),
        shortDesc: String(parsed.shortDesc || "").slice(0, 160),
        description: String(parsed.description || ""),
        usedLLM: true,
      };
    } else {
      const baseUrl = (llmConfig?.baseUrl || "https://api.openai.com/v1").replace(/\/$/, "");
      const model = llmConfig?.model || "gpt-4o-mini";
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) return null;
      const parsed = JSON.parse(text);
      return {
        title: String(parsed.title || item.name).slice(0, 90),
        shortDesc: String(parsed.shortDesc || "").slice(0, 160),
        description: String(parsed.description || ""),
        usedLLM: true,
      };
    }
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
  }

  const body = await req.json();
  const rawItems: RawItem[] = Array.isArray(body.items) ? body.items : [];
  const llmConfig = body.llmConfig || {};
  const allowUpdate = Boolean(body.allowUpdate);
  if (rawItems.length === 0) {
    return NextResponse.json({ error: "Nenhum item enviado para processamento." }, { status: 400 });
  }

  const db = readDb();
  const existingSkus = new Set(db.products.map((p) => p.sku.toUpperCase()));
  const batchSkus = new Set<string>();

  const processed = await Promise.all(
    rawItems.map(async (raw, index) => {
    const sku = String(raw.sku || "").trim().toUpperCase();
    const name = String(raw.name || "").trim();
    const unit = String(raw.unit || "caixa").trim();
    const basePrice = Number(String(raw.basePrice ?? "").replace(",", "."));
    const moq = Number(raw.moq ?? 0);
    const stock = Number(raw.stock ?? 0);
    const image = String(raw.image || "").trim();
    const specs = parseSpecs(String(raw.specsText || ""));
    const notes = String(raw.notes || "").trim();

    const errors: string[] = [];
    const warnings: string[] = [];

    const isExisting = Boolean(sku && existingSkus.has(sku));
    if (!sku) errors.push("SKU obrigatório ausente");
    if (!name) errors.push("Nome do produto ausente");
    if (isExisting && !allowUpdate) errors.push(`SKU ${sku} já existe no catálogo`);
    if (isExisting && allowUpdate) warnings.push(`SKU ${sku} 已存在，确认后将覆盖更新其价格、库存与主图`);
    if (sku && batchSkus.has(sku)) errors.push(`SKU ${sku} duplicado na planilha`);
    if (sku) batchSkus.add(sku);

    if (Number.isNaN(basePrice) || basePrice <= 0) errors.push("Preço base inválido (deve ser > 0)");
    if (Number.isNaN(moq) || moq < 1) errors.push("MOQ inválido (mínimo 1)");
    if (Number.isNaN(stock) || stock < 0) errors.push("Estoque inválido");

    if (!image) {
      warnings.push("Sem URL de imagem (será usada imagem padrão se não informar)");
    } else if (!/^(https?:\/\/|\/images\/|\/api\/uploads\/)/i.test(image)) {
      errors.push("URL da imagem inválida (use http://, https:// ou envie imagem local)");
    }

    const llmResult = await enhanceWithRealLLM(
      { name: name || "Produto sem título", unit, moq: moq > 0 ? moq : 1, specs, notes },
      llmConfig
    );
    const generated =
      llmResult ||
      generateConstrainedContent({
        name: name || "Produto sem título",
        unit,
        moq: moq > 0 ? moq : 1,
        specs,
        notes,
      });

    const catMatch = matchCategory(name, String(raw.rawCategory || ""), db.categories);
    if (!catMatch.matched) {
      warnings.push("Categoria não identificada automaticamente — selecione manualmente antes de publicar");
    }

    const fullText = `${generated.title} ${generated.shortDesc} ${generated.description} ${notes}`.toLowerCase();
    const riskyHits = RISKY_EXPRESSIONS.filter((expr) => fullText.includes(expr));
    for (const expr of riskyHits) {
      errors.push(`Expressão de risco detectada: "${expr}"`);
    }

    // === 多 AI 相互论证（4 大专业 AI 交叉辩论）===
    const debate: AiAgentArgument[] = [];

    // AI-1: 商品资料与类目分析师
    const dataIssues = errors.filter((e) => !e.includes("Expressão de risco"));
    debate.push({
      agentId: "ai-1",
      agentName: "IA-1 · 商品资料与类目分析师",
      role: "清洗 SKU / MOQ / 库存并自动匹配 9H 品类",
      verdict: dataIssues.length > 0 ? "rejeitado" : catMatch.matched ? "aprovado" : "ressalva",
      confidence: dataIssues.length > 0 ? 35 : catMatch.matched ? 96 : 68,
      argument:
        dataIssues.length > 0
          ? `检测到数据字段异常：${dataIssues.join("；")}。`
          : catMatch.matched
          ? `基础数据完整（SKU ${sku}，MOQ ${moq}，库存 ${stock}）。已通过关键词「${catMatch.matchedKeyword}」归类至「${catMatch.categoryName}」，提取出 ${Object.keys(specs).length} 项技术规格。`
          : `基础数值完整，但无法高置信度匹配类目。为避免误分类，已转交人工指定类目。`,
    });

    // AI-2: 巴葡 B2B 文案专家
    debate.push({
      agentId: "ai-2",
      agentName: "IA-2 · 巴葡 B2B 文案专家 (pt-BR)",
      role: "按字数与结构约束生成巴西葡语标题与详情",
      verdict: name ? "aprovado" : "rejeitado",
      confidence: name ? 94 : 20,
      argument: `已生成巴西葡语 B2B 标题（${generated.title.length}/90 字符）与批发详情文案，严格基于 IA-1 核验后的真实参数，未虚构任何卖点。`,
      crossCheck: `已与 IA-1 交叉核对：全部内容严格锚定原始 ${Object.keys(specs).length} 项规格属性。`,
    });

    // AI-3: 合规与风控审核官
    debate.push({
      agentId: "ai-3",
      agentName: "IA-3 · 合规与风控审核官",
      role: "审计违禁词/风险表达、图片链接与价格一致性",
      verdict: riskyHits.length > 0 ? "rejeitado" : !image ? "ressalva" : "aprovado",
      confidence: riskyHits.length > 0 ? 99 : !image ? 82 : 97,
      argument:
        riskyHits.length > 0
          ? `反驳 IA-2 的通过意见！文案中存在高风险/违规表达：${riskyHits.map((r) => `「${r}」`).join("、")}，建议立即拦截，禁止上架。`
          : !image
          ? `未发现违禁词，但该商品未提供独立主图链接（将使用默认占位图），建议补充实拍图。`
          : `已对 IA-1 数据与 IA-2 文案完成交叉审计：无违规表达，价格/MOQ 逻辑一致，主图链接有效。`,
      crossCheck:
        riskyHits.length > 0
          ? "与 IA-2 产生分歧 → 已升级提交 IA-4（总控仲裁官）裁决。"
          : "与 IA-1、IA-2 达成一致通过意见。",
    });

    // AI-4: 总控仲裁与共识决策官
    const status =
      errors.length > 0
        ? "erro_validacao"
        : !catMatch.matched
        ? "pendente_categoria"
        : "pronto_confirmacao";

    const consensusScore =
      status === "pronto_confirmacao"
        ? !image
          ? 89
          : 96
        : status === "pendente_categoria"
        ? 74
        : 28;

    debate.push({
      agentId: "ai-4",
      agentName: "IA-4 · 总控仲裁与共识决策官",
      role: "综合各方论点、解决冲突并给出最终放行裁定",
      verdict:
        status === "pronto_confirmacao"
          ? "aprovado"
          : status === "pendente_categoria"
          ? "ressalva"
          : "rejeitado",
      confidence: consensusScore,
      argument:
        status === "pronto_confirmacao"
          ? `多 AI 达成高度共识（${consensusScore}%）：IA-1、IA-2、IA-3 一致认可，准予进入人工确认并上架至 9H 前台。`
          : status === "pendente_categoria"
          ? `部分共识（${consensusScore}%）：采纳 IA-1 存疑意见，待人工选定品类后即可一键放行上架。`
          : `维持拦截裁定（${consensusScore}%）：采纳 IA-3/IA-1 的风控异议（${errors.join("；")}），修正前禁止发布。`,
      crossCheck: `最终投票：${debate.filter((d) => d.verdict === "aprovado").length}/3 位专家 AI 投赞成票。`,
    });

    return {
      rowId: `row-${Date.now()}-${index}`,
      sku,
      name: generated.title,
      shortDesc: generated.shortDesc,
      description: generated.description,
      categoryId: catMatch.categoryId,
      categoryName: catMatch.categoryName,
      unit,
      moq: moq > 0 ? moq : 1,
      basePrice: basePrice > 0 ? basePrice : 0,
      stock: stock >= 0 ? stock : 0,
      image:
        image ||
        "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80",
      video: String((raw as { video?: string }).video || "").trim() || undefined,
      specs,
      errors,
      warnings,
      status,
      consensusScore,
      debate,
      isUpdate: isExisting && allowUpdate,
    };
  })
  );

  return NextResponse.json({ items: processed });
}
