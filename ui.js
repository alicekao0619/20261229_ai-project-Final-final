// ==========================================
// DOM 視窗：排行榜、對話框、名稱輸入
// ==========================================
const $ = (id) => document.getElementById(id);

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function btn(text, onClick, cls = '') {
  const b = el('button', text, 'btn ' + cls);
  b.onclick = onClick;
  return b;
}

// 右上角的聲音開關
(() => {
  const b = $('soundBtn');
  const show = () => { b.classList.toggle('off', !Sound.enabled); b.title = Sound.enabled ? '關閉聲音' : '開啟聲音'; };
  b.onclick = () => { Sound.toggle(); b.blur(); show(); };
  show();
})();

function closePanel() { $('panel').classList.add('hidden'); $('panel').innerHTML = ''; }
function closeDialog() { $('dialog').classList.add('hidden'); }

function showDialog(title, message, buttons, extra) {
  const card = $('dialog').firstElementChild;
  card.innerHTML = '';
  card.append(el('h2', title), el('p', message));
  if (extra) card.append(extra);
  const row = el('div', undefined, 'row');
  buttons.forEach(([text, fn, primary]) => row.append(btn(text, fn, primary ? 'primary' : '')));
  card.append(row);
  $('dialog').classList.remove('hidden');
}

// 上榜時讓玩家改名字
function nameEditor(rec) {
  const box = el('div', '排行榜名稱');
  const input = el('input');
  input.type = 'text';
  input.maxLength = 8;
  input.value = Store.get('name', '玩家');
  input.oninput = () => {
    const name = input.value.trim() || '玩家';
    Store.set('name', name);
    Store.renameRank(rec.mode, rec.id, name);
  };
  box.append(el('br'), input);
  return box;
}

function removeRankName() { document.querySelector('.rankname')?.remove(); }

function showRankName(rec, x, y) {
  removeRankName();
  const box = nameEditor(rec);
  box.className = 'rankname';
  box.prepend(`排行榜第 ${rec.rank} 名！`);
  box.style.left = x + 'px';
  box.style.top = y + 'px';
  document.body.append(box);
}

function showRanks(mode = 'CLASSIC') {
  gameState = 'RANKS';
  const panel = $('panel');
  panel.innerHTML = '';
  panel.classList.remove('hidden');
  const box = el('div', undefined, 'box');
  const tabs = el('div', undefined, 'row');
  MODES.forEach((m) => {
    const t = el('button', m.title.replace('模式', ''), 'tab' + (m.id === mode ? ' active' : ''));
    t.onclick = () => showRanks(m.id);
    tabs.append(t);
  });
  const list = el('ol');
  const ranks = Store.ranks(mode);
  ranks.forEach((r, i) => {
    const li = el('li');
    li.append(el('span', String(i + 1)), el('span', r.name), el('span', String(r.score)), el('small', r.date));
    list.append(li);
  });
  box.append(el('h2', '排行榜'), tabs, ranks.length ? list : el('p', '還沒有紀錄，快去玩一場！', 'note'),
    el('p', '紀錄保存在這台裝置的瀏覽器中', 'note'), btn('返回首頁', goMenu));
  panel.append(box);
}

function showBlastResult(score, rec) {
  showDialog('遊戲結束', `最終分數：${score}${rec?.rank ? `\n排行榜第 ${rec.rank} 名！` : ''}`, [
    ['再玩一局', () => { closeDialog(); initBlastGame(); }, true],
    ['返回首頁', goMenu]
  ], rec?.rank ? nameEditor(rec) : null);
}
