const { v4: uuidv4 } = require('uuid');
const { processQuery } = require('../services/rag');
const redisClient = require('../config/redis');

function handleSocketConnection(socket, io) {
  console.log('New client connected:', socket.id);

  // Join session room
  socket.on('join-session', async (sessionId) => {
    socket.join(sessionId);
    socket.sessionId = sessionId;
    console.log(`Socket ${socket.id} joined session ${sessionId}`);

    // Send chat history
    try {
      const chatKey = `chat:${sessionId}`;
      const messages = await redisClient.lRange(chatKey, 0, -1);
      const parsedMessages = messages.map(msg => JSON.parse(msg)).reverse();
      
      socket.emit('chat-history', parsedMessages);
    } catch (error) {
      console.error('Error sending chat history:', error);
    }
  });

  // Handle chat messages
  socket.on('send-message', async (data) => {
    const { sessionId, message } = data;

    if (!sessionId || !message) {
      socket.emit('error', { message: 'Session ID and message are required' });
      return;
    }

    try {
      // Create user message
      const userMessage = {
        id: uuidv4(),
        role: 'user',
        content: message,
        timestamp: new Date().toISOString(),
      };

      // Store user message
      const chatKey = `chat:${sessionId}`;
      await redisClient.lPush(chatKey, JSON.stringify(userMessage));
      await redisClient.expire(chatKey, 86400);

      // Emit user message to all clients in session
      io.to(sessionId).emit('new-message', userMessage);

      // Process through RAG pipeline
      const result = await processQuery(message);

      // Create bot message
      const botMessage = {
        id: uuidv4(),
        role: 'assistant',
        content: result.response,
        sources: result.sources,
        timestamp: new Date().toISOString(),
      };

      // Store bot message
      await redisClient.lPush(chatKey, JSON.stringify(botMessage));

      // Emit bot message
      io.to(sessionId).emit('new-message', botMessage);
    } catch (error) {
      console.error('Error processing message:', error);
      socket.emit('error', { message: 'Failed to process message' });
    }
  });

  // Handle typing indicators
  socket.on('typing', (data) => {
    const { sessionId, isTyping } = data;
    socket.to(sessionId).emit('user-typing', { isTyping });
  });

  // Clear session
  socket.on('clear-session', async (sessionId) => {
    try {
      await redisClient.del(`session:${sessionId}`);
      await redisClient.del(`chat:${sessionId}`);
      
      io.to(sessionId).emit('session-cleared');
    } catch (error) {
      console.error('Error clearing session:', error);
      socket.emit('error', { message: 'Failed to clear session' });
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
}

module.exports = { handleSocketConnection };
