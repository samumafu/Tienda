import { NextResponse } from 'next/server'
import { obtenerSiguienteId } from '@/lib/database'

export async function GET() {
  const id = await obtenerSiguienteId()
  return NextResponse.json({ id })
}