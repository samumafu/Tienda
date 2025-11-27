import { NextResponse } from 'next/server'
import { obtenerFiados, actualizarFiadoPorId } from '@/lib/database'

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const fiados = await obtenerFiados()
  const restantes = fiados.filter(f => f.id !== id)
  const { redis } = await import('@/lib/redis')
  await redis.set('fiados', restantes)
  return NextResponse.json({ ok: true })
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const cambios = await req.json()
  const ok = await actualizarFiadoPorId(id, cambios)
  return NextResponse.json({ ok })
}
