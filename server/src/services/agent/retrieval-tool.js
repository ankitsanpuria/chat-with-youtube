import {tool} from "@langchain/core/tools";
import { z } from "zod";
import { vectorStore } from "./embeddings.js";

export const retrievalTool = tool(async ({query}, {configurable: {videoId}}) => {
    console.log("retrieval tool called----------------");
    console.log(query);
    console.log(videoId);

    const retrievedDocs = await vectorStore.similaritySearch(query, 3, {videoId});

    const serializedDocs = retrievedDocs
    .map(doc => `content: ${doc.pageContent}`)
    .join("\n ");

    return serializedDocs;
}, {
    name: "retrieval",
    description: "Retrieves the most relevant chunks of text from the transcript of the video based on the query",
    schema: z.object({
        query: z.string(),
    }),
})