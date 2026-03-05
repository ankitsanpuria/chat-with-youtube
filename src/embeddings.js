import { OpenAIEmbeddings } from "@langchain/openai";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";


const embeddings = new OpenAIEmbeddings({
    model: "text-embedding-3-large",
});

export const vectorStore = new MemoryVectorStore(embeddings);

export const addVideoToVectorStore = async (videoData, videoId) => {
    const docs = [new Document({
        pageContent: videoData.content,
        metadata: {
            videoId,
        },                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    
    })]
    
    //splitting the video into chunks
    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
    });
    const chunks = await textSplitter.splitDocuments(docs);
    
    
    //using qdrant as the vector store
    // const vectorStore = await Qdrant.fromDocuments(chunks, embeddings);
    
    await vectorStore.addDocuments(chunks);
}
