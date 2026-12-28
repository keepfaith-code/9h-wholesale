import fs from "fs";
import path from "path";
import { Database } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

const INITIAL_DATA: Database = {
  categories: [
    {
      id: "cat-peliculas",
      slug: "peliculas-9h",
      name: "Películas 9H & Proteção",
      description: "Películas de vidro temperado 9H, privacidade, cerâmica e protetores de lente em atacado.",
      icon: "Shield",
    },
    {
      id: "cat-capas",
      slug: "capas-cases",
      name: "Capas & Cases",
      description: "Capas MagSafe, anti-impacto, silicone líquido e TPU transparente para as principais marcas.",
      icon: "Smartphone",
    },
    {
      id: "cat-energia",
      slug: "carregadores-cabos",
      name: "Carregadores & Cabos",
      description: "Fontes GaN 20W–65W, cabos USB-C reforçados, power banks e carregadores por indução.",
      icon: "Zap",
    },
    {
      id: "cat-audio",
      slug: "audio-fones",
      name: "Áudio & Fones",
      description: "Fones TWS Bluetooth 5.3, headsets esportivos e caixas de som portáteis para revenda.",
      icon: "Headphones",
    },
    {
      id: "cat-acessorios",
      slug: "acessorios-suportes",
      name: "Suportes & Acessórios",
      description: "Suportes veiculares magnéticos, adaptadores OTG, hubs USB-C e acessórios de mesa.",
      icon: "Package",
    },
  ],
  products: [
    {
      id: "prod-001",
      sku: "9H-GLS-3D-16PM",
      name: "Película de Vidro Temperado 9H 3D Full Cover (Caixa c/ 50 un.)",
      categoryId: "cat-peliculas",
      shortDesc: "Dureza 9H real, borda curva 3D, revestimento oleofóbico e kit de limpeza individual.",
      description:
        "Película premium 9H desenvolvida para lojistas e distribuidores exigentes. Vidro aluminossilicato de 0.33mm com alta transparência (99,8%), cola japonesa AB de aplicação rápida sem bolhas e acabamento oleofóbico anti-digitais. Disponível para linhas iPhone 13 a 16 Pro Max e Samsung Galaxy S23/S24.",
      unit: "caixa (50 un.)",
      moq: 5,
      basePrice: 145.0,
      priceTiers: [
        { minQty: 5, price: 145.0 },
        { minQty: 20, price: 129.0 },
        { minQty: 50, price: 112.0 },
      ],
      stock: 420,
      image: "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80",
      specs: {
        Dureza: "9H Temperado",
        Espessura: "0.33mm",
        Embalagem: "Caixa master com 50 unidades",
        Compatibilidade: "iPhone 13 / 14 / 15 / 16 (sortido ou modelo único)",
      },
      featured: true,
      createdAt: "2026-11-15T10:00:00Z",
    },
    {
      id: "prod-002",
      sku: "9H-PRV-28-50",
      name: "Película Privacidade Anti-Espião 9H 28° (Caixa c/ 50 un.)",
      categoryId: "cat-peliculas",
      shortDesc: "Filtro óptico 28° que protege a tela contra olhares laterais mantendo brilho frontal.",
      description:
        "Ideal para revenda de alto giro. Tecnologia micro-louver 28 graus com vidro temperado 9H, borda preta ultrafina e sensibilidade total ao toque e Face ID.",
      unit: "caixa (50 un.)",
      moq: 5,
      basePrice: 185.0,
      priceTiers: [
        { minQty: 5, price: 185.0 },
        { minQty: 20, price: 165.0 },
        { minQty: 50, price: 148.0 },
      ],
      stock: 280,
      image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
      specs: {
        "Ângulo de Privacidade": "28°",
        Dureza: "9H",
        Embalagem: "50 unidades + kits de limpeza",
        Garantia: "Troca contra defeito de fábrica",
      },
      featured: true,
      createdAt: "2026-11-16T10:00:00Z",
    },
    {
      id: "prod-003",
      sku: "9H-CAS-MAG-CLR",
      name: "Capa Transparente MagSafe Anti-Amarelamento (Lote 20 un.)",
      categoryId: "cat-capas",
      shortDesc: "Policarbonato rígido + bordas em TPU com ímãs N52 de alta fixação.",
      description:
        "Capa cristalina com anel magnético N52 compatível com carregadores e carteiras MagSafe. Tratamento UV anti-amarelamento e proteção elevada para câmera e tela.",
      unit: "lote (20 un.)",
      moq: 3,
      basePrice: 220.0,
      priceTiers: [
        { minQty: 3, price: 220.0 },
        { minQty: 10, price: 196.0 },
        { minQty: 30, price: 175.0 },
      ],
      stock: 350,
      image: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=800&q=80",
      specs: {
        Material: "PC Rígido + TPU Bayer",
        Ímãs: "N52 (38 peças)",
        Embalagem: "Embalagem varejo individual",
      },
      featured: true,
      createdAt: "2026-11-18T10:00:00Z",
    },
    {
      id: "prod-004",
      sku: "9H-CAS-SIL-MAT",
      name: "Capa Silicone Líquido Aveludada Premium (Lote 25 un.)",
      categoryId: "cat-capas",
      shortDesc: "Toque macio, interior em microfibra e paleta com 12 cores comerciais.",
      description:
        "Capa de silicone líquido com forro interno em microfibra que evita riscos no aparelho. Grade flexível de cores e modelos para atendimento imediato de lojas físicas.",
      unit: "lote (25 un.)",
      moq: 4,
      basePrice: 210.0,
      priceTiers: [
        { minQty: 4, price: 210.0 },
        { minQty: 15, price: 188.0 },
        { minQty: 40, price: 168.0 },
      ],
      stock: 510,
      image: "https://images.unsplash.com/photo-1609081219090-a6d81d3085bf?auto=format&fit=crop&w=800&q=80",
      specs: {
        Material: "Silicone Líquido + Microfibra",
        Cores: "12 cores sortidas",
        Embalagem: "Blister pronto para gôndola",
      },
      featured: false,
      createdAt: "2026-11-20T10:00:00Z",
    },
    {
      id: "prod-005",
      sku: "9H-CHG-GAN-35W",
      name: "Carregador Turbo GaN 35W Dual USB-C Padrão Brasil (10 un.)",
      categoryId: "cat-energia",
      shortDesc: "Plugue padrão NBR 14136, tecnologia GaN compacta e proteção contra surtos.",
      description:
        "Carregador rápido 35W com duas portas USB-C Power Delivery (PD 3.0) e PPS. Design compacto de baixa dissipação térmica, ideal para smartphones, tablets e ultrabooks.",
      unit: "caixa (10 un.)",
      moq: 2,
      basePrice: 340.0,
      priceTiers: [
        { minQty: 2, price: 340.0 },
        { minQty: 10, price: 310.0 },
        { minQty: 25, price: 285.0 },
      ],
      stock: 190,
      image: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80",
      specs: {
        Potência: "35W Max (PD 3.0 / QC 4.0)",
        Portas: "2x USB-C",
        Plugue: "Padrão Brasileiro (NBR 14136)",
        Tensão: "Bivolt 100-240V",
      },
      featured: true,
      createdAt: "2026-11-22T10:00:00Z",
    },
    {
      id: "prod-006",
      sku: "9H-CBL-USBC-60W",
      name: "Cabo USB-C para USB-C 60W Nylon Trançado 1.5m (Caixa 30 un.)",
      categoryId: "cat-energia",
      shortDesc: "Revestimento em nylon balístico, ponteira em alumínio e suporte a carga rápida 60W.",
      description:
        "Cabo de alta durabilidade testado para mais de 15.000 dobras. Acompanha embalagem expositora para gancheira de loja.",
      unit: "caixa (30 un.)",
      moq: 3,
      basePrice: 255.0,
      priceTiers: [
        { minQty: 3, price: 255.0 },
        { minQty: 12, price: 228.0 },
        { minQty: 30, price: 204.0 },
      ],
      stock: 640,
      image: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80",
      specs: {
        Comprimento: "1,5 metro",
        Potência: "60W (3A / 20V)",
        Material: "Nylon trançado + liga de alumínio",
      },
      featured: false,
      createdAt: "2026-11-24T10:00:00Z",
    },
    {
      id: "prod-007",
      sku: "9H-AUD-TWS-PRO",
      name: "Fone Bluetooth 5.3 TWS ANC Pro com Estojo Digital (10 un.)",
      categoryId: "cat-audio",
      shortDesc: "Cancelamento ativo de ruído, display LED de bateria e 28h de autonomia total.",
      description:
        "Fone intra-auricular sem fio com conexão instantânea Bluetooth 5.3, modo transparência, resistência IPX4 e estojo com indicador percentual de carga.",
      unit: "caixa (10 un.)",
      moq: 2,
      basePrice: 480.0,
      priceTiers: [
        { minQty: 2, price: 480.0 },
        { minQty: 10, price: 435.0 },
        { minQty: 25, price: 398.0 },
      ],
      stock: 145,
      image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
      specs: {
        Bluetooth: "5.3",
        Autonomia: "6h fone + 22h estojo",
        Recarga: "USB-C",
        Cor: "Preto / Branco",
      },
      featured: true,
      createdAt: "2026-11-26T10:00:00Z",
    },
    {
      id: "prod-008",
      sku: "9H-ACC-MAG-CAR",
      name: "Suporte Veicular Magnético 360° Liga de Zinco (Caixa 20 un.)",
      categoryId: "cat-acessorios",
      shortDesc: "Fixação ultra firme para painel ou saída de ar com anel magnético incluso.",
      description:
        "Suporte automotivo dobrável em liga de zinco com rotação 360 graus e ímãs de neodímio. Acompanha 2 anéis metálicos adesivos para aparelhos sem MagSafe.",
      unit: "caixa (20 un.)",
      moq: 2,
      basePrice: 310.0,
      priceTiers: [
        { minQty: 2, price: 310.0 },
        { minQty: 10, price: 279.0 },
        { minQty: 25, price: 249.0 },
      ],
      stock: 230,
      image: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=800&q=80",
      specs: {
        Material: "Liga de Zinco + Silicone",
        Rotação: "360°",
        Fixação: "Adesivo 3M VHB / Saída de ar",
      },
      featured: false,
      createdAt: "2026-11-28T10:00:00Z",
    },
  ],
  rfqs: [
    {
      id: "RFQ-2026-1001",
      companyName: "TechBrasil Distribuidora Ltda",
      cnpj: "12.345.678/0001-90",
      contactName: "Carlos Eduardo Mendes",
      email: "compras@techbrasil.com.br",
      phone: "(11) 98765-4321",
      notes: "Precisamos de entrega em São Paulo (SP) com nota fiscal para revenda.",
      items: [
        {
          productId: "prod-001",
          sku: "9H-GLS-3D-16PM",
          name: "Película de Vidro Temperado 9H 3D Full Cover (Caixa c/ 50 un.)",
          quantity: 20,
          unitPrice: 129.0,
          subtotal: 2580.0,
        },
        {
          productId: "prod-005",
          sku: "9H-CHG-GAN-35W",
          name: "Carregador Turbo GaN 35W Dual USB-C Padrão Brasil (10 un.)",
          quantity: 10,
          unitPrice: 310.0,
          subtotal: 3100.0,
        },
      ],
      estimatedTotal: 5680.0,
      status: "em_analise",
      createdAt: "2026-12-05T14:20:00Z",
    },
  ],
  users: [
    {
      id: "user-admin",
      email: "admin@9h.com.br",
      password: "admin123",
      name: "Gestor 9H Atacado",
      companyName: "9H Importadora & Atacado Ltda",
      cnpj: "45.987.654/0001-10",
      role: "admin",
    },
    {
      id: "user-atacado",
      email: "compras@lojista.com.br",
      password: "atacado123",
      name: "Mariana Silva",
      companyName: "CellPlus Comércio de Eletrônicos",
      cnpj: "23.456.789/0001-55",
      role: "wholesaler",
    },
  ],
};

function ensureDb(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(INITIAL_DATA, null, 2), "utf-8");
  }
}

export function readDb(): Database {
  ensureDb();
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw) as Database;
}

export function writeDb(data: Database): void {
  ensureDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export function getUnitPriceForQty(
  priceTiers: { minQty: number; price: number }[],
  basePrice: number,
  qty: number
): number {
  if (!priceTiers || priceTiers.length === 0) return basePrice;
  const sorted = [...priceTiers].sort((a, b) => b.minQty - a.minQty);
  const match = sorted.find((t) => qty >= t.minQty);
  return match ? match.price : basePrice;
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}
