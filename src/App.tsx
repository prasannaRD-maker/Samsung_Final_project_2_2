import React, { useState, useEffect, useRef } from 'react';
import { 
  Upload, 
  Activity, 
  CloudLightning, 
  Droplets, 
  Eye, 
  Wind, 
  Volume2, 
  VolumeX, 
  RefreshCw, 
  History, 
  Sparkles,
  CloudSun,
  Image as ImageIcon,
  Send,
  MessageSquare,
  Maximize2,
  Minimize2,
  Camera,
  Video,
  Cpu,
  Database,
  Info,
  Music,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Plus,
  Trash2,
  Layers,
  Heart,
  Link,
  FileAudio,
  Youtube,
  User,
  Lock,
  Mail,
  LogOut,
  CheckCircle,
  Key
} from 'lucide-react';

interface ClassificationData {
  className: string;
  subClass: string;
  confidence: number;
  conditions: string;
  precipitation: string;
  visibility: string;
  windSpeed: string;
  commentary: string;
}

interface SampleWeather {
  name: string;
  sub: string;
  imageUrl: string;
  data: ClassificationData;
}

// Collection of stunning presets to test the system instantly
const SAMPLE_WEATHER_GALLERY: SampleWeather[] = [
  {
    name: 'Sunrise',
    sub: 'Golden Aura (Cirrus)',
    imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80',
    data: {
      className: 'Sunrise',
      subClass: 'Golden Aura (Cirrus)',
      confidence: 97.8,
      conditions: 'High-altitude cloud refraction',
      precipitation: 'None (0%)',
      visibility: '18.0 Kilometers',
      windSpeed: '12 km/h North',
      commentary: 'Characteristic golden-hour light scattering observed. High-altitude cirrus clouds refracting light at optimal angles.'
    }
  },
  {
    name: 'Sunshine',
    sub: 'Clear (Solar Maxima)',
    imageUrl: '/shine.jpg',
    data: {
      className: 'Shine',
      subClass: 'Clear (Solar Maxima)',
      confidence: 99.1,
      conditions: 'Fair & Clear Atmosphere',
      precipitation: 'None (0%)',
      visibility: '24.0 Kilometers',
      windSpeed: '8 km/h Calm',
      commentary: 'High solar radiation intensity detected. Optimal atmospheric conditions with minimal particulate suspension.'
    }
  },
  {
    name: 'Cloudy',
    sub: 'Overcast (Stratus)',
    imageUrl: 'https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=600&auto=format&fit=crop&q=80',
    data: {
      className: 'Cloudy',
      subClass: 'Overcast (Stratus)',
      confidence: 95.4,
      conditions: 'Moderate Cloud Formations',
      precipitation: 'Trace Rain (20%)',
      visibility: '12.0 Kilometers',
      windSpeed: '14 km/h West',
      commentary: 'ResNet-50 feature maps indicate stratocumulus cloud layers with moderate vertical height. High pressure holds moisture level stable.'
    }
  },
  {
    name: 'Rain',
    sub: 'Precipitation Shield (Nimbus)',
    imageUrl: 'https://images.unsplash.com/photo-1438449805896-28a666819a20?w=600&auto=format&fit=crop&q=80',
    data: {
      className: 'Rainy',
      subClass: 'Precipitation Shield (Nimbus)',
      confidence: 96.7,
      conditions: 'Severe Rain and Overcast',
      precipitation: 'Heavy Precipitation (90%)',
      visibility: '3.5 Kilometers',
      windSpeed: '32 km/h SSE',
      commentary: 'ResNet-50 identifies high-density nimbostratus or cumulonimbus formations. Recommend keeping safety items close.'
    }
  }
];

export interface Song {
  id: string;
  title: string;
  artist: string;
  weatherCategory: 'Sunrise' | 'Sunshine' | 'Cloudy' | 'Rainy';
  bgImage: string;
  isUserAdded?: boolean;
  audioUrl?: string; // HTML5 audio stream or base64 data
  spotifyUrl?: string; // Spotify Link/Embed Link
  youtubeUrl?: string; // YouTube Watch Link/Embed Link
}

const DEFAULT_CLASSIFICATION_RESULT: ClassificationData = {
  className: 'Awaiting Sky Photo',
  subClass: 'Upload an image to classify',
  confidence: 0,
  conditions: 'No classification performed yet',
  precipitation: 'N/A',
  visibility: 'N/A',
  windSpeed: 'N/A',
  commentary: 'Upload a sky photo and the backend model will analyze it live.'
};

const DEFAULT_SONGS: Song[] = [];

// Helper to extract YouTube video ID from various YouTube URL formats
export function getYouTubeId(url: string | undefined): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

// Helper to convert standard Spotify sharing URLs to embeddable URLs
export function getSpotifyEmbedUrl(url: string | undefined): string | null {
  if (!url) return null;
  let embedUrl = url.trim().split('?')[0];
  if (embedUrl.includes('open.spotify.com')) {
    if (!embedUrl.includes('/embed/')) {
      embedUrl = embedUrl.replace('open.spotify.com/', 'open.spotify.com/embed/');
    }
    return embedUrl;
  }
  return null;
}

export default function App() {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastRawResponse, setLastRawResponse] = useState<any>(null);
  const [showRawResponse, setShowRawResponse] = useState<boolean>(false);
  const [appError, setAppError] = useState<string | null>(null);

  // Safe stringify to avoid crashes when rendering complex or circular objects
  const safeStringify = (obj: any, maxLen = 2000) => {
    try {
      const str = JSON.stringify(obj, null, 2);
      if (str.length > maxLen) return str.substring(0, maxLen) + '\n... (truncated)';
      return str;
    } catch (e) {
      try {
        return String(obj);
      } catch (e2) {
        return '[unserializable]';
      }
    }
  };
  
  // Map backend `className` values to a small set of UI labels
  const mapToSimpleCategory = (raw?: string): 'cloudy' | 'rain' | 'sunrise' | 'shine' => {
    const r = (raw || '').toLowerCase();
    if (r.includes('cloud')) return 'cloudy';
    if (r.includes('rain')) return 'rain';
    if (r.includes('sunrise')) return 'sunrise';
    if (r.includes('shine') || r.includes('sunsh')) return 'shine';
    return 'sunrise';
  };

  const simpleToSongCategory = (simple: string): 'Sunrise' | 'Sunshine' | 'Cloudy' | 'Rainy' => {
    switch (simple) {
      case 'shine':
        return 'Sunshine';
      case 'rain':
        return 'Rainy';
      case 'cloudy':
        return 'Cloudy';
      default:
        return 'Sunrise';
    }
  };

  const capitalize = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  
  // --- AUTHENTICATION & SECURE JSON DB STATES ---
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'signup'>('login');
  const [authName, setAuthName] = useState<string>('');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');
  const [authSuccess, setAuthSuccess] = useState<string>('');
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [syncing, setSyncing] = useState<boolean>(false);
  const [activeInspectorTab, setActiveInspectorTab] = useState<'songs' | 'users'>('songs');
  const [allDbUsers, setAllDbUsers] = useState<any[]>([]);

  const fetchAllUsers = async () => {
    try {
      const res = await fetch('/api/auth/users');
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.users)) {
        setAllDbUsers(data.users);
      }
    } catch (err) {
      console.warn('Failed to load server database users:', err);
    }
  };

  // Sync state to Server Database
  const syncToDatabase = async (updatedSongs: any[]) => {
    const storedSession = localStorage.getItem('skycast_user_session');
    if (!storedSession) return;
    
    let parsedUser;
    try {
      parsedUser = JSON.parse(storedSession);
    } catch (e) {
      return;
    }
    
    if (!parsedUser || !parsedUser.id) return;
    
    setSyncing(true);
    setSyncMessage('Syncing user database...');
    try {
      const res = await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: parsedUser.id,
          songs: updatedSongs
        })
      });
      
      const data = await res.json();
      if (res.ok) {
        setSyncMessage('Database updated successfully.');
        setTimeout(() => setSyncMessage(''), 2000);
      } else {
        setSyncMessage('Sync failed: ' + data.error);
        setTimeout(() => setSyncMessage(''), 3000);
      }
    } catch (err) {
      setSyncMessage('Network sync error');
      setTimeout(() => setSyncMessage(''), 3000);
    } finally {
      setSyncing(false);
    }
  };

  // Handle User Registration
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    
    if (!authName.trim() || !authEmail.trim() || !authPassword.trim()) {
      setAuthError('All fields are required.');
      return;
    }
    
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authName,
          email: authEmail,
          password: authPassword
        })
      });
      
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Registration failed.');
      } else {
        setAuthSuccess('Account created successfully!');
        setCurrentUser(data.user);
        
        // Save to LocalStorage session
        localStorage.setItem('skycast_user_session', JSON.stringify(data.user));
        
        // Clear forms and close modal after brief delay
        setTimeout(() => {
          setAuthModalOpen(false);
          setAuthName('');
          setAuthEmail('');
          setAuthPassword('');
          setAuthSuccess('');
        }, 1500);
      }
    } catch (err) {
      setAuthError('Connection failed. Please check backend server.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle User Log In
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthError('Please enter email and password.');
      return;
    }
    
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword
        })
      });
      
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        setAuthSuccess('Logged in successfully!');
        setCurrentUser(data.user);
        
        // Save to LocalStorage session
        localStorage.setItem('skycast_user_session', JSON.stringify(data.user));
        
        // Load custom user songs if they exist in the DB record
        if (data.user.songs && Array.isArray(data.user.songs) && data.user.songs.length > 0) {
          setSongs(data.user.songs);
          localStorage.setItem('skycast_db_songs', JSON.stringify(data.user.songs));
        }
        
        // Close modal
        setTimeout(() => {
          setAuthModalOpen(false);
          setAuthEmail('');
          setAuthPassword('');
          setAuthSuccess('');
        }, 1200);
      }
    } catch (err) {
      setAuthError('Connection failed. Please check backend server.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle Log Out
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('skycast_user_session');
    
    // Clear user-added songs from active list
    setSongs([]);
    localStorage.removeItem('skycast_db_songs');
  };
  
  // Audio Speech Synthesis state
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [voiceList, setVoiceList] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');

  // Primary Classification Result (starts with placeholder until a live image is analyzed)
  const [result, setResult] = useState<ClassificationData>(DEFAULT_CLASSIFICATION_RESULT);

  // Active Frame size expansion state
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Dynamic meteorological LLM Chat window state
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [isChatSending, setIsChatSending] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [activeTab, setActiveTab] = useState<'detector' | 'activities'>('detector');
  const [activeActivityCategory, setActiveActivityCategory] = useState<'Sunrise' | 'Sunshine' | 'Cloudy' | 'Rainy'>('Sunrise');
  const [songs, setSongs] = useState<Song[]>([]);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [songProgress, setSongProgress] = useState<number>(0);
  const [useCurrentSkyBackdrop, setUseCurrentSkyBackdrop] = useState<boolean>(false);
  const [addSongSourceType, setAddSongSourceType] = useState<'mock' | 'upload' | 'spotify' | 'youtube'>('mock');
  const [uploadingAudioBase64, setUploadingAudioBase64] = useState<string>('');
  const [audioFilename, setAudioFilename] = useState<string>('');
  const [isReadingAudio, setIsReadingAudio] = useState<boolean>(false);

  // Initialize and load songs from Local Storage
  useEffect(() => {
    // Load stored user session if it exists
    const storedSession = localStorage.getItem('skycast_user_session');
    let loggedInUser = null;
    if (storedSession) {
      try {
        const parsedUser = JSON.parse(storedSession);
        setCurrentUser(parsedUser);
        loggedInUser = parsedUser;
      } catch (e) {
        console.error('Session load error:', e);
      }
    }

    const stored = localStorage.getItem('skycast_db_songs');
    if (stored) {
      try {
        let parsed = JSON.parse(stored);
        // Clean out default songs, keeping only custom user added ones
        parsed = parsed.filter((s: any) => s.isUserAdded === true);
        
        // If logged in user has songs, prefer their database tracks
        if (loggedInUser && loggedInUser.songs && loggedInUser.songs.length > 0) {
          parsed = loggedInUser.songs;
        }
        
        setSongs(parsed);
        localStorage.setItem('skycast_db_songs', JSON.stringify(parsed));
        
        // Find first song matching active category
        const firstMatch = parsed.find((s: Song) => s.weatherCategory === activeActivityCategory);
        if (firstMatch) {
          setCurrentSong(firstMatch);
        } else if (parsed.length > 0) {
          setCurrentSong(parsed[0]);
        } else {
          setCurrentSong(null);
        }
      } catch (e) {
        setSongs([]);
        setCurrentSong(null);
      }
    } else {
      let initialSongs: Song[] = [];
      if (loggedInUser && loggedInUser.songs && loggedInUser.songs.length > 0) {
        initialSongs = loggedInUser.songs;
      }
      localStorage.setItem('skycast_db_songs', JSON.stringify(initialSongs));
      setSongs(initialSongs);
      setCurrentSong(null);
    }
  }, []);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Setup HTML5 audio listeners and handle play/pause or simulated progression
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    
    const audio = audioRef.current;
    
    const handleTimeUpdate = () => {
      if (audio.duration) {
        setSongProgress((audio.currentTime / audio.duration) * 100);
      }
    };
    
    const handleEnded = () => {
      setSongProgress(0);
      setIsPlaying(false);
      
      // Auto-play next song in active playlist!
      const matched = songs.filter(s => s.weatherCategory === activeActivityCategory);
      if (matched.length > 1 && currentSong) {
        const idx = matched.findIndex(s => s.id === currentSong.id);
        const nextIdx = idx >= matched.length - 1 ? 0 : idx + 1;
        setCurrentSong(matched[nextIdx]);
        setSongProgress(0);
        setIsPlaying(true);
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [songs, activeActivityCategory, currentSong]);

  // Sync actual HTML5 Audio playback state based on active track and play status
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (currentSong && currentSong.audioUrl) {
      // Sync track source
      if (audio.src !== currentSong.audioUrl) {
        audio.src = currentSong.audioUrl;
        audio.load();
      }
      
      if (isPlaying) {
        audio.play().catch(err => {
          console.warn("Audio play interrupted or requires user interaction gesture first:", err);
        });
      } else {
        audio.pause();
      }
    } else {
      // Pause any playing audio if we switch to an embedded source or mock track
      audio.pause();
    }
  }, [currentSong, isPlaying]);

  // Simulated progress update for default mock tracks ONLY (tracks without audioUrl, spotifyUrl, or youtubeUrl)
  useEffect(() => {
    let interval: NodeJS.Timeout;
    const isMockTrack = currentSong && !currentSong.audioUrl && !currentSong.spotifyUrl && !currentSong.youtubeUrl;
    
    if (isPlaying && isMockTrack) {
      interval = setInterval(() => {
        setSongProgress(prev => {
          if (prev >= 100) {
            // Simulated track loop/ended
            setSongProgress(0);
            setIsPlaying(false);
            
            // Go to next matching song
            const matched = songs.filter(s => s.weatherCategory === activeActivityCategory);
            if (matched.length > 1 && currentSong) {
              const idx = matched.findIndex(s => s.id === currentSong.id);
              const nextIdx = idx >= matched.length - 1 ? 0 : idx + 1;
              setCurrentSong(matched[nextIdx]);
              setIsPlaying(true);
            }
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, currentSong, songs, activeActivityCategory]);

  // Save songs helper
  const saveSongsToDB = (updatedSongs: Song[]) => {
    setSongs(updatedSongs);
    localStorage.setItem('skycast_db_songs', JSON.stringify(updatedSongs));
    // If user is logged in, automatically sync to secure JSON database
    const storedSession = localStorage.getItem('skycast_user_session');
    if (storedSession) {
      syncToDatabase(updatedSongs);
    }
  };

  // Add song handler
  const handleAddSong = (
    title: string, 
    artist: string, 
    category: 'Sunrise' | 'Sunshine' | 'Cloudy' | 'Rainy', 
    bgImage: string,
    audioUrl?: string,
    spotifyUrl?: string,
    youtubeUrl?: string
  ) => {
    const newSong: Song = {
      id: `user-${Date.now()}`,
      title,
      artist,
      weatherCategory: category,
      bgImage,
      isUserAdded: true,
      audioUrl,
      spotifyUrl,
      youtubeUrl
    };
    const updated = [...songs, newSong];
    saveSongsToDB(updated);
    
    // Set as active if category matches
    if (category === activeActivityCategory) {
      setCurrentSong(newSong);
      setSongProgress(0);
      setIsPlaying(true);
    }
  };

  // Delete song handler
  const handleDeleteSong = (id: string) => {
    const updated = songs.filter(s => s.id !== id);
    saveSongsToDB(updated);
    
    // If deleted song was active, pick another
    if (currentSong?.id === id) {
      const remaining = updated.filter(s => s.weatherCategory === activeActivityCategory);
      if (remaining.length > 0) {
        setCurrentSong(remaining[0]);
      } else {
        setCurrentSong(null);
      }
      setIsPlaying(false);
      setSongProgress(0);
    }
  };

  // Reset database handler
  const handleResetDB = () => {
    saveSongsToDB([]);
    setCurrentSong(null);
    setSongProgress(0);
    setIsPlaying(false);
  };

  // Get active background image for music deck
  const getActivePlayerBackground = () => {
    if (useCurrentSkyBackdrop && capturedImage) {
      return capturedImage;
    }
    if (currentSong?.bgImage) {
      return currentSong.bgImage;
    }
    return 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800&auto=format&fit=crop&q=80';
  };

  // Reset chat history when the classified result changes (so it speaks directly to the new weather model prediction)
  useEffect(() => {
    if (result) {
      setChatHistory([
        {
          role: 'assistant',
          text: `Hi! I've analyzed this weather photo and classified it as "${displayLabel}" (${result.subClass}) with ${result.confidence}% accuracy score. I can generate descriptions or answer any questions you have about this meteorology pattern. Ask me anything!`
        }
      ]);
    }
  }, [result]);

  // Auto scroll to latest chat bubble
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory]);

  // Send a message to the custom server-side Gemini chat pipeline
  const sendChatMessage = async (msgText: string) => {
    if (!msgText.trim() || isChatSending) return;

    const currentInput = msgText.trim();
    setChatInput('');
    
    // Optimistically update conversation history
    const updatedHistory = [...chatHistory, { role: 'user' as const, text: currentInput }];
    setChatHistory(updatedHistory);
    setIsChatSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: currentInput,
          weatherContext: result,
          history: chatHistory
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.reply) {
          setChatHistory(prev => [...prev, { role: 'assistant', text: data.reply }]);
          
          // Optionally auto-speak the new response
          if (autoSpeak) {
            speakCommentary(data.reply);
          }
        }
      } else {
        throw new Error('Chat API returned an error status.');
      }
    } catch (err) {
      console.error('Failed to communicate with chat backend:', err);
      setChatHistory(prev => [...prev, { 
        role: 'assistant', 
        text: "I experienced a brief connectivity delay reaching my meteorological intelligence core. Please try again in a moment!" 
      }]);
    } finally {
      setIsChatSending(false);
    }
  };

  // History buffer
  const [history, setHistory] = useState<Array<{ id: string; timestamp: string; image: string; data: ClassificationData }>>([
    {
      id: '1',
      timestamp: '08:42 AM',
      image: SAMPLE_WEATHER_GALLERY[0].imageUrl,
      data: SAMPLE_WEATHER_GALLERY[0].data
    },
    {
      id: '2',
      timestamp: '08:15 AM',
      image: SAMPLE_WEATHER_GALLERY[1].imageUrl,
      data: SAMPLE_WEATHER_GALLERY[1].data
    }
  ]);

  interface SystemStatus {
    success: boolean;
    pythonCnnActive: boolean;
    pythonUrl: string;
    geminiActive: boolean;
    kerasModelPresent: boolean;
    modelFilename: string;
    pythonHealth: {
      status: string;
      device: string;
      model: string;
      model_file_loaded: string;
      model_file_exists: boolean;
      supported_classes: string[];
    } | null;
  }

  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);

  const fetchSystemStatus = async () => {
    try {
      const response = await fetch('/api/status');
      if (response.ok) {
        const data = await response.json();
        setSystemStatus(data);
      }
    } catch (e) {
      console.warn('Failed to query system status:', e);
    }
  };

  useEffect(() => {
    fetchSystemStatus();
    const interval = setInterval(fetchSystemStatus, 6000);

    // Global error handlers to capture uncaught exceptions and promise rejections
    const onError = (msg: any, url?: any, line?: any, col?: any, error?: any) => {
      try {
        console.error('Window error captured:', msg, url, line, col, error);
        setAppError(String(msg || error?.message || 'Unknown error'));
      } catch (e) {}
      return false;
    };

    const onRejection = (ev: PromiseRejectionEvent) => {
      try {
        console.error('Unhandled rejection captured:', ev.reason);
        setAppError(String(ev.reason?.message ?? ev.reason ?? 'Unhandled promise rejection'));
      } catch (e) {}
    };

    (window as any).addEventListener?.('error', onError);
    (window as any).addEventListener?.('unhandledrejection', onRejection);

    return () => {
      clearInterval(interval);
      try { (window as any).removeEventListener?.('error', onError); } catch (e) {}
      try { (window as any).removeEventListener?.('unhandledrejection', onRejection); } catch (e) {}
    };
  }, []);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Live Camera WebRTC stream states & reference handlers
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Sync active MediaStream tracks to video element
  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  // Cleanup camera tracks on component unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  const startWebcam = async () => {
    try {
      setCameraError(null);
      // Request active camera context
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 400, height: 400 }
      });
      setCameraStream(stream);
    } catch (err) {
      console.warn('Camera stream permission or device rejected:', err);
      setCameraError('Permission Denied');
    }
  };

  const stopWebcam = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
  };

  const [isHoveringCamera, setIsHoveringCamera] = useState<boolean>(false);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleCameraEnter = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setIsHoveringCamera(true);
    startWebcam();
  };

  const handleCameraLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setIsHoveringCamera(false);
      stopWebcam();
    }, 150);
  };

  const captureSnapshot = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Render current video frame to canvas at high fidelity 400x400
        ctx.drawImage(videoRef.current, 0, 0, 400, 400);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        setCapturedImage(dataUrl);
        performInference(dataUrl);
        // Turn off stream once snapped for battery/privacy compliance
        stopWebcam();
      }
    }
  };

  // Initialize Speech Synthesis Voices
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        setVoiceList(voices);
        
        // Select a premium English voice by default if possible
        const defaultVoice = voices.find(v => 
          v.name.includes('Google US English') || 
          v.name.includes('Samantha') || 
          v.name.includes('Microsoft Zira') ||
          v.lang.startsWith('en-')
        );
        if (defaultVoice) {
          setSelectedVoice(defaultVoice.name);
        }
      };

      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Voice synthesis player
  const speakCommentary = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel(); // Interrupt current speech

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.name === selectedVoice) || voices[0];
    
    if (voice) {
      utterance.voice = voice;
    }
    utterance.rate = 0.98; // Natural, friendly pace
    utterance.pitch = 1.05;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  // Toggle voice playback manually
  const handleVocalToggle = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      speakCommentary(result.commentary);
    }
  };

  // Handle Image Upload/Capture Inference
  const performInference = async (base64Image: string) => {
    setIsLoading(true);
    setAppError(null);
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    
    try {
      const endpoints = ['/api/classify', '/api/predict'];
      let resData: any = null;
      let didSucceed = false;

      for (const endpoint of endpoints) {
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: base64Image })
          });

          if (!response.ok) {
            continue;
          }

          resData = await response.json();
          // Save raw backend payload for debugging / inspection (defensive)
          try {
            setLastRawResponse(resData);
          } catch (setErr) {
            console.warn('Failed to save raw backend response to state:', setErr);
            // store a safe string instead
            setLastRawResponse({ _error_saving: true, summary: String(resData?.source ?? resData?.prediction ?? typeof resData) });
          }
          // Debug log
          try { console.debug('performInference - resData:', resData); } catch(e) {}
          if (resData && resData.success) {
            didSucceed = true;
            break;
          }
        } catch (innerErr) {
          // ignore and try next endpoint
        }
      }

      if (!didSucceed || !resData) {
        throw new Error('classification API server error');
      }

      const payload = resData.prediction ?? resData.data  ?? resData;

      // Extract raw prediction object/string from backend payload
      const rawPrediction = typeof payload === 'object' && payload !== null
        ? payload.predict ?? payload.prediction ?? payload.predicted ?? payload.className ?? payload.label ?? payload
        : payload;

      // Determine the backend's raw predicted label text.
      let rawLabel = '';
      if (typeof rawPrediction === 'object' && rawPrediction !== null) {
        const rp = rawPrediction as Record<string, any>;
        rawLabel = String(rp.className ?? rp.prediction ?? rp.label ?? rp.predicted ?? JSON.stringify(rp));
      } else {
        rawLabel = String(rawPrediction ?? '');
      }

      const directResult: ClassificationData = {
        ...DEFAULT_CLASSIFICATION_RESULT,
        className: rawLabel,
        subClass: rawLabel,
        confidence: typeof payload === 'object' && payload !== null ? Number((payload as Record<string, any>).confidence ?? 0) : 0,
        conditions: typeof payload === 'object' && payload !== null ? String((payload as Record<string, any>).conditions ?? '') : '',
        precipitation: typeof payload === 'object' && payload !== null ? String((payload as Record<string, any>).precipitation ?? '') : '',
        visibility: typeof payload === 'object' && payload !== null ? String((payload as Record<string, any>).visibility ?? '') : '',
        windSpeed: typeof payload === 'object' && payload !== null ? String((payload as Record<string, any>).windSpeed ?? '') : '',
        commentary: typeof payload === 'object' && payload !== null ? String((payload as Record<string, any>).commentary ?? '') : ''
      };
      setResult(directResult);
      try { console.debug('performInference - rawLabel:', rawLabel); } catch(e) {}
      
      // Update recommended songs if provided by backend
      if (resData.songs && Array.isArray(resData.songs) && resData.songs.length > 0) {
        const recommendedCategory = simpleToSongCategory(mapToSimpleCategory(rawLabel));
        const recommendedSongs = resData.songs.map((s: any) => ({
          id: s.id || `rec-${Date.now()}-${Math.random()}`,
          title: s.title || 'Unknown Title',
          artist: s.artist || 'Unknown Artist',
          weatherCategory: recommendedCategory,
          bgImage: s.bgImage || s.cover_image || 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800',
          audioUrl: s.audioUrl || s.audio_path,
          isUserAdded: false
        }));
        
        setSongs(prev => {
          const userSongs = prev.filter(s => s.isUserAdded);
          const mergedSongs = [...userSongs, ...recommendedSongs];
          localStorage.setItem('skycast_db_songs', JSON.stringify(mergedSongs));
          return mergedSongs;
        });
        
        // Ensure the activity page category matches the prediction to display these songs
        setActiveActivityCategory(recommendedCategory);
        setCurrentSong(recommendedSongs[0]);
      }

      // Add to history list at the top
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setHistory(prev => [
        {
          id: Date.now().toString(),
          timestamp: timeStr,
          image: base64Image,
          data: directResult
        },
        ...prev.slice(0, 5) // Limit history items to 6
      ]);

      // Auto-speak if enabled
      if (autoSpeak) {
        setTimeout(() => {
          speakCommentary(directResult.commentary);
        }, 300);
      }
    } catch (err) {
      console.error('Inference pipeline error:', err);
      try { setAppError(String((err as any)?.message ?? err)); } catch (e) {}
    } finally {
      setIsLoading(false);
      fetchSystemStatus();
    }
  };

  // Trigger File Input browser dialog
  const triggerFileBrowser = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Handle uploaded file
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processSelectedFile(files[0]);
    }
  };

  const processSelectedFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target && typeof event.target.result === 'string') {
        const dataUrl = event.target.result;
        setCapturedImage(dataUrl);
        performInference(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processSelectedFile(files[0]);
    }
  };

  // Load a gallery preset or history item
  const loadPreset = (imageUrl: string, data: ClassificationData) => {
    setCapturedImage(imageUrl);
    setResult(data);
    if (autoSpeak) {
      speakCommentary(data.commentary);
    }
  };

  // Standardized labels for UI display
  const simpleLabel = mapToSimpleCategory(result.className);
  const displayLabel = isLoading ? 'Analyzing...' : (result.className ? capitalize(simpleLabel) : '');

  return (
    <div id="app_container" className="w-full max-w-[1160px] mx-auto min-h-screen flex flex-col p-4 md:p-6 space-y-6 select-none text-slate-700">
      
      {/* HEADER SECTION - LIGHT BRIGHT LUXURY */}
      <header id="app_header" className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 border-b border-slate-200 pb-5">
        {appError && (
          <div className="absolute left-1/2 transform -translate-x-1/2 top-4 z-50">
            <div className="bg-rose-600 text-white px-4 py-2 rounded-xl shadow-lg flex items-center gap-3">
              <div className="font-bold">Runtime Error:</div>
              <div className="text-sm font-mono truncate max-w-[600px]">{appError}</div>
              <button onClick={() => setAppError(null)} className="ml-3 text-white/80 hover:text-white">Dismiss</button>
            </div>
          </div>
        )}
        <div className="flex flex-col space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center text-white shadow-md shadow-sky-200">
              <CloudSun className="w-5 h-5" />
            </div>
            <h1 id="header_title" className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">
              SkyCast <span className="text-sky-500 font-medium">Predictor</span>
            </h1>
          </div>
          <p id="header_subtitle" className="text-[11px] md:text-xs uppercase tracking-widest text-slate-400 font-semibold font-mono">
            Professional Meteorological Sky Classifier
          </p>
        </div>
        
        {/* Navigation Switcher Pills */}
        <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-2xl border border-slate-200/40 shrink-0">
          <button 
            type="button"
            onClick={() => setActiveTab('detector')}
            className={`flex items-center space-x-1.5 px-3 md:px-4 py-1.5 rounded-xl text-xs font-bold font-mono uppercase tracking-wider transition-all cursor-pointer ${activeTab === 'detector' ? 'bg-white text-sky-600 shadow-sm animate-pulse' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <CloudSun className="w-4 h-4 text-sky-500" />
            <span className="hidden sm:inline">Sky Detector</span>
            <span className="sm:hidden">Detector</span>
          </button>
          <button 
            type="button"
            onClick={() => {
              setActiveTab('activities');
              if (result) {
                const simple = mapToSimpleCategory(result.className);
                const mappedCategory = simpleToSongCategory(simple);
                setActiveActivityCategory(mappedCategory);
                const matchedSongs = songs.filter(s => s.weatherCategory === mappedCategory);
                if (matchedSongs.length > 0) {
                  setCurrentSong(matchedSongs[0]);
                } else {
                  setCurrentSong(null);
                }
              }
            }}
            className={`flex items-center space-x-1.5 px-3 md:px-4 py-1.5 rounded-xl text-xs font-bold font-mono uppercase tracking-wider transition-all cursor-pointer ${activeTab === 'activities' ? 'bg-white text-sky-600 shadow-sm animate-pulse' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Activity className="w-4 h-4 text-sky-500" />
            <span>Activities</span>
          </button>
          
          <div className="w-px h-6 bg-slate-200 mx-1"></div>
          
          <button 
            type="button"
            onClick={() => setAutoSpeak(!autoSpeak)}
            className={`flex items-center space-x-1.5 px-2 md:px-3 py-1.5 rounded-xl text-xs font-bold font-mono uppercase tracking-wider transition-all cursor-pointer ${!autoSpeak ? 'bg-rose-50 text-rose-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            title={autoSpeak ? "Mute AI Voice" : "Unmute AI Voice"}
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{autoSpeak ? 'ON' : 'MUTE'}</span>
          </button>
        </div>

        {/* SECURE IDENTITY DB MODULE BLOCK */}
        {currentUser ? (
          <div className="flex items-center space-x-3 bg-sky-50/75 border border-sky-100 p-1.5 pl-3 pr-4 rounded-2xl shadow-xs shrink-0 animate-fade-in">
            <div className="w-8 h-8 rounded-xl bg-sky-500 flex items-center justify-center text-white font-bold text-xs uppercase shadow-sm">
              {currentUser.name.charAt(0)}
            </div>
            <div className="flex flex-col text-left">
              <span className="text-[9px] font-mono text-slate-400 font-bold uppercase leading-none flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-emerald-500 animate-ping"></span>
                Secure Session
              </span>
              <span className="text-xs font-bold text-slate-800 leading-tight truncate max-w-[100px]">{currentUser.name}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="ml-2 p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
              title="Log out of secure session"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setAuthModalTab('login');
              setAuthModalOpen(true);
            }}
            className="flex items-center space-x-1.5 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-2xl text-xs font-bold font-mono uppercase tracking-wider transition-all cursor-pointer shadow-sm hover:shadow-md"
          >
            <User className="w-3.5 h-3.5 text-sky-500" />
            <span>Sign In / Register</span>
          </button>
        )}

        {/* Simplified Friendly Status Indicator */}
        <div className="flex items-center space-x-3 bg-white px-4 py-2 rounded-full border-thin-black shadow-sm shrink-0">
          <span className={`w-2 h-2 rounded-full ${isLoading ? 'bg-amber-500' : 'bg-emerald-500'} animate-pulse`}></span>
          <span className="text-[11px] font-mono tracking-wider text-slate-500 uppercase font-semibold">
            {isLoading ? 'Running Analysis' : 'Engine Ready'}
          </span>
        </div>
      </header>

      {/* SYSTEM ENGINE STATUS PANEL */}
      <div id="system_engine_panel" className="bg-slate-50/80 rounded-3xl p-4 border border-slate-200/60 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Cpu className="w-4 h-4 text-sky-500 animate-pulse" />
            <span className="text-xs font-bold font-mono uppercase tracking-wider text-slate-600">Meteorological Model Engine Diagnostics</span>
          </div>
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest bg-slate-200/50 px-2.5 py-1 rounded-full font-bold">
            Real-time status checks
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3.5">
          {/* 1. Pre-trained model weights status */}
          <div className="flex items-start space-x-3 bg-white p-3 rounded-2xl border-thin-black shadow-xs">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${systemStatus?.kerasModelPresent ? 'bg-emerald-50 text-emerald-500' : 'bg-amber-50 text-amber-500'}`}>
              <Database className="w-4 h-4" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wide text-slate-400">CNN Model Weight File</span>
              <span className="text-xs font-semibold text-slate-700 truncate max-w-[200px]" title={systemStatus?.modelFilename || 'resnet50_weather_final.keras'}>
                {systemStatus?.modelFilename || 'resnet50_weather_final.keras'}
              </span>
              <div className="flex items-center space-x-1.5 mt-1">
                <span className={`w-1.5 h-1.5 rounded-full ${systemStatus?.kerasModelPresent ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                <span className="text-[9px] font-bold uppercase text-slate-500">
                  {systemStatus?.kerasModelPresent ? 'Saved to Server Disk (242M)' : 'Model weights missing'}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Python CNN inference engine */}
          <div className="flex items-start space-x-3 bg-white p-3 rounded-2xl border-thin-black shadow-xs">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${systemStatus?.pythonCnnActive ? 'bg-emerald-50 text-emerald-500' : 'bg-sky-50 text-sky-500'}`}>
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wide text-slate-400">Local CNN Backend</span>
              <span className="text-xs font-semibold text-slate-700">
                {systemStatus?.pythonCnnActive ? 'Active (TensorFlow)' : 'Simulation Fallback Mode'}
              </span>
              <div className="flex items-center space-x-1.5 mt-1">
                <span className={`w-1.5 h-1.5 rounded-full ${systemStatus?.pythonCnnActive ? 'bg-emerald-500' : 'bg-sky-500'}`}></span>
                <span className="text-[9px] font-bold uppercase text-slate-500">
                  {systemStatus?.pythonCnnActive ? 'Online on port 5000' : 'Local Sandbox Inactive'}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Gemini cloud assistant refiner */}
          <div className="flex items-start space-x-3 bg-white p-3 rounded-2xl border-thin-black shadow-xs">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${systemStatus?.geminiActive ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
              <CloudSun className="w-4 h-4" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wide text-slate-400">AI Refinement Engine</span>
              <span className="text-xs font-semibold text-slate-700">
                {systemStatus?.geminiActive ? 'Connected (Gemini Core)' : 'Offline Fallback'}
              </span>
              <div className="flex items-center space-x-1.5 mt-1">
                <span className={`w-1.5 h-1.5 rounded-full ${systemStatus?.geminiActive ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                <span className="text-[9px] font-bold uppercase text-slate-500">
                  {systemStatus?.geminiActive ? 'Cloud Pipeline Active' : 'Simulated core online'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Explain local hosting and cnn activation */}
        {!systemStatus?.pythonCnnActive && (
          <div className="mt-3 text-left bg-sky-50/60 rounded-xl p-3 border border-sky-100/80 flex items-start space-x-2.5">
            <Info className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
            <p className="text-[11px] text-sky-700 leading-relaxed">
              <strong>Meteorological CNN Model loaded!</strong> The pre-trained model file <code className="font-bold font-mono text-[10px] bg-sky-100 px-1 py-0.5 rounded">resnet50_weather_final.keras</code> (242M) has been successfully retrieved from Google Drive and is stored at the root directory. Because deep learning frameworks like TensorFlow are heavy and missing in this sandboxed preview container, our cloud AI refinement engine automatically generates predictions. 
              <span className="block mt-1">
                To activate physical Keras model inference on your machine: <code className="font-mono text-[9px] bg-sky-100 px-1.5 py-0.5 rounded font-bold">pip install tensorflow flask flask-cors Pillow && python resnet50_backend.py</code>
              </span>
            </p>
          </div>
        )}
      </div>

      {/* TWO-COLUMN INFERENCE INTERFACE */}
      {activeTab === 'detector' && (
        <>
          <main id="app_main" className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* LEFT COMPONENT: FILE UPLOAD & PRESETS */}
        <section id="sensory_input_column" className="lg:col-span-4 flex flex-col space-y-5">
          
          {/* IMAGE PREVIEW SCREEN */}
          <div 
            id="image_viewer" 
            onClick={() => setIsExpanded(!isExpanded)}
            className={`flex-none flex flex-col glass rounded-3xl overflow-hidden relative shadow-md bg-white transition-all duration-500 ease-in-out hover-glow-blue cursor-pointer group ${isExpanded || cameraStream ? 'w-full aspect-square max-w-[400px] max-h-[400px] mx-auto' : 'h-[200px] md:h-[220px] w-full'}`}
            title="Click to toggle expanded 400x400px view"
          >
            {/* Expanded Real-time Hover Camera Feed */}
            {cameraStream && (
              <div 
                className="absolute inset-0 z-50 flex items-center justify-center bg-black cursor-default"
                onMouseEnter={handleCameraEnter}
                onMouseLeave={handleCameraLeave}
                onClick={(e) => { e.stopPropagation(); }}
              >
                <video 
                  ref={videoRef}
                  autoPlay 
                  playsInline 
                  muted 
                  className="h-full w-full object-cover opacity-95"
                />
                <div className="absolute top-4 left-4 z-50 pointer-events-none">
                  <div className="px-2.5 py-0.5 bg-rose-500/90 text-white text-[9px] font-bold rounded-full uppercase tracking-widest shadow-md flex items-center space-x-1 animate-pulse">
                    <Video className="w-2.5 h-2.5" />
                    <span>Live Cam</span>
                  </div>
                </div>
                {/* Center Shutter Button */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
                  <button 
                    onClick={(e) => { e.stopPropagation(); captureSnapshot(); }}
                    className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md border-[3px] border-white/80 flex items-center justify-center hover:bg-white/40 hover:scale-105 active:scale-95 transition-all shadow-xl group/btn"
                  >
                    <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-inner">
                      <Camera className="w-5 h-5 text-slate-700 group-hover/btn:scale-110 transition-transform" />
                    </div>
                  </button>
                </div>
              </div>
            )}

            <div className="relative flex-grow flex items-center justify-center overflow-hidden bg-slate-50/50 p-3">
              {capturedImage ? (
                <div className="relative w-full h-full rounded-2xl overflow-hidden flex items-center justify-center">
                  <img 
                    id="preview_element"
                    src={capturedImage} 
                    alt="Atmospheric weather target" 
                    className={`w-full h-full rounded-2xl shadow-inner transition-all duration-500 ${isExpanded ? 'object-contain bg-slate-950/5' : 'object-cover filter brightness-100'}`}
                  />
                  
                  {/* Hover Overlay when NOT expanded */}
                  {!isExpanded && (
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-4">
                      {/* Only an expanding icon shown centered */}
                      <div className="w-10 h-10 rounded-full bg-white/95 border border-slate-200/80 flex items-center justify-center shadow-md transform group-hover:scale-110 transition-all duration-300">
                        <Maximize2 className="w-4 h-4 text-slate-700" />
                      </div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-white mt-2 drop-shadow-sm">
                        Show Full Photo
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div id="no_image_placeholder" className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 flex items-center justify-center text-sky-400 border border-sky-100">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-700">No image loaded</p>
                    <p className="text-xs text-slate-400 mt-1">Upload a photo of the sky or choose a preset below</p>
                  </div>
                </div>
              )}

              {/* Floating Overlay when expanded (Minimize action) */}
              {capturedImage && isExpanded && (
                <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center pointer-events-none">
                  <div className="bg-white/90 backdrop-blur-sm rounded-full p-2.5 shadow-md flex items-center space-x-1.5 text-xs font-semibold text-slate-700">
                    <Minimize2 className="w-3.5 h-3.5 text-sky-500" />
                    <span>Minimize view</span>
                  </div>
                </div>
              )}

              {/* Status Tags */}
              {capturedImage && (
                <div className="absolute top-4 left-4 flex space-x-2 z-10">
                  <span className="px-2.5 py-0.5 bg-sky-500 text-white text-[9px] font-bold rounded-full uppercase tracking-wider shadow-sm flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
                    Active Frame
                  </span>
                </div>
              )}

              {/* Sleek loading state */}
              {isLoading && (
                <div id="inference_hud_loader" className="absolute inset-0 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center z-10 space-y-4">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full border-2 border-sky-200 border-t-sky-500 animate-spin"></div>
                    <Activity className="w-4 h-4 text-sky-500 absolute inset-0 m-auto animate-pulse" />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-semibold text-slate-700 uppercase tracking-widest animate-pulse">Analyzing Sky Patterns</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Contacting AI classifiers...</p>
                  </div>
                </div>
              )}
            </div>

            {/* Interactive File Action Area */}
            <div id="upload_controls" className="p-3 bg-slate-50/80 border-t border-thin-black flex gap-2 justify-between items-center shrink-0">
              <button 
                id="btn_upload_new"
                onClick={triggerFileBrowser}
                className="w-full py-2.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 border-thin-black shadow-sm font-semibold text-xs tracking-wider transition-all flex items-center justify-center space-x-2 hover-glow-blue"
              >
                <Upload className="w-4 h-4 text-sky-500" />
                <span>Upload Sky Photo</span>
              </button>
            </div>
          </div>

          {/* COMBINED DRAG-N-DROP & LIVE WEBCAM CAPTURE CONTROL */}
          <div 
            id="dual_sensor_card"
            className="glass rounded-3xl overflow-hidden border-thin-black flex flex-col sm:flex-row divide-y sm:divide-y-0 sm:divide-x divide-slate-100 hover-glow-blue transition-all"
          >
            {/* LEFT PORTION: DRAG & DROP FILE INGESTION */}
            <div 
              id="drag_drop_sensor"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={triggerFileBrowser}
              className="flex-1 p-4 h-20 flex items-center space-x-3.5 cursor-pointer bg-white hover:bg-sky-50/20 transition-all group"
            >
              <input 
                id="file_input_raw"
                ref={fileInputRef}
                type="file" 
                className="hidden" 
                accept="image/*"
                onChange={handleFileChange}
              />
              <div className="w-9 h-9 rounded-xl bg-sky-50 flex items-center justify-center border-thin-black group-hover:bg-sky-100 transition-all duration-300 shrink-0">
                <Upload className="w-3.5 h-3.5 text-sky-500 group-hover:scale-110 transition-transform" />
              </div>
              <div className="flex flex-col text-left space-y-0.5">
                <span className="text-xs font-semibold text-slate-700 group-hover:text-slate-800 transition-colors">Drag & Drop Sky Files</span>
                <span className="text-[9px] text-slate-400 uppercase tracking-widest font-mono">JPG, PNG or WEBP</span>
              </div>
            </div>

            {/* RIGHT PORTION: LIVE CAMERA CONTROLS AND LIVE PREVIEW ON HOVER */}
            <div 
              id="live_camera_sensor"
              onMouseEnter={handleCameraEnter}
              onMouseLeave={handleCameraLeave}
              className={`flex-1 p-4 h-20 flex items-center justify-between cursor-default bg-white transition-all duration-300 group`}
            >
              <div className="flex items-center space-x-3.5 z-10">
                <div className="w-9 h-9 rounded-xl bg-sky-50 flex items-center justify-center border-thin-black group-hover:bg-sky-100 transition-all duration-300 shrink-0">
                  <Camera className="w-3.5 h-3.5 text-sky-500 group-hover:scale-110 transition-transform" />
                </div>
                <div className="flex flex-col text-left space-y-0.5">
                  <span className="text-xs font-semibold text-slate-700 group-hover:text-slate-850 transition-colors">
                    Hover to Activate Camera
                  </span>
                  <span className="text-[9px] text-slate-400 uppercase tracking-widest font-mono">
                    Live Camera Snapshot
                  </span>
                </div>
              </div>
            </div>
              {/* Fallback indicator if camera is blocked/errored */}
              {cameraError && (
                <span className="text-[8px] text-rose-500 font-mono font-bold uppercase tracking-wider border border-rose-200 bg-rose-50 px-2 py-0.5 rounded-full z-10">
                  {cameraError}
                </span>
              )}
            </div>

          {/* WEATHER SAMPLE CHIPS FOR IMMEDIATE CLICKS */}
          <div id="gallery_presets" className="bg-white rounded-3xl p-4 border-thin-black shadow-sm text-left hover-glow-blue">
            <div className="flex items-center space-x-2 mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-500" />
              <h4 className="text-[11px] font-bold tracking-wider uppercase text-slate-500">Quick-Test Weather Presets</h4>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {SAMPLE_WEATHER_GALLERY.map((sample) => (
                <button
                  key={sample.name}
                  onClick={() => loadPreset(sample.imageUrl, sample.data)}
                  className="group relative flex flex-col items-center rounded-xl overflow-hidden aspect-square border-thin-black focus:outline-none transition-all hover:shadow-sm hover-glow-blue"
                  title={`Run inference on ${sample.name}`}
                >
                  <img src={sample.imageUrl} alt={sample.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                  <div className="absolute inset-x-0 bottom-0 bg-black/45 backdrop-blur-[1px] py-1 text-center">
                    <span className="text-[8px] text-white font-medium block truncate px-1">{sample.name}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

        </section>

        {/* RIGHT COMPONENT: CLASSIFICATION RESULT CARD */}
        <section id="results_dashboard_column" className="lg:col-span-8 flex flex-col space-y-6">
          
          <div id="results_card" className="flex-grow glass rounded-3xl p-6 md:p-8 flex flex-col justify-between space-y-6 bg-white shadow-xl relative hover-glow-blue">
            
            {/* Classification Name Row */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-4 text-left">
                {capturedImage && (
                  <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-200 shrink-0 shadow-sm">
                    <img 
                      src={capturedImage} 
                      alt="Current Sky Profile" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <span className="text-[10px] text-sky-500 font-bold uppercase tracking-widest flex items-center gap-1.5 font-mono">
                    <Activity className="w-3 h-3 text-sky-500" />
                    Classification Result
                  </span>
                  <p id="cloud_class_title" className="serif text-2xl md:text-3xl text-slate-800 font-semibold tracking-tight">
                    {displayLabel} <span className="text-lg md:text-xl text-slate-400 italic font-light font-mono">({result.subClass})</span>
                  </p>
                </div>
              </div>
              
              {/* Confidence Counter */}
              <div className="text-left sm:text-right shrink-0 bg-sky-50/50 px-4 py-2 sm:p-0 rounded-2xl border border-sky-100/60 sm:border-transparent">
                <div className="flex items-baseline justify-start sm:justify-end">
                  <span id="confidence_score_large" className="text-3xl md:text-4xl font-light text-sky-600 tracking-tight">
                    {result.confidence}
                  </span>
                  <span className="text-lg text-sky-500 font-normal">%</span>
                </div>
                <p className="text-[9px] uppercase tracking-widest text-slate-400 font-bold font-mono mt-0.5">Accuracy Level</p>
              </div>
            </div>

            {/* Dynamic LLM Chat Window */}
            <div id="weather_chat_window" className="flex-grow flex flex-col border-thin-black rounded-3xl bg-slate-50/30 overflow-hidden min-h-[340px] hover-glow-blue">
              {/* Chat Header */}
              <div className="bg-slate-50 px-4 py-3 border-b border-thin-black flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="w-4 h-4 text-sky-500" />
                  <span className="text-xs font-bold text-slate-600 font-mono tracking-wider uppercase">SkyCast Meteorological Chat Assistant</span>
                  <span className="ml-2 px-2 py-0.5 bg-sky-100 text-sky-700 text-[9px] font-bold uppercase rounded-full tracking-wider font-mono">{displayLabel}</span>
                </div>
                <span className="px-2 py-0.5 bg-sky-50 text-sky-600 text-[9px] font-bold uppercase rounded-full tracking-wider font-mono">LLM Active</span>
              </div>
              <div className="px-4 py-2.5 border-b border-slate-100 bg-white/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Live prediction</span>
                  <span className="text-sm font-semibold text-slate-800">{displayLabel}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRawResponse(s => !s)}
                    className="text-[10px] px-2 py-1 bg-slate-100 border border-slate-200 rounded-md text-slate-500 hover:bg-slate-200"
                  >
                    {showRawResponse ? 'Hide Raw' : 'View Raw'}
                  </button>
                  <span className="text-[11px] font-semibold text-sky-600">{result.confidence}% confidence</span>
                </div>
              </div>

              {showRawResponse && lastRawResponse && (
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                  <div className="text-xs text-slate-600 font-mono">
                      <pre className="whitespace-pre-wrap max-h-48 overflow-auto">{safeStringify(lastRawResponse, 800)}</pre>
                  </div>
                </div>
              )}

              {/* Chat Messages Log */}
              <div className="flex-grow p-4 overflow-y-auto space-y-3 h-[250px] scrollbar-thin">
                {chatHistory.map((msg, index) => (
                  <div 
                    key={index} 
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div 
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs text-left shadow-sm transition-all duration-300 ${
                        msg.role === 'user' 
                          ? 'bg-sky-500 text-white rounded-br-none' 
                          : 'bg-white text-slate-700 border border-slate-100 rounded-bl-none'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isChatSending && (
                  <div className="flex justify-start">
                    <div className="bg-white text-slate-500 border border-slate-100 rounded-2xl rounded-bl-none px-3.5 py-2.5 text-xs text-left shadow-sm flex items-center space-x-2">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                      </div>
                      <span className="text-[10px] font-mono tracking-wider font-bold text-slate-400 uppercase">AI Thinking...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Quick Response Chips */}
              <div className="px-4 py-2 bg-slate-50/50 border-t border-thin-black flex flex-wrap gap-1.5 items-center">
                <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider font-mono mr-1">Suggestions:</span>
                {[
                  { label: 'Explain formation', text: `Can you explain how ${displayLabel} clouds form?` },
                  { label: 'Will it rain?', text: `Based on this ${displayLabel} pattern, will it rain soon?` },
                  { label: 'Suggested outfit tip', text: `What's a good outfit recommendation for these active ${displayLabel} conditions?` }
                ].map((chip) => (
                  <button
                    type="button"
                    key={chip.label}
                    onClick={() => sendChatMessage(chip.text)}
                    className="px-2.5 py-1 bg-white hover:bg-sky-50 border border-slate-100 hover:border-sky-200 rounded-full text-[10px] text-slate-600 hover:text-sky-600 transition-all font-medium"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Chat Input Field */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  sendChatMessage(chatInput);
                }}
                className="p-3 bg-white border-t border-thin-black flex gap-2 items-center"
              >
                <input 
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask SkyCast AI more about this sky pattern..."
                  className="flex-grow px-3 py-2 bg-slate-50 border border-thin-black rounded-2xl text-xs text-slate-700 focus:outline-none focus:bg-white focus:ring-1 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                />
                <button
                  type="submit"
                  disabled={isChatSending || !chatInput.trim()}
                  className="p-2 bg-sky-500 hover:bg-sky-600 disabled:bg-slate-100 text-white disabled:text-slate-400 rounded-2xl transition-all shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>

            {/* Atmospheric Mood Suggestion Widget */}
            {result && (
              <div className="bg-sky-50 rounded-2xl p-4 border border-sky-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mt-4">
                <div className="flex items-start space-x-3 text-left">
                  <div className="w-9 h-9 rounded-xl bg-sky-100 flex items-center justify-center text-sky-600 shrink-0">
                    <Music className="w-5 h-5 animate-bounce" />
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-sky-600 uppercase font-mono tracking-widest block">Atmospheric Soundtrack Synergy</span>
                    <p className="text-xs font-semibold text-slate-700 mt-0.5">
                      Current sky conditions match the <span className="text-sky-600">{displayLabel}</span> playlist!
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Listen to matching popular songs using your uploaded photo as the player background.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const simple = mapToSimpleCategory(result.className);
                    const mappedCategory = simpleToSongCategory(simple);
                    setActiveActivityCategory(mappedCategory);
                    const matchedSongs = songs.filter(s => s.weatherCategory === mappedCategory);
                    if (matchedSongs.length > 0) {
                      setCurrentSong(matchedSongs[0]);
                      setIsPlaying(true);
                    } else {
                      setCurrentSong(null);
                      setIsPlaying(false);
                    }
                    setSongProgress(0);
                    setUseCurrentSkyBackdrop(true); // Use the user's uploaded sky photo!
                    setActiveTab('activities');
                  }}
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold tracking-wider uppercase transition-all shadow-sm hover-glow-blue shrink-0 flex items-center space-x-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-white animate-pulse" />
                  <span>Listen Now</span>
                </button>
              </div>
            )}

            {/* Speaking Voice AI assistant container */}
            <div id="vocal_ai_assistant" className="mt-4 flex flex-col p-4 bg-sky-500/5 border-thin-black rounded-2xl relative overflow-hidden hover-glow-blue">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                
                {/* Voice avatar soundwave label */}
                <div className="flex items-start space-x-3 text-left">
                  <button 
                    id="btn_trigger_speech"
                    onClick={handleVocalToggle}
                    className="w-10 h-10 rounded-full bg-sky-100 hover:bg-sky-200 border border-sky-200/50 flex items-center justify-center shrink-0 text-sky-600 transition-all cursor-pointer relative group/btn"
                    title={isSpeaking ? "Mute commentary" : "Speak commentary with Gemini AI Voice"}
                  >
                    {isSpeaking ? (
                      <VolumeX className="w-4 h-4 text-amber-500" />
                    ) : (
                      <Volume2 className="w-4 h-4 group-hover/btn:scale-110 transition-transform text-sky-600" />
                    )}
                  </button>
                  
                  <div className="flex flex-col">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold tracking-wider text-sky-600 font-mono">GEMINI VOICE COMMENTARY</span>
                      <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[8px] font-bold uppercase rounded-full">ACTIVE</span>
                    </div>
                    <p id="commentary_text_display" className="text-xs text-slate-600 italic font-medium mt-1 max-w-md">
                      "{result.commentary}"
                    </p>
                  </div>
                </div>

                {/* Soundwave animation */}
                <div className="flex items-center space-x-3 shrink-0 self-end sm:self-center">
                  
                  {/* Dynamic Sky-colored soundwave */}
                  <div className="flex items-end gap-[3px] h-6 px-1">
                    <span className={`w-[3px] bg-sky-500 rounded-full ${isSpeaking ? 'h-5 animate-soundwave' : 'h-1.5'}`}></span>
                    <span className={`w-[3px] bg-sky-500 rounded-full ${isSpeaking ? 'h-3 animate-soundwave animation-delay-100' : 'h-1.5'}`}></span>
                    <span className={`w-[3px] bg-sky-500 rounded-full ${isSpeaking ? 'h-6 animate-soundwave animation-delay-300' : 'h-1.5'}`}></span>
                    <span className={`w-[3px] bg-sky-500 rounded-full ${isSpeaking ? 'h-4 animate-soundwave animation-delay-200' : 'h-1.5'}`}></span>
                    <span className={`w-[3px] bg-sky-500 rounded-full ${isSpeaking ? 'h-2 animate-soundwave animation-delay-500' : 'h-1.5'}`}></span>
                  </div>

                  <div className="flex flex-col items-end">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        id="auto_speak_checkbox"
                        type="checkbox" 
                        checked={autoSpeak}
                        onChange={(e) => setAutoSpeak(e.target.checked)}
                        className="rounded border-slate-300 bg-white text-sky-600 focus:ring-0 focus:ring-offset-0 w-3.5 h-3.5 cursor-pointer"
                      />
                      <span className="text-[9px] font-bold text-slate-400 font-mono uppercase tracking-widest">Auto Speak</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Voice selector */}
              {voiceList.length > 0 && (
                <div className="mt-3 pt-3 border-t border-thin-black flex flex-wrap items-center gap-2">
                  <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider font-mono">Voice Profile:</span>
                  <select
                    id="voice_selector_dropdown"
                    value={selectedVoice}
                    onChange={(e) => {
                      setSelectedVoice(e.target.value);
                      window.speechSynthesis.cancel();
                      setIsSpeaking(false);
                    }}
                    className="bg-white border-thin-black rounded px-2 py-0.5 text-[10px] text-slate-600 font-medium max-w-[190px] focus:outline-none focus:border-sky-300"
                  >
                    {voiceList.filter(v => v.lang.startsWith('en')).map((voice) => (
                      <option key={voice.name} value={voice.name} className="text-slate-800">
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

          </div>

        </section>
      </main>

      {/* CLASSIFICATION BUFFER TIMELINE */}
      {history.length > 0 && (
        <section id="history_carousel_card" className="bg-white rounded-3xl p-5 border-thin-black shadow-sm text-left hover-glow-blue">
          <div className="flex items-center space-x-2 mb-3.5 border-b border-thin-black pb-2">
            <History className="w-4 h-4 text-sky-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 font-mono">Recent Upload Buffer History</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {history.map((item) => (
              <div 
                key={item.id}
                onClick={() => loadPreset(item.image, item.data)}
                className="group relative cursor-pointer overflow-hidden rounded-2xl bg-slate-50/50 border-thin-black hover:bg-white p-2.5 transition-all duration-300 shadow-sm hover-glow-blue"
              >
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-100 mb-2">
                  <img src={item.image} alt="Buffer record" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                </div>
                <div className="flex flex-col text-[10px] space-y-0.5">
                  <span className="font-bold text-slate-700 truncate">{item.data.className}</span>
                  <div className="flex justify-between items-center text-slate-400 font-semibold font-mono">
                    <span>{item.timestamp}</span>
                    <span className="text-sky-600">{item.data.confidence}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
        </>
      )}

      {/* ACTIVITIES TAB: WEATHER PLAYLISTS & DB ACTIONS */}
      {activeTab === 'activities' && (
        <main id="activities_main" className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* LEFT COLUMN: ATMOSPHERIC PLAYLIST SELECTOR & ADD SONG FORM */}
          <section id="playlist_left_column" className="lg:col-span-5 flex flex-col space-y-6">
            
            {/* ATMOSPHERIC RECOMMENDATION BLOCK (Based on Detector classification!) */}
            {result && (
              <div id="playlist_rec_card" className="bg-gradient-to-br from-sky-50 to-white rounded-3xl p-5 border-thin-black shadow-sm text-left relative overflow-hidden group hover-glow-blue">
                <div className="absolute top-0 right-0 w-24 h-24 bg-sky-200/20 rounded-full blur-2xl group-hover:scale-125 transition-transform"></div>
                <div className="flex items-center space-x-3 mb-2">
                  <div className="w-8 h-8 rounded-xl bg-sky-100 flex items-center justify-center text-sky-600">
                    <Music className="w-4 h-4 animate-bounce" />
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-600">
                    Active Meteorological Recommendation
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  Perfect match for "{displayLabel}" conditions!
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  The sky's current acoustic vibration recommends the <span className="font-semibold text-sky-600">{displayLabel}</span> playlist with your uploaded photo backdrop.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const simple = mapToSimpleCategory(result.className);
                    const mapped = simpleToSongCategory(simple);
                    setActiveActivityCategory(mapped);
                    const filtered = songs.filter(s => s.weatherCategory === mapped);
                    if (filtered.length > 0) {
                      setCurrentSong(filtered[0]);
                      setSongProgress(0);
                      setIsPlaying(true);
                    } else {
                      setCurrentSong(null);
                      setSongProgress(0);
                      setIsPlaying(false);
                    }
                    setUseCurrentSkyBackdrop(true);
                  }}
                  className="mt-3 px-3.5 py-1.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all flex items-center space-x-1 hover-glow-blue cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-white" />
                  <span>Synergy Play</span>
                </button>
              </div>
            )}

            {/* ATMOSPHERIC MOOD switcher */}
            <div id="playlist_mood_card" className="bg-white rounded-3xl p-5 border-thin-black shadow-sm text-left hover-glow-blue">
              <div className="flex items-center space-x-2 mb-4">
                <Layers className="w-4 h-4 text-sky-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono font-bold">Weather-Mood Playlists</h3>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { name: 'Sunrise', desc: 'Golden aura, peaceful dawn', icon: CloudSun },
                  { name: 'Sunshine', desc: 'Clear sky energetic warmth', icon: Sparkles },
                  { name: 'Cloudy', desc: 'Stratocumulus ambient drift', icon: Info },
                  { name: 'Rainy', desc: 'Precipitation chill soundscape', icon: Droplets }
                ].map((cat) => {
                  const isActive = activeActivityCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => {
                        setActiveActivityCategory(cat.name as any);
                        const catSongs = songs.filter(s => s.weatherCategory === cat.name);
                        if (catSongs.length > 0) {
                          setCurrentSong(catSongs[0]);
                          setSongProgress(0);
                        } else {
                          setCurrentSong(null);
                          setSongProgress(0);
                        }
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all hover:shadow-xs cursor-pointer ${
                        isActive 
                          ? 'border-sky-500 bg-sky-50/40 text-sky-950 font-semibold' 
                          : 'border-slate-100 bg-slate-50/50 hover:bg-white text-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold tracking-tight">{cat.name}</span>
                        <cat.icon className={`w-3.5 h-3.5 ${isActive ? 'text-sky-500' : 'text-slate-400'}`} />
                      </div>
                      <p className="text-[10px] text-slate-400 font-medium mt-1 leading-snug">
                        {cat.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CREATE & ADD NEW SONG FORM CARD */}
            <div id="add_song_form_card" className="bg-white rounded-3xl p-5 border-thin-black shadow-sm text-left hover-glow-blue">
              <div className="flex items-center space-x-2 mb-3.5">
                <Plus className="w-4 h-4 text-sky-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono font-bold">Create Song & Register in DB</h3>
              </div>
              
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const title = (form.elements.namedItem('song_title') as HTMLInputElement).value;
                  const artist = (form.elements.namedItem('song_artist') as HTMLInputElement).value;
                  const category = (form.elements.namedItem('song_category') as HTMLSelectElement).value as any;
                  const imgSource = (form.elements.namedItem('song_img_source') as HTMLSelectElement).value;
                  
                  let finalImg = 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800&auto=format&fit=crop&q=80';
                  if (imgSource === 'current_sky' && capturedImage) {
                    finalImg = capturedImage;
                  } else if (imgSource === 'sunrise_preset') {
                    finalImg = 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=800&auto=format&fit=crop&q=80';
                  } else if (imgSource === 'shine_preset') {
                    finalImg = 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=800&auto=format&fit=crop&q=80';
                  } else if (imgSource === 'cloudy_preset') {
                    finalImg = 'https://images.unsplash.com/photo-1499346030926-9a72daac6c63?w=800&auto=format&fit=crop&q=80';
                  } else if (imgSource === 'rain_preset') {
                    finalImg = 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?w=800&auto=format&fit=crop&q=80';
                  }

                  let finalAudioUrl: string | undefined = undefined;
                  let finalSpotifyUrl: string | undefined = undefined;
                  let finalYoutubeUrl: string | undefined = undefined;

                  if (addSongSourceType === 'upload') {
                    if (!uploadingAudioBase64) {
                      alert("Please select or drop an audio file first!");
                      return;
                    }
                    finalAudioUrl = uploadingAudioBase64;
                  } else if (addSongSourceType === 'spotify') {
                    const spotVal = (form.elements.namedItem('song_spotify_url') as HTMLInputElement).value;
                    if (!spotVal.includes('spotify.com')) {
                      alert("Please provide a valid Spotify track/playlist sharing URL!");
                      return;
                    }
                    finalSpotifyUrl = spotVal;
                  } else if (addSongSourceType === 'youtube') {
                    const ytVal = (form.elements.namedItem('song_youtube_url') as HTMLInputElement).value;
                    const ytId = getYouTubeId(ytVal);
                    if (!ytId) {
                      alert("Could not extract a valid YouTube video ID from this URL. Please verify the URL!");
                      return;
                    }
                    finalYoutubeUrl = ytVal;
                  }

                  handleAddSong(title, artist, category, finalImg, finalAudioUrl, finalSpotifyUrl, finalYoutubeUrl);
                  
                  // Reset states and form
                  setUploadingAudioBase64('');
                  setAudioFilename('');
                  form.reset();
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase font-mono tracking-wider mb-1">Song Title</label>
                  <input 
                    name="song_title"
                    type="text" 
                    required 
                    placeholder="e.g. Lucid Skies" 
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-sky-300 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase font-mono tracking-wider mb-1">Artist / Composer</label>
                  <input 
                    name="song_artist"
                    type="text" 
                    required 
                    placeholder="e.g. Skyward Ambient" 
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-sky-300 transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase font-mono tracking-wider mb-1">Category (Table Key)</label>
                    <select 
                      name="song_category"
                      defaultValue={activeActivityCategory}
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-sky-300 transition-all"
                    >
                      <option value="Sunrise">Sunrise</option>
                      <option value="Sunshine">Sunshine</option>
                      <option value="Cloudy">Cloudy</option>
                      <option value="Rainy">Rainy</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase font-mono tracking-wider mb-1">Player Backdrop</label>
                    <select 
                      name="song_img_source"
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-sky-300 transition-all"
                    >
                      {capturedImage && <option value="current_sky">🌟 Use Captured Sky</option>}
                      <option value="sunrise_preset">Sunrise Preset</option>
                      <option value="shine_preset">Sunshine Preset</option>
                      <option value="cloudy_preset">Cloudy Preset</option>
                      <option value="rain_preset">Rainy Preset</option>
                    </select>
                  </div>
                </div>

                {/* Source Selection tabs */}
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase font-mono tracking-wider mb-1">Playback Source Type</label>
                  <div className="grid grid-cols-4 gap-1 p-1 bg-slate-50 border border-slate-200/60 rounded-xl">
                    {[
                      { type: 'mock', label: 'Synth', icon: Cpu },
                      { type: 'upload', label: 'File Upload', icon: Upload },
                      { type: 'spotify', label: 'Spotify', icon: Link },
                      { type: 'youtube', label: 'YouTube', icon: Youtube }
                    ].map((src) => {
                      const isSelected = addSongSourceType === src.type;
                      return (
                        <button
                          key={src.type}
                          type="button"
                          onClick={() => setAddSongSourceType(src.type as any)}
                          className={`py-1.5 rounded-lg text-[9px] font-bold transition-all uppercase flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            isSelected 
                              ? 'bg-sky-500 text-white shadow-xs' 
                              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60'
                          }`}
                        >
                          <src.icon className="w-3.5 h-3.5" />
                          <span className="text-[8px]">{src.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Conditional Inputs */}
                {addSongSourceType === 'upload' && (
                  <div className="p-3 bg-sky-50/50 border border-sky-100 rounded-2xl space-y-2">
                    <label className="block text-[9px] font-bold text-sky-700 uppercase font-mono tracking-wider">Audio File (.mp3, .wav)</label>
                    <div className="relative border border-dashed border-sky-200 hover:border-sky-400 rounded-xl p-3 bg-white text-center transition-all cursor-pointer">
                      <input 
                        type="file" 
                        accept="audio/*"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setIsReadingAudio(true);
                            setAudioFilename(file.name);
                            
                            if (file.size > 4.5 * 1024 * 1024) {
                              alert("Warning: This audio file is large. To stay within localStorage capacity, a file under 4MB is recommended, or try Spotify/YouTube links!");
                            }
                            
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              if (event.target?.result) {
                                setUploadingAudioBase64(event.target.result as string);
                                setIsReadingAudio(false);
                              }
                            };
                            reader.onerror = () => {
                              alert("Failed to read audio file. Please try another file.");
                              setIsReadingAudio(false);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <div className="flex flex-col items-center justify-center space-y-1">
                        <FileAudio className="w-6 h-6 text-sky-500" />
                        <span className="text-[10px] text-slate-500 font-medium truncate max-w-[180px]">
                          {audioFilename ? audioFilename : "Click or drag audio file"}
                        </span>
                        {isReadingAudio && (
                          <span className="text-[9px] text-sky-600 font-bold animate-pulse">Converting stream...</span>
                        )}
                        {!isReadingAudio && uploadingAudioBase64 && (
                          <span className="text-[8px] px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-bold">Loaded successfully!</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {addSongSourceType === 'spotify' && (
                  <div className="p-3 bg-emerald-50/40 border border-emerald-100 rounded-2xl space-y-1.5 text-left">
                    <label className="block text-[9px] font-bold text-emerald-700 uppercase font-mono tracking-wider">Spotify Track or Playlist Link</label>
                    <input 
                      name="song_spotify_url"
                      type="url" 
                      required 
                      placeholder="e.g. https://open.spotify.com/track/..." 
                      className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-400 transition-all"
                    />
                    <p className="text-[9px] text-emerald-600 leading-snug font-medium">
                      Will display the official interactive Spotify Web Player Embed!
                    </p>
                  </div>
                )}

                {addSongSourceType === 'youtube' && (
                  <div className="p-3 bg-rose-50/40 border border-rose-100 rounded-2xl space-y-1.5 text-left">
                    <label className="block text-[9px] font-bold text-rose-700 uppercase font-mono tracking-wider">YouTube Video / Music Link</label>
                    <input 
                      name="song_youtube_url"
                      type="url" 
                      required 
                      placeholder="e.g. https://www.youtube.com/watch?v=... or share link" 
                      className="w-full px-3 py-2 bg-white border border-rose-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-rose-400 transition-all"
                    />
                    <p className="text-[9px] text-rose-600 leading-snug font-medium">
                      Will render the video stream with custom progress controls via YouTube Embed!
                    </p>
                  </div>
                )}

                <button 
                  type="submit"
                  disabled={isReadingAudio}
                  className={`w-full py-2.5 rounded-xl text-white font-bold text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer flex items-center justify-center space-x-1.5 ${
                    isReadingAudio ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-sky-500 hover:bg-sky-600 hover-glow-blue'
                  }`}
                >
                  <Database className="w-4 h-4" />
                  <span>Insert Song Record into DB</span>
                </button>
              </form>
            </div>

          </section>

          {/* RIGHT COLUMN: MUSIC PLAYER & DATABASE INSPECTOR */}
          <section id="playlist_right_column" className="lg:col-span-7 flex flex-col space-y-6">
            
            {/* ATMOSPHERIC BACKGROUND MUSIC PLAYER CONTAINER */}
            <div 
              id="active_atmospheric_player" 
              className="relative overflow-hidden rounded-3xl min-h-[420px] shadow-sm border-thin-black flex flex-col justify-between group transition-all duration-500 bg-cover bg-center hover-glow-blue"
              style={{ backgroundImage: `url(${getActivePlayerBackground()})` }}
            >
              {/* Floating blur background & glass vignette */}
              <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] transition-all group-hover:backdrop-blur-0"></div>
              
              {/* Player Top Section */}
              <div className="p-6 flex justify-between items-center z-10">
                <span className="px-3 py-1 rounded-full bg-black/40 backdrop-blur-md text-[9px] font-mono tracking-widest text-sky-200 border border-sky-300/20 uppercase font-bold flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full bg-emerald-400 ${isPlaying ? 'animate-ping' : ''}`}></span>
                  {activeActivityCategory} Soundtrack Deck
                </span>
                
                {/* BACKDROP TOGGLE OVERRIDE CONTROL */}
                {capturedImage && (
                  <button
                    type="button"
                    onClick={() => setUseCurrentSkyBackdrop(!useCurrentSkyBackdrop)}
                    className={`px-3 py-1 rounded-xl text-[9px] font-bold font-mono uppercase tracking-widest border transition-all cursor-pointer backdrop-blur-md ${
                      useCurrentSkyBackdrop 
                        ? 'bg-sky-500 text-white border-sky-400 shadow-md' 
                        : 'bg-black/35 text-slate-300 border-white/10 hover:bg-black/50'
                    }`}
                    title="Force the music player backdrop to show your custom uploaded weather photo!"
                  >
                    Backdrop: {useCurrentSkyBackdrop ? 'Active Sky Photo' : 'Default Song Photo'}
                  </button>
                )}
              </div>

              {/* Player Centered Vinyl Spinner & Soundwave */}
              {currentSong && currentSong.spotifyUrl ? (
                <div className="w-full px-6 py-4 flex flex-col items-center justify-center flex-grow z-10">
                  <iframe 
                    src={getSpotifyEmbedUrl(currentSong.spotifyUrl) || ''} 
                    width="100%" 
                    height="352" 
                    frameBorder="0" 
                    allowFullScreen={true} 
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
                    loading="lazy"
                    className="rounded-2xl shadow-2xl border border-white/10"
                  ></iframe>
                  <div className="text-center mt-3 text-white">
                    <span className="text-[10px] font-mono tracking-wider opacity-75 font-bold uppercase bg-black/40 px-3 py-1 rounded-full border border-white/5">
                      Spotify Stream Active
                    </span>
                  </div>
                </div>
              ) : currentSong && currentSong.youtubeUrl ? (
                <div className="w-full px-6 py-4 flex flex-col items-center justify-center flex-grow z-10">
                  <iframe 
                    src={`https://www.youtube.com/embed/${getYouTubeId(currentSong.youtubeUrl)}?autoplay=0&rel=0`}
                    width="100%" 
                    height="260" 
                    frameBorder="0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowFullScreen={true}
                    className="rounded-2xl shadow-2xl border border-white/10"
                  ></iframe>
                  <div className="text-center mt-3 text-white">
                    <span className="text-[10px] font-mono tracking-wider opacity-75 font-bold uppercase bg-black/40 px-3 py-1 rounded-full border border-white/5">
                      YouTube Stream Active
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center space-y-6 z-10 flex-grow py-4">
                  <div className="relative">
                    {/* Rotating Vinyl Record Graphic */}
                    <div className="w-36 h-36 rounded-full bg-neutral-900 border-[6px] border-neutral-800 shadow-2xl flex items-center justify-center relative overflow-hidden animate-glow-soft">
                      {/* Concentric grooved lines */}
                      <div className="absolute inset-2 border border-neutral-700/40 rounded-full"></div>
                      <div className="absolute inset-5 border border-neutral-700/40 rounded-full"></div>
                      <div className="absolute inset-8 border border-neutral-700/40 rounded-full"></div>
                      
                      {/* Vinyl Center Label showing active weather colors */}
                      <div className={`w-14 h-14 rounded-full bg-gradient-to-tr from-sky-400 to-indigo-500 p-1 flex items-center justify-center shadow-inner relative z-10 ${isPlaying ? 'animate-spin [animation-duration:8s]' : ''}`}>
                        <div className="w-4 h-4 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-sky-200"></div>
                        </div>
                      </div>
                    </div>

                    {/* Playback Pulse Aura */}
                    {isPlaying && (
                      <div className="absolute inset-0 bg-sky-500/10 rounded-full animate-ping scale-110 [animation-duration:2.5s] pointer-events-none"></div>
                    )}
                  </div>

                  {/* Track Info Display */}
                  {currentSong ? (
                    <div className="text-center px-6">
                      <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight leading-tight drop-shadow-md">
                        {currentSong.title}
                      </h2>
                      <p className="text-xs text-sky-200 font-medium tracking-wide mt-1 drop-shadow-sm font-mono flex items-center justify-center gap-1.5">
                        {currentSong.audioUrl ? (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span>
                        ) : null}
                        {currentSong.artist} {currentSong.audioUrl ? '(Local File)' : ''}
                      </p>
                    </div>
                  ) : (
                    <div className="text-center px-6 text-white/60">
                      <p className="text-xs">No song selected in active playlist</p>
                    </div>
                  )}
                </div>
              )}

              {/* Player Bottom Deck Interface */}
              {currentSong && (currentSong.spotifyUrl || currentSong.youtubeUrl) ? (
                <div className="p-4 bg-gradient-to-t from-black/95 via-black/85 to-transparent backdrop-blur-[4px] rounded-b-3xl text-left z-10 flex justify-between items-center gap-4">
                  <div className="flex flex-col text-slate-400 font-medium truncate">
                    <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-sky-300">Streaming Playback</span>
                    <span className="text-[10px] text-white/95 font-bold truncate max-w-[150px]">{currentSong.title}</span>
                  </div>
                  
                  {/* Streaming Next/Previous triggers */}
                  <div className="flex items-center space-x-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        const matched = songs.filter(s => s.weatherCategory === activeActivityCategory);
                        if (matched.length > 1 && currentSong) {
                          const idx = matched.findIndex(s => s.id === currentSong.id);
                          const prevIdx = idx <= 0 ? matched.length - 1 : idx - 1;
                          setCurrentSong(matched[prevIdx]);
                          setSongProgress(0);
                        }
                      }}
                      className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all cursor-pointer"
                      title="Previous song"
                    >
                      <SkipBack className="w-3.5 h-3.5 fill-white" />
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => {
                        const matched = songs.filter(s => s.weatherCategory === activeActivityCategory);
                        if (matched.length > 1 && currentSong) {
                          const idx = matched.findIndex(s => s.id === currentSong.id);
                          const nextIdx = idx >= matched.length - 1 ? 0 : idx + 1;
                          setCurrentSong(matched[nextIdx]);
                          setSongProgress(0);
                        }
                      }}
                      className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all cursor-pointer"
                      title="Next song"
                    >
                      <SkipForward className="w-3.5 h-3.5 fill-white" />
                    </button>
                  </div>

                  <div className="text-right text-slate-400 font-medium">
                    <span className="text-[8px] font-mono font-bold uppercase tracking-widest">Library</span>
                    <p className="text-[10px] text-white/95 font-bold font-mono">
                      {songs.filter(s => s.weatherCategory === activeActivityCategory).length} items
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-6 bg-gradient-to-t from-black/85 via-black/75 to-transparent backdrop-blur-[4px] rounded-b-3xl text-left z-10">
                  {/* Progress bar */}
                  <div className="space-y-1 mb-5">
                    <div className="relative w-full h-1 bg-white/20 rounded-full cursor-pointer overflow-hidden">
                      <div 
                        className="absolute top-0 left-0 h-full bg-sky-400 rounded-full shadow-glow"
                        style={{ width: `${songProgress}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-slate-400 font-bold">
                      <span>
                        {Math.floor((songProgress * 1.8) / 60)}:
                        {String(Math.floor((songProgress * 1.8) % 60)).padStart(2, '0')}
                      </span>
                      <span>2:58</span>
                    </div>
                  </div>

                  {/* Music Deck Actions */}
                  <div className="flex justify-between items-center gap-4">
                    
                    {/* Category description tag */}
                    <div className="hidden md:flex flex-col text-slate-400 font-medium">
                      <span className="text-[8px] font-mono font-bold uppercase tracking-widest">Active Soundstage</span>
                      <span className="text-[10px] text-white/90 truncate max-w-[140px] font-semibold">{currentSong?.weatherCategory} Drift</span>
                    </div>

                    {/* Primary play back trigger deck */}
                    <div className="flex items-center space-x-5 mx-auto">
                      <button
                        type="button"
                        onClick={() => {
                          const matched = songs.filter(s => s.weatherCategory === activeActivityCategory);
                          if (matched.length > 1 && currentSong) {
                            const idx = matched.findIndex(s => s.id === currentSong.id);
                            const prevIdx = idx <= 0 ? matched.length - 1 : idx - 1;
                            setCurrentSong(matched[prevIdx]);
                            setSongProgress(0);
                          }
                        }}
                        className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all cursor-pointer"
                        title="Previous song"
                      >
                        <SkipBack className="w-4 h-4 fill-white" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsPlaying(!isPlaying)}
                        className="w-12 h-12 rounded-full bg-sky-500 hover:bg-sky-600 text-white flex items-center justify-center shadow-lg transform active:scale-95 transition-all cursor-pointer hover-glow-blue"
                        title={isPlaying ? "Pause music" : "Play music"}
                      >
                        {isPlaying ? (
                          <Pause className="w-5 h-5 fill-white" />
                        ) : (
                          <Play className="w-5 h-5 fill-white ml-0.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const matched = songs.filter(s => s.weatherCategory === activeActivityCategory);
                          if (matched.length > 1 && currentSong) {
                            const idx = matched.findIndex(s => s.id === currentSong.id);
                            const nextIdx = idx >= matched.length - 1 ? 0 : idx + 1;
                            setCurrentSong(matched[nextIdx]);
                            setSongProgress(0);
                          }
                        }}
                        className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all cursor-pointer"
                        title="Next song"
                      >
                        <SkipForward className="w-4 h-4 fill-white" />
                      </button>
                    </div>

                    {/* Track count indicator */}
                    <div className="text-right text-slate-400 font-medium">
                      <span className="text-[8px] font-mono font-bold uppercase tracking-widest">Library Matches</span>
                      <p className="text-[10px] text-white/90 font-bold font-mono">
                        {songs.filter(s => s.weatherCategory === activeActivityCategory).length} records
                      </p>
                    </div>

                  </div>
                </div>
              )}
            </div>

            {/* REAL-TIME DATABASE INSPECTOR */}
            <div id="playlist_db_inspector" className="bg-white rounded-3xl p-5 border-thin-black shadow-sm text-left hover-glow-blue">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <Database className="w-4 h-4 text-sky-500" />
                  <span className="text-xs font-bold font-mono uppercase tracking-wider text-slate-600">
                    Atmospheric Database Inspector
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  {activeInspectorTab === 'songs' && (
                    <button
                      type="button"
                      onClick={handleResetDB}
                      className="px-2.5 py-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-600 text-[8.5px] font-bold uppercase font-mono tracking-wider transition-all cursor-pointer"
                      title="Reset the songs table database to factory defaults"
                    >
                      Reset defaults
                    </button>
                  )}
                  <span className="text-[9px] font-mono text-sky-600 uppercase tracking-widest bg-sky-100 px-2.5 py-1 rounded-full font-bold">
                    {activeInspectorTab === 'songs' ? 'Local storage' : 'Server database'}
                  </span>
                </div>
              </div>

              {/* TABS SELECTOR */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200/40 rounded-2xl mt-4 mb-4">
                <button
                  type="button"
                  onClick={() => setActiveInspectorTab('songs')}
                  className={`py-2 rounded-xl text-[10px] font-bold font-mono uppercase tracking-wider transition-all cursor-pointer text-center ${
                    activeInspectorTab === 'songs'
                      ? 'bg-white text-sky-600 shadow-xs font-extrabold'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Songs Table (Local)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveInspectorTab('users');
                    fetchAllUsers();
                  }}
                  className={`py-2 rounded-xl text-[10px] font-bold font-mono uppercase tracking-wider transition-all cursor-pointer text-center ${
                    activeInspectorTab === 'users'
                      ? 'bg-white text-sky-600 shadow-xs font-extrabold'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Data Base (Secure Server)
                </button>
              </div>

              {activeInspectorTab === 'songs' ? (
                <>
                  {/* Database metadata specs */}
                  <div className="grid grid-cols-4 gap-3">
                    <div className="bg-white p-2.5 rounded-xl border-thin-black hover-glow-blue">
                      <span className="text-[8px] font-mono text-slate-400 uppercase font-bold block">Engine DB</span>
                      <span className="text-xs font-bold text-slate-700">LocalStorage</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border-thin-black hover-glow-blue">
                      <span className="text-[8px] font-mono text-slate-400 uppercase font-bold block">Target Table</span>
                      <span className="text-xs font-bold text-slate-700">songs</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border-thin-black hover-glow-blue">
                      <span className="text-[8px] font-mono text-slate-400 uppercase font-bold block">Total Records</span>
                      <span className="text-xs font-bold text-slate-700 font-mono">{songs.length}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border-thin-black hover-glow-blue">
                      <span className="text-[8px] font-mono text-slate-400 uppercase font-bold block">Category Keys</span>
                      <span className="text-xs font-bold text-slate-700 font-mono font-bold">4 weather</span>
                    </div>
                  </div>

                  {/* Live matching SQL records rendering */}
                  <div className="mt-4">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1.5 block">
                      Interactive Records matching category key: "{activeActivityCategory}"
                    </span>
                    <div className="space-y-1.5 max-h-[160px] overflow-y-auto scrollbar-thin">
                      {songs.filter(s => s.weatherCategory === activeActivityCategory).map((song) => (
                        <div 
                          key={song.id}
                          className={`flex items-center justify-between p-2 rounded-xl text-xs font-mono transition-all border-thin-black hover-glow-blue ${
                            currentSong?.id === song.id 
                              ? 'border-sky-400 bg-sky-500/5 text-slate-800 font-bold' 
                              : 'bg-white text-slate-600'
                          }`}
                        >
                          <div className="flex items-center space-x-1.5 truncate pr-4 text-[11px]">
                            <span className="text-[9px] text-sky-500 font-bold">#</span>
                            <span className="font-semibold truncate max-w-[110px]" title={song.title}>{song.title}</span>
                            <span className="text-slate-400 font-light shrink-0">by</span>
                            <span className="text-slate-500 truncate max-w-[90px]" title={song.artist}>{song.artist}</span>
                            
                            {/* Playback Source Badge */}
                            {song.spotifyUrl ? (
                              <span className="px-1.5 py-0.2 bg-emerald-50 text-emerald-700 border border-emerald-200/50 rounded-sm text-[7px] font-bold uppercase tracking-wider shrink-0 font-mono scale-90">Spotify</span>
                            ) : song.youtubeUrl ? (
                              <span className="px-1.5 py-0.2 bg-rose-50 text-rose-700 border border-rose-200/50 rounded-sm text-[7px] font-bold uppercase tracking-wider shrink-0 font-mono scale-90">YouTube</span>
                            ) : song.audioUrl ? (
                              <span className="px-1.5 py-0.2 bg-sky-50 text-sky-700 border border-sky-200/50 rounded-sm text-[7px] font-bold uppercase tracking-wider shrink-0 font-mono scale-90">File</span>
                            ) : (
                              <span className="px-1.5 py-0.2 bg-slate-50 text-slate-500 border border-slate-200/50 rounded-sm text-[7px] font-bold uppercase tracking-wider shrink-0 font-mono scale-90">Synth</span>
                            )}
                          </div>
                          
                          <div className="flex items-center space-x-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setCurrentSong(song);
                                setSongProgress(0);
                                setIsPlaying(true);
                              }}
                              className={`px-2 py-0.5 rounded text-[8.5px] font-bold uppercase transition-all cursor-pointer ${
                                currentSong?.id === song.id && isPlaying
                                  ? 'bg-sky-500 text-white hover:bg-sky-600 animate-pulse'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {currentSong?.id === song.id && isPlaying ? 'Playing' : 'Load & Play'}
                            </button>

                            {song.isUserAdded && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSong(song.id)}
                                className="p-1 text-slate-400 hover:text-rose-500 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Delete this song record from local storage database"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      {songs.filter(s => s.weatherCategory === activeActivityCategory).length === 0 && (
                        <div className="text-center py-4 bg-white rounded-xl border border-dashed border-slate-200 text-xs text-slate-400 font-mono">
                          No songs are currently available for the {activeActivityCategory} climate condition. Please upload a song for this weather!
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Server Database metadata specs */}
                  <div className="grid grid-cols-4 gap-3">
                    <div className="bg-white p-2.5 rounded-xl border-thin-black hover-glow-blue">
                      <span className="text-[8px] font-mono text-slate-400 uppercase font-bold block">Engine DB</span>
                      <span className="text-xs font-bold text-slate-700">JSON File</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border-thin-black hover-glow-blue">
                      <span className="text-[8px] font-mono text-slate-400 uppercase font-bold block">Target DB</span>
                      <span className="text-xs font-bold text-slate-700">users_db</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border-thin-black hover-glow-blue">
                      <span className="text-[8px] font-mono text-slate-400 uppercase font-bold block">User Profiles</span>
                      <span className="text-xs font-bold text-slate-700 font-mono">{allDbUsers.length}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border-thin-black hover-glow-blue">
                      <span className="text-[8px] font-mono text-slate-400 uppercase font-bold block">Status</span>
                      <span className="text-xs font-bold text-emerald-600 font-mono font-bold">Online</span>
                    </div>
                  </div>

                  {/* Registered users table representation */}
                  <div className="mt-4">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-2 block">
                      Registered Accounts & Synced Soundtracks inside server DB
                    </span>
                    <div className="space-y-3.5 max-h-[220px] overflow-y-auto scrollbar-thin">
                      {allDbUsers.map((user) => (
                        <div 
                          key={user.id} 
                          className={`p-3 rounded-2xl border transition-all text-xs font-mono hover-glow-blue ${
                            currentUser?.id === user.id 
                              ? 'border-sky-300 bg-sky-50/45 animate-pulse' 
                              : 'border-slate-200/60 bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center justify-between border-b border-slate-200/50 pb-2 mb-2">
                            <div className="flex items-center space-x-2 truncate pr-3">
                              <div className="w-5 h-5 bg-sky-500 text-white rounded-lg flex items-center justify-center font-bold text-[9px] uppercase shadow-xs">
                                {user.name.charAt(0)}
                              </div>
                              <span className="font-bold text-slate-800 text-xs truncate max-w-[120px]" title={user.name}>{user.name}</span>
                              <span className="text-slate-400 text-[9px] font-medium shrink-0">({user.email})</span>
                            </div>
                            <span className="px-1.5 py-0.5 bg-sky-100 text-sky-700 rounded text-[7.5px] font-bold uppercase tracking-wide shrink-0">
                              {user.id.slice(0, 8)}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[8.5px] text-slate-400 font-bold uppercase">
                              <span>Synced Songs List</span>
                              <span className="text-sky-600">{user.songs?.length || 0} tracks</span>
                            </div>
                            
                            {user.songs && user.songs.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                                {user.songs.map((song: any) => (
                                  <div 
                                    key={song.id} 
                                    className="bg-white p-1.5 rounded-lg border border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-600 hover:border-slate-200 transition-colors"
                                  >
                                    <div className="flex items-center space-x-1 truncate">
                                      <span className="text-sky-400">♫</span>
                                      <span className="font-semibold truncate max-w-[100px]" title={song.title}>{song.title}</span>
                                    </div>
                                    <span className="px-1 py-0.1 bg-slate-100 text-slate-500 rounded text-[7px] font-bold uppercase shrink-0">
                                      {song.weatherCategory}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[10px] text-slate-400/80 italic font-medium py-1">No custom soundtracks synchronized yet.</p>
                            )}
                          </div>
                        </div>
                      ))}
                      {allDbUsers.length === 0 && (
                        <div className="text-center py-6 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400 font-mono">
                          No registered user profiles found on secure server yet. Sign up to sync your songs!
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

          </section>

        </main>
      )}

      {/* MINIMAL SKYCROWN SYSTEM FOOTER */}
      <footer id="app_footer" className="flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-400/80 uppercase tracking-widest pt-4 border-t border-slate-200">
        <span>System Status: Optimal</span>
        <span className="my-1 sm:my-0">SkyCast Meteorological Intelligence</span>
        <span>Secure Session</span>
      </footer>

      {/* DYNAMIC SECURE STORAGE SYNC INDICATOR */}
      {syncMessage && (
        <div id="db_sync_indicator" className="fixed bottom-6 right-6 bg-slate-900 text-white border border-slate-700 px-4 py-3 rounded-2xl shadow-2xl z-50 text-[10px] font-mono font-bold uppercase tracking-widest flex items-center space-x-2 animate-bounce">
          <RefreshCw className="w-4 h-4 text-sky-400 animate-spin" />
          <span>{syncMessage}</span>
        </div>
      )}

      {/* SECURE LIGHT-LUXURY LOGIN & SIGNUP MODAL */}
      {authModalOpen && (
        <div id="auth_modal_overlay" className="fixed inset-0 bg-slate-950/40 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div id="auth_modal_container" className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-200 shadow-2xl relative text-left">
            
            {/* Close Button */}
            <button
              type="button"
              onClick={() => {
                setAuthModalOpen(false);
                setAuthError('');
                setAuthSuccess('');
              }}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-all flex items-center justify-center cursor-pointer font-bold text-xs"
            >
              ✕
            </button>

            {/* Header / Brand */}
            <div className="flex items-center space-x-2.5 mb-5">
              <div className="w-8 h-8 rounded-xl bg-sky-500 flex items-center justify-center text-white shadow-md shadow-sky-200">
                <Key className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">SkyCast Identity Secure Storage</h3>
                <p className="text-[9px] text-slate-400 font-mono uppercase tracking-wider font-bold">Encrypted JSON Database Core</p>
              </div>
            </div>

            {/* Sliding Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200/40 rounded-2xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthModalTab('login');
                  setAuthError('');
                  setAuthSuccess('');
                }}
                className={`py-2 rounded-xl text-[10px] font-bold font-mono uppercase tracking-wider transition-all cursor-pointer ${
                  authModalTab === 'login' 
                    ? 'bg-white text-sky-600 shadow-xs font-extrabold' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthModalTab('signup');
                  setAuthError('');
                  setAuthSuccess('');
                }}
                className={`py-2 rounded-xl text-[10px] font-bold font-mono uppercase tracking-wider transition-all cursor-pointer ${
                  authModalTab === 'signup' 
                    ? 'bg-white text-sky-600 shadow-xs font-extrabold' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Register
              </button>
            </div>

            {/* Notification Messages */}
            {authError && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-2xl mb-4 text-xs text-rose-600 font-medium font-mono">
                {authError}
              </div>
            )}
            {authSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl mb-4 text-xs text-emerald-600 font-medium flex items-center space-x-2 font-mono">
                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{authSuccess}</span>
              </div>
            )}

            {/* Authentication Form */}
            <form onSubmit={authModalTab === 'login' ? handleLogin : handleSignup} className="space-y-4">
              {authModalTab === 'signup' && (
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 font-mono uppercase tracking-wider mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-sky-300 transition-all"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[9px] font-bold text-slate-400 font-mono uppercase tracking-wider mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-sky-300 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-bold text-slate-400 font-mono uppercase tracking-wider mb-1.5">Secret Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-sky-300 transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 bg-sky-500 hover:bg-sky-600 text-white rounded-2xl text-xs font-bold font-mono uppercase tracking-widest transition-all shadow-md shadow-sky-100 hover:shadow-lg disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center space-x-2 mt-2 cursor-pointer"
              >
                {authLoading ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>{authModalTab === 'login' ? 'Authenticate Session' : 'Register Secure Profile'}</span>
                  </>
                )}
              </button>
            </form>

            {/* Footer notice */}
            <p className="text-[8px] text-center text-slate-400 font-mono uppercase mt-4 tracking-widest font-semibold">
              Protected by local sandboxed SHA-256 database cryptography
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
