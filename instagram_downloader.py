#!/usr/bin/env python3
import instaloader
import sys
import os
from urllib.parse import urlparse

class InstagramDownloader:
    def __init__(self, download_dir="downloads"):
        self.loader = instaloader.Instaloader(
            download_videos=True,
            download_video_thumbnails=False,
            download_geotags=False,
            download_comments=False,
            save_metadata=False,
            compress_json=False
        )
        self.download_dir = download_dir
        os.makedirs(download_dir, exist_ok=True)
        
    def login(self, username, password):
        """Login to Instagram (optional, for private content)"""
        try:
            self.loader.login(username, password)
            print(f"✓ Logged in as {username}")
            return True
        except Exception as e:
            print(f"✗ Login failed: {e}")
            return False
    
    def download_post(self, url_or_shortcode):
        """Download a single post/reel"""
        try:
            shortcode = self._extract_shortcode(url_or_shortcode)
            post = instaloader.Post.from_shortcode(self.loader.context, shortcode)
            
            self.loader.download_post(post, target=self.download_dir)
            print(f"✓ Downloaded: {shortcode}")
            return True
        except Exception as e:
            print(f"✗ Failed to download {url_or_shortcode}: {e}")
            return False
    
    def download_profile_posts(self, username, count=10):
        """Download recent posts from a profile"""
        try:
            profile = instaloader.Profile.from_username(self.loader.context, username)
            posts = profile.get_posts()
            
            downloaded = 0
            for post in posts:
                if downloaded >= count:
                    break
                try:
                    self.loader.download_post(post, target=f"{self.download_dir}/{username}")
                    downloaded += 1
                    print(f"✓ Downloaded post {downloaded}/{count}")
                except Exception as e:
                    print(f"✗ Failed to download post: {e}")
                    
            print(f"✓ Downloaded {downloaded} posts from @{username}")
            return True
        except Exception as e:
            print(f"✗ Failed to download from @{username}: {e}")
            return False
    
    def _extract_shortcode(self, url_or_shortcode):
        """Extract shortcode from Instagram URL or return as-is if already shortcode"""
        if url_or_shortcode.startswith('http'):
            path = urlparse(url_or_shortcode).path
            if '/p/' in path:
                return path.split('/p/')[1].split('/')[0]
            elif '/reel/' in path:
                return path.split('/reel/')[1].split('/')[0]
        return url_or_shortcode

def main():
    if len(sys.argv) < 2:
        print("Usage:")
        print("  python instagram_downloader.py <post_url>")
        print("  python instagram_downloader.py profile <username> [count]")
        sys.exit(1)
    
    downloader = InstagramDownloader()
    
    if sys.argv[1] == "profile":
        if len(sys.argv) < 3:
            print("Error: Username required for profile download")
            sys.exit(1)
        username = sys.argv[2]
        count = int(sys.argv[3]) if len(sys.argv) > 3 else 10
        downloader.download_profile_posts(username, count)
    else:
        url = sys.argv[1]
        downloader.download_post(url)

if __name__ == "__main__":
    main()