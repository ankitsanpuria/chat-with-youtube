
import { video1Metadata, video1Transcript } from "../data/data.js";
import { video2Metadata, video2Transcript } from "../data/data2.js";
import {tool} from "@langchain/core/tools";
import { z } from "zod";
import {createAgent} from "langchain";
import {ChatOpenAI} from "@langchain/openai";
import {MemorySaver} from "@langchain/langgraph";
import { vectorStore, addVideoToVectorStore } from "./embeddings.js";

const videos = [
    {meta: video1Metadata, data: video1Transcript},
    {meta: video2Metadata, data: video2Transcript}
];

// console.log(videos[0].data.content);
// process.exit(0)

await addVideoToVectorStore(videos[0].data, videos[0].meta.id);
await addVideoToVectorStore(videos[1].data, videos[1].meta.id);


// retrieval tool
const retrievalTool = tool(async ({query}, {configurable: {video_id}}) => {
    console.log("retrieval tool called----------------");
    console.log(query);
    console.log(video_id);

    const retrievedDocs = await vectorStore.similaritySearch(query, 3, (doc) => doc.metadata.videoId === video_id);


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


const llm = new ChatOpenAI({
    model: "gpt-5.2",
});

const agent = createAgent({
    model: llm,
    tools: [retrievalTool],
    checkpointSaver: new MemorySaver(),
});

await getResult("where does the dog go?",videos[1].meta.id);
await getResult("what will people learn from this video?", videos[0].meta.id);

export default agent;


async function getResult(question, videoId){
    console.log("question ----- >", question);
    const results = await agent.invoke({
        messages: [{ role: "user", content: question }],
    }, {
        configurable: {thread_id: "1", video_id:videoId}
    });
    console.log("results ----- >", results.messages.at(-1)?.content);
    return results.messages.at(-1)?.content;
}