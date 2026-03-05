import { Hono } from "hono";
import * as generateHandlers from './generate.handlers';

const generateRoutes = new Hono()
.get('/supadata-account', generateHandlers.getSupadataAccount)
.post('/generate', generateHandlers.generate)
.post('/fetch-video', generateHandlers.fetchTranscript)

export { generateRoutes };