import { ApiHandler } from "./api-handler";

const supaDataAPI = new ApiHandler(SUPADATA_BASE_URL);
supaDataAPI.setAuthToken(process.env.SUPADATA_API_KEY);

export { supaDataAPI };
