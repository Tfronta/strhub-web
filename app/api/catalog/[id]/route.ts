import { NextResponse } from 'next/server'
import { CATALOG } from '@/app/catalog/data'

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const { id } = params
  // Own keys only: "__proto__" or "constructor" are not markers.
  const marker = Object.hasOwn(CATALOG, id) ? CATALOG[id] : undefined

  if (!marker) {
    return NextResponse.json({ error: 'Marker not found' }, { status: 404 })
  }

  return NextResponse.json(marker)
}
