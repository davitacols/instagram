const express = require('express');
const cors = require('cors');
const puppeteer = require('puppeteer');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const extractInstagramData = async (url) => {
  let browser;
  try {
    console.log('Launching browser...');
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-web-security'
      ]
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    // Intercept network requests to capture video URLs
    let videoUrl = null;
    let imageUrl = null;
    let resolveMedia = null;
    const mediaPromise = new Promise((resolve) => {
      resolveMedia = resolve;
    });
    
    await page.setRequestInterception(true);
    page.on('request', (request) => {
      request.continue();
    });
    
    page.on('response', async (response) => {
      const url = response.url();
      const contentType = response.headers()['content-type'] || '';
      
      // Capture video URLs - look for .mp4 or video content type
      if ((contentType.includes('video') || url.includes('.mp4')) && 
          (url.includes('instagram') || url.includes('fbcdn'))) {
        videoUrl = url.split('&bytestart')[0]; // Remove byte range params
        console.log('Found video URL:', videoUrl);
        // Resolve immediately when video is found
        if (resolveMedia) {
          resolveMedia({
            isVideo: true,
            mediaUrl: videoUrl,
            caption: 'Instagram Video'
          });
          resolveMedia = null;
        }
      }
      
      // Capture high-quality image URLs (only if no video found yet)
      if (!videoUrl && contentType.includes('image') && url.includes('instagram') && 
          (url.includes('1080') || url.includes('1440'))) {
        imageUrl = url;
        console.log('Found image URL:', url);
      }
    });
    
    console.log('Navigating to:', url);
    
    // Start navigation and wait for media in parallel
    const navigationPromise = page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
    
    // Race between finding media and timeout
    const result = await Promise.race([
      mediaPromise,
      new Promise((resolve) => setTimeout(() => resolve(null), 10000))
    ]);
    
    if (result) {
      console.log('Media found via network interception');
      return result;
    }
    
    // Wait for navigation to complete if still pending
    await navigationPromise;
    
    // Scroll to trigger video loading
    await page.evaluate(() => {
      window.scrollBy(0, 500);
    });
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('Extracting media...');
    console.log('Video URL found:', videoUrl);
    console.log('Image URL found:', imageUrl);
    
    if (videoUrl) {
      console.log('Returning video URL');
      return {
        isVideo: true,
        mediaUrl: videoUrl,
        caption: 'Instagram Video'
      };
    }
    
    if (imageUrl) {
      console.log('Returning image URL');
      return {
        isVideo: false,
        mediaUrl: imageUrl,
        caption: 'Instagram Image'
      };
    }
    
    // Fallback: try to extract from page with timeout
    console.log('Trying fallback extraction...');
    const mediaData = await Promise.race([
      page.evaluate(() => {
        // Check for video element
        const video = document.querySelector('video');
        if (video) {
          // Try to get source from video element or its sources
          const source = video.querySelector('source');
          if (source && source.src && !source.src.includes('blob:')) {
            return {
              isVideo: true,
              mediaUrl: source.src,
              caption: 'Instagram Video'
            };
          }
        }
        
        const img = document.querySelector('article img[src*="instagram"]');
        if (img && img.src && !img.src.includes('blob:')) {
          return {
            isVideo: false,
            mediaUrl: img.src,
            caption: 'Instagram Image'
          };
        }
        
        const ogImage = document.querySelector('meta[property="og:image"]');
        if (ogImage) {
          return {
            isVideo: false,
            mediaUrl: ogImage.content,
            caption: 'Instagram Image'
          };
        }
        
        throw new Error('No media found');
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Extraction timeout')), 5000))
    ]);
    
    console.log('Media extracted:', mediaData);
    return mediaData;
    
  } catch (error) {
    console.error('Puppeteer error:', error);
    throw new Error('Failed to extract: ' + error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};

app.post('/api/extract', async (req, res) => {
  try {
    const { url } = req.body;
    
    console.log('Received request for URL:', url);
    
    if (!url || !url.includes('instagram.com')) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid Instagram URL' 
      });
    }
    
    const mediaData = await extractInstagramData(url);
    
    res.json({
      success: true,
      data: mediaData
    });
    
  } catch (error) {
    console.error('API error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Instagram API Backend is running' });
});

app.listen(PORT, () => {
  console.log(`Instagram API Backend running on port ${PORT}`);
});