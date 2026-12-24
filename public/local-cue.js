// Energy measurements are quarter-second windows, not audio samples.
function chooseLocalCue(levels) {
  const length = 40;
  if (levels.length < length) return 0;
  const sorted = [...levels].sort((a, b) => a - b);
  const threshold = Math.max(
    1e-8,
    sorted[Math.floor(sorted.length * 0.85)] * 0.01,
  );
  const last = levels.length - length;
  const preferred = last * 0.45;
  const first = Math.min(120, Math.floor(last * 0.25));
  let best = -Infinity,
    start = 0;
  for (let i = 0; i <= last; i++) {
    let score = -Math.abs(i - preferred) / Math.max(1, last);
    if (i < first) score -= 2;
    let run = 0;
    for (let j = 0; j < length; j++) {
      if (levels[i + j] < threshold) {
        run++;
        score -= run + (j < 4 ? 10 : 0);
      } else run = 0;
    }
    if (score > best) {
      best = score;
      start = i;
    }
  }
  return start / 4;
}

const localCue = (() => {
  const cues = new WeakMap();
  async function analyze(file) {
    try {
      const context = new OfflineAudioContext(1, 1, 12000);
      const decoded = await context.decodeAudioData(await file.arrayBuffer());
      const step = Math.round(decoded.sampleRate / 4);
      const levels = new Float32Array(Math.floor(decoded.length / step));
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        const samples = decoded.getChannelData(c);
        for (let i = 0; i < levels.length; i++) {
          let energy = 0;
          for (let j = i * step; j < (i + 1) * step; j++)
            energy += samples[j] * samples[j];
          levels[i] += energy / step;
        }
      }
      return chooseLocalCue(levels);
    } catch {
      // The media element can support formats the Web Audio decoder cannot.
      return null;
    }
  }
  return (file) => {
    if (!cues.has(file)) cues.set(file, analyze(file));
    return cues.get(file);
  };
})();
if (typeof module !== "undefined")
  module.exports = { chooseLocalCue, localCue };
