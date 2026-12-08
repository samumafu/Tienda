import { NextResponse } from 'next/server'
import { obtenerProductos, guardarProducto } from '@/lib/database'
import type { DatosProducto } from '@/lib/types'

export async function GET() {
  try {
    return NextResponse.json(await obtenerProductos())
  } catch (error) {
    console.error('Error al obtener productos:', error)
    return NextResponse.json({ error: 'No se pudieron cargar los productos.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const datos = (await req.json()) as DatosProducto
    const resultado = await guardarProducto(datos)
    if (!resultado.ok) {
      return NextResponse.json({ ok: false, error: resultado.error }, { status: resultado.status })
    }
    return NextResponse.json(resultado)
  } catch (error) {
    console.error('Error al guardar producto:', error)
    return NextResponse.json({ ok: false, error: 'Error al guardar el producto. Inténtalo de nuevo.' }, { status: 500 })
  }
}
