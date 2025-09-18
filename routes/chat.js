const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { processQuery } = require('../services/rag');
const redisClient = require('../config/redis');

// Process chat message
router.post('/message', async (req, res) => {
  try {
    const { sessionId, message } = req.body;

    if (!sessionId || !message) {
      return res.status(400).json({ error: 'Session ID and message are required' });
    }

    // Process the query through RAG pipeline
    const result = await processQuery(message);

    // Store message in Redis
    const chatMessage = {
      id: uuidv4(),
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    };

    const botMessage = {
      id: uuidv4(),
      role: 'assistant',
      content: result.response,
      sources: result.sources,
      timestamp: new Date().toISOString(),
    };

    // Store messages in Redis with TTL of 24 hours
    const chatKey = `chat:${sessionId}`;
    await redisClient.lPush(chatKey, JSON.stringify(chatMessage));
    await redisClient.lPush(chatKey, JSON.stringify(botMessage));
    await redisClient.expire(chatKey, 86400); // 24 hours

    res.json({
      message: botMessage,
      sources: result.sources,
    });
  } catch (error) {
    console.error('Error processing chat message:', error);
    res.status(500).json({ error: 'Failed to process message' });
  }
});

// Get chat history
router.get('/history/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const chatKey = `chat:${sessionId}`;
    
    const messages = await redisClient.lRange(chatKey, 0, -1);
    const parsedMessages = messages.map(msg => JSON.parse(msg)).reverse();

    res.json({ messages: parsedMessages });
  } catch (error) {
    console.error('Error fetching chat history:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

module.exports = router;
