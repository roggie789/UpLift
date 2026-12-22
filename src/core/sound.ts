import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";
import { soundOn } from "./settings";

/*
 * The prototype's chime: triangle-wave arpeggio C5 E5 G5 C6 (+E6 for a PR), notes 75 ms apart,
 * each with a 15 ms attack and an exponential fade over ~0.45 s. Rendered once to a WAV in the cache.
 */
const RATE = 22050;

function renderChime(pr: boolean): Uint8Array {
  const notes = pr ? [523, 659, 784, 1047, 1319] : [523, 659, 784, 1047];
  const dur = (notes.length - 1) * 0.075 + 0.5;
  const n = Math.ceil(dur * RATE);
  const buf = new Float32Array(n);
  notes.forEach((f, i) => {
    const t0 = i * 0.075;
    for (let s = Math.floor(t0 * RATE); s < Math.min(n, Math.floor((t0 + 0.5) * RATE)); s++) {
      const t = s / RATE - t0;
      const ph = (t * f) % 1;
      const tri = 4 * Math.abs(ph - 0.5) - 1;
      const g = t < 0.015 ? (t / 0.015) * 0.22 : 0.22 * Math.pow(0.0001 / 0.22, (t - 0.015) / 0.435);
      buf[s] += tri * Math.max(0, g);
    }
  });
  const bytes = new Uint8Array(44 + n * 2);
  const dv = new DataView(bytes.buffer);
  const str = (o: number, s: string) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  dv.setUint32(4, 36 + n * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, 1, true);
  dv.setUint32(24, RATE, true);
  dv.setUint32(28, RATE * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  str(36, "data");
  dv.setUint32(40, n * 2, true);
  for (let s = 0; s < n; s++) dv.setInt16(44 + s * 2, Math.max(-1, Math.min(1, buf[s])) * 32767, true);
  return bytes;
}

const players: Partial<Record<"n" | "pr", AudioPlayer>> = {};
let ready: Promise<void> | null = null;

function prepare() {
  if (ready) return ready;
  ready = (async () => {
    try {
      await setAudioModeAsync({ playsInSilentMode: false });
    } catch {}
    for (const k of ["n", "pr"] as const) {
      try {
        const f = new File(Paths.cache, `upliftxp-chime-${k}.wav`);
        if (!f.exists) {
          f.create({ overwrite: true });
          await f.write(renderChime(k === "pr"));
        }
        players[k] = createAudioPlayer(f.uri);
      } catch (e) {
        console.warn("chime", e);
      }
    }
  })();
  return ready;
}
prepare();

export function chime(pr?: boolean) {
  if (!soundOn()) return;
  prepare().then(() => {
    const p = players[pr ? "pr" : "n"];
    if (!p) return;
    try {
      p.seekTo(0);
      p.play();
    } catch {}
  });
}
