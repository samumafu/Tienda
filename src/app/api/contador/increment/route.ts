import { NextResponse } from 'next/server'
import { incrementarContadorId } from '@/lib/database'

export async function POST() {
  const id = await incrementarContadorId()
  return NextResponse.json({ id })
}