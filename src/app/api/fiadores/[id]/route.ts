import { NextResponse } from 'next/server'
import { actualizarFiador, eliminarFiador } from '@/lib/database'

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const cambios = await req.json()
  const actualizado = await actualizarFiador(id, cambios)
  if (!actualizado) {
    return NextResponse.json({ ok: false }, { status: 404 })
  }
  return NextResponse.json({ ok: true, fiador: actualizado })
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const res = await eliminarFiador(id)
  if (!res.ok) {
    return NextResponse.json({ ok: false, reason: res.reason }, { status: 400 })
  }
  return NextResponse.json({ ok: true })
}
