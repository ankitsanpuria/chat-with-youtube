//do not remove comments
import { OpenAIEmbeddings } from "@langchain/openai";
// import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import {PGVectorStore} from "@langchain/community/vectorstores/pgvector";

const embeddings = new OpenAIEmbeddings({
    model: "text-embedding-3-large",
});

// PGVectorStore.initialize() creates the "transcripts" table if it doesn't exist
export const vectorStore = await PGVectorStore.initialize(embeddings, {
    postgresConnectionOptions: {
        connectionString: process.env.NEON_URL,
    },
    tableName: "transcripts",
    columns: {
        idColumnName: "id",
        vectorColumnName: "vector",
        contentColumnName: "content",
        metadataColumnName: "metadata",
    },
    distanceStrategy: "cosine",
});

// export const vectorStore = new MemoryVectorStore(embeddings);

export const addVideoToVectorStore = async (videoData, videoId) => {
    // Skip if this video is already indexed
    const existing = await vectorStore.similaritySearch("check for existing video", 1, { videoId });
    console.log("existing ----- >", existing);
    if (existing.length > 0) {
        console.log(`Video ${videoId} already exists in vector store. Skipping.`);
        return;
    }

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
