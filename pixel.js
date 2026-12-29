// ==========================================
// 8-bit 美術元件與共用工具
// ==========================================
const PIXEL_FONT = 'Cubic11';

// 階梯狀缺角的像素矩形（沿用目前的 fill / stroke）
function pxRect(x, y, w, h, r = 8) {
  const s = r >= 12 ? 4 : r >= 6 ? 3 : 2;
  if (w < s * 6 || h < s * 6) return rect(x, y, w, h);
  const X = x + w, Y = y + h, a = s * 2;
  beginShape();
  [[x + a, y], [X - a, y], [X - a, y + s], [X - s, y + s], [X - s, y + a], [X, y + a],
   [X, Y - a], [X - s, Y - a], [X - s, Y - s], [X - a, Y - s], [X - a, Y], [x + a, Y],
   [x + a, Y - s], [x + s, Y - s], [x + s, Y - a], [x, Y - a], [x, y + a], [x + s, y + a],
   [x + s, y + s], [x + a, y + s]].forEach(([px, py]) => vertex(px, py));
  endShape(CLOSE);
}

// 像素面板的硬陰影
function pxShadow(x, y, w, h, off = 6) {
  push();
  noStroke(); fill(0, 0, 0, 140);
  pxRect(x + off, y + off, w, h, 12);
  pop();
}

// 8-bit 方塊：黑框、亮面、暗面、高光點
function drawPixelBlock(x, y, size, hexColor, alphaVal = 255) {
  push();
  noStroke();
  const c = color(hexColor);
  const u = max(1, floor(size / 8));
  x = round(x); y = round(y); size = round(size);
  fill(0, 0, 0, alphaVal); rect(x, y, size, size);
  c.setAlpha(alphaVal);
  fill(c); rect(x + 1, y + 1, size - 2, size - 2);
  fill(255, 255, 255, alphaVal * 0.45);
  rect(x + 1, y + 1, size - 2, u);
  rect(x + 1, y + 1, u, size - 2);
  fill(0, 0, 0, alphaVal * 0.35);
  rect(x + 1, y + size - u - 1, size - 2, u);
  rect(x + size - u - 1, y + 1, u, size - 2);
  if (size >= 10) { fill(255, 255, 255, alphaVal * 0.7); rect(x + u * 2, y + u * 2, u * 2, u); rect(x + u * 2, y + u * 2, u, u * 2); }
  pop();
}

// 用字串畫像素圖（每個字元是一格）
function drawSprite(rows, palette, cx, cy, px) {
  push();
  noStroke();
  const x0 = cx - rows[0].length * px / 2, y0 = cy - rows.length * px / 2;
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (palette[ch]) { fill(palette[ch]); rect(floor(x0 + i * px), floor(y0 + j * px), ceil(px), ceil(px)); }
  }));
  pop();
}

function label(str, x, y, size, col = '#FFFFFF', align = CENTER) {
  push();
  noStroke(); fill(col); textSize(size); textAlign(align, CENTER); text(str, x, y);
  pop();
}

// 可指定種子的亂數：連線雙方拿到相同的方塊順序
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 排行榜與設定（localStorage）
const Store = {
  get(key, fallback) {
    try { const v = localStorage.getItem('tetris.' + key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('tetris.' + key, JSON.stringify(value)); } catch (e) { /* 無痕模式 */ }
  },
  ranks(mode) { return this.get('rank.' + mode, []); },
  addRank(mode, score) {
    const entry = { id: Date.now() + Math.random(), name: this.get('name', '玩家'), score, date: new Date().toLocaleDateString('zh-TW') };
    const list = this.ranks(mode).concat(entry).sort((a, b) => b.score - a.score).slice(0, 10);
    this.set('rank.' + mode, list);
    const pos = list.findIndex((e) => e.id === entry.id);
    return { mode, id: entry.id, rank: pos < 0 ? 0 : pos + 1 };
  },
  renameRank(mode, id, name) {
    const list = this.ranks(mode);
    const e = list.find((x) => x.id === id);
    if (e) { e.name = name; this.set('rank.' + mode, list); }
  }
};
