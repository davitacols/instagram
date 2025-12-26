# Instagram Downloader Mobile App

A React Native mobile app built with Expo SDK 53 to download Instagram posts and reels.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npx expo start
```

3. Run on device:
   - Install Expo Go app on your phone
   - Scan the QR code from the terminal
   - Or run `npx expo start --android` / `npx expo start --ios`

## Features

- Download Instagram posts and reels
- Paste URLs from clipboard
- Save directly to device gallery
- Share downloaded content
- Progress tracking
- Material Design UI

## Usage

1. Copy an Instagram post/reel URL
2. Open the app and paste the URL
3. Tap Download
4. Media will be saved to your gallery

## Build for Production

```bash
# Build APK for Android
npx expo build:android

# Build for iOS
npx expo build:ios
```

## Notes

- Requires media library permissions
- Works with public Instagram content
- Respects Instagram's terms of service