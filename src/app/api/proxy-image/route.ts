import { NextRequest, NextResponse } from 'next/server';
import { fetchRemoteImage } from '@/lib/remote-image';

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get('url');

  if (!url) {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  try {
    const { buffer, contentType } = await fetchRemoteImage(url, {
      timeoutMs: 10_000,
      maxBytes: 10 * 1024 * 1024,
    });

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (error) {
    console.error('Proxy image error:', error);
    return NextResponse.json({ error: 'Failed to proxy image' }, { status: 500 });
  }
}
