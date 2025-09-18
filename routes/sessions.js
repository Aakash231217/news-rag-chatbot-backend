const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const redisClient = require('../config/redis');

// Create a new session
router.post('/create', async (req, res) => {
  try {
    const sessionId = uuidv4();
    const sessionKey = `session:${sessionId}`;
    
    const sessionData = {
      id: sessionId,
      createdAt: new Date().toISOString(),
      lastActivity: new Date().toISOString(),
    };

    // Store session with 24-hour TTL
    await redisClient.setEx(sessionKey, 86400, JSON.stringify(sessionData));

    res.json({ sessionId, ...sessionData });
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

// Clear session
router.delete('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    // Delete session data
    await redisClient.del(`session:${sessionId}`);
    
    // Delete chat history
    await redisClient.del(`chat:${sessionId}`);

    res.json({ message: 'Session cleared successfully' });
  } catch (error) {
    console.error('Error clearing session:', error);
    res.status(500).json({ error: 'Failed to clear session' });
  }
});

// Get session info
router.get('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const sessionKey = `session:${sessionId}`;
    
    const sessionData = await redisClient.get(sessionKey);
    
    if (!sessionData) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json(JSON.parse(sessionData));
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
});

module.exports = router;
