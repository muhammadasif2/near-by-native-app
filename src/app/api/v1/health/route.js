import { NextResponse } from 'next/server';
import { db } from '@/server/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [row] = await db().$queryRaw`SELECT postgis_lib_version() AS postgis`;
    return NextResponse.json({ success: true, data: { database: 'up', postgis: row.postgis } });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'Database unavailable.' } },
      { status: 503 },
    );
  }
}
