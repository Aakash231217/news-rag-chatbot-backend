const { generateEmbedding } = require('./embeddings');
const { generateResponse } = require('./gemini');
const { qdrantClient, COLLECTION_NAME } = require('../config/qdrant');

const TOP_K = 5; // Number of relevant documents to retrieve

async function searchSimilarDocuments(query) {
  try {
    // Generate embedding for the query
    const queryEmbedding = await generateEmbedding(query);

    // Search in Qdrant
    const searchResult = await qdrantClient.search(COLLECTION_NAME, {
      vector: queryEmbedding,
      limit: TOP_K,
      with_payload: true,
    });

    // Extract relevant information from search results
    const relevantDocs = searchResult.map(result => ({
      title: result.payload.title,
      content: result.payload.content,
      link: result.payload.link,
      source: result.payload.source,
      pubDate: result.payload.pubDate,
      score: result.score,
    }));

    return relevantDocs;
  } catch (error) {
    console.error('Error searching documents:', error);
    throw error;
  }
}

async function processQuery(query) {
  try {
    // Step 1: Retrieve relevant documents
    const relevantDocs = await searchSimilarDocuments(query);

    if (relevantDocs.length === 0) {
      return {
        response: "I couldn't find any relevant news articles to answer your question. Please try rephrasing your query or ask about recent technology news.",
        sources: [],
      };
    }

    // Step 2: Generate response using Gemini
    const response = await generateResponse(query, relevantDocs);

    // Step 3: Return response with sources
    return {
      response,
      sources: relevantDocs.map(doc => ({
        title: doc.title,
        link: doc.link,
        source: doc.source,
        pubDate: doc.pubDate,
      })),
    };
  } catch (error) {
    console.error('Error processing query:', error);
    throw error;
  }
}

module.exports = {
  processQuery,
  searchSimilarDocuments,
};
