import { NextResponse } from 'next/server'
import { asignarCodigoProducto, eliminarProducto } from '@/lib/database'

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const datos = await req.json().catch(() => null) as { codigo?: unknown } | null
  try {
    const resultado = await asignarCodigoProducto(id, datos?.codigo)
    if (resultado.ok) return NextResponse.json(resultado)
    return NextResponse.json({ ok: false, error: resultado.error }, { status: resultado.status })
  } catch (error) {
    console.error('Error al asignar código de barras:', error)
    return NextResponse.json({ ok: false, error: 'No se pudo guardar el código de barras. Inténtalo de nuevo.' }, { status: 500 })
  }
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const ok = await eliminarProducto(id)
  return NextResponse.json({ ok })
}
