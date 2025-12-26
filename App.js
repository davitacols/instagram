import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Alert, ScrollView, Text, TextInput, TouchableOpacity, ActivityIndicator, AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';

export default function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [lastClipboard, setLastClipboard] = useState('');

  useEffect(() => {
    checkClipboard();
    
    // Check clipboard every 2 seconds when app is active
    const interval = setInterval(() => {
      checkClipboard();
    }, 2000);
    
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        checkClipboard();
      }
    });
    
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [lastClipboard, url, loading]);

  const checkClipboard = async () => {
    if (loading) return; // Don't check while downloading
    
    try {
      const clipboardContent = await Clipboard.getStringAsync();
      console.log('Clipboard content:', clipboardContent);
      
      if (clipboardContent && 
          clipboardContent.includes('instagram.com') && 
          clipboardContent !== lastClipboard &&
          clipboardContent !== url) {
        
        console.log('New Instagram link detected!');
        setUrl(clipboardContent);
        setLastClipboard(clipboardContent);
        showMessage('🔗 Instagram link detected! Starting download...');
        
        // Auto-download after 1 second
        setTimeout(() => {
          downloadMedia(clipboardContent);
        }, 1000);
      }
    } catch (error) {
      console.log('Clipboard check error:', error);
    }
  };

  const showMessage = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const extractInstagramData = async (instagramUrl) => {
    try {
      // Call our backend API - use your PC's IP address
      const response = await fetch('http://192.168.0.183:3001/api/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: instagramUrl })
      });

      if (!response.ok) {
        throw new Error('Failed to extract media data');
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Extraction failed');
      }

      return result.data;
    } catch (error) {
      console.error('API Error:', error);
      throw new Error('Failed to extract media data: ' + error.message);
    }
  };

  const downloadMedia = async (urlToDownload = url) => {
    if (!urlToDownload.trim()) {
      showMessage('Please enter an Instagram URL');
      return;
    }

    setLoading(true);

    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant media library permissions');
        return;
      }

      showMessage('Extracting media...');
      const mediaData = await extractInstagramData(urlToDownload);
      
      showMessage('Downloading...');
      const fileUri = FileSystem.documentDirectory + `instagram_${Date.now()}.${mediaData.isVideo ? 'mp4' : 'jpg'}`;
      const downloadResult = await FileSystem.downloadAsync(mediaData.mediaUrl, fileUri);
      
      showMessage('✅ Downloaded successfully!');

      // Try to save to gallery (may fail in Expo Go)
      try {
        await MediaLibrary.saveToLibraryAsync(downloadResult.uri);
        showMessage('✅ Saved to gallery!');
      } catch (saveError) {
        console.log('Gallery save limited in Expo Go');
      }

      // Always offer to share
      if (await Sharing.isAvailableAsync()) {
        setTimeout(() => {
          Sharing.shareAsync(downloadResult.uri);
        }, 500);
      }

    } catch (error) {
      console.error('Download error:', error);
      showMessage('❌ Download failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const pasteFromClipboard = async () => {
    const clipboardContent = await Clipboard.getStringAsync();
    if (clipboardContent.includes('instagram.com')) {
      setUrl(clipboardContent);
      showMessage('URL pasted from clipboard');
    } else {
      showMessage('No Instagram URL found in clipboard');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.logo}>InstaDown</Text>
          <Text style={styles.subtitle}>Download Instagram content instantly</Text>
        </View>

        <View style={styles.mainCard}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={url}
              onChangeText={setUrl}
              placeholder="Paste Instagram URL here..."
              placeholderTextColor="#999"
              multiline
            />
            <TouchableOpacity style={styles.pasteBtn} onPress={pasteFromClipboard}>
              <Text style={styles.pasteBtnText}>Paste</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.downloadBtn, loading && styles.downloadBtnDisabled]}
            onPress={() => downloadMedia()}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.downloadBtnText}>Download</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.infoTitle}>How it works</Text>
          <View style={styles.step}>
            <View style={styles.stepNumber}><Text style={styles.stepNumberText}>1</Text></View>
            <Text style={styles.stepText}>Copy any Instagram post or reel URL</Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}><Text style={styles.stepNumberText}>2</Text></View>
            <Text style={styles.stepText}>App auto-detects and downloads instantly</Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}><Text style={styles.stepNumberText}>3</Text></View>
            <Text style={styles.stepText}>Media saves directly to your gallery</Text>
          </View>
        </View>
      </ScrollView>

      {message ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{message}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollContent: {
    padding: 24,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    fontSize: 36,
    fontWeight: '700',
    color: '#E1306C',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  mainCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  inputWrapper: {
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#F8F8F8',
    borderRadius: 14,
    padding: 18,
    fontSize: 15,
    color: '#262626',
    minHeight: 56,
    marginBottom: 12,
  },
  pasteBtn: {
    backgroundColor: '#F0F0F0',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  pasteBtnText: {
    fontSize: 15,
    color: '#262626',
    fontWeight: '600',
  },
  downloadBtn: {
    backgroundColor: '#E1306C',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  downloadBtnDisabled: {
    backgroundColor: '#CCC',
  },
  downloadBtnText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '700',
  },
  infoSection: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#262626',
    marginBottom: 20,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E1306C',
    marginRight: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    color: '#666',
  },
  toast: {
    position: 'absolute',
    bottom: 40,
    left: 24,
    right: 24,
    backgroundColor: '#262626',
    borderRadius: 14,
    padding: 16,
  },
  toastText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 14,
  },
});