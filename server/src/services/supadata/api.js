import "dotenv/config";
import { ApiHandler } from "../api-handlers/api-handler";

const supadataAPI = new ApiHandler(process.env.SUPADATA_BASE_URL);
supadataAPI.setHeader("x-api-key", process.env.SUPADATA_API_KEY);

export { supadataAPI };