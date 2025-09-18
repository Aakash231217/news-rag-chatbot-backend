const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

async function generateResponse(query, context) {
  try {
    const prompt = `You are a helpful news assistant. Based on the following news articles context, answer the user's question.
    
Context from news articles:
${context.map((item, index) => `
Article ${index + 1}:
Title: ${item.title}
Content: ${item.content}
Source: ${item.source}
Date: ${item.pubDate}
`).join('\n---\n')}

User Question: ${query}

Please provide a comprehensive answer based on the above context. If the context doesn't contain enough information to answer the question fully, acknowledge this and provide what information is available.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Error generating response with Gemini:', error);
    throw error;
  }
}

module.exports = {
  generateResponse,
};
