const axios = require('axios');

const JINA_API_URL = 'https://api.jina.ai/v1/embeddings';

async function generateEmbedding(text) {
  try {
    const response = await axios.post(
      JINA_API_URL,
      {
        input: [text],
        model: 'jina-embeddings-v2-base-en',
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.JINA_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (response.data && response.data.data && response.data.data[0]) {
      return response.data.data[0].embedding;
    }
    
    throw new Error('Invalid response from Jina API');
  } catch (error) {
    console.error('Error generating embedding:', error.message);
    throw error;
  }
}

async function generateEmbeddings(texts) {
  try {
    const response = await axios.post(
      JINA_API_URL,
      {
        input: texts,
        model: 'jina-embeddings-v2-base-en',
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.JINA_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (response.data && response.data.data) {
      return response.data.data.map(item => item.embedding);
    }
    
    throw new Error('Invalid response from Jina API');
  } catch (error) {
    console.error('Error generating embeddings:', error.message);
    throw error;
  }
}

module.exports = {
  generateEmbedding,
  generateEmbeddings,
};
