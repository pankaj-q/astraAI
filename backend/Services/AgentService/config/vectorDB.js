import { QdrantVectorStore } from "@langchain/qdrant";
import { embeddings } from "./embedding";
import dotenv from 'dotenv'
dotenv.config()

const vectorStore = async (docs, collectionName) => {
  return await QdrantVectorStore.fromExistingCollection(
    docs,embeddings,
    {
      url: process.env.QDRANT_URL,
      collectionName,
    },
  );
};

