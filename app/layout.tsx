import type { Metadata } from "next";
import "./globals.css";
import { RfqProvider } from "@/components/RfqContext";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "9H Atacado Brasil | Portal B2B de Distribuição por Categorias",
  description:
    "Plataforma oficial de atacado da 9H. Catálogo completo por categorias, preços escalonados, pedido mínimo (MOQ) e cotação online (RFQ).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen flex flex-col">
        <RfqProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 mt-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
              <div>
                <div className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <span className="px-2 py-0.5 rounded bg-blue-600 text-white">9H</span>
                  Atacado Brasil
                </div>
                <p className="text-slate-400 leading-relaxed">
                  Fornecimento direto de fábrica para lojistas, distribuidores e revendedores em
                  todo o território nacional.
                </p>
              </div>
              <div>
                <h4 className="text-white font-semibold mb-2">Vantagens B2B</h4>
                <ul className="space-y-1.5">
                  <li>• Tabela progressiva por volume</li>
                  <li>• Estoque pronto no Brasil com NF-e</li>
                  <li>• Atendimento dedicado para CNPJ</li>
                </ul>
              </div>
              <div>
                <h4 className="text-white font-semibold mb-2">Contato Comercial</h4>
                <p>comercial@9h.com.br</p>
                <p>São Paulo — SP | Centro de Distribuição</p>
                <p className="mt-2 text-xs text-slate-500">
                  © {new Date().getFullYear()} 9H Importadora & Atacado Ltda.
                </p>
              </div>
            </div>
          </footer>
        </RfqProvider>
      </body>
    </html>
  );
}
