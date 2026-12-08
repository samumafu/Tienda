import { NextResponse } from 'next/server'
import { eliminarFiado, actualizarFiadoPorId } from '@/lib/database'
import type { Fiado } from '@/lib/types'

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const ok = await eliminarFiado(id)
  return NextResponse.json({ ok })
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const { productosAnteriores, ...cambios } = await req.json() as Partial<Fiado> & {
    productosAnteriores?: Fiado['productos']
  }
  const ok = await actualizarFiadoPorId(id, cambios, productosAnteriores)
  return NextResponse.json({ ok })
}
