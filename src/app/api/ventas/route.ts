import { NextResponse } from 'next/server'
import { obtenerVentas, registrarVenta } from '@/lib/database'
import { Venta } from '@/lib/types'

export async function GET() {
  const ventas = await obtenerVentas()
  return NextResponse.json(ventas)
}

export async function POST(req: Request) {
  const venta = (await req.json()) as Venta
  const ok = await registrarVenta(venta)
  return NextResponse.json({ ok })
}