#!/usr/bin/env python3
import tkinter as tk
from tkinter import ttk, filedialog, messagebox
import threading
from instagram_downloader import InstagramDownloader

class InstagramDownloaderGUI:
    def __init__(self, root):
        self.root = root
        self.root.title("Instagram Downloader")
        self.root.geometry("500x400")
        
        self.downloader = InstagramDownloader()
        self.setup_ui()
        
    def setup_ui(self):
        # Main frame
        main_frame = ttk.Frame(self.root, padding="10")
        main_frame.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))
        
        # URL input
        ttk.Label(main_frame, text="Instagram URL or Username:").grid(row=0, column=0, sticky=tk.W, pady=5)
        self.url_var = tk.StringVar()
        self.url_entry = ttk.Entry(main_frame, textvariable=self.url_var, width=50)
        self.url_entry.grid(row=1, column=0, columnspan=2, sticky=(tk.W, tk.E), pady=5)
        
        # Download type
        ttk.Label(main_frame, text="Download Type:").grid(row=2, column=0, sticky=tk.W, pady=5)
        self.type_var = tk.StringVar(value="post")
        type_frame = ttk.Frame(main_frame)
        type_frame.grid(row=3, column=0, columnspan=2, sticky=tk.W, pady=5)
        
        ttk.Radiobutton(type_frame, text="Single Post/Reel", variable=self.type_var, value="post").pack(side=tk.LEFT)
        ttk.Radiobutton(type_frame, text="Profile Posts", variable=self.type_var, value="profile").pack(side=tk.LEFT, padx=10)
        
        # Count for profile downloads
        count_frame = ttk.Frame(main_frame)
        count_frame.grid(row=4, column=0, columnspan=2, sticky=tk.W, pady=5)
        ttk.Label(count_frame, text="Posts count (for profile):").pack(side=tk.LEFT)
        self.count_var = tk.StringVar(value="10")
        ttk.Entry(count_frame, textvariable=self.count_var, width=10).pack(side=tk.LEFT, padx=5)
        
        # Download directory
        dir_frame = ttk.Frame(main_frame)
        dir_frame.grid(row=5, column=0, columnspan=2, sticky=(tk.W, tk.E), pady=10)
        ttk.Label(dir_frame, text="Download Directory:").pack(side=tk.LEFT)
        self.dir_var = tk.StringVar(value="downloads")
        ttk.Entry(dir_frame, textvariable=self.dir_var, width=30).pack(side=tk.LEFT, padx=5)
        ttk.Button(dir_frame, text="Browse", command=self.browse_directory).pack(side=tk.LEFT)
        
        # Download button
        self.download_btn = ttk.Button(main_frame, text="Download", command=self.start_download)
        self.download_btn.grid(row=6, column=0, columnspan=2, pady=20)
        
        # Progress bar
        self.progress = ttk.Progressbar(main_frame, mode='indeterminate')
        self.progress.grid(row=7, column=0, columnspan=2, sticky=(tk.W, tk.E), pady=5)
        
        # Log text
        ttk.Label(main_frame, text="Log:").grid(row=8, column=0, sticky=tk.W, pady=(10,0))
        self.log_text = tk.Text(main_frame, height=10, width=60)
        self.log_text.grid(row=9, column=0, columnspan=2, sticky=(tk.W, tk.E, tk.N, tk.S), pady=5)
        
        scrollbar = ttk.Scrollbar(main_frame, orient=tk.VERTICAL, command=self.log_text.yview)
        scrollbar.grid(row=9, column=2, sticky=(tk.N, tk.S))
        self.log_text.configure(yscrollcommand=scrollbar.set)
        
        # Configure grid weights
        main_frame.columnconfigure(0, weight=1)
        main_frame.rowconfigure(9, weight=1)
        self.root.columnconfigure(0, weight=1)
        self.root.rowconfigure(0, weight=1)
        
    def browse_directory(self):
        directory = filedialog.askdirectory()
        if directory:
            self.dir_var.set(directory)
            
    def log_message(self, message):
        self.log_text.insert(tk.END, message + "\n")
        self.log_text.see(tk.END)
        self.root.update_idletasks()
        
    def start_download(self):
        url = self.url_var.get().strip()
        if not url:
            messagebox.showerror("Error", "Please enter a URL or username")
            return
            
        self.download_btn.config(state='disabled')
        self.progress.start()
        
        # Run download in separate thread
        thread = threading.Thread(target=self.download_worker, args=(url,))
        thread.daemon = True
        thread.start()
        
    def download_worker(self, url):
        try:
            # Update downloader directory
            self.downloader.download_dir = self.dir_var.get()
            
            if self.type_var.get() == "profile":
                count = int(self.count_var.get())
                self.log_message(f"Downloading {count} posts from @{url}...")
                success = self.downloader.download_profile_posts(url, count)
            else:
                self.log_message(f"Downloading post: {url}")
                success = self.downloader.download_post(url)
                
            if success:
                self.log_message("✓ Download completed!")
            else:
                self.log_message("✗ Download failed!")
                
        except Exception as e:
            self.log_message(f"✗ Error: {e}")
        finally:
            self.root.after(0, self.download_finished)
            
    def download_finished(self):
        self.progress.stop()
        self.download_btn.config(state='normal')

def main():
    root = tk.Tk()
    app = InstagramDownloaderGUI(root)
    root.mainloop()

if __name__ == "__main__":
    main()