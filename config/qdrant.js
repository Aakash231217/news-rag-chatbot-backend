const { QdrantClient } = require('@qdrant/js-client-rest');

const qdrantClient = new QdrantClient({
  url: process.env.QDRANT_HOST?.includes('cloud.qdrant.io') 
    ? `https://${process.env.QDRANT_HOST}:${process.env.QDRANT_PORT || 6333}`
    : `http://${process.env.QDRANT_HOST || 'localhost'}:${process.env.QDRANT_PORT || 6333}`,
  apiKey: process.env.QDRANT_API_KEY,
});

const COLLECTION_NAME = 'news_articles';
const VECTOR_DIM = 768; // Jina embeddings dimension

// Initialize Qdrant collection
async function initializeQdrant() {
  try {
    // Check if collection exists
    const collections = await qdrantClient.getCollections();
    const collectionExists = collections.collections.some(
      (col) => col.name === COLLECTION_NAME
    );

    if (!collectionExists) {
      // Create collection
      await qdrantClient.createCollection(COLLECTION_NAME, {
        vectors: {
          size: VECTOR_DIM,
          distance: 'Cosine',
        },
      });
      console.log('Qdrant collection created successfully');
    } else {
      console.log('Qdrant collection already exists');
    }
  } catch (error) {
    console.error('Error initializing Qdrant:', error);
    throw error;
  }
}

module.exports = {
  qdrantClient,
  COLLECTION_NAME,
  initializeQdrant,
};
