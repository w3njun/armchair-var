import html from '../bank/review.hosted.html';

interface Env {
  REVIEW_AUD: string;
  REVIEWER_EMAIL: string;
}

const headers = {
  'Cache-Control': 'private, no-store, no-transform',
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.origin !== 'https://review.armchairvar.com' || url.pathname !== '/') return new Response(null, { status: 404, headers });
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
    }
    const denied = () => new Response(null, { status: 403, headers });
    if (!env.REVIEW_AUD || !env.REVIEWER_EMAIL || ctx.access?.aud !== env.REVIEW_AUD) return denied();
    try {
      const identity = await ctx.access.getIdentity();
      if (!identity?.email || identity.email.toLowerCase() !== env.REVIEWER_EMAIL.toLowerCase()) return denied();
    } catch {
      return denied();
    }
    return new Response(request.method === 'GET' ? html : null, {
      headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' },
    });
  },
} satisfies ExportedHandler<Env>;
