import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Licorera El Estanco - Gestión de Inventario",
  description: "Sistema de gestión de productos y fiados para Licorera El Estanco",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-gradient-to-br from-[#f7fafc] to-[#eef2f7]`}>
        <header className="sticky top-0 z-30 bg-white/70 backdrop-blur border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-14 sm:h-16">
              <div className="flex items-center gap-2">
                <div className="bg-blue-600/90 rounded-lg p-2 shadow-sm">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <span className="text-base sm:text-lg font-semibold tracking-tight text-gray-900">Licorera El Estanco</span>
              </div>

              <nav className="hidden lg:flex items-center gap-2">
                <Link href="/vender" className="inline-flex min-h-11 items-center rounded-xl px-3 text-gray-700 hover:bg-blue-600 hover:text-white">Vender</Link>
                <a href="/productos" className="px-3 py-2 rounded-xl text-gray-700 hover:text-white hover:bg-blue-600 transition-colors">Productos</a>
                <a href="/ventas" className="px-3 py-2 rounded-xl text-gray-700 hover:text-white hover:bg-blue-600 transition-colors">Ventas</a>
                <a href="/fiados" className="px-3 py-2 rounded-xl text-gray-700 hover:text-white hover:bg-blue-600 transition-colors">Fiados</a>
                <a href="/estadisticas" className="px-3 py-2 rounded-xl text-gray-700 hover:text-white hover:bg-blue-600 transition-colors">Estadísticas</a>
              </nav>

              <details className="lg:hidden relative">
                <summary className="list-none inline-flex min-h-11 items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 text-gray-800">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  <span>Menú</span>
                </summary>
                <div className="absolute right-0 mt-2 w-48 bg-white/90 backdrop-blur rounded-xl shadow border border-gray-200 py-2">
                  <a href="/vender" className="flex min-h-11 items-center rounded-xl px-3 text-gray-700 hover:bg-gray-50">Vender</a>
                  <a href="/productos" className="block px-3 py-2 text-gray-700 hover:bg-gray-50">Productos</a>
                  <a href="/ventas" className="block px-3 py-2 text-gray-700 hover:bg-gray-50">Ventas</a>
                  <a href="/fiados" className="block px-3 py-2 text-gray-700 hover:bg-gray-50">Fiados</a>
                  <a href="/estadisticas" className="block px-3 py-2 text-gray-700 hover:bg-gray-50">Estadísticas</a>
                </div>
              </details>
            </div>
          </div>
        </header>
        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-10 py-6 sm:py-8">
            {children}
          </div>
        </main>

        
      </body>
    </html>
  );
}
