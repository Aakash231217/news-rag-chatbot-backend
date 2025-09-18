require('dotenv').config();
const Parser = require('rss-parser');
const axios = require('axios');
const cheerio = require('cheerio');
const { v4: uuidv4 } = require('uuid');
const { generateEmbedding } = require('../services/embeddings');
const { qdrantClient, COLLECTION_NAME, initializeQdrant } = require('../config/qdrant');

const parser = new Parser();

// RSS feeds to ingest
const RSS_FEEDS = [
  'https://feeds.bbci.co.uk/news/technology/rss.xml',
  'https://feeds.reuters.com/reuters/technologyNews',
  'https://rss.cnn.com/rss/cnn_tech.rss',
  'https://feeds.washingtonpost.com/rss/business/technology',
  'https://techcrunch.com/feed/',
];

// Extract text content from HTML
function extractTextFromHtml(html) {
  const $ = cheerio.load(html);
  // Remove script and style elements
  $('script, style').remove();
  return $('body').text().trim().replace(/\s+/g, ' ');
}

// Fetch full article content
async function fetchArticleContent(url) {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });
    return extractTextFromHtml(response.data);
  } catch (error) {
    console.error(`Error fetching article ${url}:`, error.message);
    return null;
  }
}

// Process and store a single article
async function processArticle(article) {
  try {
    // Get full content if possible
    let content = article.content || article.contentSnippet || '';
    
    if (article.link) {
      const fullContent = await fetchArticleContent(article.link);
      if (fullContent && fullContent.length > content.length) {
        content = fullContent;
      }
    }

    // Prepare text for embedding
    const textToEmbed = `${article.title}\n\n${content}`.substring(0, 8000);
    
    // Generate embedding
    const embedding = await generateEmbedding(textToEmbed);
    
    // Create point for Qdrant
    const point = {
      id: uuidv4(),
      vector: embedding,
      payload: {
        title: article.title,
        content: content.substring(0, 2000), // Store first 2000 chars
        link: article.link,
        pubDate: article.pubDate,
        source: article.source || 'Unknown',
        snippet: (content || '').substring(0, 200) + '...',
      },
    };

    return point;
  } catch (error) {
    console.error('Error processing article:', error);
    return null;
  }
}

// Main ingestion function
async function ingestNews() {
  console.log('Starting news ingestion...');
  
  // Initialize Qdrant
  await initializeQdrant();
  
  const allPoints = [];
  let articleCount = 0;
  const TARGET_ARTICLES = 50; // Target number of articles to collect

  for (const feedUrl of RSS_FEEDS) {
    try {
      console.log(`\nFetching feed: ${feedUrl}`);
      const feed = await parser.parseURL(feedUrl);
      
      console.log(`Found ${feed.items.length} articles in ${feed.title || 'feed'}`);
      
      // Process articles in batches (increase to 15 per feed to ensure we get 50+ total)
      for (let i = 0; i < Math.min(feed.items.length, 15); i++) {
        // Stop if we've reached our target
        if (articleCount >= TARGET_ARTICLES) {
          console.log(`Reached target of ${TARGET_ARTICLES} articles`);
          break;
        }
        
        const article = feed.items[i];
        article.source = feed.title || feedUrl;
        
        const point = await processArticle(article);
        if (point) {
          allPoints.push(point);
          articleCount++;
          console.log(`Processed: ${article.title}`);
        }
        
        // Respect rate limits
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      // Break out of feed loop if we've reached target
      if (articleCount >= TARGET_ARTICLES) {
        break;
      }
    } catch (error) {
      console.error(`Error processing feed ${feedUrl}:`, error.message);
    }
  }

  // Store all points in Qdrant
  if (allPoints.length > 0) {
    console.log(`\nStoring ${allPoints.length} articles in Qdrant...`);
    
    await qdrantClient.upsert(COLLECTION_NAME, {
      points: allPoints,
    });
    
    console.log('✅ News ingestion complete!');
    console.log(`Total articles processed: ${articleCount}`);
  } else {
    console.log('⚠️ No articles were processed');
  }

  process.exit(0);
}

// Run ingestion
if (require.main === module) {
  ingestNews().catch(console.error);
}

module.exports = { ingestNews };
