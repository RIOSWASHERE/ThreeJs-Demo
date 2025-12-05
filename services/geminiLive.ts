import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  FunctionDeclaration,
  Type,
  Tool,
  Blob
} from '@google/genai';
import { SYSTEM_INSTRUCTION } from '../constants';

const updateHandStateTool: FunctionDeclaration = {
  name: 'updateHandState',
  description: 'Updates the visual tension state based on hand analysis.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      tension: {
        type: Type.NUMBER,
        description: 'A value between 0.0 (relaxed/open) and 1.0 (tense/closed/fist).',
      },
    },
    required: ['tension'],
  },
};

const tools: Tool[] = [{ functionDeclarations: [updateHandStateTool] }];

export class GeminiLiveService {
  private ai: GoogleGenAI;
  private sessionPromise: Promise<any> | null = null;
  private onTensionUpdate: (tension: number) => void;
  private onStatusChange: (connected: boolean) => void;
  
  // Audio Context references for cleanup
  private audioContext: AudioContext | null = null;
  private mediaStreamSource: MediaStreamAudioSourceNode | null = null;
  private scriptProcessor: ScriptProcessorNode | null = null;
  private videoIntervalId: number | null = null;

  constructor(
    onTensionUpdate: (tension: number) => void,
    onStatusChange: (connected: boolean) => void
  ) {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    this.onTensionUpdate = onTensionUpdate;
    this.onStatusChange = onStatusChange;
  }

  async connect(stream: MediaStream, videoElement: HTMLVideoElement) {
    try {
      const config = {
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            console.log('Gemini Live API Connected');
            this.onStatusChange(true);
            // Start streaming both audio and video once connected
            this.startAudioStream(stream);
            this.startVideoStream(videoElement);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Tool Calls (The primary control mechanism)
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'updateHandState') {
                  const tension = (fc.args as any).tension;
                  if (typeof tension === 'number') {
                    this.onTensionUpdate(tension);
                  }
                  
                  // Acknowledge the tool call
                  if (this.sessionPromise) {
                    this.sessionPromise.then(session => {
                      session.sendToolResponse({
                        functionResponses: {
                          id: fc.id,
                          name: fc.name,
                          response: { result: 'ok' },
                        },
                      });
                    });
                  }
                }
              }
            }
          },
          onclose: () => {
            console.log('Gemini Live API Closed');
            this.onStatusChange(false);
            this.cleanup();
          },
          onerror: (err: any) => {
            console.error('Gemini Live API Error:', err);
            this.onStatusChange(false);
            this.cleanup();
          },
        },
        config: {
          responseModalities: [Modality.AUDIO], // We must accept AUDIO to keep the session alive as a "conversation"
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: tools,
        },
      };

      this.sessionPromise = this.ai.live.connect(config);
      await this.sessionPromise;
    } catch (error) {
      console.error('Failed to connect to Gemini:', error);
      this.onStatusChange(false);
      this.cleanup();
    }
  }

  private startAudioStream(stream: MediaStream) {
    // Gemini Live expects raw PCM 16kHz audio
    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
      sampleRate: 16000,
    });

    this.mediaStreamSource = this.audioContext.createMediaStreamSource(stream);
    this.scriptProcessor = this.audioContext.createScriptProcessor(4096, 1, 1);

    this.scriptProcessor.onaudioprocess = (e) => {
      if (!this.sessionPromise) return;

      const inputData = e.inputBuffer.getChannelData(0);
      const pcmBlob = createBlob(inputData);
      
      this.sessionPromise.then((session) => {
        session.sendRealtimeInput({ media: pcmBlob });
      });
    };

    this.mediaStreamSource.connect(this.scriptProcessor);
    this.scriptProcessor.connect(this.audioContext.destination);
  }

  private startVideoStream(videoEl: HTMLVideoElement) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const JPEG_QUALITY = 0.5;
    const FRAME_RATE = 4; // Increased slightly for better responsiveness

    this.videoIntervalId = window.setInterval(() => {
      if (!videoEl.videoWidth || !this.sessionPromise) return;

      // Downscale for performance and token efficiency
      const scale = 0.5;
      canvas.width = videoEl.videoWidth * scale; 
      canvas.height = videoEl.videoHeight * scale;
      
      if (ctx) {
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        const base64Data = canvas.toDataURL('image/jpeg', JPEG_QUALITY).split(',')[1];
        
        this.sessionPromise.then((session) => {
          session.sendRealtimeInput({
            media: { data: base64Data, mimeType: 'image/jpeg' },
          });
        });
      }
    }, 1000 / FRAME_RATE);
  }

  disconnect() {
    this.cleanup();
  }

  private cleanup() {
    if (this.videoIntervalId) {
      clearInterval(this.videoIntervalId);
      this.videoIntervalId = null;
    }
    
    if (this.mediaStreamSource) {
      this.mediaStreamSource.disconnect();
      this.mediaStreamSource = null;
    }
    
    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor = null;
    }
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    this.sessionPromise = null;
  }
}

// --- Helpers for Audio Encoding ---

function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    // Clamp values to [-1, 1] before converting
    const val = Math.max(-1, Math.min(1, data[i]));
    int16[i] = val * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
