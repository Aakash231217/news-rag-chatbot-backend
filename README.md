# News RAG Chatbot - Backend

This is the backend service for the News RAG Chatbot, which uses a Retrieval-Augmented Generation pipeline to answer questions about technology news.

## Tech Stack

- **Node.js & Express**: Backend framework
- **Socket.io**: Real-time bidirectional communication
- **Redis**: In-memory cache for session management and chat history
- **Qdrant**: Vector database for storing news embeddings
- **Jina AI**: Embeddings generation
- **Google Gemini**: LLM for generating responses
- **PostgreSQL** (Optional): For persistent storage of chat transcripts

## Prerequisites

1. **Redis**: Install and run Redis locally or use a cloud service
   ```bash
   # Windows: Download from https://github.com/microsoftarchive/redis/releases
   # Mac: brew install redis
   # Linux: sudo apt-get install redis-server
   ```

2. **Qdrant**: Run using Docker
   ```bash
   docker run -p 6333:6333 qdrant/qdrant
   ```

3. **API Keys**:
   - Jina AI API Key: Get from https://jina.ai/embeddings
   - Google Gemini API Key: Get from https://aistudio.google.com/apikey

## Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your API keys:
   ```bash
   cp .env.example .env
   ```

3. Update the `.env` file with your API keys and configuration.

## Running the Application

1. **Start Redis**:
   ```bash
   redis-server
   ```

2. **Start Qdrant** (using Docker):
   ```bash
   docker run -p 6333:6333 qdrant/qdrant
   ```

3. **Ingest news articles** (first time setup):
   ```bash
   npm run ingest
   ```
   This will fetch news articles from RSS feeds and store them in Qdrant.

4. **Start the server**:
   ```bash
   npm run dev  # Development mode with nodemon
   # or
   npm start    # Production mode
   ```

The server will start on port 3001 (or the PORT specified in .env).

## API Endpoints

### Sessions
- `POST /api/sessions/create` - Create a new chat session
- `GET /api/sessions/:sessionId` - Get session information
- `DELETE /api/sessions/:sessionId` - Clear/delete a session

### Chat
- `POST /api/chat/message` - Send a message (REST endpoint)
- `GET /api/chat/history/:sessionId` - Get chat history for a session

### WebSocket Events
- `join-session` - Join a session room
- `send-message` - Send a chat message
- `typing` - Typing indicator
- `clear-session` - Clear session data

## Architecture

### RAG Pipeline Flow:
1. **News Ingestion**: RSS feeds → Parse articles → Generate embeddings → Store in Qdrant
2. **Query Processing**: User query → Generate embedding → Search Qdrant → Retrieve relevant articles
3. **Response Generation**: Retrieved articles + Query → Google Gemini → Generated response
4. **Session Management**: All chat data stored in Redis with 24-hour TTL

### Caching Strategy:
- **Session Data**: Stored in Redis with 24-hour TTL
- **Chat History**: Stored in Redis lists with automatic expiration
- **Vector Embeddings**: Permanently stored in Qdrant

### Performance Optimizations:
- Connection pooling for Redis
- Batch processing for embeddings generation
- Rate limiting for external API calls
- Efficient vector similarity search using Qdrant

## Configuration

### Cache TTL Settings:
```javascript
// In routes/sessions.js and routes/chat.js
const TTL = 86400; // 24 hours in seconds
```

### Vector Search Parameters:
```javascript
// In services/rag.js
const TOP_K = 5; // Number of relevant documents to retrieve
```

## Troubleshooting

1. **Redis Connection Error**: Ensure Redis is running on the configured port
2. **Qdrant Connection Error**: Check if Qdrant Docker container is running
3. **API Key Errors**: Verify your Jina and Gemini API keys are valid
4. **No Results Found**: Run the news ingestion script to populate the database

## Development

- Use `npm run dev` for development with auto-reload
- Check `server.js` for main application setup
- RAG logic is in `services/rag.js`
- WebSocket handling in `sockets/chatSocket.js`
