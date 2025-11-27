import { NextResponse } from 'next/server'
import { registrarAbono } from '@/lib/database'

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const { monto } = await req.json()
  const ok = await registrarAbono(id, Number(monto) || 0)
  return NextResponse.json({ ok })
}
