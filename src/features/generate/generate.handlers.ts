import { Context } from "hono";
import { getResult } from "../../services/agent/agent.js";

export async function generate(c: Context) {
    const body = await c.req.json().catch(() => ({}))
    const {question, videoId, threadId} = body;

    const result = await getResult(question, videoId, threadId);

    return c.json({response: result});
}