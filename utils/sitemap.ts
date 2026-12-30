/** Sitemap + robots generation. lastmod = build date (pages are rebuilt each deploy). */
export const SITEMAP_EXCLUDED = ['/login', '/logs', '/parent-report', '/academy', '/super-admin', '/brand-welcome', '/api/'];

export function buildSitemapXml(paths: string[], buildDate: string): string {
  const seen = new Set<string>();
  const urls = paths.filter((p) => {
    const path = p.startsWith('/') ? p : `/${p}`;
    if (seen.has(path)) return false;
    seen.add(path);
    return !SITEMAP_EXCLUDED.some((x) => path === x || path.startsWith(x.endsWith('/') ? x : `${x}/`));
  }).map((p) => (p.startsWith('/') ? p : `/${p}`));
  const priority = (p: string) => (p === '/' ? '1.0' : p.split('/').length > 2 ? '0.7' : '0.9');
  const body = urls.map((p) => `  <url>\n    <loc>https://smartpeindia.app${p === '/' ? '/' : p}</loc>\n    <lastmod>${buildDate}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority(p)}</priority>\n  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function buildRobotsTxt(): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /live/',
    'Disallow: /login',
    'Disallow: /super-admin',
    'Disallow: /logs',
    'Disallow: /brand-welcome',
    'Disallow: /parent-report/',
    'Disallow: /academy/',
    '',
    'Sitemap: https://smartpeindia.app/sitemap.xml',
    '',
  ].join('\n');
}
