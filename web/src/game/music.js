/**
 * The music of Walk Europe, played note by note in the browser: no recording, nothing to download or license.
 * One quiet piece in five settings, one for each region, in the keys of the arrival notes. The settings are moods of
 * this piece and do not quote or stand for the music of any country. On by default; `wake` in walk-europe.js starts it.
 */

/* Notes are semitones above the tonic. chords: [root, minor?] for each bar. tune: [beat, note] for each bar. */
const REGIONS = {
  north: {
    tonic: 55,
    beats: 4,
    bpm: 66,
    voice: 'glass',
    chords: [[0, 1], [10], [5], [0, 1], [3], [10], [5], [0, 1]],
    tune: [
      [
        [0, 7],
        [2, 3],
      ],
      [
        [0, 5],
        [3, 2],
      ],
      [
        [0, 9],
        [1.5, 7],
        [2, 5],
      ],
      [[0, 7]],
      [
        [0, 10],
        [2, 7],
      ],
      [
        [0, 5],
        [2, 2],
      ],
      [
        [0, 9],
        [2, 5],
      ],
      [[0, 0]],
    ],
  },
  west: {
    tonic: 55,
    beats: 4,
    bpm: 76,
    voice: 'felt',
    chords: [[0], [7], [9, 1], [5], [0], [4, 1], [5], [7]],
    tune: [
      [
        [0, 7],
        [2, 4],
      ],
      [
        [0, 2],
        [2, 7],
      ],
      [
        [0, 12],
        [1.5, 11],
        [2, 9],
      ],
      [
        [0, 9],
        [3, 7],
      ],
      [
        [0, 7],
        [2, 12],
      ],
      [
        [0, 11],
        [2, 7],
      ],
      [
        [0, 9],
        [1.5, 7],
        [2, 5],
      ],
      [[0, 7]],
    ],
  },
  alp: {
    tonic: 53,
    beats: 3,
    bpm: 84,
    voice: 'harp',
    chords: [[0], [5], [0], [7], [9, 1], [2, 1], [7], [0]],
    tune: [
      [
        [0, 4],
        [2, 7],
      ],
      [
        [0, 9],
        [2, 7],
      ],
      [
        [0, 7],
        [1, 4],
      ],
      [[0, 2]],
      [
        [0, 4],
        [2, 9],
      ],
      [
        [0, 9],
        [1, 5],
      ],
      [
        [0, 11],
        [2, 7],
      ],
      [[0, 12]],
    ],
  },
  south: {
    tonic: 52,
    beats: 4,
    bpm: 80,
    voice: 'nylon',
    chords: [[5, 1], [3], [1], [0], [5, 1], [3], [1], [0]],
    tune: [
      [
        [0, 12],
        [2, 8],
      ],
      [
        [0, 10],
        [2, 7],
      ],
      [
        [0, 8],
        [1.5, 7],
        [2, 5],
      ],
      [
        [0, 7],
        [2, 4],
      ],
      [
        [0, 5],
        [1, 8],
        [2, 12],
      ],
      [
        [0, 10],
        [2, 15],
      ],
      [
        [0, 13],
        [1.5, 12],
        [2, 8],
      ],
      [[0, 12]],
    ],
  },
  east: {
    tonic: 52,
    beats: 4,
    bpm: 72,
    voice: 'strings',
    chords: [[0, 1], [5, 1], [8], [7], [0, 1], [3], [5, 1], [0, 1]],
    tune: [
      [
        [0, 7],
        [1.5, 8],
        [2, 7],
      ],
      [
        [0, 5],
        [2, 8],
      ],
      [
        [0, 12],
        [2, 8],
      ],
      [
        [0, 11],
        [2, 7],
      ],
      [
        [0, 7],
        [2, 3],
      ],
      [
        [0, 10],
        [2, 7],
      ],
      [
        [0, 8],
        [1.5, 7],
        [2, 5],
      ],
      [
        [0, 3],
        [2, 0],
      ],
    ],
  },
};
/* Partials of each plucked voice: [multiple, wave, level, seconds]. */
const VOICES = {
  glass: [
    [1, 'sine', 1, 2.8],
    [3, 'sine', 0.12, 0.9],
    [5.4, 'sine', 0.04, 0.35],
  ],
  felt: [
    [1, 'sine', 0.8, 1.7],
    [1, 'triangle', 0.35, 0.9],
    [2, 'sine', 0.16, 0.7],
  ],
  harp: [
    [1, 'triangle', 0.8, 1.9],
    [2, 'sine', 0.22, 1],
  ],
  nylon: [
    [1, 'triangle', 0.9, 1.2],
    [2, 'triangle', 0.22, 0.45],
    [3, 'sine', 0.1, 0.25],
  ],
  strings: [
    [1, 'triangle', 0.7, 1.5],
    [2, 'triangle', 0.24, 0.8],
    [4, 'sine', 0.08, 0.4],
  ],
};
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export function makeMusic(ac, region = 'west') {
  const out = ac.createGain(),
    soft = ac.createBiquadFilter(),
    room = ac.createConvolver(),
    wet = ac.createGain(),
    dry = ac.createGain();
  /* A small hall, made of fading noise. */
  const size = Math.floor(ac.sampleRate * 1.9),
    hall = ac.createBuffer(2, size, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const a = hall.getChannelData(c);
    let last = 0;
    for (let i = 0; i < size; i++) {
      last += (Math.random() * 2 - 1 - last) * 0.35;
      a[i] = last * (1 - i / size) ** 3;
    }
  }
  room.buffer = hall;
  soft.type = 'lowpass';
  soft.frequency.value = 4200;
  wet.gain.value = 0.42;
  dry.gain.value = 0.8;
  soft.connect(dry).connect(out);
  soft.connect(room).connect(wet).connect(out);
  out.gain.value = 0;
  out.connect(ac.destination);

  let next = 0,
    bar = 0,
    round = 0,
    timer = 0,
    now = region,
    want = region;

  function note(f, t, level, seconds, wave, attack = 0.006) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = wave;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    o.connect(g).connect(soft);
    o.start(t);
    o.stop(t + seconds + 0.02);
  }
  const pluck = (n, t, level, voice) =>
    VOICES[voice].forEach(([k, wave, l, s]) => note(hz(n) * k, t, level * l, s, wave));
  function pad(n, t, level, seconds) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = 'triangle';
    o.frequency.value = hz(n);
    o.detune.value = Math.random() * 8 - 4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + seconds * 0.45);
    g.gain.linearRampToValueAtTime(0, t + seconds * 1.35);
    o.connect(g).connect(soft);
    o.start(t);
    o.stop(t + seconds * 1.4);
  }
  /* One bar: held chord, bass, broken chord, and the tune on two rounds out of three. */
  function play(t) {
    const r = REGIONS[now],
      beat = 60 / r.bpm,
      long = beat * r.beats,
      [root, minor] = r.chords[bar],
      triad = [root, root + (minor ? 3 : 4), root + 7],
      sings = round % 3 !== 2;
    triad.forEach((n) => pad(r.tonic + (n > 9 ? n - 12 : n), t, 0.022, long));
    note(hz(r.tonic - 12 + (root > 6 ? root - 12 : root)), t, 0.12, long * 0.95, 'sine', 0.03);
    const steps = r.beats * 2,
      up = [0, 1, 2, 1, 2, 1, 2, 1];
    for (let i = 0; i < steps; i++) {
      /* A breath here and there, so that no two rounds are the same. */
      if (i && Math.random() < (sings ? 0.34 : 0.14)) continue;
      const n = triad[up[i]] + (i % 4 === 2 && !sings ? 12 : 0),
        late = Math.random() * 0.014;
      pluck(r.tonic + n, t + i * (beat / 2) + late, i ? 0.034 : 0.044, r.voice);
    }
    if (sings)
      for (const [at, n] of r.tune[bar])
        pluck(r.tonic + 12 + n, t + at * beat + Math.random() * 0.012, 0.085, r.voice);
    bar++;
    if (bar === r.chords.length) {
      bar = 0;
      round++;
    }
    return long;
  }
  /* The next bar is written shortly before it sounds. A new region begins on its own first bar. */
  function ahead(until) {
    if (next < ac.currentTime) next = ac.currentTime + 0.08;
    while (next < until) {
      if (want !== now) {
        now = want;
        bar = 0;
        round = 0;
      }
      next += play(next);
    }
  }
  const level = (v, s) => {
    out.gain.cancelScheduledValues(ac.currentTime);
    out.gain.setTargetAtTime(v, ac.currentTime, s);
  };
  return {
    ahead,
    start() {
      clearInterval(timer);
      level(2.5, 0.7);
      ahead(ac.currentTime + 0.5);
      timer = setInterval(() => ahead(ac.currentTime + 0.5), 200);
    },
    stop() {
      clearInterval(timer);
      timer = 0;
      level(0, 0.12);
    },
    region(r) {
      want = r;
    },
  };
}
