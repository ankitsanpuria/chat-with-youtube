import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { generateRoutes } from './features/generate/generate.routes';

const port = process.env.PORT || 4002;
const isProd = process.env.NODE_ENV === 'production';

const app = new Hono();
app.use('*', logger())

if (!isProd) {
  app.use('*', cors({
    origin: [process.env.CLIENT_ORIGIN || 'http://localhost:5173'],
  }))
}

app.get('/health', (c) => c.json({ name: 'chat-with-youtube', version: '1.0.0' }))

app.route('/', generateRoutes)

// In production, serve the built React app from client/dist
if (isProd) {
  const clientDist = `${import.meta.dir}/../../client/dist`;

  // Serve static assets (JS, CSS, images, etc.)
  app.use('*', async (c, next) => {
    const file = Bun.file(`${clientDist}${c.req.path}`);
    if (await file.exists()) {
      return new Response(file);
    }
    await next();
  });

  // SPA fallback — serve index.html for all unmatched routes
  app.get('*', async (c) => {
    const file = Bun.file(`${clientDist}/index.html`);
    return new Response(file, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  });
}

export default {
  port,
  fetch: app.fetch,
}
