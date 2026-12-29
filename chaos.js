// ==========================================
// 胡鬧模式的小任務
// ==========================================
// group 相同的任務是同一種玩法的不同版本；隨機出題時先抽玩法，再抽版本
const TASKS = {
  ads:      { group: 'ads',  name: '廣告彈窗', hint: '按廣告右上角的叉叉，把視窗全部關掉！' },
  ink:      { group: 'wipe', name: '章魚噴墨', hint: '用抹布碰章魚把牠趕走，把墨水擦乾淨就過關！' },
  boba:     { group: 'wipe', name: '打翻珍奶', hint: '用抹布碰杯子把它收走，把奶茶擦乾淨就過關！' },
  chalk:    { group: 'wipe', name: '粉筆塗鴉', hint: '按住板擦拖曳，把粉筆字擦乾淨就過關！' },
  ice:      { group: 'ice',  name: '畫面結凍', hint: '方塊動不了但還在掉！快速連點畫面破冰！' },
  dino:     { group: 'run',  name: '恐龍暴走', hint: '恐龍群通過中！撐住，繼續玩！' },
  horse:    { group: 'run',  name: '賽馬衝刺', hint: '賽馬群衝過來了！撐住，繼續玩！' },
  safari:   { group: 'run',  name: '動物遷徙', hint: '動物大遷徙過境中！撐住，繼續玩！' },
  scam:     { group: 'scam', name: '詐騙訊息', hint: '在聊天室打字回覆 2 次（打什麼都行），讓詐騙犯良心發現！' },
  meteor:   { group: 'fly',  name: '流星雨',   hint: '流星雨來襲！看清楚方塊，別分心！' },
  rocket:   { group: 'fly',  name: '火箭升空', hint: '火箭大軍飛過！看清楚方塊，別分心！' },
  baseball: { group: 'fly',  name: '全壘打',   hint: '全壘打大放送！小心滿天棒球！' },
  tilt:     { group: 'tilt', name: '畫面傾斜', hint: '' }
};
const TASK_GROUPS = [...new Set(Object.values(TASKS).map((t) => t.group))];
const variantsOf = (group) => Object.keys(TASKS).filter((id) => TASKS[id].group === group);

const ADS = [
  { title: '健康小知識', head: '一天一蘋果', text: '醫生遠離我' },
  { title: '競選廣告（虛構）', head: '請支持 99 號候選人', text: '方塊黨 方大塊\n讓每一行都消得掉！' },
  { title: '限時特賣', head: '超值優惠！！', text: '請撥打以下電話\n0800-000-000' },
  { title: '恭喜', head: '您是第 10000 位訪客', text: '獲得空氣一罐' },
  { title: '遊戲推薦', head: '一刀 999 級', text: '是兄弟就來疊方塊' },
  { title: '美食快訊', head: '珍奶買一送一', text: '限時 0.5 秒\n手腳要快' },
  { title: '房產情報', head: '方塊豪宅熱銷中', text: '格局方正\n只缺一條長條' },
  { title: '學習廣告', head: '三天學會疊方塊', text: '學不會\n再學三天' },
  { title: '系統提示（假的）', head: '您的電量剩 101%', text: '請立即關閉本廣告' }
];

// 粉筆塗鴉的內容（每次各抽一個）
const CHALK = [
  ['床前明月光，疑是地上霜', '春眠不覺曉，處處聞啼鳥', '白日依山盡，黃河入海流', '欲窮千里目，更上一層樓'],
  ['a² + b² = c²', 'x = [-b±√(b²-4ac)] / 2a', 'E = mc²', '(a+b)² = a²+2ab+b²'],
  ['2H₂ + O₂ → 2H₂O', 'C₆H₁₂O₆', 'CaCO₃ → CaO + CO₂', 'NaOH + HCl → NaCl + H₂O'],
  ['S + have/has + p.p.', 'If I were you, I would...', 'be used to + V-ing', 'Not only A but also B']
];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// ---------- 像素圖（動物都面向左邊） ----------
const OCTOPUS = [
  '....KKKKKK....', '..KKPPPPPPKK..', '.KPPPPPPPPPPK.', '.KPWWPPPPWWPK.', 'KPPWBPPPPWBPPK',
  'KPPPPPPPPPPPPK', 'KPPPPPDDPPPPPK', '.KPPPPPPPPPPK.', 'KPPKPPKKPPKPPK', 'KPK.KPK.KPK.KP', '.K...K...K...K'];
const CUP = [   // 倒下的珍珠奶茶杯
  '.........KK.....', '.......KKRK.....', '..KKKKKKRKKKKK..', '.KWWWWWWRWWWWKK.', 'KTTTTTTTTTTTTWWK',
  'KTTTTTTTTTTTTWWK', 'KTBBTTTTBBTTTWWK', '.KBBTBBTBBTTKKK.', '..KKKKKKKKKKK...'];
const DINO = [
  '.KKKKKK.........', 'KGGWKGGK........', 'KGGGGGGK........', 'KKKKKGGK........', '....KGGK......KK',
  '....KGGGKKKKKGGK', '..KKKGGGGGGGGGK.', '.....KGGGGGGKK..', '.....KGGKKGGK...', '.....KGK..KGK...', '....KKK..KKK....'];
const HORSE = [   // 含騎師
  '.........KKK....', '........KRRRK...', '.......KKSSK....', '..KK..KRRRRK....', '.KGGKKMKRRKK....',
  'KGWGGMMKKWWKKKK.', 'KGGGGGMGGGGGGMMK', '.KKKGGGGGGGGGKMM', '....KGGGGGGGGK.K', '....KGKKKKKGGK..',
  '...KGK.....KGK..', '...KK.......KK..'];
const ELEPHANT = [
  '.......KKKKKKK....', '....KKKGGGGGGGKK..', '...KGGGGKKKGGGGGK.', '..KGWKGKLLLKGGGGGK', '..KGGGGKLLLKGGGGKK',
  '.KGGGGGKLLKGGGGGKK', '.KGKKGGGKKGGGGGGK.', 'KGK.KWKGGGGGGGGGK.', 'KGK..KKGGKKKKGGGK.', 'KGK...KGGK..KGGK..',
  '.K....KGGK..KGGK..', '......KKKK..KKKK..'];
const GIRAFFE = [
  '..K.K.......', '..KYKK......', '.KYYYYK.....', 'KYWKYYK.....', 'KKKKYBK.....', '...KYYK.....',
  '...KBYK.....', '...KYYK.....', '...KYBK.....', '...KYYKKKK..', '...KYBYYBYK.', '...KBYYBYYKK',
  '...KYYBYYBKK', '...KYKKKKYKK', '...KYK..KYK.', '...KYK..KYK.', '...KBK..KBK.', '...KKK..KKK.'];
const LION = [
  '..KKKKKK........', '.KMMMMMMK.......', 'KMMYYYYMMK......', 'KMYWKYYYMK......', 'KMYYYYYYMKKKKK.M',
  'KMKKYYYMMYYYYKMM', '.KMMYYMMYYYYYKK.', '..KMMMMYYYYYYK..', '....KYKKKKKYYK..', '...KYK.....KYK..', '...KKK.....KKK..'];
const ROCKET = [
  '......KKKKKK....', '....KKWWWWWWKRR.', '..KKRWWKKWWWKRRK', '.KRRRWKBBKWWKOOK', '..KKRWWKKWWWKRRK',
  '....KKWWWWWWKRR.', '......KKKKKK....'];
const BALL = [
  '..KKKKK..', '.KRWWWRK.', 'KWWRWRWWK', 'KWWRWRWWK', 'KWWRWRWWK', 'KWWRWRWWK', 'KWWRWRWWK', '.KRWWWRK.', '..KKKKK..'];
const RAG = [
  'KKKKKKKKKKKK', 'KYYRYYRYYRYK', 'KRRRRRRRRRRK', 'KYYRYYRYYRYK', 'KYYRYYRYYRYK', 'KRRRRRRRRRRK', 'KYYRYYRYYRYK', 'KKKKKKKKKKKK'];

const ERASER = [   // 板擦：上面是木頭握柄，下面是沾了粉筆灰的絨布
  '...KKKKKKKKKK...', '..KLLLLLLLLLLK..', '..KWWWWWWWWWWK..', 'KKKKKKKKKKKKKKKK', 'KWWWWWWWWWWWWWWK',
  'KDDDDDDDDDDDDDDK', 'KKKKKKKKKKKKKKKK', 'KFGFFGFFGFFGFFFK', 'KFFFFFFFFFFFFFFK', '.KCKKCCKKCKKCCK.'];

const HERDS = {
  dino: () => ({ rows: DINO, pal: { K: '#000', G: pick(['#6fcf5b', '#e8964a', '#5bbfd0']), W: '#fff' }, s: rand(0.18, 0.32) }),
  horse: () => ({ rows: HORSE, pal: { K: '#000', G: pick(['#a5622d', '#6b4226', '#c98d4b', '#8c8c94']), M: '#3a2414', W: '#fff', R: pick(['#e23b3b', '#3b7be2', '#f2c530', '#8a4fd0']), S: '#f3c9a0' }, s: rand(0.2, 0.3) }),
  safari: (i) => [
    () => ({ rows: ELEPHANT, pal: { K: '#000', G: '#9aa3b8', L: '#c4a5b5', W: '#fff' }, s: rand(0.32, 0.42) }),
    () => ({ rows: GIRAFFE, pal: { K: '#000', Y: '#f2c14e', B: '#8a5426', W: '#fff' }, s: rand(0.22, 0.28) }),
    () => ({ rows: LION, pal: { K: '#000', Y: '#e8a840', M: '#9a4f1c', W: '#fff' }, s: rand(0.24, 0.3) })
  ][i % 3]()
};

const WIPE_W = 30, WIPE_H = 60;   // 要擦掉的東西以像素格表示
const WIPE_GOAL = 0.9;
const BRUSH = 0.15;               // 抹布範圍（以棋盤寬為單位）

class Chaos {
  // ui: { popupLayer, hint, stage }；board(): 回傳目前棋盤在畫布上的位置
  constructor(ui, board) {
    this.ui = ui;
    this.board = board;
    this.task = null;
    this.bag = [];
    this.wait = 4000;   // 開局後第一個小任務的等待時間（毫秒）
    this.unlockAt = 0;
  }

  get frozen() { return this.task?.id === 'ice'; }

  // 結凍或傾斜時玩家會狂點畫面，先停用暫存、暫停、重來等按鈕（結束後再多擋一下）
  get locksButtons() {
    return this.task?.id === 'ice' || this.task?.id === 'tilt' || performance.now() < this.unlockAt;
  }

  nextId() {
    if (!this.bag.length) this.bag = TASK_GROUPS.slice().sort(() => Math.random() - 0.5);
    return pick(variantsOf(this.bag.pop()));
  }

  start(id) {
    this.clear();
    const t = this.task = { id, group: TASKS[id].group, time: 0 };
    let hint = TASKS[id].hint;
    if (t.group === 'ads') this.startAds(t);
    if (t.group === 'wipe') this.startWipe(t);
    if (t.group === 'ice') { t.power = 0; t.cracks = []; }
    if (t.group === 'run') {
      t.dur = 5200;
      t.dir = Math.random() < 0.5 ? -1 : 1;   // -1：往左跑，1：往右跑
      const count = id === 'safari' ? 9 : 11;
      t.herd = Array.from({ length: count }, (_, i) => ({ ...HERDS[id](i), delay: i * (3100 / count) + rand(0, 200), y: rand(0.3, 0.9) }));
    }
    if (t.group === 'fly') {
      t.dur = 6500;
      t.dir = Math.random() < 0.5 ? -1 : 1;
      t.things = [];
    }
    if (t.group === 'scam') this.startScam(t);
    if (t.group === 'tilt') {
      t.dir = Math.random() < 0.5 ? -1 : 1;   // -1：向左傾
      t.left = 8;
      hint = t.dir < 0 ? '畫面往左傾了！連點畫面的「右半邊」扶正 →' : '畫面往右傾了！← 連點畫面的「左半邊」扶正';
    }
    this.ui.hint.textContent = hint;
    this.ui.hint.classList.remove('hidden');
  }

  finish() {
    if (this.task?.id === 'ice' || this.task?.id === 'tilt') this.unlockAt = performance.now() + 700;
    this.clear();
    this.wait = rand(3000, 6000);   // 過關後到下一個小任務的間隔，數字越小越頻繁
  }

  clear() {
    if (this.task?.timer) clearTimeout(this.task.timer);
    this.task?.layer?.remove();
    this.task = null;
    this.ui.popupLayer.innerHTML = '';
    this.ui.hint.classList.add('hidden');
    this.ui.stage.style.transform = '';
  }

  update(dt) {
    const t = this.task;
    if (!t) {
      if ((this.wait -= dt) <= 0) this.start(this.nextId());
      return;
    }
    t.time += dt;
    if (t.group === 'ice') t.power = Math.max(0, t.power - dt * 0.00012);   // 點太慢冰會重新結起來
    if (t.group === 'run') {
      const k = Math.min(1, t.time / 300, (t.dur - t.time) / 300);
      this.ui.stage.style.transform = `translateY(${Math.sin(t.time / 75) * 22 * Math.max(0, k)}px)`;
    }
    if (t.group === 'tilt') {
      t.angle = (t.angle || 0);
      const target = t.dir * 17 * (t.left / 8);
      t.angle += (target - t.angle) * Math.min(1, dt / 120);
      this.ui.stage.style.transform = `rotate(${t.angle}deg) scale(${1 - Math.abs(t.angle) * 0.006})`;
    }
    if (t.group === 'fly') this.updateFly(t, dt);
    if (t.group === 'wipe') this.updateWipe(t, dt);
    if (this.task === t && t.dur && t.time >= t.dur) this.finish();
  }

  // ---------- 廣告 ----------
  startAds(t) {
    const layer = this.ui.popupLayer;
    const count = 3 + Math.floor(Math.random() * 5);   // 3 ~ 7 個
    const list = ADS.slice().sort(() => Math.random() - 0.5).slice(0, count);
    const tints = ['#fff7c9', '#d9f3ff', '#ffe0ec', '#e2ffd9', '#efe0ff', '#ffe8cc', '#ffffff'];
    t.open = list.length;
    list.forEach((ad, i) => {
      const el = document.createElement('div');
      el.className = 'ad';
      el.innerHTML = '<header><span></span><button aria-label="關閉">×</button></header><div class="body"><b></b><p></p></div>';
      el.querySelector('span').textContent = '廣告・' + ad.title;
      el.querySelector('b').textContent = ad.head;
      el.querySelector('p').textContent = ad.text;
      layer.appendChild(el);
      const maxX = Math.max(0, layer.clientWidth - el.offsetWidth - 8);
      const maxY = Math.max(0, layer.clientHeight - el.offsetHeight - 70);
      el.style.left = rand(0, maxX) + 'px';
      el.style.top = (maxY * (i + rand(0, 1)) / list.length) + 'px';
      el.style.background = tints[i];
      el.querySelector('button').onclick = () => {
        el.remove();
        if (--t.open === 0 && this.task === t) this.finish();
      };
    });
  }

  // ---------- 擦拭類：墨水 / 珍奶 / 粉筆 ----------
  startWipe(t) {
    t.cells = new Map();
    t.drag = null;
    if (t.id === 'chalk') {
      t.sketch = this.chalkLayout();
    } else {
      const centers = t.id === 'ink'
        ? [[0.5, 0.2], [0.3, 0.45], [0.7, 0.5], [0.4, 0.72], [0.68, 0.82]]
        : [[0.65, 0.3], [0.4, 0.46], [0.6, 0.62], [0.3, 0.74], [0.66, 0.84]];
      const blobs = [];
      centers.forEach(([x, y]) => {
        blobs.push({ x, y, r: rand(0.26, 0.34) });
        for (let i = 0; i < 6; i++) {
          const a = rand(0, TWO_PI), d = rand(0.25, 0.42);
          blobs.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.5, r: rand(0.04, 0.1) });
        }
      });
      for (let i = 0; i < WIPE_W; i++) for (let j = 0; j < WIPE_H; j++) {
        const u = (i + 0.5) / WIPE_W, v = (j + 0.5) / WIPE_H;
        if (blobs.some((b) => Math.hypot(u - b.x, (v - b.y) * 2) < b.r)) {
          t.cells.set(i + j * WIPE_W, { i, j, pearl: t.id === 'boba' && Math.random() < 0.05 });
        }
      }
      // 章魚與杯子要用抹布碰到才會離開
      t.mascot = { u: 0.5, v: t.id === 'ink' ? 0.3 : 0.2, leaving: false, rise: 0 };
    }
    if (t.id === 'chalk') this.buildChalk(t, this.board());
    t.total = t.cells.size;
  }

  // 決定每句話和塗鴉隨手寫在哪裡（用比例記錄，視窗縮放時位置不變）
  chalkLayout() {
    const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
    const colors = shuffle(['#ffffff', '#fff3a0', '#aee6ff', '#ffc4d8']);
    const marks = [];
    // 四句話打散到不同高度，左右位置、大小、角度都隨機
    const slots = shuffle([0.13, 0.36, 0.6, 0.82]);
    CHALK.map(pick).forEach((line, k) => {
      const parts = k === 0 ? line.split('，') : [line];   // 古詩分兩行
      const angle = rand(0.08, 0.3) * (Math.random() < 0.5 ? -1 : 1);
      const size = rand(0.11, 0.16), x = Math.random(), y = slots[k] + rand(-0.04, 0.04);
      parts.forEach((part, n) => marks.push({
        part, angle, size, color: colors[k],
        x: Math.min(1, Math.max(0, x + n * 0.25 - 0.12)),
        y: y + (n - (parts.length - 1) / 2) * 0.085
      }));
    });
    // 隨手畫的小塗鴉
    const doodles = shuffle(['star', 'spiral', 'wave', 'arrow', 'face']).slice(0, 4).map((type, k) => ({
      type, x: rand(0.18, 0.82), y: [0.25, 0.48, 0.71, 0.93][k] + rand(-0.03, 0.02),
      r: rand(0.07, 0.11), angle: rand(-0.5, 0.5), color: pick(colors)
    }));
    return { marks, doodles };
  }

  // 粉筆字畫在另一張圖上；擦掉哪一格，就把那一格清成透明
  buildChalk(t, b) {
    t.layer?.remove();
    const g = t.layer = createGraphics(Math.ceil(b.w), Math.ceil(b.h));
    g.pixelDensity(1);
    g.textFont(PIXEL_FONT);
    g.textAlign(CENTER, CENTER);
    t.sketch.marks.forEach((m) => {
      g.textSize(g.width * m.size);
      const size = g.width * m.size * Math.min(1, g.width * 0.82 / g.textWidth(m.part));
      g.textSize(size);
      // 旋轉後佔的寬度，確保整句都留在畫面內
      const half = (g.textWidth(m.part) * Math.cos(m.angle) + size * Math.abs(Math.sin(m.angle))) / 2 + 6;
      const c = color(m.color);
      c.setAlpha(110);
      g.push();
      g.translate(half + Math.max(0, g.width - half * 2) * m.x, g.height * m.y);
      g.rotate(m.angle);
      g.stroke(c); g.strokeWeight(Math.max(4, size * 0.35));
      g.fill(m.color);
      g.text(m.part, 0, 0);
      g.pop();
    });
    t.sketch.doodles.forEach((d) => this.drawDoodle(g, d));
    if (!t.total) {   // 第一次建立：找出有粉筆字的格子
      g.loadPixels();
      for (let i = 0; i < WIPE_W; i++) for (let j = 0; j < WIPE_H; j++) {
        let found = false;
        for (let y = Math.floor(j * g.height / WIPE_H); y < (j + 1) * g.height / WIPE_H && !found; y += 2)
          for (let x = Math.floor(i * g.width / WIPE_W); x < (i + 1) * g.width / WIPE_W && !found; x += 2)
            found = g.pixels[(y * g.width + x) * 4 + 3] > 60;
        if (found) t.cells.set(i + j * WIPE_W, { i, j });
      }
    } else {
      for (let i = 0; i < WIPE_W; i++) for (let j = 0; j < WIPE_H; j++)
        if (!t.cells.has(i + j * WIPE_W)) this.eraseChalk(t, i, j);
    }
  }

  drawDoodle(g, d) {
    const r = g.width * d.r;
    g.push();
    g.translate(g.width * d.x, g.height * d.y);
    g.rotate(d.angle);
    g.noFill(); g.stroke(d.color); g.strokeWeight(Math.max(3, r * 0.14));
    const path = (points) => {
      g.beginShape();
      points.forEach(([x, y]) => g.vertex(x * r, y * r));
      g.endShape();
    };
    if (d.type === 'star') path([[0, -1], [0.6, 0.8], [-0.95, -0.3], [0.95, -0.3], [-0.6, 0.8], [0, -1]]);
    if (d.type === 'spiral') path(Array.from({ length: 40 }, (_, i) => [Math.cos(i / 3) * i / 36, Math.sin(i / 3) * i / 36]));
    if (d.type === 'wave') path(Array.from({ length: 30 }, (_, i) => [i / 9 - 1.6, Math.sin(i / 2) * 0.35]));
    if (d.type === 'arrow') { path([[-1.3, 0.2], [-0.4, -0.15], [0.4, 0.1], [1.2, -0.2]]); path([[0.75, -0.5], [1.2, -0.2], [0.85, 0.25]]); }
    if (d.type === 'face') {
      g.circle(0, 0, r * 2);
      path([[-0.35, -0.35], [-0.35, -0.1]]); path([[0.35, -0.35], [0.35, -0.1]]);
      path([[-0.5, 0.25], [-0.2, 0.5], [0.2, 0.5], [0.5, 0.25]]);
    }
    g.pop();
  }

  eraseChalk(t, i, j) {
    const g = t.layer, cw = g.width / WIPE_W, ch = g.height / WIPE_H;
    g.erase(); g.noStroke();
    g.rect(Math.floor(i * cw), Math.floor(j * ch), Math.ceil(cw), Math.ceil(ch));
    g.noErase();
  }

  ragHome() {
    const b = this.board();
    return { x: Math.min(width - 40, b.x + b.w + 8), y: b.y + b.h - 40 };
  }

  mascotPos(t) {
    const b = this.board(), m = t.mascot;
    return { x: b.x + m.u * b.w, y: b.y + m.v * b.h - m.rise + (m.leaving ? 0 : Math.sin(t.time / 250) * 4) };
  }

  wipe(x, y) {
    const t = this.task, b = this.board();
    // 座標換成以「棋盤寬」為單位，沿拖曳路徑擦掉附近的格子
    const u1 = (x - b.x) / b.w, v1 = (y - b.y) / b.w;
    const u0 = t.drag.u ?? u1, v0 = t.drag.v ?? v1;
    t.drag.u = u1; t.drag.v = v1;
    const dx = u1 - u0, dy = v1 - v0, len = dx * dx + dy * dy || 1e-9;
    const ratio = b.h / b.w;
    t.cells.forEach((c, key) => {
      const su = (c.i + 0.5) / WIPE_W, sv = (c.j + 0.5) / WIPE_H * ratio;
      const k = Math.max(0, Math.min(1, ((su - u0) * dx + (sv - v0) * dy) / len));
      if (Math.hypot(su - u0 - dx * k, sv - v0 - dy * k) <= BRUSH) {
        t.cells.delete(key);
        if (t.layer) this.eraseChalk(t, c.i, c.j);
      }
    });
    if (t.mascot && !t.mascot.leaving) {
      const p = this.mascotPos(t);
      if (Math.hypot(x - p.x, y - p.y) < b.w * 0.3) t.mascot.leaving = true;
    }
    this.checkWiped(t);
  }

  wiped(t) { return 1 - t.cells.size / t.total; }

  checkWiped(t) {
    const gone = !t.mascot || t.mascot.rise > this.board().h;
    if (this.wiped(t) >= WIPE_GOAL && gone) this.finish();
  }

  updateWipe(t, dt) {
    if (t.mascot?.leaving) {
      t.mascot.rise += dt * 0.9;   // 往上逃走
      this.checkWiped(t);
    }
  }

  drawWipe(t) {
    const b = this.board(), cw = b.w / WIPE_W, ch = b.h / WIPE_H;
    push(); noStroke();
    if (t.id === 'chalk') {
      if (Math.abs(t.layer.width - Math.ceil(b.w)) > 1) this.buildChalk(t, b);
      image(t.layer, b.x, b.y, b.w, b.h);
    } else {
      const look = t.id === 'ink'
        ? { edge: '#9669DC', fleck: '#5A3C82', body: '#341852' }
        : { edge: '#E8BF8C', fleck: '#D9A978', body: '#B98456' };
      t.cells.forEach(({ i, j }) => {
        const edge = !t.cells.has(i - 1 + j * WIPE_W) || !t.cells.has(i + 1 + j * WIPE_W) ||
          !t.cells.has(i + (j - 1) * WIPE_W) || !t.cells.has(i + (j + 1) * WIPE_W);
        fill(edge ? look.edge : (i * 7 + j * 13) % 29 === 0 ? look.fleck : look.body);
        rect(floor(b.x + i * cw), floor(b.y + j * ch), ceil(cw), ceil(ch));
      });
      t.cells.forEach(({ i, j, pearl }) => {
        if (!pearl) return;
        const x = b.x + (i + 0.5) * cw, y = b.y + (j + 0.5) * ch;
        fill('#24120c'); circle(x, y, cw * 2.2);
        fill(255, 255, 255, 120); rect(x - cw * 0.55, y - cw * 0.55, cw * 0.4, cw * 0.4);
      });
    }
    pop();
    if (t.mascot && t.mascot.rise <= b.h) {
      const p = this.mascotPos(t);
      if (t.id === 'ink') {
        drawSprite(OCTOPUS, { K: '#000000', P: '#FF6F8B', W: '#FFFFFF', B: '#101010', D: '#B0304E' }, p.x, p.y, b.w * 0.5 / 14);
      } else {
        drawSprite(CUP, { K: '#000000', W: '#eef6ff', T: '#c8935f', B: '#24120c', R: '#e23b6a' }, p.x, p.y, b.w * 0.6 / 16);
      }
    }
    const p = t.drag || this.ragHome();
    if (t.id === 'chalk') this.drawEraser(p.x, p.y);
    else this.drawRag(p.x, p.y);
  }

  // ---------- 詐騙聊天室 ----------
  startScam(t) {
    const box = document.createElement('div');
    box.className = 'chat';
    box.innerHTML = '<header>超級好康王（陌生訊息）</header><div class="log"></div><form><input type="text" maxlength="30" placeholder="輸入回覆…" autocomplete="off"><button>傳送</button></form>';
    this.ui.popupLayer.appendChild(box);
    const log = box.querySelector('.log'), input = box.querySelector('input');
    const say = (text, me) => {
      const d = document.createElement('div');
      d.className = 'msg' + (me ? ' me' : '');
      d.textContent = text;
      log.appendChild(d);
      log.scrollTop = log.scrollHeight;
    };
    say('親愛的～恭喜你抽中一台黃金方塊機！');
    say('只要先匯 3,000 元手續費就能領取喔');
    let replies = 0;
    box.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text || replies >= 2) return;
      say(text, true);
      input.value = '';
      replies++;
      if (replies === 1) say('別猶豫啦！名額只剩 1 個，錯過就沒有了！快點快點～');
      else {
        say('……唉，跟你聊完我突然覺得好慚愧。我決定改過向善，回家種高麗菜了。掰掰');
        input.disabled = true;
        input.blur();
        t.timer = setTimeout(() => this.task === t && this.finish(), 1800);
      }
    };
    if (!window.matchMedia('(pointer: coarse)').matches) input.focus();
  }

  // ---------- 飛行物：流星 / 火箭 / 棒球 ----------
  updateFly(t, dt) {
    const spawning = t.time < t.dur - 1200;
    if (t.id === 'meteor' && spawning && Math.random() < dt / 70)
      t.things.push({ x: rand(0, width * 1.5), y: rand(-80, 0), vx: -0.65, vy: 1, v: rand(0.5, 1.1), r: rand(4, 13) });
    if (t.id === 'rocket' && spawning && Math.random() < dt / 260) {
      t.things.push({ x: t.dir < 0 ? width + 80 : -80, y: rand(height * 0.2, height), vx: t.dir, vy: -0.35, v: rand(0.35, 0.65), r: rand(4, 7), dir: t.dir });
    }
    if (t.id === 'baseball' && spawning && Math.random() < dt / 110) {
      const from = Math.random() < 0.5 ? -1 : 1;
      t.things.push({ x: from < 0 ? -30 : width + 30, y: rand(height * 0.6, height), vx: -from * rand(0.2, 0.55), vy: -rand(0.6, 1.1), v: 1, r: rand(3, 6), g: 0.0009, spin: rand(0, 4) });
    }
    t.things.forEach((o) => {
      if (o.g) o.vy += o.g * dt;
      o.x += o.vx * o.v * dt;
      o.y += o.vy * o.v * dt;
    });
  }

  drawFly(t) {
    push(); noStroke();
    t.things.forEach((o) => {
      if (t.id === 'meteor') {
        const u = Math.max(4, Math.round(o.r / 2) * 2);
        for (let i = 6; i > 0; i--) {
          fill(255, 190 - i * 18, 70, 210 - i * 28);
          rect(o.x + i * u * 0.65, o.y - i * u, u, u);
        }
        fill('#FFF6D0'); rect(o.x - u * 0.25, o.y - u * 0.25, u * 1.5, u * 1.5);
      } else if (t.id === 'rocket') {
        const px = o.r, back = -o.dir * px * 8;
        for (let i = 0; i < 5; i++) {   // 噴射火焰
          fill(255, 220 - i * 40, 40, 230 - i * 35);
          const s = px * (2.4 - i * 0.35);
          rect(o.x + back - o.dir * i * px * 1.8 - s / 2, o.y + i * px * 0.6 + px * 2 - s / 2 + rand(-2, 2), s, s);
        }
        push();
        translate(o.x, o.y);
        rotate(o.dir * -0.33);
        const rows = o.dir > 0 ? ROCKET.map((r) => [...r].reverse().join('')) : ROCKET;
        drawSprite(rows, { K: '#000', W: '#f4f6ff', R: '#e23b3b', B: '#5bc8ff', O: '#ff9a2e' }, 0, 0, px);
        pop();
      } else {
        push();
        translate(o.x, o.y);
        rotate(Math.floor(t.time / 90 + o.spin) * HALF_PI);
        drawSprite(BALL, { K: '#000', W: '#ffffff', R: '#e23b3b' }, 0, 0, o.r);
        pop();
      }
    });
    pop();
  }

  // ---------- 畫布上的效果與操作 ----------
  pointerDown(x, y, onCanvas) {
    const t = this.task;
    if (!t) return;
    if (t.group === 'ice') {
      t.power += 0.09;
      t.cracks.push(Array.from({ length: 6 }, () => ({ x, y, a: rand(0, TWO_PI), l: rand(20, 75) })));
      if (t.power >= 1) this.finish();
    } else if (t.group === 'tilt' && onCanvas) {
      const right = x > width / 2;
      t.left = right === (t.dir < 0) ? t.left - 1 : Math.min(8, t.left + 0.5);
      if (t.left <= 0) this.finish();
    } else if (t.group === 'wipe' && onCanvas && this.onWipeArea(x, y)) {
      t.drag = { x, y };
      this.wipe(x, y);
    }
  }

  pointerMove(x, y) {
    const t = this.task;
    if (t?.group === 'wipe' && t.drag) { t.drag.x = x; t.drag.y = y; this.wipe(x, y); }
  }

  pointerUp() { if (this.task?.drag) this.task.drag = null; }

  onWipeArea(x, y) {
    const b = this.board(), h = this.ragHome();
    return (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) || Math.hypot(x - h.x, y - h.y) < 60;
  }

  // 擦拭、敲冰、扶正時攔截方塊手勢，避免方塊亂轉
  blocksGesture(x, y) {
    const t = this.task;
    if (performance.now() < this.unlockAt) return true;
    if (!t) return false;
    if (t.group === 'ice' || t.group === 'tilt') return true;
    return t.group === 'wipe' && this.onWipeArea(x, y);
  }

  draw() {
    const t = this.task;
    if (!t) return;
    if (t.group === 'wipe') this.drawWipe(t);
    if (t.group === 'fly') this.drawFly(t);
    if (t.group === 'ice') {
      push(); noStroke();
      fill(160, 215, 255, 140 - t.power * 70); rect(0, 0, width, height);
      fill(255, 255, 255, 60);
      for (let i = 0; i < 40; i++) rect((i * 137) % width, (i * 211) % height, 12, 12);
      fill(255);
      t.cracks.forEach((c) => c.forEach((l) => {
        for (let d = 0; d < l.l; d += 5) {
          const a = l.a + (d > l.l / 2 ? 0.6 : 0);
          rect(floor((l.x + Math.cos(a) * d) / 4) * 4, floor((l.y + Math.sin(a) * d) / 4) * 4, 4, 4);
        }
      }));
      fill(10, 40, 80, 215); stroke(255); strokeWeight(3); pxRect(width / 2 - 115, height / 2 - 40, 230, 80, 12);
      noStroke();
      label('快速連點破冰！', width / 2, height / 2 - 14, 20);
      fill(255, 255, 255, 60); rect(width / 2 - 90, height / 2 + 10, 180, 14);
      fill('#7FE3FF');
      for (let i = 0; i < floor(min(1, t.power) * 18); i++) rect(width / 2 - 90 + i * 10, height / 2 + 10, 8, 14);
      pop();
    }
    if (t.group === 'run') {
      t.herd.forEach((d) => {
        const p = (t.time - d.delay) / 1900;
        if (p < 0 || p > 1) return;
        const size = d.s * Math.min(width, height);
        const travel = p * (width + size * 2);
        const rows = t.dir > 0 ? d.rows.map((r) => [...r].reverse().join('')) : d.rows;
        drawSprite(rows, d.pal, t.dir < 0 ? width + size - travel : travel - size,
          height * d.y - (Math.floor((t.time + d.delay) / 120) % 2) * 10, size / d.rows[0].length);
      });
    }
    if (t.group === 'tilt') {
      const x = t.dir < 0 ? width * 0.85 : width * 0.15;
      const a = 140 + 110 * Math.sin(t.time / 110);
      push(); noStroke(); fill(255, 216, 77, a * 0.25); rect(t.dir < 0 ? width / 2 : 0, 0, width / 2, height);
      fill(255, 216, 77, a);
      const ay = height * 0.55;
      rect(x - 8, ay - 34, 16, 26);
      for (let i = 0; i < 4; i++) rect(x - 24 + i * 6, ay - 8 + i * 6, 48 - i * 12, 6);
      pop();
      label(`還要 ${Math.ceil(t.left)} 下`, x, height * 0.55 + 42, 16, '#FFD740');
    }
  }

  drawEraser(x, y) {
    drawSprite(ERASER, { K: '#000000', W: '#d99a55', L: '#f0c080', D: '#8c5a2b', F: '#3b4252', G: '#5a6377', C: '#ffffff' }, x, y, 4.5);
    label('板擦', x, y + 30, 12, '#FFD740');
  }

  drawRag(x, y) {
    drawSprite(RAG, { K: '#000000', Y: '#E8C36A', R: '#B5542F' }, x, y, 5);
    label('抹布', x, y + 32, 12, '#FFD740');
  }
}
