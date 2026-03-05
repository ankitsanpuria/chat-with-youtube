import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'

const app = new Hono();
// app.use('*', cors({
//   origin: ['http://localhost:5173'],
// }))



app.get('/', (c) => c.json({ name: 'chat-with-youtube', version: '1.0.0' }))


export default {
    port: 4002,
    fetch: app.fetch,
}
