import { NextRequest, NextResponse } from 'next/server';
import { fetchRemoteImage } from '@/lib/remote-image';

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get('url');

  if (!url) {
    return new NextResponse('Missing url parameter', { status: 400 });
  }

  try {
    const { buffer, contentType } = await fetchRemoteImage(url, {
      timeoutMs: 10_000,
      maxBytes: 10 * 1024 * 1024,
    });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, immutable',
      },
    });
  } catch (error) {
    console.error('Image proxy error:', error);
    return new NextResponse('Error fetching image', { status: 500 });
  }
}
