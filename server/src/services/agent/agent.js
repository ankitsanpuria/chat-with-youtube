
import {createAgent} from "langchain";
import {MemorySaver} from "@langchain/langgraph";
import {ChatOpenAI} from "@langchain/openai";
import { retrievalTool } from "./retrieval-tool.js";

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