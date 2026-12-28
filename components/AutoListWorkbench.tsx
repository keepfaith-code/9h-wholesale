"use client";

import React, { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import {
  Sparkles,
  Upload,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Send,
  RefreshCw,
  FileSpreadsheet,
  Bot,
  ChevronDown,
  ChevronUp,
  Scale,
  Columns3,
  ImagePlus,
  Settings2,
} from "lucide-react";
import { Category, ListingLog } from "@/lib/types";

interface AiAgentArgument {
  agentId: string;
  agentName: string;
  role: string;
  verdict: "aprovado" | "ressalva" | "rejeitado";
  confidence: number;
  argument: string;
  crossCheck?: string;
}

interface ProcessedItem {
  rowId: string;
  sku: string;
  name: string;
  shortDesc: string;
  description: string;
  categoryId: string;
  categoryName: string;
  unit: string;
  moq: number;
  basePrice: number;
  stock: number;
  image: string;
  video?: string;
  specs: Record<string, string>;
  errors: string[];
  warnings: string[];
  status: "pronto_confirmacao" | "pendente_categoria" | "erro_validacao" | "publicado";
  consensusScore?: number;
  debate?: AiAgentArgument[];
}

type TargetField =
  | "ignore"
  | "sku"
  | "name"
  | "rawCategory"
  | "basePrice"
  | "moq"
  | "stock"
  | "unit"
  | "image"
  | "video"
  | "specsText"
  | "notes";

const TARGET_FIELD_OPTIONS: { value: TargetField; label: string }[] = [
  { value: "ignore", label: "（忽略此列）" },
  { value: "sku", label: "SKU / 货号 *" },
  { value: "name", label: "商品名称 *" },
  { value: "rawCategory", label: "品类 / 分类" },
  { value: "basePrice", label: "基础批发价 (R$) *" },
  { value: "moq", label: "起订量 (MOQ) *" },
  { value: "stock", label: "库存数量" },
  { value: "unit", label: "包装单位" },
  { value: "image", label: "主图链接" },
  { value: "video", label: "视频链接" },
  { value: "specsText", label: "规格参数" },
  { value: "notes", label: "备注说明" },
];

const SAMPLE_CN_TABLE = `货号\t产品名称\t分类\t批发单价\t最小起订量\t现有库存\t包装\t主图\t参数\t说明
9H-GAN-120W-CN\tCarregador Turbo GaN 120W 4 Portas 9H Ultra (Caixa c/ 10 un.)\t充电器\t850.00\t2\t140\tcaixa (10 un.)\thttp://localhost:3000/images/test-9h-gan-100w.jpg\tPotência:120W GaN; Portas:3x USB-C + 1x USB-A\t支持中文表头与Excel直接粘贴
9H-CER-16PM-CN\tPelícula Cerâmica Fosca Gamer 9H Full Cover (Caixa c/ 50 un.)\t钢化膜\t138.00\t5\t300\tcaixa (50 un.)\thttps://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80\tAcabamento:Fosco; Dureza:9H\t畅销款
9H-PBK-20K-CN\tPower Bank Magnético 20000mAh 22.5W Slim (10 un.)\t\t720.00\t2\t85\tcaixa (10 un.)\thttps://images.unsplash.com/photo-1609081219090-a6d81d3085bf?auto=format&fit=crop&w=800&q=80\tCapacidade:20000mAh\t类目留空测试人工复核
9H-ERR-CN\tCapa Super Indestrutível 100% Original (Lote 20 un.)\t手机壳\t190.00\t3\t50\tlote (20 un.)\t\tMaterial:TPU\t测试违禁词风控拦截`;

function autoGuessField(header: string): TargetField {
  const h = header.toLowerCase().trim();
  if (/^(sku|货号|编码|代码|型号|código|codigo|ref)/.test(h) || h.includes("sku") || h.includes("货号")) return "sku";
  if (h.includes("名称") || h.includes("品名") || h.includes("标题") || h.includes("name") || h.includes("nome") || h.includes("produto") || h.includes("title")) return "name";
  if (h.includes("类") || h.includes("cat")) return "rawCategory";
  if (h.includes("价") || h.includes("price") || h.includes("preço") || h.includes("preco") || h.includes("valor") || h.includes("custo")) return "basePrice";
  if (h.includes("起订") || h.includes("moq") || h.includes("mínimo") || h.includes("minimo")) return "moq";
  if (h.includes("库存") || h.includes("stock") || h.includes("estoque") || h.includes("qtd")) return "stock";
  if (h.includes("单位") || h.includes("包装") || h.includes("unit") || h.includes("unidade") || h.includes("caixa")) return "unit";
  if (h.includes("视频") || h.includes("video") || h.includes("vídeo") || h.includes("mp4")) return "video";
  if (h.includes("图") || h.includes("img") || h.includes("image") || h.includes("foto") || h.includes("url")) return "image";
  if (h.includes("规格") || h.includes("参数") || h.includes("属性") || h.includes("spec") || h.includes("espec")) return "specsText";
  if (h.includes("备注") || h.includes("说明") || h.includes("note") || h.includes("obs") || h.includes("desc")) return "notes";
  return "ignore";
}

function parseDelimitedText(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { headers: [], rows: [] };

  // Auto-detect delimiter: Tab (Excel paste) > Semicolon > Comma
  const first = lines[0];
  const delimiter = first.includes("\t") ? "\t" : first.includes(";") && !first.includes(",") ? ";" : ",";

  const headers = first.split(delimiter).map((h) => h.trim().replace(/^"|"$/g, ""));
  const rows = lines.slice(1).map((line) => {
    const cols = line.split(delimiter);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = (cols[i] || "").trim().replace(/^"|"$/g, "");
    });
    return obj;
  });
  return { headers, rows };
}

function verdictLabel(v: AiAgentArgument["verdict"]) {
  if (v === "aprovado") return "通过";
  if (v === "ressalva") return "存疑";
  return "驳回";
}

export default function AutoListWorkbench({
  categories,
  onPublished,
}: {
  categories: Category[];
  onPublished: () => Promise<void>;
}) {
  const [rawText, setRawText] = useState("");
  const [detectedHeaders, setDetectedHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [columnMap, setColumnMap] = useState<Record<string, TargetField>>({});
  const [fileName, setFileName] = useState("");

  const [items, setItems] = useState<ProcessedItem[]>([]);
  const [logs, setLogs] = useState<ListingLog[]>([]);
  const [processing, setProcessing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [expandedDebates, setExpandedDebates] = useState<Record<string, boolean>>({});
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadedImageMap, setUploadedImageMap] = useState<Record<string, string>>({});
  const [uploadedVideoMap, setUploadedVideoMap] = useState<Record<string, string>>({});
  const [showLlmConfig, setShowLlmConfig] = useState(false);
  const [llmProvider, setLlmProvider] = useState<"gemini" | "openai">("gemini");
  const [llmApiKey, setLlmApiKey] = useState("");
  const [llmModel, setLlmModel] = useState("gemini-2.0-flash");
  const [llmBaseUrl, setLlmBaseUrl] = useState("https://api.openai.com/v1");
  const [allowUpdate, setAllowUpdate] = useState(true);

  async function loadLogs() {
    const res = await fetch("/api/auto-list/publish");
    if (res.ok) setLogs(await res.json());
  }

  useEffect(() => {
    loadLogs();
  }, []);

  function applyParsedTable(headers: string[], rows: Record<string, string>[], sourceName: string) {
    setDetectedHeaders(headers);
    setRawRows(rows);
    setFileName(sourceName);
    const guessed: Record<string, TargetField> = {};
    headers.forEach((h) => {
      guessed[h] = autoGuessField(h);
    });
    setColumnMap(guessed);
  }

  function handleTextChange(val: string) {
    setRawText(val);
    const { headers, rows } = parseDelimitedText(val);
    if (headers.length > 0 && rows.length > 0) {
      applyParsedTable(headers, rows, "粘贴的表格数据");
    } else {
      setDetectedHeaders([]);
      setRawRows([]);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const isExcel = /\.(xlsx|xls)$/i.test(file.name);
    const reader = new FileReader();

    if (isExcel) {
      reader.onload = (evt) => {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
        if (jsonRows.length > 0) {
          const headers = Object.keys(jsonRows[0]);
          const normalized = jsonRows.map((r) => {
            const obj: Record<string, string> = {};
            headers.forEach((h) => {
              obj[h] = String(r[h] ?? "").trim();
            });
            return obj;
          });
          applyParsedTable(headers, normalized, file.name);
          setRawText(`已读取 Excel 文件：${file.name}（共 ${normalized.length} 条商品，请在下方确认字段映射）`);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      reader.onload = () => {
        const text = String(reader.result || "").replace(/^\uFEFF/, "");
        setRawText(text);
        const { headers, rows } = parseDelimitedText(text);
        if (headers.length > 0) {
          applyParsedTable(headers, rows, file.name);
        }
      };
      reader.readAsText(file, "utf-8");
    }
  }

  async function handleSingleItemMediaUpload(
    rowId: string,
    mediaType: "image" | "video",
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("files", file);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    const data = await res.json();
    const url = data?.uploaded?.[0]?.url;
    if (res.ok && url) {
      setItems((prev) =>
        prev.map((it) => {
          if (it.rowId !== rowId) return it;
          if (mediaType === "image") {
            return {
              ...it,
              image: url,
              warnings: it.warnings.filter((w) => !w.includes("imagem")),
            };
          }
          return { ...it, video: url };
        })
      );
    }
  }

  async function handleBatchImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImages(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append("files", f));
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok && Array.isArray(data.uploaded)) {
        const nextImgMap = { ...uploadedImageMap };
        const nextVidMap = { ...uploadedVideoMap };
        data.uploaded.forEach((u: { originalName: string; skuHint: string; url: string }) => {
          if (/\.(mp4|webm|mov)$/i.test(u.originalName)) {
            nextVidMap[u.skuHint] = u.url;
          } else {
            nextImgMap[u.skuHint] = u.url;
          }
        });
        setUploadedImageMap(nextImgMap);
        setUploadedVideoMap(nextVidMap);

        // Auto-bind to already processed items if SKU matches filename
        setItems((prev) =>
          prev.map((it) => {
            const key = it.sku.toUpperCase();
            return {
              ...it,
              image: nextImgMap[key] || it.image,
              video: nextVidMap[key] || it.video,
            };
          })
        );
      }
    } finally {
      setUploadingImages(false);
    }
  }

  async function handleSingleItemRevalidate(item: ProcessedItem) {
    const res = await fetch("/api/auto-list/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            sku: item.sku,
            name: item.name,
            rawCategory: categories.find((c) => c.id === item.categoryId)?.name || "",
            basePrice: item.basePrice,
            moq: item.moq,
            stock: item.stock,
            unit: item.unit,
            image: item.image,
            specsText: Object.entries(item.specs || {})
              .map(([k, v]) => `${k}:${v}`)
              .join("; "),
          },
        ],
        llmConfig: llmApiKey.trim()
          ? { provider: llmProvider, apiKey: llmApiKey.trim(), model: llmModel, baseUrl: llmBaseUrl }
          : undefined,
      }),
    });
    const data = await res.json();
    if (res.ok && data.items?.[0]) {
      const updated = { ...data.items[0], rowId: item.rowId };
      if (item.categoryId && !updated.categoryId) {
        updated.categoryId = item.categoryId;
        updated.categoryName = categories.find((c) => c.id === item.categoryId)?.name || "";
        if (updated.errors.length === 0) updated.status = "pronto_confirmacao";
      }
      setItems((prev) => prev.map((it) => (it.rowId === item.rowId ? updated : it)));
    }
  }

  async function handleProcess() {
    if (rawRows.length === 0) return;

    const mappedItems = rawRows.map((row) => {
      const out: Record<string, string> = {};
      Object.entries(columnMap).forEach(([header, target]) => {
        if (target !== "ignore" && row[header] !== undefined) {
          if (out[target] && (target === "specsText" || target === "notes")) {
            out[target] = `${out[target]}; ${header}:${row[header]}`;
          } else {
            out[target] = row[header];
          }
        }
      });
      // Auto-bind uploaded local image/video by SKU filename
      const skuKey = (out.sku || "").trim().toUpperCase();
      if (skuKey && uploadedImageMap[skuKey] && !out.image) {
        out.image = uploadedImageMap[skuKey];
      }
      if (skuKey && uploadedVideoMap[skuKey]) {
        out.video = uploadedVideoMap[skuKey];
      }
      return out;
    });

    setProcessing(true);
    try {
      const res = await fetch("/api/auto-list/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: mappedItems,
          allowUpdate,
          llmConfig: llmApiKey.trim()
            ? { provider: llmProvider, apiKey: llmApiKey.trim(), model: llmModel, baseUrl: llmBaseUrl }
            : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.items)) {
        setItems(data.items);
        const openAll: Record<string, boolean> = {};
        data.items.forEach((it: ProcessedItem) => {
          openAll[it.rowId] = true;
        });
        setExpandedDebates(openAll);
      }
    } finally {
      setProcessing(false);
    }
  }

  function toggleDebate(rowId: string) {
    setExpandedDebates((prev) => ({ ...prev, [rowId]: !prev[rowId] }));
  }

  function updateItemField(rowId: string, patch: Partial<ProcessedItem>) {
    setItems((prev) =>
      prev.map((it) => {
        if (it.rowId !== rowId) return it;
        const next = { ...it, ...patch };
        if (next.categoryId && next.status === "pendente_categoria") {
          const cat = categories.find((c) => c.id === next.categoryId);
          next.categoryName = cat?.name || next.categoryName;
          next.warnings = next.warnings.filter((w) => !w.includes("Categoria"));
          if (next.errors.length === 0) next.status = "pronto_confirmacao";
        }
        return next;
      })
    );
  }

  async function handlePublish(targetItems: ProcessedItem[]) {
    const validTargets = targetItems.filter((i) => i.status === "pronto_confirmacao");
    if (validTargets.length === 0) return;
    setPublishing(true);
    try {
      const res = await fetch("/api/auto-list/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: validTargets, allowUpdate }),
      });
      const data = await res.json();
      if (res.ok) {
        const publishedSkus = new Set(
          (data.results || [])
            .filter((r: ListingLog) => r.status === "publicado")
            .map((r: ListingLog) => r.sku)
        );
        setItems((prev) =>
          prev.map((it) => (publishedSkus.has(it.sku) ? { ...it, status: "publicado" } : it))
        );
        if (Array.isArray(data.logs)) setLogs(data.logs);
        await onPublished();
      }
    } finally {
      setPublishing(false);
    }
  }

  const readyCount = items.filter((i) => i.status === "pronto_confirmacao").length;

  return (
    <div className="space-y-6">
      {/* 完整多 AI 论证流程架构图 */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-blue-300 text-xs font-bold tracking-wider">
            <Scale className="w-4 h-4" /> 多 AI 相互论证自动化上架流程（支持任意格式 Excel / CSV）
          </div>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200">
            智能字段映射 + 4 大 AI 交叉辩论 + 人工确认
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          {[
            { step: "1. 任意表格导入", desc: "支持 Excel(.xlsx)/CSV/直接粘贴，自动识别表头" },
            { step: "2. IA-1 数据与类目", desc: "核验 SKU/MOQ 并匹配品类" },
            { step: "3. IA-2 巴葡文案", desc: "基于真实参数生成 pt-BR 详情" },
            { step: "4. IA-3 合规风控", desc: "交叉质询违禁词与主图规则" },
            { step: "5. IA-4 仲裁+人工", desc: "汇总共识分并由人工确认" },
            { step: "6. 提交上架与日志", desc: "写入前台商品库并记录结果" },
          ].map((s) => (
            <div
              key={s.step}
              className="p-3 rounded-xl bg-white/10 border border-white/10 flex flex-col justify-between"
            >
              <div className="font-bold text-white">{s.step}</div>
              <div className="text-[11px] text-slate-300 mt-1">{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 步骤 1：任意格式导入 + 智能字段映射 */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">1. 导入商品资料（无需固定格式）</h2>
            <p className="text-xs text-slate-500">
              直接上传您的 <strong>Excel（.xlsx / .xls）</strong>、<strong>CSV</strong>，或从 Excel/WPS 复制粘贴。系统会自动识别中/葡/英表头，也支持手动微调映射。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleTextChange(SAMPLE_CN_TABLE)}
              className="px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <FileSpreadsheet className="w-4 h-4" /> 加载中文表头样例（4 条）
            </button>
            <label className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition">
              <Upload className="w-4 h-4" /> 上传 Excel / CSV
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.tsv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            <label className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition">
              <ImagePlus className="w-4 h-4" />
              {uploadingImages
                ? "上传中..."
                : `上传图片 / 视频 (${Object.keys(uploadedImageMap).length + Object.keys(uploadedVideoMap).length})`}
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleBatchImageUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowLlmConfig((v) => !v)}
              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold inline-flex items-center gap-1 transition"
            >
              <Settings2 className="w-4 h-4" /> 大模型 API
            </button>
          </div>
        </div>

        {showLlmConfig && (
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">大模型厂商</label>
              <select
                value={llmProvider}
                onChange={(e) => {
                  const p = e.target.value as "gemini" | "openai";
                  setLlmProvider(p);
                  setLlmModel(p === "gemini" ? "gemini-2.0-flash" : "gpt-4o-mini");
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI / DeepSeek 兼容</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">API Key（留空用内置引擎）</label>
              <input
                type="password"
                value={llmApiKey}
                onChange={(e) => setLlmApiKey(e.target.value)}
                placeholder="sk-... 或 AIza..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">模型名称</label>
              <input
                value={llmModel}
                onChange={(e) => setLlmModel(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Base URL（OpenAI 兼容用）</label>
              <input
                value={llmBaseUrl}
                onChange={(e) => setLlmBaseUrl(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
              />
            </div>
          </div>
        )}

        <textarea
          rows={5}
          value={rawText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="可以直接从 Excel / WPS 复制多行粘贴到这里，或点击右上角上传 .xlsx / .csv 文件..."
          className="w-full p-3.5 rounded-xl border border-slate-200 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        {/* 显眼的独立图片 & 视频上传区域 */}
        <div className="rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-emerald-900">
                📷 商品图片 & 🎬 商品视频上传区（支持 JPG / PNG / WebP / MP4 / WebM / MOV）
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">
                可一次多选上传。文件名按 SKU 命名（如 <code>9H-XLSX-001.jpg</code> 或 <code>9H-XLSX-001.mp4</code>）时，系统会自动绑定到对应商品！
              </div>
            </div>
            <label className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition shadow-sm">
              <ImagePlus className="w-4 h-4" />
              {uploadingImages ? "正在上传..." : "选择本地图片 / 视频文件"}
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleBatchImageUpload}
                className="hidden"
              />
            </label>
          </div>

          {(Object.keys(uploadedImageMap).length > 0 || Object.keys(uploadedVideoMap).length > 0) && (
            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-emerald-200/70">
              {Object.entries(uploadedImageMap).map(([skuKey, url]) => (
                <div
                  key={`img-${skuKey}`}
                  className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-emerald-200 text-[11px]"
                >
                  <img src={url} alt={skuKey} className="w-8 h-8 rounded object-cover" />
                  <div>
                    <div className="font-mono font-bold text-slate-800">{skuKey}</div>
                    <div className="text-emerald-600">已上传主图</div>
                  </div>
                </div>
              ))}
              {Object.entries(uploadedVideoMap).map(([skuKey, url]) => (
                <div
                  key={`vid-${skuKey}`}
                  className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-blue-200 text-[11px]"
                >
                  <video src={url} className="w-10 h-8 rounded object-cover bg-slate-900" muted />
                  <div>
                    <div className="font-mono font-bold text-slate-800">{skuKey}</div>
                    <div className="text-blue-600">已上传视频</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 智能字段映射预览区 */}
        {detectedHeaders.length > 0 && (
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Columns3 className="w-4 h-4 text-blue-600" />
                已智能识别「{fileName}」中的 {detectedHeaders.length} 列、共 {rawRows.length} 条商品（可按需调整对应关系）：
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {detectedHeaders.map((header) => (
                <div key={header} className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                  <div className="text-[11px] font-bold text-slate-700 truncate mb-1" title={header}>
                    原表列：{header}
                  </div>
                  <select
                    value={columnMap[header] || "ignore"}
                    onChange={(e) =>
                      setColumnMap((prev) => ({
                        ...prev,
                        [header]: e.target.value as TargetField,
                      }))
                    }
                    className="w-full px-2 py-1 rounded border border-slate-200 text-[11px] bg-slate-50"
                  >
                    {TARGET_FIELD_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allowUpdate}
              onChange={(e) => setAllowUpdate(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            允许覆盖更新已存在的 SKU（开启后可直接批量改价、更新库存，不再因重复 SKU 拦截）
          </label>

          <button
            type="button"
            disabled={processing || rawRows.length === 0}
            onClick={handleProcess}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4" />
            {processing
              ? "正在运行 4 大 AI 相互论证..."
              : `启动多 AI 相互论证与规则校验（${rawRows.length} 条）`}
          </button>
        </div>
      </div>

      {/* 步骤 2-5：多 AI 论证记录 + 人工确认 */}
      {items.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">
                2–5. 多 AI 相互论证过程与人工确认（共 {items.length} 条）
              </h2>
              <p className="text-xs text-slate-500">
                查看每条商品的 4 大 AI 交叉辩论记录，人工确认或微调后一键发布到 9H 巴葡前台。
              </p>
            </div>
            <button
              type="button"
              disabled={publishing || readyCount === 0}
              onClick={() => handlePublish(items)}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 transition"
            >
              <Send className="w-4 h-4" />
              {publishing ? "正在上架..." : `确认并批量上架已通过项（${readyCount}）`}
            </button>
          </div>

          <div className="space-y-4">
            {items.map((item) => {
              const isOpen = expandedDebates[item.rowId] ?? true;
              return (
                <div
                  key={item.rowId}
                  className={`rounded-2xl border p-4 space-y-3 ${
                    item.status === "publicado"
                      ? "bg-emerald-50/50 border-emerald-200"
                      : item.status === "erro_validacao"
                      ? "bg-red-50/40 border-red-200"
                      : item.status === "pendente_categoria"
                      ? "bg-amber-50/40 border-amber-200"
                      : "bg-slate-50/50 border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                        {item.sku || "缺少 SKU"}
                      </span>
                      {typeof item.consensusScore === "number" && (
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
                          多 AI 共识分：{item.consensusScore}%
                        </span>
                      )}
                      {item.status === "pronto_confirmacao" && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" /> 共识通过 · 待人工确认
                        </span>
                      )}
                      {item.status === "pendente_categoria" && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                          <AlertTriangle className="w-3.5 h-3.5" /> 待人工指定类目
                        </span>
                      )}
                      {item.status === "erro_validacao" && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-100 px-2.5 py-0.5 rounded-full">
                          <XCircle className="w-3.5 h-3.5" /> 风控拦截
                        </span>
                      )}
                      {item.status === "publicado" && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-200 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" /> 已上架到前台
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleDebate(item.rowId)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Bot className="w-3.5 h-3.5 text-blue-600" />
                        多 AI 论证详情
                        {isOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {item.status === "erro_validacao" && (
                        <button
                          type="button"
                          onClick={() => handleSingleItemRevalidate(item)}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1 transition"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> 修正后重新论证
                        </button>
                      )}

                      {item.status === "pronto_confirmacao" && (
                        <button
                          type="button"
                          onClick={() => handlePublish([item])}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
                        >
                          单条上架
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4 大 AI 交叉论证记录 */}
                  {isOpen && item.debate && item.debate.length > 0 && (
                    <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                      <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5 text-blue-600" />
                        4 大 AI 相互论证完整记录
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {item.debate.map((d) => (
                          <div
                            key={d.agentId}
                            className={`p-3 rounded-xl border text-xs space-y-1 ${
                              d.verdict === "aprovado"
                                ? "bg-emerald-50/40 border-emerald-200"
                                : d.verdict === "ressalva"
                                ? "bg-amber-50/50 border-amber-200"
                                : "bg-red-50/50 border-red-200"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-900">{d.agentName}</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  d.verdict === "aprovado"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : d.verdict === "ressalva"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-red-100 text-red-800"
                                }`}
                              >
                                {verdictLabel(d.verdict)} ({d.confidence}%)
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500">{d.role}</div>
                            <p className="text-slate-700 leading-relaxed">{d.argument}</p>
                            {d.crossCheck && (
                              <div className="text-[11px] font-medium text-blue-700 pt-1 border-t border-slate-200/60">
                                ↳ {d.crossCheck}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 单个商品独立主图 / 视频预览与补传区 */}
                  <div className="flex flex-wrap items-center gap-4 bg-white rounded-xl border border-slate-200 p-3 text-xs">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                      />
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-700">
                          商品主图{" "}
                          {item.image.includes("unsplash.com") && (
                            <span className="text-[10px] text-amber-600 font-normal">
                              （默认图/外链，可单独替换）
                            </span>
                          )}
                        </div>
                        <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold cursor-pointer transition">
                          <ImagePlus className="w-3.5 h-3.5" /> 单独上传 / 更换图片
                          <input
                            type="file"
                            accept="image/*"
                            disabled={item.status === "publicado"}
                            onChange={(e) => handleSingleItemMediaUpload(item.rowId, "image", e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="h-10 w-px bg-slate-200 hidden sm:block" />

                    <div className="flex items-center gap-3">
                      {item.video ? (
                        <video
                          src={item.video}
                          className="w-20 h-14 rounded-lg object-cover bg-black border border-slate-200"
                          muted
                        />
                      ) : (
                        <div className="w-20 h-14 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[10px] text-slate-400">
                          暂无视频
                        </div>
                      )}
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-700">
                          商品演示视频（可选）
                        </div>
                        <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold cursor-pointer transition">
                          <Upload className="w-3.5 h-3.5" />{" "}
                          {item.video ? "更换视频" : "单独上传视频"}
                          <input
                            type="file"
                            accept="video/*"
                            disabled={item.status === "publicado"}
                            onChange={(e) => handleSingleItemMediaUpload(item.rowId, "video", e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* 人工微调区 */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                    <div className="md:col-span-5">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        生成的巴葡前台标题（pt-BR）
                      </label>
                      <input
                        value={item.name}
                        disabled={item.status === "publicado"}
                        onChange={(e) => updateItemField(item.rowId, { name: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        所属品类
                      </label>
                      <select
                        value={item.categoryId}
                        disabled={item.status === "publicado"}
                        onChange={(e) =>
                          updateItemField(item.rowId, { categoryId: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                      >
                        <option value="">-- 请人工选择品类 --</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        基础批发价 (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={item.basePrice}
                        disabled={item.status === "publicado"}
                        onChange={(e) =>
                          updateItemField(item.rowId, { basePrice: Number(e.target.value) })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        起订量 / 库存
                      </label>
                      <div className="flex gap-1">
                        <input
                          type="number"
                          value={item.moq}
                          disabled={item.status === "publicado"}
                          onChange={(e) =>
                            updateItemField(item.rowId, { moq: Number(e.target.value) })
                          }
                          className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
                        />
                        <input
                          type="number"
                          value={item.stock}
                          disabled={item.status === "publicado"}
                          onChange={(e) =>
                            updateItemField(item.rowId, { stock: Number(e.target.value) })
                          }
                          className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 步骤 6：上架结果日志 */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-900">6. 上架结果与回传日志</h2>
          <button
            type="button"
            onClick={loadLogs}
            className="text-xs text-slate-500 hover:text-blue-600 inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" /> 刷新日志
          </button>
        </div>

        {logs.length === 0 ? (
          <p className="text-xs text-slate-500">暂无上架记录。</p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {logs.slice(0, 15).map((log) => (
              <div
                key={log.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      log.status === "publicado"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {log.status === "publicado" ? "上架成功" : "上架失败"}
                  </span>
                  <span className="font-mono font-semibold text-slate-700">{log.sku}</span>
                  <span className="text-slate-900 font-medium">{log.productName}</span>
                  <span className="text-slate-400">({log.categoryName})</span>
                </div>
                <div className="flex items-center gap-3 text-slate-500">
                  <span>{log.message}</span>
                  <span>{new Date(log.timestamp).toLocaleString("zh-CN")}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
