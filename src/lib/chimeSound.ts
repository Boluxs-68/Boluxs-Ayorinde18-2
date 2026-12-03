/**
 * High-Tech Web Audio API Synthesizer Chime
 * Zero external audio assets required; synthesized natively in browser.
 */
let audioCtx: AudioContext | null = null;

export function playHighValueChime(): void {
  try {
    if (typeof window === "undefined") return;

    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume()?.catch(() => {});
    }

    const now = audioCtx.currentTime;

    // Harmonic bell chime: 3 notes rising (E5 -> G#5 -> B5 -> E6)
    const notes = [
      { freq: 659.25, time: 0.0, dur: 0.25 }, // E5
      { freq: 830.61, time: 0.08, dur: 0.25 }, // G#5
      { freq: 987.77, time: 0.16, dur: 0.35 }, // B5
      { freq: 1318.51, time: 0.24, dur: 0.5 }, // E6
    ];

    notes.forEach((note) => {
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(note.freq, now + note.time);

      gain.gain.setValueAtTime(0.001, now + note.time);
      gain.gain.exponentialRampToValueAtTime(0.06, now + note.time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.time + note.dur);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + note.time);
      osc.stop(now + note.time + note.dur);
    });
  } catch (err) {
    // Autoplay policy or browser audio disabled
    console.debug("Audio chime skipped (user interaction required or not supported):", err);
  }
}
