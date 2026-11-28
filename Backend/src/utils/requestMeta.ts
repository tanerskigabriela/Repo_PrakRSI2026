import type { Request } from 'express';

export interface RequestAuditMeta {
  ip_address: string;
  user_agent: string;
}

/**
 * Mengekstrak IP address dan User-Agent dari HTTP request.
 * Tidak pernah menyimpan password, token, atau cookie.
 */
export function extractRequestMeta(req: Request): RequestAuditMeta {
  const forwarded = req.headers['x-forwarded-for'];
  const forwardedIp =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0]?.trim()
      : Array.isArray(forwarded)
        ? forwarded[0]?.trim()
        : undefined;

  const ip = forwardedIp || req.ip || req.socket?.remoteAddress || 'unknown';
  const userAgent = req.get('user-agent')?.trim() || 'unknown';

  return {
    ip_address: ip,
    user_agent: userAgent,
  };
}
