export interface PriceTier {
  minQty: number;
  price: number; // BRL (R$)
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  shortDesc: string;
  description: string;
  unit: string;
  moq: number;
  basePrice: number;
  priceTiers: PriceTier[];
  stock: number;
  image: string;
  video?: string;
  specs: Record<string, string>;
  featured?: boolean;
  createdAt: string;
}

export interface RfqItem {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface RfqSubmission {
  id: string;
  companyName: string;
  cnpj: string;
  contactName: string;
  email: string;
  phone: string;
  notes: string;
  items: RfqItem[];
  estimatedTotal: number;
  status: "novo" | "em_analise" | "cotado" | "fechado";
  createdAt: string;
  userId?: string;
}

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  companyName: string;
  cnpj: string;
  role: "admin" | "wholesaler";
}

export interface ListingLog {
  id: string;
  sku: string;
  productName: string;
  categoryName: string;
  status: "publicado" | "falha";
  message: string;
  productId?: string;
  timestamp: string;
}

export interface Database {
  categories: Category[];
  products: Product[];
  rfqs: RfqSubmission[];
  users: User[];
  listingLogs?: ListingLog[];
}
