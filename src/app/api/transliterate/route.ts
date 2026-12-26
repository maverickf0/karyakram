import { NextRequest, NextResponse } from 'next/server';
import { getTransliterationConnector } from '@/lib/connectors/registry';
import { getAppSettings } from '@/lib/settings-service';

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get('q') || '';
    const target = (req.nextUrl.searchParams.get('target') as 'hi' | 'en') || 'hi';
    const settings = getAppSettings();
    const connector = getTransliterationConnector(settings.transliterationConnector);
    const suggestions = await connector.transliterateWord(q, target);
    return NextResponse.json({ suggestions, provider: connector.id });
  } catch (err) {
    console.error('GET /api/transliterate failed:', err);
    return NextResponse.json({ suggestions: [] });
  }
}
