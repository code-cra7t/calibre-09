/**
 * Pure WebAudio mechanical horology acoustic synthesizer.
 * Models a 28,800 vph (8 beats/sec) Swiss lever escapement impulse,
 * crisp column-wheel chronograph pushers, and tactile knurled crown
 * mainspring ratchet winding clicks.
 */
export class EscapementAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = false;
  private explicitlyMuted = false;
  private beatIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);

      // Short pre-baked white noise burst buffer for crisp metallic transients
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.045);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const decay = Math.exp(-i / (sampleRate * 0.0045));
        data[i] = (Math.random() * 2 - 1) * decay;
      }
      this.noiseBuffer = buffer;
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public setEnabled(next: boolean): boolean {
    this.enabled = next;
    this.explicitlyMuted = !next;
    if (next) {
      const ctx = this.ensureContext();
      if (!ctx) {
        this.enabled = false;
        return false;
      }
      this.playPusherClick("engage");
    }
    return this.enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Triggers a single Swiss lever escapement impulse (called at 8 Hz = 28,800 vph).
   * Alternates subtly between entry and exit pallet stones ("tick" vs "tock").
   */
  public triggerEscapementBeat(): void {
    if (!this.enabled) return;
    const ctx = this.ctx;
    const master = this.masterGain;
    const buffer = this.noiseBuffer;
    if (!ctx || !master || !buffer || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const isEntryPallet = this.beatIndex % 2 === 0;
    this.beatIndex += 1;

    // 1. Primary jewel-on-escape-wheel metallic transient
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.setValueAtTime(isEntryPallet ? 4350 : 3820, now);
    bandpass.Q.setValueAtTime(6.2, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(isEntryPallet ? 0.52 : 0.41, now + 0.0008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

    noise.connect(bandpass);
    bandpass.connect(env);
    env.connect(master);

    noise.start(now);
    noise.stop(now + 0.02);

    // 2. Subtle German-silver bridge micro-resonance harmonic
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isEntryPallet ? 1860 : 1620, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.011);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(0.095, now + 0.0007);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

    osc.connect(oscGain);
    oscGain.connect(master);

    osc.start(now);
    osc.stop(now + 0.015);
  }

  /**
   * Tactile mechanical crown winding ratchet click (barrel click-spring + brass tooth).
   * Fires during physical crown drag unless explicitly muted by the user.
   */
  public playCrownRatchet(direction: 1 | -1, tensionRatio: number): void {
    if (this.explicitlyMuted) return;
    const ctx = this.ensureContext();
    const master = this.masterGain;
    const buffer = this.noiseBuffer;
    if (!ctx || !master || !buffer) return;

    const now = ctx.currentTime;
    const clampedTension = Math.min(1, Math.max(0, tensionRatio));

    // Metallic ratchet pawl snap (pitch tightens subtly as mainspring approaches 100%)
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    const baseFreq = direction > 0 ? 3150 : 2550;
    filter.frequency.setValueAtTime(baseFreq + clampedTension * 1150, now);
    filter.Q.setValueAtTime(5.4, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(direction > 0 ? 0.62 : 0.44, now + 0.0009);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.019);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(master);
    noise.start(now);
    noise.stop(now + 0.024);

    // Subtle brass ratchet wheel tooth ping
    const ping = ctx.createOscillator();
    ping.type = "triangle";
    const pingStart = (direction > 0 ? 1720 : 1320) + clampedTension * 520;
    ping.frequency.setValueAtTime(pingStart, now);
    ping.frequency.exponentialRampToValueAtTime(pingStart * 0.48, now + 0.014);

    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.0001, now);
    pGain.gain.linearRampToValueAtTime(0.18, now + 0.0008);
    pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

    ping.connect(pGain);
    pGain.connect(master);
    ping.start(now);
    ping.stop(now + 0.02);
  }

  /**
   * Tactile column-wheel mechanical pusher click.
   */
  public playPusherClick(kind: "engage" | "flyback" | "switch"): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const master = this.masterGain;
    const buffer = this.noiseBuffer;
    if (!ctx || !master || !buffer) return;

    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(
      kind === "flyback" ? 2650 : kind === "switch" ? 3100 : 2100,
      now
    );
    filter.Q.setValueAtTime(3.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.75, now + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    noise.start(now);
    noise.stop(now + 0.035);

    if (kind === "flyback") {
      // Secondary heart-cam hammer snap 32ms later
      const hammerOsc = ctx.createOscillator();
      hammerOsc.type = "sine";
      hammerOsc.frequency.setValueAtTime(1480, now + 0.03);
      hammerOsc.frequency.exponentialRampToValueAtTime(520, now + 0.052);

      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.0001, now + 0.03);
      hGain.gain.linearRampToValueAtTime(0.24, now + 0.032);
      hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);

      hammerOsc.connect(hGain);
      hGain.connect(master);
      hammerOsc.start(now + 0.03);
      hammerOsc.stop(now + 0.06);
    }
  }

  public dispose(): void {
    this.enabled = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.noiseBuffer = null;
  }
}
