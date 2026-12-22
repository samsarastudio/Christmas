let audio;
function playSound(name) {
  audio ||= new AudioContext();
  audio.resume();
  const t = audio.currentTime;
  function note(start, f, h, duration, type = "sine", vol = 0.16) {
    const osc = audio.createOscillator(),
      amp = audio.createGain(),
      a = t + start;
    osc.type = type;
    osc.frequency.setValueAtTime(f, a);
    osc.frequency.exponentialRampToValueAtTime(h, a + duration);
    amp.gain.setValueAtTime(0.001, a);
    amp.gain.linearRampToValueAtTime(vol, a + Math.min(0.014, duration / 4));
    amp.gain.exponentialRampToValueAtTime(0.001, a + duration);
    osc.connect(amp).connect(audio.destination);
    osc.start(a);
    osc.stop(a + duration);
  }
  const repeat = (n, fn) => {
    for (let i = 0; i < n; i++) fn(i);
  };
  switch (name) {
    case "Doorbell":
      note(0, 784, 784, 1.6);
      note(0.52, 622, 622, 2);
      break;
    case "Busy phone":
      repeat(5, (i) =>
        [480, 620].forEach((f) => note(i * 0.55, f, f, 0.4, "square", 0.065)),
      );
      break;
    case "Birdsong":
      repeat(9, (i) =>
        note(i * 0.22, 1500 + (i % 3) * 250, 3600 - (i % 2) * 2100, 0.19),
      );
      break;
    case "Police siren":
      repeat(8, (i) =>
        note(
          i * 0.36,
          i % 2 ? 1200 : 540,
          i % 2 ? 540 : 1200,
          0.51,
          "triangle",
        ),
      );
      break;
    case "Clock ticking":
      repeat(5, (i) => note(i * 0.8, i % 2 ? 1800 : 1300, 330, 0.06, "square"));
      break;
    case "Steam train":
      repeat(18, (i) =>
        note(i * 0.28 - i * i * 0.006, 150, 40, 0.16, "sawtooth", 0.09),
      );
      [420, 528, 640].forEach((f) => note(1.5, f, f + 33, 2));
      break;
    case "Drum roll":
      repeat(38, (i) =>
        note(i * 0.055, 240, 62, 0.13, "triangle", 0.08 + i * 0.006),
      );
      break;
    case "Camera shutter":
      repeat(2, (i) => {
        note(i * 0.95, 3000, 100, 0.09, "sawtooth");
        note(i * 0.95 + 0.14, 1500, 50, 0.14, "square");
      });
      break;
    case "Car horn":
      repeat(2, (i) =>
        [390, 495].forEach((f) => note(i * 0.38, f, f, 0.55, "sawtooth", 0.12)),
      );
      break;
    case "Heart beating":
      repeat(4, (i) => {
        note(i * 0.76, 112, 48, 0.21, "sine", 0.45);
        note(i * 0.76 + 0.19, 94, 50, 0.2, "sine", 0.35);
      });
      break;
    case "Whistle":
      repeat(3, (i) => note(i * 0.63, 2280, 1900, 0.72));
      break;
    case "Rain":
      repeat(520, (i) =>
        note(
          i * 0.006,
          Math.random() * 5000 + 750,
          400,
          0.12,
          "sawtooth",
          0.023,
        ),
      );
      break;
  }
}
function enableAudio() {
  audio ||= new AudioContext();
  audio.resume().then(() => document.getElementById("soundGate")?.remove());
}
