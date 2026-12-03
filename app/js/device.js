// Device features: sound signals (Web Audio) and keeping the screen awake.

let ctx = null;

/** Create/resume the audio context; must be called from a user tap first (iOS rule). */
export function unlockAudio() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // play even with the silent switch on (Safari 16.4+), if supported
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* no audio available */ }
}

/** One short tone. */
function tone(freq, start, dur, gain = 0.35) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.05);
}

/**
 * Play a signal. kind: 'tick' (30 s mark: one high ding), 'phase' (exercise timer:
 * two lower dings), 'done' (end of sequence: three rising dings).
 */
export function ding(kind) {
  if (!ctx) return;
  if (kind === 'tick') tone(1320, 0, 0.25);
  else if (kind === 'phase') { tone(660, 0, 0.18); tone(660, 0.22, 0.18); }
  else { tone(660, 0, 0.15); tone(880, 0.17, 0.15); tone(1100, 0.34, 0.3); }
}

let wakeLock = null;

/** Keep the screen on while training (Screen Wake Lock API, where supported). */
export async function keepAwake(on) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch { /* not allowed right now (e.g. page hidden) */ }
}

/** Ask the browser to keep the stored data (not evict it). */
export async function persistStorage() {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch { /* ignore */ }
  return false;
}
