import { NextRequest, NextResponse } from 'next/server';
import { getConnectorStatusSummary } from '@/lib/connectors/registry';
import { getAppSettings, updateAppSettings } from '@/lib/settings-service';

export async function GET() {
  return NextResponse.json({
    settings: getAppSettings(),
    connectors: getConnectorStatusSummary(),
  });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const updated = updateAppSettings(body);
    return NextResponse.json({
      settings: updated,
      connectors: getConnectorStatusSummary(),
    });
  } catch (err) {
    console.error('PATCH /api/settings failed:', err);
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 });
  }
}
