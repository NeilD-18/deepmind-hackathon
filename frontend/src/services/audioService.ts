const MIC_SAMPLE_RATE = 16000;
const PLAYBACK_SAMPLE_RATE = 24000;
const CHUNK_SIZE = 4096;

type AudioChunkCallback = (base64: string) => void;

export class AudioService {
  private micCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private micProcessor: ScriptProcessorNode | null = null;
  private onChunk: AudioChunkCallback | null = null;
  private _muted = false;

  private playCtx: AudioContext | null = null;
  private nextPlayTime = 0;
  private _isSpeaking = false;
  private speakingTimeout: ReturnType<typeof setTimeout> | null = null;
  private onSpeakingChange: ((speaking: boolean) => void) | null = null;

  get muted() { return this._muted; }

  setMuted(muted: boolean) {
    this._muted = muted;
    if (this.micStream) {
      for (const track of this.micStream.getAudioTracks()) {
        track.enabled = !muted;
      }
    }
  }

  setSpeakingCallback(cb: (speaking: boolean) => void) {
    this.onSpeakingChange = cb;
  }

  async startMic(onChunk: AudioChunkCallback): Promise<void> {
    this.onChunk = onChunk;

    if (this.micCtx) return;

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        sampleRate: MIC_SAMPLE_RATE,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });
    this.micStream = stream;
    for (const track of stream.getAudioTracks()) {
      track.enabled = !this._muted;
    }

    const ctx = new AudioContext({ sampleRate: MIC_SAMPLE_RATE });
    this.micCtx = ctx;

    const source = ctx.createMediaStreamSource(stream);
    const processor = ctx.createScriptProcessor(CHUNK_SIZE, 1, 1);
    this.micProcessor = processor;

    processor.onaudioprocess = (e) => {
      if (!this.onChunk || this._muted) return;
      const float32 = e.inputBuffer.getChannelData(0);
      const pcm16 = float32ToPcm16(float32);
      const b64 = arrayBufferToBase64(pcm16.buffer);
      this.onChunk(b64);
    };

    source.connect(processor);
    processor.connect(ctx.destination);
  }

  stopMic(): void {
    this.onChunk = null;
    this.micProcessor?.disconnect();
    this.micProcessor = null;
    this.micStream?.getTracks().forEach((t) => t.stop());
    this.micStream = null;
    if (this.micCtx?.state !== "closed") {
      this.micCtx?.close();
    }
    this.micCtx = null;
  }

  playChunk(base64: string): void {
    if (!this.playCtx || this.playCtx.state === "closed") {
      this.playCtx = new AudioContext({ sampleRate: PLAYBACK_SAMPLE_RATE });
      this.nextPlayTime = 0;
    }

    const ctx = this.playCtx;

    // Browsers auto-suspend AudioContext after silence (e.g. while the student is thinking).
    // Resume it so chunks that arrive during a quiet period actually play.
    if (ctx.state === "suspended") {
      ctx.resume().then(() => {
        this.nextPlayTime = 0; // reset timing after a resume gap
      });
    }
    const pcm16 = base64ToPcm16(base64);
    const float32 = pcm16ToFloat32(pcm16);

    const buffer = ctx.createBuffer(1, float32.length, PLAYBACK_SAMPLE_RATE);
    buffer.copyToChannel(float32, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now, this.nextPlayTime);
    source.start(startAt);
    this.nextPlayTime = startAt + buffer.duration;

    if (!this._isSpeaking) {
      this._isSpeaking = true;
      this.onSpeakingChange?.(true);
    }
    if (this.speakingTimeout) clearTimeout(this.speakingTimeout);
    this.speakingTimeout = setTimeout(() => {
      this._isSpeaking = false;
      this.onSpeakingChange?.(false);
    }, 600);
  }

  stopPlayback(): void {
    if (this.speakingTimeout) clearTimeout(this.speakingTimeout);
    if (this.playCtx && this.playCtx.state !== "closed") {
      this.playCtx.close();
    }
    this.playCtx = null;
    this.nextPlayTime = 0;
    if (this._isSpeaking) {
      this._isSpeaking = false;
      this.onSpeakingChange?.(false);
    }
  }

  destroy(): void {
    this.stopMic();
    this.stopPlayback();
  }
}

function float32ToPcm16(float32: Float32Array): Int16Array {
  const pcm16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return pcm16;
}

function pcm16ToFloat32(pcm16: Int16Array): Float32Array {
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    float32[i] = pcm16[i] / (pcm16[i] < 0 ? 0x8000 : 0x7fff);
  }
  return float32;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToPcm16(base64: string): Int16Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

export const audioService = new AudioService();
