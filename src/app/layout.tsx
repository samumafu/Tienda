import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Encabezado, NavegacionInferior } from "@/components/Navegacion";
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
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen antialiased`}>
        <Encabezado />
        <main className="mx-auto w-full max-w-5xl px-3 pt-3 pb-[calc(1rem+var(--altura-navegacion))] sm:px-6 sm:pt-4 sm:pb-[calc(1.5rem+var(--altura-navegacion))]">{children}</main>
        <NavegacionInferior />
      </body>
    </html>
  );
}
