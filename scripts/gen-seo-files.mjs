/**
 * Generates robots.txt and sitemap.xml from the route map, so they can
 * never drift out of sync with the app's actual routes.
 *
 * These previously did not exist at all - requests for them fell through
 * the SPA rewrite and returned the HTML shell with a 200, which reads to a
 * crawler as a malformed robots.txt rather than a missing one.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLIC_ROUTES, ROUTE_META, SITE_NAME, SITE_URL } from '../src/seo/siteMeta.js';
import { fetchPostRoutes } from './post-routes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'dist');

// Build date only - avoids a pointless diff on every rebuild.
const lastmod = new Date().toISOString().slice(0, 10);

const { posts } = await fetchPostRoutes();

const entries = [
  ...PUBLIC_ROUTES.map((route) => ({
    loc: `${SITE_URL}${route === '/' ? '/' : route}`,
    lastmod,
    changefreq: ROUTE_META[route].changefreq,
    priority: ROUTE_META[route].priority,
  })),
  ...posts.map((post) => ({
    loc: `${SITE_URL}/learn/${post.slug}`,
    lastmod: post.published_at || lastmod,
    changefreq: 'monthly',
    priority: '0.7',
  })),
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url>
    <loc>${e.loc}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;

const robots = `User-agent: *
Allow: /

# Admin surfaces carry no search value and must stay out of the index.
Disallow: /admin
Disallow: /admin/
Disallow: /api/

# Except the read endpoints public pages render from. Google renders with
# JavaScript, and a blocked fetch made every /learn article boot into "We
# couldn't find that article" - Search Console reported each one as a soft
# 404. The longer Allow path wins over the Disallow above. The JSON itself
# is kept out of the index by an X-Robots-Tag in api/.htaccess.
Allow: /api/posts.php
Allow: /api/services.php
Allow: /api/work.php
Allow: /api/products.php

Sitemap: ${SITE_URL}/sitemap.xml
`;

// llms.txt (llmstxt.org): a plain-text map for AI assistants. No engine has
// confirmed it reads one, so this is a cheap hint, not a ranking lever. Built
// from the same route map and post list as the sitemap so a post published
// from the admin panel shows up here on the next build.
const line = (url, title, description) =>
  `- [${title}](${url})${description ? `: ${description.replace(/\s+/g, ' ').trim()}` : ''}`;

const isArticle = (route) => route.startsWith('/blog-');

const llms = `# ${SITE_NAME}

> ${SITE_NAME} (elevaitelabs.in) is an AI automation agency in Hyderabad, India. It builds AI workflow automations (n8n, Make), custom AI agents, WhatsApp automation, lead generation systems, and web and mobile apps, and makes Kredoo, a WhatsApp automation platform on the official WhatsApp Business API (AI agent, no-code flows, broadcast campaigns, catalogs, a shared team inbox and a built-in CRM) that replies to Meta and Google ad leads on WhatsApp in seconds.

Contact: contact@elevaitelabs.in, +91-75699-54054. Serves businesses across India and international clients.

## Pages

${PUBLIC_ROUTES.filter((r) => !isArticle(r))
  .map((r) => line(`${SITE_URL}${r === '/' ? '/' : r}`, ROUTE_META[r].title, ROUTE_META[r].description))
  .join('\n')}

## Guides

${[
  ...PUBLIC_ROUTES.filter(isArticle).map((r) => line(`${SITE_URL}${r}`, ROUTE_META[r].title, ROUTE_META[r].description)),
  ...posts.map((p) => line(`${SITE_URL}/learn/${p.slug}`, p.title, p.excerpt)),
].join('\n')}
`;

await writeFile(path.join(outDir, 'sitemap.xml'), sitemap, 'utf8');
await writeFile(path.join(outDir, 'robots.txt'), robots, 'utf8');
await writeFile(path.join(outDir, 'llms.txt'), llms, 'utf8');

console.log(
  `Wrote robots.txt, sitemap.xml and llms.txt (${entries.length} URLs: ` +
  `${PUBLIC_ROUTES.length} pages + ${posts.length} posts) to ${path.relative(root, outDir)}/`,
);
