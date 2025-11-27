import { NextResponse } from 'next/server'
import { obtenerFiados, guardarFiado } from '@/lib/database'
import { Fiado } from '@/lib/types'

export async function GET() {
  const fiados = await obtenerFiados()
  return NextResponse.json(fiados)
}

export async function POST(req: Request) {
  const fiado = (await req.json()) as Fiado
  const ok = await guardarFiado(fiado)
  return NextResponse.json({ ok })
}