import { NextResponse } from 'next/server'
import { eliminarProducto } from '@/lib/database'

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const ok = await eliminarProducto(id)
  return NextResponse.json({ ok })
}
