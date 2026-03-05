
import { video1Metadata, video1Transcript } from "../../../data/data.js";
import { video2Metadata, video2Transcript } from "../../../data/data2.js";
import {createAgent} from "langchain";
import {MemorySaver} from "@langchain/langgraph";
import { addVideoToVectorStore } from "./embeddings.js";
import {ChatOpenAI} from "@langchain/openai";
import { retrievalTool } from "./retrieval-tool.js";

export const seedData = async () => {
    const videos = [
        {meta: video1Metadata, data: video1Transcript},
        {meta: video2Metadata, data: video2Transcript}
    ];
    
    // console.log(videos[0].data.content);
    // process.exit(0)
    
    await addVideoToVectorStore(videos[0].data, videos[0].meta.id);
    await addVideoToVectorStore(videos[1].data, videos[1].meta.id);
}

const llm = new ChatOpenAI({
    model: "gpt-5.2",
});

export const agent = createAgent({
    model: llm,
    tools: [retrievalTool],
    checkpointSaver: new MemorySaver(),
});

export async function getResult(question, videoId, threadId){
    console.log("question ----- >", question);
    const results = await agent.invoke({
        messages: [{ role: "user", content: question }],
    }, {
        configurable: {threadId, videoId}
    });
    console.log("results ----- >", results.messages.at(-1)?.content);
    return results.messages.at(-1)?.content;
}