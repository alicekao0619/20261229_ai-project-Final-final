// ==========================================
// 8-bit 背景音樂與音效（用 Web Audio 即時合成，不需要任何音檔）
// ==========================================

// 下落式模式的曲子：'korobeiniki'（貨郎旋律）或 'original'（原創替代曲）
// 注意：貨郎是俄羅斯民謠，但 Tetris 公司另外把它註冊為電玩遊戲的「聲音商標」，
// 若遊戲要商業發行，請改成 'original'。
const CLASSIC_SONG = 'korobeiniki';

// 樂譜寫法：音名:拍數，R 為休止符
const SONGS = {
  korobeiniki: {
    bpm: 148,
    lead: `
      D#5:1 A#4:.5 B4:.5 C#5:1 B4:.5 A#4:.5  G#4:1 G#4:.5 B4:.5 D#5:1 C#5:.5 B4:.5
      A#4:1.5 B4:.5 C#5:1 D#5:1              B4:1 G#4:1 G#4:1 R:1
      C#5:1.5 E5:.5 G#5:1 F#5:.5 E5:.5       D#5:1.5 B4:.5 D#5:1 C#5:.5 B4:.5
      A#4:1 A#4:.5 B4:.5 C#5:1 D#5:1         B4:1 G#4:1 G#4:1 R:1
      D#5:2 B4:2   C#5:2 A#4:2   B4:2 G#4:2   G4:2 A#4:1 R:1
      D#5:2 B4:2   C#5:2 A#4:2   B4:1 D#5:1 G#5:2   G5:4`,
    // 每小節一個和弦根音，自動做成高低八度跳動的貝斯
    bass: 'D#2 G#2 G2 G#2 C#2 B1 D#2 G#2   D#2 G#2 D#2 G#2 D#2 G#2 D#2 G#2'
  },
  original: {
    bpm: 144,
    lead: `
      E5:.5 E5:.5 B4:1 C5:.5 D5:.5 E5:1     F5:.5 E5:.5 D5:1 C5:.5 B4:.5 A4:1
      A4:.5 C5:.5 E5:1 A5:1 G5:.5 F5:.5     E5:1 G#4:.5 B4:.5 E5:1 R:1
      D5:1 F5:.5 A5:.5 G5:1 F5:1            C5:1 E5:.5 G5:.5 F5:1 E5:1
      B4:.5 C5:.5 D5:.5 E5:.5 F5:1 D5:1     E5:1 C5:1 A4:1 R:1`,
    bass: 'E2 A2 A2 E2 D2 C2 E2 A2'
  },
  chaos: {   // 手忙腳亂的馬戲團
    bpm: 168,
    lead: `
      A4:.5 C5:.5 E5:.5 A5:.5 G#5:.5 G5:.5 F#5:.5 F5:.5   E5:1 C5:.5 E5:.5 A4:1 R:1
      D5:.5 F5:.5 A5:.5 D6:.5 C#6:.5 C6:.5 B5:.5 A#5:.5   A5:1 F5:.5 A5:.5 D5:1 R:1
      E5:.5 R:.5 E5:.5 R:.5 F5:.5 E5:.5 D#5:.5 E5:.5      C5:.5 R:.5 A4:.5 R:.5 C5:.5 D5:.5 D#5:.5 E5:.5
      F5:.5 E5:.5 D5:.5 C5:.5 B4:.5 C5:.5 D5:.5 G#4:.5    A4:1 E5:1 A4:1 R:1`,
    bass: 'A2 A2 D2 D2 E2 A2 E2 A2',
    drums: true
  }
};

// 消除模式：和下落式同一首旋律，改成 F 大調的鋼琴版
SONGS.blast = { ...SONGS[CLASSIC_SONG], bpm: 116, piano: true, tonic: CLASSIC_SONG === 'korobeiniki' ? 'G#4' : 'A4' };

function noteFreq(name) {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  if (!m) return 0;
  const semi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (semi - 69) / 12);
}

// 把小調的音轉成 F 大調：三、六、七級升半音，再整首移到 F
function toMajor(freq, tonic) {
  if (!freq) return 0;
  const semi = Math.round(12 * Math.log2(freq / 440)) + 69;
  const home = noteFreq(tonic), homeSemi = Math.round(12 * Math.log2(home / 440)) + 69;
  const degree = (((semi - homeSemi) % 12) + 12) % 12;
  const raised = semi + ([3, 8, 10].includes(degree) ? 1 : 0);
  const shift = 5 - (homeSemi % 12);   // F 的音高編號是 5
  return 440 * Math.pow(2, (raised + shift - 69) / 12);
}

// 左手分解和弦：每小節 8 個八分音符（根音、五度、八度、三度……）
function brokenChords(roots, tonic) {
  // F 大調各個根音往上的三度、五度（半音數）；E 根音改用 C/E，避免減和弦
  const shapes = { 5: [4, 7], 7: [3, 7], 9: [3, 7], 10: [4, 7], 0: [4, 7], 2: [3, 7], 4: [3, 8] };
  return roots.trim().split(/\s+/).flatMap((root) => {
    let f = toMajor(noteFreq(root), tonic);
    while (f < 80) f *= 2;
    while (f >= 160) f /= 2;
    const pc = (Math.round(12 * Math.log2(f / 440)) + 69) % 12;
    const [third, fifth] = shapes[pc] || [4, 7];
    return [0, fifth, 12, 12 + third, 12 + fifth, 12 + third, 12, fifth].map((n) => ({ f: f * Math.pow(2, n / 12), d: 0.5 }));
  });
}

function buildParts(song) {
  const lead = song.lead.trim().split(/\s+/).map((tok) => {
    const [n, d] = tok.split(':');
    return { f: noteFreq(n), d: Number(d) };
  });
  const bass = [];
  song.bass.trim().split(/\s+/).forEach((root) => {
    const f = noteFreq(root);
    for (let i = 0; i < 8; i++) bass.push({ f: i % 2 ? f * 2 : f, d: 0.5 });
  });
  if (song.piano) {
    return [
      { notes: lead.map((n) => ({ ...n, f: toMajor(n.f, song.tonic) })), wave: 'piano', vol: 0.17 },
      { notes: brokenChords(song.bass, song.tonic), wave: 'piano', vol: 0.06 }
    ];
  }
  const parts = [
    { notes: lead, wave: 'square', vol: 0.07 },
    { notes: bass, wave: 'triangle', vol: 0.16 }
  ];
  if (song.drums) parts.push({ notes: [{ f: 0, d: 0.5 }, { f: -1, d: 0.5 }], wave: 'noise', vol: 0.06 });
  return parts;
}

const Sound = {
  ctx: null, master: null, noise: null,
  enabled: Store.get('sound', true),
  wanted: null,       // 目前應該播放的曲子
  playing: null,

  // 瀏覽器規定要在使用者點擊或按鍵後才能發出聲音
  unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.master.gain.value = this.enabled ? 1 : 0;
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.3, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      setInterval(() => this.schedule(), 30);
    }
    if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume();
  },

  toggle() {
    this.enabled = !this.enabled;
    Store.set('sound', this.enabled);
    if (this.master) this.master.gain.value = this.enabled ? 1 : 0;
    return this.enabled;
  },

  setBgm(name) {
    this.wanted = name === 'classic' ? CLASSIC_SONG : name;
  },

  schedule() {
    const ctx = this.ctx;
    if (ctx.state !== 'running') return;
    if (this.playing?.name !== this.wanted) {
      this.playing?.gain.disconnect();
      this.playing = null;
      if (!this.wanted) return;
      const gain = ctx.createGain();
      gain.connect(this.master);
      const start = ctx.currentTime + 0.08;
      this.playing = { name: this.wanted, gain, beat: 60 / SONGS[this.wanted].bpm, parts: buildParts(SONGS[this.wanted]).map((p) => ({ ...p, i: 0, next: start })) };
    }
    const song = this.playing;
    if (!song) return;
    song.parts.forEach((p) => {
      if (p.next < ctx.currentTime - 0.2) p.next = ctx.currentTime;
      while (p.next < ctx.currentTime + 0.2) {
        const n = p.notes[p.i];
        const len = n.d * song.beat;
        if (p.wave === 'noise') { if (n.f < 0) this.hiss(p.next, 0.04, p.vol, song.gain); }
        else if (p.wave === 'piano') { if (n.f) this.piano(n.f, p.next, p.vol, song.gain); }
        else if (n.f) this.tone(n.f, p.next, len * 0.9, p.wave, p.vol, song.gain);
        p.next += len;
        p.i = (p.i + 1) % p.notes.length;
      }
    });
  },

  tone(freq, at, len, wave, vol, out, slideTo) {
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, at);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + len);
    g.gain.setValueAtTime(vol, at);
    g.gain.setValueAtTime(vol, at + len * 0.6);
    g.gain.exponentialRampToValueAtTime(0.001, at + len);
    osc.connect(g).connect(out);
    osc.start(at);
    osc.stop(at + len + 0.02);
  },

  // 鋼琴音色：琴槌敲下去瞬間發聲，再自然衰減；高頻泛音消失得比較快，低音的餘音比較長
  piano(freq, at, vol, out) {
    const long = Math.min(1.6, Math.max(0.7, 440 / freq));
    [[1, 1, 1], [2, 0.42, 0.6], [3, 0.18, 0.4], [4, 0.08, 0.25]].forEach(([ratio, level, decay]) => {
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      const len = long * decay;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio * (1 + 0.0004 * ratio * ratio), at);   // 琴弦泛音略微偏高
      g.gain.setValueAtTime(0.001, at);
      g.gain.exponentialRampToValueAtTime(vol * level, at + 0.006);
      g.gain.exponentialRampToValueAtTime(vol * level * 0.35, at + len * 0.3);
      g.gain.exponentialRampToValueAtTime(0.001, at + len);
      osc.connect(g).connect(out);
      osc.start(at);
      osc.stop(at + len + 0.02);
    });
  },

  hiss(at, len, vol, out) {
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    src.buffer = this.noise;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + len);
    src.connect(g).connect(out);
    src.start(at);
    src.stop(at + len);
  },

  // 音效：'lock' 方塊放好；'clear' 消行得分（n 越大越華麗）
  sfx(type, n = 1) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled) return;
    const t = this.ctx.currentTime;
    if (type === 'lock') {
      this.tone(220, t, 0.09, 'square', 0.16, this.master, 70);
      this.hiss(t, 0.05, 0.12, this.master);
    }
    if (type === 'clear') {
      const notes = [523, 659, 784, 1047, 1319, 1568, 2093].slice(0, 3 + Math.min(4, n));
      notes.forEach((f, i) => this.tone(f, t + 0.06 + i * 0.065, 0.13, 'square', 0.13, this.master));
    }
  }
};

['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach((ev) => window.addEventListener(ev, () => Sound.unlock(), true));
document.addEventListener('visibilitychange', () => {
  if (!Sound.ctx) return;
  if (document.hidden) Sound.ctx.suspend();
  else Sound.ctx.resume();
});
