import net from 'node:net';
import { lookup } from 'node:dns/promises';

export type RemoteImageFetchOptions = {
  allowedDomains?: string[];
  timeoutMs?: number;
  maxBytes?: number;
};

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_BYTES = 10 * 1024 * 1024; // 10MB

function isSubdomainOrEqual(hostname: string, domain: string): boolean {
  const host = hostname.toLowerCase();
  const root = domain.toLowerCase();
  return host === root || host.endsWith(`.${root}`);
}

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(p => Number(p));
  if (parts.length !== 4 || parts.some(p => Number.isNaN(p) || p < 0 || p > 255)) return true;

  const [a, b] = parts;

  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;

  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1') return true;
  if (normalized.startsWith('fe80:')) return true; // link-local
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // unique local
  return false;
}

function isPrivateIp(ip: string): boolean {
  const ipType = net.isIP(ip);
  if (ipType === 4) return isPrivateIPv4(ip);
  if (ipType === 6) return isPrivateIPv6(ip);
  return true;
}

async function hostnameResolvesToPrivateIp(hostname: string): Promise<boolean> {
  try {
    const results = await lookup(hostname, { all: true, verbatim: true });
    return results.some(r => isPrivateIp(r.address));
  } catch {
    // If we can't resolve, fail closed.
    return true;
  }
}

async function readBodyWithLimit(response: Response, maxBytes: number): Promise<ArrayBuffer> {
  const contentLength = response.headers.get('content-length');
  if (contentLength) {
    const length = Number(contentLength);
    if (!Number.isNaN(length) && length > maxBytes) {
      throw new Error('Image too large');
    }
  }

  if (!response.body) {
    // Fallback: should be rare.
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > maxBytes) throw new Error('Image too large');
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (!value) continue;

    total += value.byteLength;
    if (total > maxBytes) {
      try {
        await reader.cancel();
      } catch {
        // ignore
      }
      throw new Error('Image too large');
    }

    chunks.push(value);
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return merged.buffer;
}

export async function fetchRemoteImage(
  rawUrl: string,
  options: RemoteImageFetchOptions
): Promise<{ buffer: ArrayBuffer; contentType: string }>
{
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL');
  }

  if (parsed.username || parsed.password) throw new Error('Credentials in URL not allowed');

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'http:' && protocol !== 'https:') throw new Error('Only http(s) allowed');

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname) throw new Error('Invalid hostname');

  // Prevent obvious localhost bypasses
  if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) {
    throw new Error('Host not allowed');
  }

  // Only check allowlist if domains are specified
  if (options.allowedDomains && options.allowedDomains.length > 0) {
    const allowed = options.allowedDomains.some(domain => isSubdomainOrEqual(hostname, domain));
    if (!allowed) throw new Error('Domain not allowed');
  }

  // Block IP-literals and DNS that resolve to private IPs
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new Error('Host not allowed');
  } else {
    const resolvesPrivate = await hostnameResolvesToPrivateIp(hostname);
    if (resolvesPrivate) throw new Error('Host not allowed');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(parsed.toString(), {
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Referer: `${parsed.origin}/`,
        Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
      },
    });
  } finally {
    clearTimeout(timeout);
  }

  // Reject redirects to avoid allowlist bypass via Location
  if (response.status >= 300 && response.status < 400) {
    throw new Error('Redirects not allowed');
  }

  if (!response.ok) {
    throw new Error(`Upstream error: ${response.status}`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().startsWith('image/')) {
    throw new Error('Upstream content-type is not an image');
  }

  const buffer = await readBodyWithLimit(response, maxBytes);
  return { buffer, contentType };
}
