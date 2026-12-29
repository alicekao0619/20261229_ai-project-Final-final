// ==========================================
// 消除模式：8×8 棋盤拖放方塊
// ==========================================
const BN = 8;
const BLAST_SHAPES = [
  '1', '11', '1/1', '111', '1/1/1', '1111', '1/1/1/1', '11111', '1/1/1/1/1',
  '11/11', '111/111', '11/11/11', '111/111/111',
  '10/11', '01/11', '11/10', '11/01',
  '100/100/111', '001/001/111', '111/100/100', '111/001/001',
  '10/10/11', '01/01/11', '11/10/10', '11/01/01', '100/111', '001/111', '111/100', '111/001',
  '111/010', '010/111', '10/11/10', '01/11/01',
  '110/011', '011/110', '10/11/01', '01/11/10'
].map(s => s.split('/').map(r => r.split('').map(Number)));
const BLAST_COLORS = ['#00E5FF', '#FFD740', '#E040FB', '#00E676', '#FF5252', '#448AFF', '#FF9100'];

class BlastGame {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.grid = Array.from({ length: BN }, () => Array(BN).fill(''));
    this.score = 0;
    this.lines = 0;
    this.combo = 0;
    this.over = false;
    this.flash = [];   // 消除時的閃光
    this.message = null;
    this.deal();
  }

  randomPiece() {
    const m = BLAST_SHAPES[Math.floor(this.rng() * BLAST_SHAPES.length)];
    return { m, type: BLAST_COLORS[Math.floor(this.rng() * BLAST_COLORS.length)] };
  }

  deal() {
    this.tray = [this.randomPiece(), this.randomPiece(), this.randomPiece()];
    // 保證新的一組至少有一個放得下
    if (!this.tray.some(p => this.fitsAnywhere(p.m))) {
      const small = BLAST_SHAPES.find(m => this.fitsAnywhere(m));
      if (small) this.tray[0].m = small;
    }
  }

  fits(m, col, row) {
    return m.every((r, y) => r.every((v, x) => {
      if (!v) return true;
      const gx = col + x, gy = row + y;
      return gx >= 0 && gy >= 0 && gx < BN && gy < BN && !this.grid[gy][gx];
    }));
  }

  fitsAnywhere(m) {
    for (let y = 0; y < BN; y++) for (let x = 0; x < BN; x++) if (this.fits(m, x, y)) return true;
    return false;
  }

  // 回傳放下這塊後會被消除的行與列
  linesAfter(m, col, row) {
    const filled = (x, y) => this.grid[y][x] || (m[y - row] && m[y - row][x - col]);
    const rows = [], cols = [];
    for (let i = 0; i < BN; i++) {
      if ([...Array(BN).keys()].every(x => filled(x, i))) rows.push(i);
      if ([...Array(BN).keys()].every(y => filled(i, y))) cols.push(i);
    }
    return { rows, cols };
  }

  place(index, col, row) {
    const p = this.tray[index];
    if (this.over || !p || !this.fits(p.m, col, row)) return false;
    const { rows, cols } = this.linesAfter(p.m, col, row);
    p.m.forEach((r, y) => r.forEach((v, x) => {
      if (v) { this.grid[row + y][col + x] = p.type; this.score += 1; }
    }));
    const n = rows.length + cols.length;
    if (n) {
      this.combo++;
      const gain = 10 * n * (n + 1) / 2 * this.combo;
      this.score += gain;
      this.lines += n;
      this.message = { text: (this.combo > 1 ? `連擊 ×${this.combo}  ` : '') + `+${gain}`, t: 900 };
      for (let y = 0; y < BN; y++) for (let x = 0; x < BN; x++)
        if (rows.includes(y) || cols.includes(x)) { this.grid[y][x] = ''; this.flash.push({ x, y, t: 350 }); }
    } else {
      this.combo = 0;
    }
    this.tray[index] = null;
    if (this.tray.every(t => !t)) this.deal();
    if (!this.tray.some(t => t && this.fitsAnywhere(t.m))) this.over = true;
    return true;
  }

  update(dt) {
    this.flash = this.flash.filter(f => (f.t -= dt) > 0);
    if (this.message && (this.message.t -= dt) <= 0) this.message = null;
  }

  snapshot() { return this.grid.map(r => r.map(c => c || '.').join('')).join(''); }
}

function drawBlastBoard(g, x, y, cell, drag) {
  push();
  pxShadow(x - 4, y - 4, cell * BN + 8, cell * BN + 8);
  fill('#0D1220'); stroke('#00E676'); strokeWeight(3);
  rect(x - 4, y - 4, cell * BN + 8, cell * BN + 8);
  noStroke();
  for (let r = 0; r < BN; r++) for (let c = 0; c < BN; c++) {
    fill(255, 255, 255, (r + c) % 2 ? 9 : 18);
    rect(x + c * cell + 1, y + r * cell + 1, cell - 2, cell - 2);
    if (g.grid[r][c]) drawPixelBlock(x + c * cell, y + r * cell, cell, g.grid[r][c]);
  }
  if (drag && drag.snap) {
    const m = drag.piece.m, { col, row } = drag.snap;
    const { rows, cols } = g.linesAfter(m, col, row);
    fill(255, 255, 255, 70);
    rows.forEach((i) => rect(x, y + i * cell, cell * BN, cell));
    cols.forEach((i) => rect(x + i * cell, y, cell, cell * BN));
    m.forEach((rr, j) => rr.forEach((v, i) => v && drawPixelBlock(x + (col + i) * cell, y + (row + j) * cell, cell, drag.piece.type, 120)));
  }
  // 消除時方塊碎成四個小像素飛散
  g.flash.forEach((f) => {
    const k = f.t / 350, s = cell * 0.4 * k, d = (1 - k) * cell * 0.5;
    fill(255, 255, 255, 255 * k);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) =>
      rect(x + (f.x + 0.5) * cell + dx * (s / 2 + d) - s / 2, y + (f.y + 0.5) * cell + dy * (s / 2 + d) - s / 2, s, s));
  });
  if (g.message) {
    stroke(0); strokeWeight(5); fill('#FFD740'); textAlign(CENTER, CENTER); textSize(cell * 0.7);
    text(g.message.text, x + cell * 4, y + cell * 4);
  }
  pop();
}

function drawBlastPiece(p, cx, cy, s, alpha = 255) {
  const w = p.m[0].length * s, h = p.m.length * s;
  p.m.forEach((r, y) => r.forEach((v, x) => v && drawPixelBlock(cx - w / 2 + x * s, cy - h / 2 + y * s, s, p.type, alpha)));
}

// ---------- 消除模式畫面 ----------
let blast = null;       // BlastGame
let blastDrag = null;
let blastDone = false;

function initBlastGame(seed) {
  blast = new BlastGame(seed ?? Math.floor(Math.random() * 2 ** 31));
  blastDrag = null;
  blastDone = false;
}

function blastLayout() {
  const wide = isOnlineWide();
  const paneW = wide ? width / 2 : width;
  const mini = match && !wide;
  const miniC = mini ? max(7, floor(min(width * 0.26, height * 0.16) / BN)) : 0;
  const headerH = backButton.y + backButton.h + 8;
  const top = headerH + (mini ? max(60, miniC * BN + 26) : 60);
  const cell = floor(min((paneW - 24) / BN, (height - top - 12) / (BN + 3.4), 72));
  const size = cell * BN;
  const y = top + max(0, (height - top - cell * (BN + 3.4)) / 2);
  const L = { wide, x: floor((paneW - size) / 2), y, size, cell };
  L.tray = [0, 1, 2].map((i) => ({ x: L.x + size * (i + 0.5) / 3, y: y + size + cell * 1.7, r: size / 6 }));
  if (wide) L.opp = { x: floor(width / 2 + (paneW - size) / 2), y, cell };
  else if (mini) L.mini = { x: width - miniC * BN - 12, y: headerH + 18, cell: miniC };
  return L;
}

function updateAndDrawBlast() {
  const L = blastLayout();
  blast.update(min(deltaTime, 100));
  if (blast.over && !blastDone) {
    blastDone = true;
    blastDrag = null;
    if (match) onMyGameOver(blast.score);
    else {
      const rec = blast.score > 0 ? Store.addRank('BLAST', blast.score) : null;
      const game = blast;
      setTimeout(() => {
        if (gameState !== 'BLAST' || blast !== game) return;
        showBlastResult(game.score, rec);
      }, 700);
    }
  }
  drawBackButton('#00E676');
  drawTopHeaderAndFullscreen(match ? '消除模式・對戰' : '消除模式');
  const hx = L.mini ? (L.mini.x - 8) / 2 : L.x + L.size / 2;
  label(`分數 ${blast.score}`, hx, L.y - 38, 24, '#FFD740');
  label(`已消除 ${blast.lines} 條`, hx, L.y - 14, 13, '#8E9BAE');
  drawBlastBoard(blast, L.x, L.y, L.cell, blastDrag);
  blast.tray.forEach((p, i) => {
    if (!p || blastDrag?.index === i) return;
    drawBlastPiece(p, L.tray[i].x, L.tray[i].y, floor(L.cell * 0.5), blast.fitsAnywhere(p.m) ? 255 : 70);
  });
  if (blastDrag) drawBlastPiece(blastDrag.piece, blastDrag.x, blastDrag.y - blastDrag.lift, L.cell, blastDrag.snap ? 110 : 230);
  if (match) {
    drawOpponent(L.opp || L.mini, BN, BN, !!L.opp);
    if (match.meDead && !match.ended) {
      push(); noStroke(); fill(13, 18, 32, 220); rect(L.x, L.y + L.size / 2 - 36, L.size, 72); pop();
      label('沒有位置可以放了\n等待對手結束…', L.x + L.size / 2, L.y + L.size / 2, 16);
    }
  }
}

function blastPointerDown(x, y, e) {
  if (!blast || blast.over || match?.ended) return;
  const L = blastLayout();
  const i = L.tray.findIndex((t, k) => blast.tray[k] && abs(x - t.x) < t.r && abs(y - t.y) < t.r * 1.3);
  if (i < 0) return;
  // 觸控時把方塊抬高，避免被手指擋住
  blastDrag = { index: i, piece: blast.tray[i], id: e.pointerId, lift: e.pointerType === 'mouse' ? 0 : L.cell * 2 };
  blastPointerMove(x, y, e);
}

function blastPointerMove(x, y, e) {
  const d = blastDrag;
  if (!d || d.id !== e.pointerId) return;
  const L = blastLayout(), m = d.piece.m;
  d.x = x; d.y = y;
  const col = Math.round((x - L.x) / L.cell - m[0].length / 2);
  const row = Math.round((y - d.lift - L.y) / L.cell - m.length / 2);
  d.snap = blast.fits(m, col, row) ? { col, row } : null;
}

function blastPointerUp(e) {
  const d = blastDrag;
  if (!d || d.id !== e.pointerId) return;
  const before = blast.lines;
  if (e.type === 'pointerup' && d.snap && blast.place(d.index, d.snap.col, d.snap.row)) {
    Sound.sfx('lock');
    if (blast.lines > before) Sound.sfx('clear', blast.lines - before);
  }
  blastDrag = null;
}
