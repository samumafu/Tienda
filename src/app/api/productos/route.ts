import { NextResponse } from 'next/server'
import { obtenerProductos, guardarProducto } from '@/lib/database'
import { Producto } from '@/lib/types'

export async function GET() {
  const productos = await obtenerProductos()
  return NextResponse.json(productos)
}

export async function POST(req: Request) {
  const producto = (await req.json()) as Producto
  const ok = await guardarProducto(producto)
  return NextResponse.json({ ok })
}