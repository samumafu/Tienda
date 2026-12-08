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

const enlaces = [
  { href: '/vender', nombre: 'Vender' },
  { href: '/productos', nombre: 'Productos' },
  { href: '/ventas', nombre: 'Ventas' },
  { href: '/fiados', nombre: 'Fiados' },
  { href: '/estadisticas', nombre: 'Estadísticas' }
]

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
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen antialiased`}>
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-3 sm:px-6">
            <div className="flex items-center justify-between h-14 sm:h-16">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                  <svg className="size-5 sm:size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <span className="text-base sm:text-lg font-semibold tracking-tight text-gray-900">Licorera El Estanco</span>
              </div>

              <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
                {enlaces.map(({ href, nombre }) => (
                  <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-xl px-3 font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-800">{nombre}</Link>
                ))}
              </nav>

              <details className="lg:hidden relative">
                <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border border-slate-200 px-3 font-medium text-slate-800 hover:bg-blue-50">
                  <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  <span>Menú</span>
                </summary>
                <nav aria-label="Menú principal" className="superficie absolute right-0 mt-2 w-44 p-1 shadow-md">
                  {enlaces.map(({ href, nombre }) => (
                    <a key={href} href={href} className="flex min-h-11 items-center rounded-lg px-3 text-slate-800 hover:bg-blue-50">{nombre}</a>
                  ))}
                </nav>
              </details>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl px-3 py-4 sm:px-6 sm:py-6">{children}</main>
      </body>
    </html>
  );
}
