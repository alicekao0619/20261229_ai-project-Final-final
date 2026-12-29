// ==========================================
// 連線對戰：大廳、同步、勝負判定
// ==========================================
let match = null;          // 目前的對戰；null 代表單人
let netMode = 'CLASSIC';
let lobbyOppName = '對手';
let rematch = { me: false, opp: false };

const isDesktop = () => window.matchMedia('(pointer: fine)').matches && window.innerWidth >= 900;
// 電腦螢幕：雙方左右並排；手機、平板：對手縮在右上角
const isOnlineWide = () => !!match && isDesktop();

function showLobby(message = '') {
  gameState = 'LOBBY';
  Net.close();
  const panel = $('panel');
  panel.innerHTML = '';
  panel.classList.remove('hidden');
  const box = el('div', undefined, 'box');

  const name = el('input');
  name.type = 'text'; name.id = 'netName'; name.maxLength = 8; name.placeholder = '你的暱稱';
  name.value = Store.get('name', '');

  const tabs = el('div', undefined, 'row');
  MODES.forEach((m) => {
    const t = el('button', m.title.replace('模式', ''), 'tab' + (m.id === netMode ? ' active' : ''));
    t.onclick = () => {
      netMode = m.id;
      [...tabs.children].forEach((c) => c.classList.toggle('active', c === t));
    };
    tabs.append(t);
  });

  const code = el('input');
  code.type = 'text'; code.id = 'roomCode'; code.inputMode = 'numeric'; code.maxLength = 4; code.placeholder = '4 位房號';
  const joinRow = el('div', undefined, 'row');
  joinRow.append(code, btn('加入房間', joinRoom, 'primary'));

  const start = el('div', undefined, 'box-inner');
  start.id = 'lobbyStart';
  start.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:12px';
  start.append(el('p', '建立房間（選擇對戰模式）', 'note'), tabs, btn('建立房間', hostRoom, 'primary'),
    el('p', '或輸入朋友的房間號碼', 'note'), joinRow);

  const status = el('div', message);
  status.id = 'netStatus';
  box.append(el('h2', '連線對戰'), name, start, status, btn('返回首頁', goMenu));
  panel.append(box);
}

function myName() {
  const n = ($('netName')?.value || '').trim() || Store.get('name', '玩家');
  Store.set('name', n);
  return n;
}

async function hostRoom() {
  myName();
  $('lobbyStart').classList.add('hidden');
  $('netStatus').textContent = '建立房間中…';
  const code = await Net.host(() => { $('netStatus').textContent = '對手已加入！'; }, showLobby);
  if (!code || gameState !== 'LOBBY') return;
  const status = $('netStatus');
  status.textContent = MODES.find((m) => m.id === netMode).title + '・房間號碼';
  status.append(el('span', code, 'code'), '等待對手加入…');
}

function joinRoom() {
  const code = $('roomCode').value.trim();
  if (!/^\d{4}$/.test(code)) { $('netStatus').textContent = '請輸入 4 位數房號'; return; }
  const name = myName();
  $('lobbyStart').classList.add('hidden');
  $('netStatus').textContent = '連線中…';
  Net.join(code, () => {
    $('netStatus').textContent = '已加入，等待開始…';
    Net.send({ t: 'hello', name });
  }, showLobby);
}

function hostStart() {
  const seed = Math.floor(Math.random() * 2 ** 31);
  Net.send({ t: 'start', mode: netMode, seed, name: Store.get('name', '玩家') });
  startMatch(netMode, seed);
}

function startMatch(mode, seed) {
  endMatch();
  closePanel();
  closeDialog();
  document.activeElement?.blur();
  rematch = { me: false, opp: false };
  match = {
    mode, oppName: lobbyOppName, ended: false, meDead: false,
    opp: { board: '', score: 0, dead: false, task: '' }
  };
  // 用 setInterval 傳送，切到背景分頁也不會中斷
  match.timer = setInterval(sendState, 120);
  if (mode === 'BLAST') { initBlastGame(seed); gameState = 'BLAST'; }
  else { playMode = mode; initClassicGame(seed); gameState = 'CLASSIC_PLAY'; }
}

function endMatch() {
  if (match) clearInterval(match.timer);
  match = null;
}

const myScore = () => (match.mode === 'BLAST' ? blast.score : score);

function boardSnapshot() {
  if (match.mode === 'BLAST') return blast.grid.map((r) => r.map((c) => (c ? BLAST_COLORS.indexOf(c) : '.')).join('')).join('');
  const view = board.map((r) => [...r]);
  if (currentPiece && !isGameOver) {
    currentPiece.matrix.forEach((row, r) => row.forEach((v, c) => {
      const y = currentPiece.y + r;
      if (v && y >= 0) view[y][currentPiece.x + c] = currentPiece.color;
    }));
  }
  return view.map((r) => r.map((c) => (c ? NET_COLORS.indexOf(c) : '.')).join('')).join('');
}

function sendState() {
  if (!match) return;
  Net.send({ t: 'state', board: boardSnapshot(), score: myScore(), task: chaos?.task ? TASKS[chaos.task.id].name : '' });
}

function drawOpponent(r, cols, rows, wide) {
  const o = match.opp, palette = match.mode === 'BLAST' ? BLAST_COLORS : NET_COLORS;
  const w = r.cell * cols, h = r.cell * rows;
  push();
  fill('#0D1220'); stroke('#7FE3FF'); strokeWeight(2);
  rect(r.x - 3, r.y - 3, w + 6, h + 6);
  pop();
  for (let i = 0; i < o.board.length; i++) {
    const c = palette[o.board[i]];
    if (c) drawPixelBlock(r.x + (i % cols) * r.cell, r.y + Math.floor(i / cols) * r.cell, r.cell, c);
  }
  const status = o.dead ? '已出局' : o.task ? `處理「${o.task}」中` : '';
  if (wide) {
    label(`${match.oppName}　分數 ${o.score}`, r.x + w / 2, r.y - (match.mode === 'BLAST' ? 26 : 18), 18, '#7FE3FF');
    if (status) label(status, r.x + w / 2, r.y + 20, 15, '#FFD740');
    push(); stroke(255, 255, 255, 50); strokeWeight(3); line(width / 2, backButton.y + backButton.h + 8, width / 2, height - 8); pop();
  } else {
    label(`${match.oppName} ${o.score}`, r.x + w + 3, r.y - 11, 11, '#7FE3FF', RIGHT);
    if (status) {
      push(); noStroke(); fill(0, 0, 0, 200); rect(r.x, r.y + h / 2 - 9, w, 18); pop();
      label(o.dead ? '出局' : '任務中', r.x + w / 2, r.y + h / 2, 11, '#FFD740');
    }
  }
}

function onMyGameOver(finalScore) {
  match.meDead = true;
  chaos?.clear();
  Net.send({ t: 'dead', score: finalScore });
  judge();
}

// 勝負一律由房主判定，避免兩邊結果不一致
function judge() {
  if (!match || !Net.isHost || match.ended) return;
  const me = match.meDead, op = match.opp.dead, a = myScore(), b = match.opp.score;
  let r = null;
  if (match.mode !== 'BLAST') {
    if (me) r = 'lose'; else if (op) r = 'win';
  } else if (me && op) r = a > b ? 'win' : a < b ? 'lose' : 'draw';
  else if (me && b > a) r = 'lose';
  else if (op && a > b) r = 'win';
  if (r) { Net.send({ t: 'result', result: r }); finishMatch(r); }
}

function finishMatch(result) {
  if (!match || match.ended) return;
  match.ended = true;
  chaos?.clear();
  blastDrag = null;
  const title = { win: '你贏了！', lose: '你輸了…', draw: '平手！' }[result];
  showDialog(title, `你的分數：${myScore()}\n${match.oppName}的分數：${match.opp.score}`, [
    ['再戰一場', (e) => {
      e.target.disabled = true;
      e.target.textContent = '等待對手…';
      rematch.me = true;
      Net.send({ t: 'rematch' });
      if (Net.isHost && rematch.opp) hostStart();
    }, true],
    ['返回首頁', goMenu]
  ]);
}

Net.onData = (d) => {
  if (d.t === 'hello' && Net.isHost) { lobbyOppName = String(d.name).slice(0, 8); hostStart(); }
  else if (d.t === 'start' && !Net.isHost) { lobbyOppName = String(d.name).slice(0, 8); netMode = d.mode; startMatch(d.mode, d.seed); }
  else if (d.t === 'full') showLobby('這個房間已經滿了');
  else if (d.t === 'rematch') {
    rematch.opp = true;
    if (Net.isHost && rematch.me) hostStart();
    else if (!rematch.me) $('dialog').querySelector('p').textContent += '\n對手想再戰一場！';
  } else if (match) {
    if (d.t === 'state') { Object.assign(match.opp, { board: d.board, score: d.score, task: d.task }); judge(); }
    if (d.t === 'garbage' && match.mode !== 'BLAST' && !match.ended) pendingGarbage += d.n;
    if (d.t === 'dead') { match.opp.dead = true; match.opp.score = d.score; judge(); }
    if (d.t === 'result' && !Net.isHost) finishMatch({ win: 'lose', lose: 'win', draw: 'draw' }[d.result]);
  }
};

Net.onClose = () => {
  if (!match) return showLobby('對手已離線');
  match.ended = true;
  chaos?.clear();
  showDialog('連線中斷', '對手已離開或網路中斷', [['返回首頁', goMenu, true]]);
};
