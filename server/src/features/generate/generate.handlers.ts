import { Context } from "hono";
import { promises as fs } from "fs";
import * as path from "path";
import { getResult } from "../../services/agent/agent.js";
import { supadataAPI } from "../../services/supadata/api.js";
import { addVideoToVectorStore } from "../../services/agent/embeddings.js";

type SupadataMetadata = {
  platform: string;
  type: string;
  id: string;
  url: string;
  title: string;
  author: string;
  media: unknown;
  createdAt: string;
};

type VideoCache = Record<string, SupadataMetadata>;

const VIDEO_CACHE_PATH = path.join(process.cwd(), "data", "video-cache.json");

async function readVideoCache(): Promise<VideoCache> {
  try {
    const raw = await fs.readFile(VIDEO_CACHE_PATH, "utf8");
    return JSON.parse(raw) as VideoCache;
  } catch (err: any) {
    if (err.code === "ENOENT") {
      return {};
    }
    console.error("Failed to read video cache:", err);
    return {};
  }
}

async function writeVideoCache(cache: VideoCache): Promise<void> {
  try {
    await fs.mkdir(path.dirname(VIDEO_CACHE_PATH), { recursive: true });
    await fs.writeFile(VIDEO_CACHE_PATH, JSON.stringify(cache, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write video cache:", err);
  }
}

export async function generate(c: Context) {
  const body = await c.req.json().catch(() => ({}));
  const { prompt, videoId, threadId } = body;

  const result = await getResult(prompt, videoId, threadId);

  return c.json({ status: "success", data: result, threadId, videoId });
}

export async function fetchTranscript(c: Context) {
    const body = await c.req.json().catch(() => ({}));
    const {videoUrl} = body;
  
    // check local cache first to avoid refetching the same video
    const cache = await readVideoCache();
    const cached = cache[videoUrl as string];
    if (cached) {   
      return c.json({
        status: "success",
        data: {
          platform: cached.platform,
          type: cached.type,
          id: cached.id,
          url: cached.url,
          title: cached.title,
          author: cached.author,
          media: cached.media,
          createdAt: cached.createdAt,
        },
      });
    }

    // getting metadata from supadata
    const metadataResponse = await supadataAPI.get(`/metadata?url=${videoUrl}`);
    if(metadataResponse.status < 200 || metadataResponse.status >= 300) {
        return c.json({status: "error", message: "Failed to get metadata"}, 500);
    }

    const metadata = metadataResponse.data satisfies SupadataMetadata;
    // getting transcript from supadata
    const response = await supadataAPI.get(`/transcript?url=${videoUrl}&lang=en&text=true&mode=auto`);

    await addVideoToVectorStore(response.data, metadata.id);

    // update local cache so subsequent calls skip network + indexing
    cache[videoUrl] = metadata;
    await writeVideoCache(cache);

    return c.json({status: "success", data: {
        platform: metadata.platform,
        type: metadata.type,
        id: metadata.id,
        url: metadata.url,
        title: metadata.title,
        author: metadata.author,
        media: metadata.media,
        createdAt: metadata.createdAt,
    }});
}

export async function getSupadataAccount(c: Context) {
    const response = await supadataAPI.get("/me");
    if(response.status < 200 || response.status >= 300) {
        return c.json({status: "error", message: "Failed to get account"}, 500);
    }
    
    return c.json({status: "success", data: {
        maxCredits: response.data.maxCredits,
        usedCredits: response.data.usedCredits,
        remainingCredits: response.data.maxCredits - response.data.usedCredits,
    }});
}