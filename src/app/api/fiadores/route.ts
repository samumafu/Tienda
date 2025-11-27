import { NextResponse } from 'next/server'
import { obtenerFiadores, crearFiador } from '@/lib/database'
import { Fiador } from '@/lib/types'

export async function GET() {
  const fiadores = await obtenerFiadores()
  return NextResponse.json(fiadores)
}

export async function POST(req: Request) {
  const fiador = (await req.json()) as Fiador
  const creado = await crearFiador(fiador)
  return NextResponse.json({ fiador: creado })
}
