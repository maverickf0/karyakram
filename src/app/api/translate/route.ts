import { NextRequest, NextResponse } from 'next/server';
import { getTranslationConnector } from '@/lib/connectors/registry';
import { getAppSettings } from '@/lib/settings-service';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = String(body.text ?? '');
    const from = (body.from as 'hi' | 'en' | 'auto') || 'auto';
    const to = (body.to as 'hi' | 'en') || 'en';
    const settings = getAppSettings();
    const connector = getTranslationConnector(settings.translationConnector);
    const result = await connector.translate(text, from, to);
    return NextResponse.json(result);
  } catch (err) {
    console.error('POST /api/translate failed:', err);
    return NextResponse.json({ error: 'Translation failed' }, { status: 500 });
  }
}
