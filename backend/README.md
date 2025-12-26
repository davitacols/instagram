# Instagram API Backend

Backend service to extract Instagram media URLs for the mobile app.

## Setup

1. Install dependencies:
```bash
cd backend
npm install
```

2. Start the server:
```bash
npm start
```

## API Endpoints

### POST /api/extract
Extract media data from Instagram URL

**Request:**
```json
{
  "url": "https://www.instagram.com/p/ABC123/"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "isVideo": false,
    "mediaUrl": "https://...",
    "caption": "Instagram Media"
  }
}
```

### GET /api/health
Health check endpoint

## Usage with Mobile App

The mobile app will call this API to extract Instagram media URLs before downloading.