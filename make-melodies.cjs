const fs = require("fs"),
  { execFileSync } = require("child_process");
fs.mkdirSync("public/tunes", { recursive: true });
const tunes = [
  [
    [55, 60, 60, 60, 60, 60, 65, 64, 62, 64, 65, 67, 67, 69, 65, 64],
    [1, 1, 2, 1, 1, 2, 1, 1, 3, 1, 1, 3, 1, 1, 1, 3],
    [36, 41, 43, 36],
  ],
  [
    [60, 65, 64, 65, 67, 68, 72, 70, 68, 65, 67],
    [1, 3, 1, 1, 1, 2, 3, 1, 2, 2, 3],
    [41, 37, 44, 39],
  ],
  [
    [
      61, 64, 66, 66, 66, 66, 71, 71, 69, 66, 64, 64, 64, 64, 64, 64, 62, 66,
      64, 62, 62,
    ],
    [1, 1, 2, 1, 4, 1, 2, 2, 1, 1, 3, 1, 1, 1, 1, 2, 1, 1, 1, 1, 4],
    [38, 43, 45, 38],
  ],
  [
    [
      59, 64, 66, 63, 64, 66, 71, 64, 66, 63, 64, 66, 70, 64, 66, 63, 64, 66,
      68, 64, 66, 63, 64, 66,
    ],
    [2, 1, 2, 1, 1, 3],
    [40, 37, 35, 40],
  ],
  [
    [
      74, 74, 73, 74, 73, 74, 73, 74, 73, 71, 69, 71, 69, 71, 73, 74, 74, 73,
      74, 73, 74, 73, 74, 73, 71, 69, 71, 76, 74, 73,
    ],
    [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [35, 33, 35, 33],
  ],
  [
    [
      57, 60, 64, 62, 60, 57, 57, 60, 64, 62, 60, 57, 57, 55, 57, 60, 62, 60,
      62, 60, 64, 62, 60, 57,
    ],
    [1, 1, 2, 1, 1, 3, 1, 1, 2, 1, 1, 3, 1, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 3],
    [33, 41, 43, 33],
  ],
];
tunes.forEach(([notes, dur, bass], index) => {
  const rate = 44100,
    samples = new Float32Array(rate * 10);
  function key(note, time, len, volume) {
    const w = (2 * Math.PI * 440 * 2 ** ((note - 69) / 12)) / rate;
    for (
      let i = 0, j = Math.round(time * rate);
      j < samples.length && i < (len + 0.6) * rate;
      i++, j++
    ) {
      const t = i / rate,
        a = w * i;
      samples[j] +=
        volume *
        Math.min(1, t * 180) *
        Math.exp(-1.9 * t - 9 * Math.max(0, t - len)) *
        (Math.sin(a) +
          0.32 * Math.sin(2.001 * a) +
          0.16 * Math.cos(3 * a) * Math.exp(-4 * t) +
          0.13 * Math.sin(0.997 * a));
    }
  }
  const phrase = index < 2 ? [...notes, ...notes] : notes;
  const beat = 9.85 / phrase.reduce((s, _, i) => s + dur[i % dur.length], 0);
  let at = 0.03;
  phrase.forEach((n, i) => {
    const length = dur[i % dur.length] * beat;
    key(n, at, length * 0.85, 0.48);
    at += length;
  });
  bass.forEach((b, i) =>
    [0, 7, 12, 7].forEach((step, k) =>
      key(b + step, 0.03 + ((i + k / 4) * 9.85) / 4, 1.1, k ? 0.091 : 0.18),
    ),
  );
  for (let i = 0; i < samples.length; i++)
    samples[i] =
      Math.tanh(samples[i] + 0.19 * (samples[i - 7950] || 0)) *
      Math.min(1, (samples.length - i) / 17000);
  execFileSync(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "f32le",
      "-ar",
      "44100",
      "-ac",
      "1",
      "-i",
      "pipe:0",
      "-b:a",
      "128k",
      "public/tunes/" + index + ".mp3",
    ],
    { input: Buffer.from(samples.buffer) },
  );
});
