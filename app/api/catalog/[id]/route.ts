import { NextResponse } from 'next/server'
import { CATALOG } from '@/app/catalog/data'

export const dynamic = 'force-dynamic';

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const { id } = params
  // Own keys only: "__proto__" or "constructor" are not markers.
  const marker = Object.hasOwn(CATALOG, id) ? CATALOG[id] : undefined

  if (!marker) {
    return NextResponse.json({ error: 'Marker not found' }, { status: 404 })
  }

  return NextResponse.json(marker)
}
