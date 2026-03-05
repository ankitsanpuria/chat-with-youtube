import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import * as generateHandlers from './features/generate/generate.handlers';

const port = process.env.PORT || 4002;
const app = new Hono();
// app.use('*', cors({
//   origin: ['http://localhost:5173'],
// }))



app.get('/', (c) => c.json({ name: 'chat-with-youtube', version: '1.0.0' }))

app.post('/generate', generateHandlers.generate)


export default {
    port: port,
    fetch: app.fetch,
}
