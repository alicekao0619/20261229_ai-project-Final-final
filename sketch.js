// ==========================================
// 全域狀態與版面變數
// ==========================================
// 'MENU' | 'CLASSIC_INTRO' | 'BLAST_INTRO' | 'CHAOS_INTRO' | 'CLASSIC_PLAY' | 'BLAST' | 'LOBBY' | 'RANKS'
let gameState = 'MENU';
let playMode = 'CLASSIC';      // CLASSIC_PLAY 目前是哪種玩法：'CLASSIC' 或 'CHAOS'
let chaos = null;              // 胡鬧任務
let chaosTest = false;         // 任務測試模式
let extraButtons = [];         // 首頁的「連線對戰」「排行榜」
let introTestBtn = null;
let bagRng = null, garbageRng = null;
let pendingGarbage = 0;        // 對手送來、尚未加入的行數
let resultRecorded = false;
let playTime = 0;              // 這一局已經玩了多久（毫秒），用來讓下落速度慢慢加快
const GARBAGE_COLOR = '#8A8FA8';
const NET_COLORS = ['#00E5FF', '#448AFF', '#FF9100', '#FFD740', '#00E676', '#E040FB', '#FF5252', GARBAGE_COLOR];
let menuButtons = [];
let backButton = {};
let bgShapes = [];
let lastInputTime = 0;

// 模式設定資料
const MODES = [
  {
    id: 'CLASSIC',
    title: '下落式模式',
    desc: '經典方塊堆疊、旋轉與消行挑戰',
    accentColor: '#00E5FF',
    tag: 'CLASSIC'
  },
  {
    id: 'BLAST',
    title: '消除模式',
    desc: '8×8 棋盤拖放方塊，填滿整行或整列消除',
    accentColor: '#00E676',
    tag: '8×8 PUZZLE'
  },
  {
    id: 'CHAOS',
    title: '胡鬧模式',
    desc: '下落方塊＋突發小任務的混亂挑戰',
    accentColor: '#FF4081',
    tag: 'CHAOS'
  }
];

// ==========================================
// 下落式模式 (CLASSIC) 核心常數與變數
// ==========================================
const COLS = 10;
const ROWS = 20;

const TETROMINOES = {
  I: {
    color: '#00E5FF',
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ]
  },
  J: {
    color: '#448AFF',
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0]
    ]
  },
  L: {
    color: '#FF9100',
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0]
    ]
  },
  O: {
    color: '#FFD740',
    matrix: [
      [1, 1],
      [1, 1]
    ]
  },
  S: {
    color: '#00E676',
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0]
    ]
  },
  T: {
    color: '#E040FB',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0]
    ]
  },
  Z: {
    color: '#FF5252',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0]
    ]
  }
};

let board = [];
let currentPiece = null;
let nextPieceType = null;
let holdPieceType = null;
let canHold = true;
let pieceBag = [];

let score = 0;
let lines = 0;
let level = 1;
let bestScore = 0;

let isPaused = false;
let isGameOver = false;

// 下落與操作計時器
let lastDropTime = 0;
let lockStartTime = 0;
let lockMoveCount = 0;
let fastDropActive = false; // 手機雙擊觸發的加速下墜狀態

// 鍵盤長按連續移動 (DAS / ARR)
let holdDir = 0; // -1 左, 1 右, 0 無
let holdStartTime = 0;
let lastRepeatTime = 0;

// 視覺特效陣列
let clearEffects = [];
let floatingTexts = [];

// 手機與平板觸控手勢狀態
let touchState = {
  active: false,
  startX: 0,
  startY: 0,
  lastStepX: 0,
  lastStepY: 0,
  startTime: 0,
  hasSwiped: false,
  lastTapTime: 0,
  lastTapUndo: null
};

// 下落式模式 UI 互動區塊座標 (動態計算以適應手機/平板/電腦)
let classicUI = {
  isMobileLayout: false,
  boardX: 0,
  boardY: 0,
  boardW: 0,
  boardH: 0,
  cellSize: 24,
  leftPanel: null,
  rightPanel: null,
  mobileHud: null,
  nextBox: { x: 0, y: 0, w: 0, h: 0 },
  holdBox: { x: 0, y: 0, w: 0, h: 0 },
  pauseBtn: { x: 0, y: 0, w: 0, h: 0 },
  restartBtn: { x: 0, y: 0, w: 0, h: 0 },
  fullscreenBtn: { x: 0, y: 0, w: 0, h: 0 },
  overlayPrimaryBtn: { x: 0, y: 0, w: 0, h: 0 },
  overlayMenuBtn: { x: 0, y: 0, w: 0, h: 0 }
};

// ==========================================
// p5.js 生命週期
// ==========================================
function setup() {
  const cnv = createCanvas(windowWidth, windowHeight);
  textFont(PIXEL_FONT);
  document.fonts?.load(`20px ${PIXEL_FONT}`, '俄羅斯方塊');
  bindPointer(cnv.elt);
  loadBestScore();
  initBackgroundShapes();
  calculateLayout();
}

function draw() {
  background('#121420');
  drawBackgroundAnimation();
  stroke(0);
  noStroke();

  if (gameState === 'MENU') {
    drawMenuScreen();
  } else if (gameState.endsWith('_INTRO')) {
    drawClassicIntroScreen();
  } else if (gameState === 'CLASSIC_PLAY') {
    updateClassicGame();
    drawClassicPlayScreen();
    checkClassicOver();
    if (chaos && !isGameOver && !match?.ended) chaos.draw();
  } else if (gameState === 'BLAST') {
    updateAndDrawBlast();
  }
  updateMusic();
  $('popupLayer').style.visibility = isPaused && gameState === 'CLASSIC_PLAY' ? 'hidden' : '';
}

function updateMusic() {
  let track = null;
  if (gameState === 'CLASSIC_PLAY' && !isPaused && !isGameOver && !match?.ended) track = playMode === 'CHAOS' ? 'chaos' : 'classic';
  if (gameState === 'BLAST' && blast && !blast.over && !match?.ended) track = 'blast';
  Sound.setBgm(track);
}

function placeSoundButton(fsW) {
  const b = $('soundBtn');
  b.style.top = backButton.y + 'px';
  b.style.right = fsW + 24 + 'px';
  b.style.width = b.style.height = backButton.h + 'px';
}

function goMenu() {
  chaos?.clear();
  chaos = null;
  $('testPanel')?.remove();
  endMatch();
  Net.close();
  closePanel();
  closeDialog();
  removeRankName();
  document.activeElement?.blur();
  blast = null;
  playMode = 'CLASSIC';
  isPaused = false;
  gameState = 'MENU';
}

function leaveGame() {
  if (match && !match.ended) {
    showDialog('離開對戰？', '離開後這場對戰就會結束', [['繼續對戰', closeDialog, true], ['離開', goMenu]]);
  } else goMenu();
}

// 遊戲結束的那一刻：記錄排行榜或通知對手（只做一次）
function checkClassicOver() {
  if (!isGameOver || resultRecorded) return;
  resultRecorded = true;
  chaos?.clear();
  if (match) return onMyGameOver(score);
  if (score > 0 && !(playMode === 'CHAOS' && chaosTest)) {
    const rec = Store.addRank(playMode, score);
    if (rec.rank) showRankName(rec, classicUI.boardX + classicUI.boardW / 2, classicUI.boardY + 10);
  }
}

// 滑鼠與觸控共用的指標事件（胡鬧任務、拖放方塊）
function bindPointer(canvas) {
  const inPlay = () => gameState === 'CLASSIC_PLAY' && chaos && !isPaused && !isGameOver;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    if (inPlay()) chaos.pointerDown(e.offsetX, e.offsetY, true);
    if (gameState === 'BLAST') blastPointerDown(e.offsetX, e.offsetY, e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (inPlay()) chaos.pointerMove(e.offsetX, e.offsetY);
    if (gameState === 'BLAST') blastPointerMove(e.offsetX, e.offsetY, e);
  });
  const up = (e) => {
    chaos?.pointerUp();
    if (gameState === 'BLAST') blastPointerUp(e);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && !match && gameState === 'CLASSIC_PLAY' && !isGameOver) isPaused = true;
});

// ==========================================
// 視窗縮放與自適應版面計算 (手機 / 平板 / 電腦)
// ==========================================
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  calculateLayout();
}

function calculateLayout() {
  const isPortrait = height > width;
  const minDim = min(width, height);

  // 1. 首頁按鈕配置
  const btnW = min(width * 0.88, 460);
  const headerBottomY = isPortrait ? height * 0.28 : height * 0.30;
  const bottomMargin = max(24, height * 0.06);
  const extraH = constrain(height * 0.075, 40, 52);
  const availableHeight = height - headerBottomY - bottomMargin - extraH - 14;
  const gap = constrain(availableHeight * 0.06, 12, 24);
  const btnH = constrain((availableHeight - gap * 2) / 3, 56, 115);

  const totalGroupHeight = btnH * 3 + gap * 2;
  const startY = headerBottomY + (availableHeight - totalGroupHeight) * 0.5;
  const startX = (width - btnW) * 0.5;

  menuButtons = MODES.map((mode, index) => ({
    ...mode,
    x: startX,
    y: startY + index * (btnH + gap),
    w: btnW,
    h: btnH,
    hoverProgress: 0
  }));

  const extraY = startY + totalGroupHeight + 14;
  extraButtons = [
    { id: 'LOBBY', title: '連線對戰', x: startX, y: extraY, w: (btnW - 12) / 2, h: extraH },
    { id: 'RANKS', title: '排行榜', x: startX + (btnW + 12) / 2, y: extraY, w: (btnW - 12) / 2, h: extraH }
  ];

  // 2. 共用返回首頁按鈕
  const backW = constrain(minDim * 0.25, 92, 130);
  const backH = constrain(minDim * 0.075, 36, 44);
  backButton = {
    x: 16,
    y: 14,
    w: backW,
    h: backH
  };

  // 3. 下落式模式遊戲畫面自適應配置
  calculateClassicLayout();
}

function calculateClassicLayout() {
  const topBarH = backButton.y + backButton.h + 12;

  // 右上角全螢幕按鈕
  const fsW = constrain(width * 0.2, 80, 132);
  classicUI.fullscreenBtn = {
    x: width - fsW - 16,
    y: backButton.y,
    w: fsW,
    h: backButton.h
  };

  // 電腦連線對戰時，自己的畫面只用左半邊
  const wide = isOnlineWide();
  const paneW = wide ? width / 2 : width;
  const bottomReserve = playMode === 'CHAOS' ? 52 : 0;   // 任務提示文字的位置
  classicUI.mini = null;
  classicUI.opp = null;

  placeSoundButton(fsW);

  // 判斷採用「手機直向緊湊排版」或「平板/電腦三欄式排版」
  const isMobileLayout = !wide && (width < 680 || (height > width && width <= 1100));
  classicUI.isMobileLayout = isMobileLayout;

  if (isMobileLayout) {
    // --- 手機 / 直向平板版面 ---
    const sideMargin = 14;
    const hudH = match ? 104 : constrain(height * 0.105, 68, 84);
    const hudY = topBarH;
    const bottomPad = 16 + bottomReserve;

    const availBoardH = height - (hudY + hudH + 12) - bottomPad;
    const availBoardW = width - sideMargin * 2;
    const cellSize = floor(min(availBoardW / COLS, availBoardH / ROWS));

    const boardW = cellSize * COLS;
    const boardH = cellSize * ROWS;
    const boardX = floor((width - boardW) * 0.5);
    const boardY = floor(hudY + hudH + 10 + (availBoardH - boardH) * 0.5);

    classicUI.cellSize = cellSize;
    classicUI.boardW = boardW;
    classicUI.boardH = boardH;
    classicUI.boardX = boardX;
    classicUI.boardY = boardY;

    // 連線時右上角留給對手的小畫面
    const miniW = match ? COLS * 4 + 16 : 0;
    const hudW = match ? min(width - miniW - 16, 420) : max(boardW, min(width - 24, 420));
    const hudX = match ? max(8, (width - miniW - hudW) * 0.5) : (width - hudW) * 0.5;
    if (match) classicUI.mini = { x: width - COLS * 4 - 10, y: hudY + 18, cell: 4 };
    classicUI.mobileHud = { x: hudX, y: hudY, w: hudW, h: hudH };

    // 緊湊版 Next / Hold / 暫停 / 重來 按鈕區 (位於頂部 HUD 右側)
    const boxSize = min(hudH - 12, 72);
    const btnColW = match ? 0 : constrain(hudW * 0.16, 48, 64);
    const rightEdge = hudX + hudW - 6;

    classicUI.pauseBtn = {
      x: rightEdge - btnColW,
      y: hudY + 6,
      w: btnColW,
      h: (boxSize - 6) * 0.5
    };
    classicUI.restartBtn = {
      x: rightEdge - btnColW,
      y: hudY + 6 + (boxSize - 6) * 0.5 + 6,
      w: btnColW,
      h: (boxSize - 6) * 0.5
    };
    classicUI.nextBox = {
      x: classicUI.pauseBtn.x - boxSize - 6,
      y: hudY + 6,
      w: boxSize,
      h: boxSize
    };
    classicUI.holdBox = {
      x: classicUI.nextBox.x - boxSize - 6,
      y: hudY + 6,
      w: boxSize,
      h: boxSize
    };
    if (match) {
      classicUI.pauseBtn = classicUI.restartBtn = null;
      classicUI.nextBox = { x: rightEdge - boxSize, y: hudY + 6, w: boxSize, h: boxSize };
      classicUI.holdBox = { x: rightEdge - boxSize * 2 - 6, y: hudY + 6, w: boxSize, h: boxSize };
    }
    classicUI.leftPanel = null;
    classicUI.rightPanel = null;
  } else {
    // --- 電腦 / 橫向平板三欄式版面 (參考 PlayTetrisOnline 結構) ---
    const bottomPad = 24 + bottomReserve;
    const top = topBarH + (wide ? 32 : 0);
    const availH = height - top - bottomPad;
    const panelW = constrain(paneW * 0.18, wide ? 100 : 125, 175);
    const colGap = constrain(paneW * 0.025, wide ? 10 : 16, 28);
    const maxBoardW = paneW - (panelW + colGap) * 2 - (wide ? 16 : 40);

    const cellSize = floor(min(maxBoardW / COLS, availH / ROWS));
    const boardW = cellSize * COLS;
    const boardH = cellSize * ROWS;
    const boardX = floor((paneW - boardW) * 0.5);
    const boardY = floor(top + (availH - boardH) * 0.5);
    if (wide) classicUI.opp = { x: floor(paneW + boardX), y: boardY, cell: cellSize };

    classicUI.cellSize = cellSize;
    classicUI.boardW = boardW;
    classicUI.boardH = boardH;
    classicUI.boardX = boardX;
    classicUI.boardY = boardY;

    // 左側面板 (分數 / 行數 / 等級 / 最高分)
    classicUI.leftPanel = {
      x: boardX - colGap - panelW,
      y: boardY,
      w: panelW,
      h: boardH
    };

    // 右側面板 (Next / Hold / 暫停 / 重新開始)
    const rX = boardX + boardW + colGap;
    classicUI.rightPanel = {
      x: rX,
      y: boardY,
      w: panelW,
      h: boardH
    };

    // 平板連線：對手小畫面放在右欄最上方
    let rightY = boardY;
    if (match && !wide) {
      const c = floor(min(panelW / COLS, boardH * 0.3 / ROWS));
      classicUI.mini = { x: rX + (panelW - c * COLS) / 2, y: boardY + 20, cell: c };
      rightY = boardY + 30 + c * ROWS;
    }
    const previewH = match && !wide ? constrain(boardH * 0.2, 70, 120) : constrain(boardH * 0.25, 96, 130);
    classicUI.nextBox = {
      x: rX,
      y: rightY,
      w: panelW,
      h: previewH
    };
    classicUI.holdBox = {
      x: rX,
      y: rightY + previewH + 14,
      w: panelW,
      h: previewH
    };

    const actionBtnH = constrain(boardH * 0.085, 38, 48);
    const buttonsStartY = classicUI.holdBox.y + classicUI.holdBox.h + 18;
    classicUI.pauseBtn = {
      x: rX,
      y: buttonsStartY,
      w: panelW,
      h: actionBtnH
    };
    classicUI.restartBtn = {
      x: rX,
      y: buttonsStartY + actionBtnH + 12,
      w: panelW,
      h: actionBtnH
    };
    if (match) classicUI.pauseBtn = classicUI.restartBtn = null;
    classicUI.mobileHud = null;
  }

  // 棋盤中央覆蓋層按鈕 (暫停 / 遊戲結束時使用)
  const obW = min(classicUI.boardW * 0.78, 210);
  const obH = 44;
  const centerX = classicUI.boardX + classicUI.boardW * 0.5;
  const centerY = classicUI.boardY + classicUI.boardH * 0.5;
  classicUI.overlayPrimaryBtn = {
    x: centerX - obW * 0.5,
    y: centerY + 18,
    w: obW,
    h: obH
  };
  classicUI.overlayMenuBtn = {
    x: centerX - obW * 0.5,
    y: centerY + 18 + obH + 12,
    w: obW,
    h: obH
  };
}

// ==========================================
// 首頁畫面繪製
// ==========================================
function drawMenuScreen() {
  const isPortrait = height > width;
  const minDim = min(width, height);

  const titleY = isPortrait ? height * 0.15 : height * 0.16;
  const titleSize = constrain(minDim * 0.11, 36, 68);
  const subTitleSize = constrain(titleSize * 0.26, 12, 18);

  push();
  textAlign(CENTER, CENTER);

  // 像素風標題：黑色描邊＋兩層位移陰影
  textSize(titleSize);
  const d = max(3, round(titleSize / 14));
  stroke(0); strokeWeight(d * 2);
  fill('#C2541F'); text('俄羅斯方塊', width * 0.5 + d, titleY + d * 2);
  fill('#FF4081'); text('俄羅斯方塊', width * 0.5 + d * 0.5, titleY + d);
  fill('#FFD740'); text('俄羅斯方塊', width * 0.5, titleY);
  noStroke();
  fill('#8E9BAE');
  textStyle(NORMAL);
  textSize(subTitleSize);
  text('SELECT GAME MODE', width * 0.5, titleY + titleSize * 0.78);
  pop();

  for (let btn of menuButtons) {
    drawModeButton(btn);
  }
  for (let b of extraButtons) {
    pxShadow(b.x, b.y, b.w, b.h, 5);
    drawActionButton(b, b.title, '#FFD740');
  }
}

function drawModeButton(btn) {
  const isHover = isPointInRect(mouseX, mouseY, btn);
  btn.hoverProgress = lerp(btn.hoverProgress, isHover ? 1 : 0, 0.18);

  push();
  pxShadow(btn.x, btn.y, btn.w, btn.h, 6);
  const scaleOffset = btn.hoverProgress * 4;
  const drawX = btn.x - scaleOffset * 0.5;
  const drawY = btn.y - scaleOffset * 0.5;
  const drawW = btn.w + scaleOffset;
  const drawH = btn.h + scaleOffset;


  fill(lerpColor(color('#1E2235'), color('#262B44'), btn.hoverProgress));
  stroke(lerpColor(color('#2E3452'), color(btn.accentColor), 0.35 + btn.hoverProgress * 0.65));
  strokeWeight(2);
  pxRect(drawX, drawY, drawW, drawH, 16);


  noStroke();
  fill(btn.accentColor);
  pxRect(drawX + 10, drawY + drawH * 0.2, 6, drawH * 0.6, 4);

  const paddingLeft = 28;
  const titleFontSize = constrain(drawH * 0.28, 18, 26);
  const descFontSize = constrain(drawH * 0.17, 12, 15);
  const tagFontSize = constrain(drawH * 0.14, 10, 12);

  textAlign(LEFT, CENTER);
  fill('#FFFFFF');
  textStyle(NORMAL);
  textSize(titleFontSize);
  text(btn.title, drawX + paddingLeft, drawY + drawH * 0.36);

  fill('#A6B1C2');
  textStyle(NORMAL);
  textSize(descFontSize);
  // 窄螢幕時縮小字級，避免壓到右側箭頭
  const maxDescW = drawW - paddingLeft - 44;
  if (textWidth(btn.desc) > maxDescW) textSize(descFontSize * maxDescW / textWidth(btn.desc));
  text(btn.desc, drawX + paddingLeft, drawY + drawH * 0.68);

  if (drawW > 280) {
    textAlign(RIGHT, CENTER);
    fill(btn.accentColor);
    textStyle(NORMAL);
    textSize(tagFontSize);
    text(btn.tag, drawX + drawW - 18, drawY + drawH * 0.34);
  }

  textAlign(RIGHT, CENTER);
  fill(isHover ? '#FFFFFF' : '#6C788E');
  textSize(titleFontSize * 0.85);
  text('→', drawX + drawW - 18 - btn.hoverProgress * 4, drawY + drawH * 0.66);

  pop();
}

// 各模式的說明內容
const INTROS = {
  CLASSIC_INTRO: {
    title: '下落式模式', accent: '#00E5FF',
    desc: '移動並旋轉落下的方塊，填滿水平整行即可消除得分！隨著行數增加，下落速度也會提升。',
    boxes: [
      ['電腦鍵盤操作', ['← → 或 A / D：左右移動', '↑ 或 W：旋轉', '↓ 或 S：加速下墜', '空白鍵：落底 ｜ C：暫存']],
      ['手機 / 平板觸控', ['左右滑動：移動', '點一下：旋轉', '快速點兩下：加速下墜', '點 HOLD 框：暫存']]
    ]
  },
  BLAST_INTRO: {
    title: '消除模式', accent: '#00E676',
    desc: '把下方的三塊方塊拖到 8×8 棋盤上，填滿整行或整列就會消除。三塊都放不下時遊戲結束。',
    boxes: [
      ['得分方式', ['放下方塊：每格 1 分', '一次消越多行分數越高', '連續消除有連擊加成']],
      ['操作方式', ['用滑鼠或手指拖曳方塊', '亮起的行列代表會消除', '沒有時間限制，慢慢想']]
    ]
  },
  CHAOS_INTRO: {
    title: '胡鬧模式', accent: '#FF4081', test: true,
    desc: '一邊玩下落式方塊，一邊應付突發小任務！任務出現時，畫面下方會有操作提示。',
    boxes: [
      ['可能遇到', ['廣告彈窗、詐騙訊息', '墨水、珍奶、粉筆字', '結凍、傾斜、動物暴走', '流星、火箭、全壘打']],
      ['方塊操作', ['鍵盤：方向鍵與空白鍵', '觸控：滑動移動、點擊旋轉', '快速點兩下：加速下墜']]
    ]
  }
};

// ==========================================
// 下落式模式：玩法說明頁 (CLASSIC_INTRO)
// ==========================================
function drawClassicIntroScreen() {
  const info = INTROS[gameState];
  drawBackButton(info.accent);

  const cardW = min(width * 0.9, 580);
  const cardH = min(height * 0.78, 560);
  const cardX = (width - cardW) * 0.5;
  const cardY = max(backButton.y + backButton.h + 14, (height - cardH) * 0.5);

  push();
  // 主說明卡片外框
  pxShadow(cardX, cardY, cardW, cardH, 8);
  fill('#1A1F33');
  stroke(info.accent);
  strokeWeight(3);
  pxRect(cardX, cardY, cardW, cardH, 20);

  const padX = constrain(cardW * 0.065, 18, 36);
  const titleSize = constrain(cardW * 0.058, 22, 32);
  const subTitleSize = constrain(cardW * 0.036, 14, 18);
  const bodySize = constrain(cardW * 0.031, 13, 15.5);

  // 標題
  textAlign(CENTER, TOP);
  noStroke();
  fill(info.accent);
  textStyle(NORMAL);
  textSize(titleSize);
  text(info.title + ' — 玩法說明', cardX + cardW * 0.5, cardY + cardH * 0.055);

  // 核心規則簡述
  fill('#CBD5E1');
  textStyle(NORMAL);
  textSize(bodySize);
  textWrap(CHAR);
  text(info.desc, cardX + padX, cardY + cardH * 0.15, cardW - padX * 2);

  // 分隔線
  stroke('#2E3754');
  strokeWeight(1.5);
  line(cardX + padX, cardY + cardH * 0.27, cardX + cardW - padX, cardY + cardH * 0.27);

  // 操作區塊排版 (寬螢幕並排，窄螢幕上下排列)
  const isWide = cardW >= 480;
  const boxTopY = cardY + cardH * 0.31;
  const boxBottomY = cardY + cardH * (info.test ? 0.76 : 0.83);
  const availBoxH = boxBottomY - boxTopY;
  const fullW = cardW - padX * 2;
  const [pc, mobile] = info.boxes;

  if (isWide) {
    const w = (fullW - 16) * 0.5;
    drawControlGuideBox(cardX + padX, boxTopY, w, availBoxH, pc[0], '#00E5FF', pc[1], subTitleSize, bodySize);
    drawControlGuideBox(cardX + padX + w + 16, boxTopY, w, availBoxH, mobile[0], '#00E676', mobile[1], subTitleSize, bodySize);
  } else {
    const h = (availBoxH - 12) * 0.5;
    drawControlGuideBox(cardX + padX, boxTopY, fullW, h, pc[0], '#00E5FF', pc[1], subTitleSize, bodySize);
    drawControlGuideBox(cardX + padX, boxTopY + h + 12, fullW, h, mobile[0], '#00E676', mobile[1], subTitleSize, bodySize);
  }

  introTestBtn = info.test ? { x: cardX + cardW * 0.5 - 100, y: cardY + cardH * 0.79, w: 200, h: max(30, cardH * 0.065) } : null;
  if (introTestBtn) drawActionButton(introTestBtn, `任務測試按鈕：${chaosTest ? '開' : '關'}`, '#FF4081');

  // 底部「點擊以繼續」呼吸閃爍提示
  const pulseAlpha = map(sin(frameCount * 0.08), -1, 1, 130, 255);
  noStroke();
  fill(255, 255, 255, pulseAlpha);
  textAlign(CENTER, CENTER);
  textStyle(NORMAL);
  textSize(constrain(cardW * 0.042, 16, 22));
  text('— 點擊以繼續 —', cardX + cardW * 0.5, cardY + cardH * 0.915);
  pop();
}

function drawControlGuideBox(x, y, w, h, heading, accent, linesList, headSize, itemSize) {
  push();
  fill('#131726');
  stroke(accent + '44');
  strokeWeight(1.5);
  pxRect(x, y, w, h, 14);

  noStroke();
  fill(accent);
  textAlign(LEFT, TOP);
  textStyle(NORMAL);
  textSize(headSize);
  text(heading, x + 16, y + 14);

  fill('#E2E8F0');
  textStyle(NORMAL);
  textSize(itemSize);
  const startY = y + 14 + headSize * 1.65;
  const lineGap = (h - (startY - y) - 8) / linesList.length;
  // 太長的句子縮小字級，避免超出框線
  const longest = max(linesList.map((t) => textWidth('• ' + t)));
  if (longest > w - 24) textSize(max(10, itemSize * (w - 24) / longest));

  for (let i = 0; i < linesList.length; i++) {
    text('• ' + linesList[i], x + 16, startY + i * lineGap);
  }
  pop();
}

// ==========================================
// 下落式模式：初始化與核心邏輯 (CLASSIC_PLAY)
// ==========================================
function initClassicGame(seed) {
  seed = seed ?? floor(Math.random() * 2 ** 31);
  bagRng = makeRng(seed);
  garbageRng = makeRng(seed ^ 0x5bd1e995);
  pendingGarbage = 0;
  resultRecorded = false;
  playTime = 0;
  currentPiece = null;
  removeRankName();
  chaos?.clear();
  chaos = null;
  if (playMode === 'CHAOS') {
    chaos = new Chaos(
      { popupLayer: $('popupLayer'), hint: $('hint'), stage: document.body },
      () => ({ x: classicUI.boardX, y: classicUI.boardY, w: classicUI.boardW, h: classicUI.boardH })
    );
    buildTestPanel();
  }
  loadBestScore();
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  pieceBag = [];
  score = 0;
  lines = 0;
  level = 1;
  isPaused = false;
  isGameOver = false;
  holdPieceType = null;
  canHold = true;
  clearEffects = [];
  floatingTexts = [];
  fastDropActive = false;
  holdDir = 0;

  nextPieceType = drawFromBag();
  spawnNextPiece();
  calculateLayout();
}

function drawFromBag() {
  if (pieceBag.length === 0) {
    pieceBag = Object.keys(TETROMINOES);
    // Fisher-Yates 洗牌演算法確保 7 種方塊均勻出現
    for (let i = pieceBag.length - 1; i > 0; i--) {
      const j = floor(bagRng() * (i + 1));
      [pieceBag[i], pieceBag[j]] = [pieceBag[j], pieceBag[i]];
    }
  }
  return pieceBag.pop();
}

function spawnNextPiece() {
  const type = nextPieceType || drawFromBag();
  nextPieceType = drawFromBag();

  const template = TETROMINOES[type];
  const matrix = template.matrix.map((row) => [...row]);

  currentPiece = {
    type: type,
    color: template.color,
    matrix: matrix,
    x: floor((COLS - matrix[0].length) * 0.5),
    y: type === 'I' ? -1 : 0
  };

  canHold = true;
  fastDropActive = false;
  lockStartTime = 0;
  lockMoveCount = 0;
  lastDropTime = millis();

  if (!isValidPosition(currentPiece.matrix, currentPiece.x, currentPiece.y)) {
    isGameOver = true;
  }
}

function holdCurrentPiece() {
  if (!canHold || inputLocked() || !currentPiece) return;

  const currentType = currentPiece.type;
  if (holdPieceType === null) {
    holdPieceType = currentType;
    spawnNextPiece();
  } else {
    const swapType = holdPieceType;
    holdPieceType = currentType;
    const template = TETROMINOES[swapType];
    const matrix = template.matrix.map((row) => [...row]);
    currentPiece = {
      type: swapType,
      color: template.color,
      matrix: matrix,
      x: floor((COLS - matrix[0].length) * 0.5),
      y: swapType === 'I' ? -1 : 0
    };
    lockStartTime = 0;
    lockMoveCount = 0;
    fastDropActive = false;
  }
  canHold = false;
}

function inputLocked() {
  return isPaused || isGameOver || !!chaos?.frozen || !!match?.ended;
}

const isTyping = () => document.activeElement?.tagName === 'INPUT';

function updateClassicGame() {
  if (isPaused || isGameOver || !currentPiece || match?.ended) return;

  const now = millis();
  const dt = min(deltaTime, 100);
  playTime += dt;
  chaos?.update(dt);
  // 結凍時不能操作，但方塊照樣往下掉
  const frozen = !!chaos?.frozen;
  if (frozen) {
    fastDropActive = false;
    holdDir = 0;
  }

  // 1. 處理電腦鍵盤長按左右連續移動 (DAS / ARR)
  if (holdDir !== 0 && !isTyping()) {
    const keyHeld =
      (holdDir === -1 && (keyIsDown(LEFT_ARROW) || keyIsDown(65))) ||
      (holdDir === 1 && (keyIsDown(RIGHT_ARROW) || keyIsDown(68)));

    if (!keyHeld) {
      holdDir = 0;
    } else if (now - holdStartTime > 150 && now - lastRepeatTime > 45) {
      movePieceHorizontal(holdDir);
      lastRepeatTime = now;
    }
  }

  // 2. 計算目前下落間隔速度 (等級越高越快；按住下鍵或雙擊螢幕時大幅加速)
  // 除了等級，時間越久也越快：約 5 分鐘時是原本的 2.5 倍速
  const timeFactor = max(0.4, 1 - (playTime / 300000) * 0.6);
  const baseInterval = max(80, 850 * pow(0.84, level - 1) * timeFactor);
  const isKeyboardSoftDrop = !frozen && !isTyping() && (keyIsDown(DOWN_ARROW) || keyIsDown(83));
  let dropInterval = baseInterval;

  if (fastDropActive) {
    dropInterval = 24; // 手機雙擊後的超高速下墜
  } else if (isKeyboardSoftDrop) {
    dropInterval = min(50, baseInterval * 0.12);
  }

  // 3. 檢查是否觸地並處理下落或鎖定延遲
  const onGround = !isValidPosition(currentPiece.matrix, currentPiece.x, currentPiece.y + 1);

  if (!onGround) {
    lockStartTime = 0;
    if (now - lastDropTime >= dropInterval) {
      currentPiece.y += 1;
      lastDropTime = now;
      if (isKeyboardSoftDrop || fastDropActive) {
        addScore(1);
      }
    }
  } else {
    if (lockStartTime === 0) {
      lockStartTime = now;
    }
    const lockLimit = fastDropActive ? 80 : 450;
    if (now - lockStartTime >= lockLimit) {
      lockPieceToBoard();
    }
  }
}

function movePieceHorizontal(dir) {
  if (!currentPiece || inputLocked()) return false;
  if (isValidPosition(currentPiece.matrix, currentPiece.x + dir, currentPiece.y)) {
    currentPiece.x += dir;
    resetLockDelayIfNeeded();
    return true;
  }
  return false;
}

function softDropStep() {
  if (!currentPiece || inputLocked()) return;
  if (isValidPosition(currentPiece.matrix, currentPiece.x, currentPiece.y + 1)) {
    currentPiece.y += 1;
    lastDropTime = millis();
    addScore(1);
  }
}

function hardDrop() {
  if (!currentPiece || inputLocked()) return;
  let droppedRows = 0;
  while (isValidPosition(currentPiece.matrix, currentPiece.x, currentPiece.y + 1)) {
    currentPiece.y += 1;
    droppedRows++;
  }
  if (droppedRows > 0) {
    addScore(droppedRows * 2);
  }
  lockPieceToBoard();
}

function rotatePiece(dir = 1) {
  if (!currentPiece || inputLocked()) return false;
  if (currentPiece.type === 'O') return true; // O型方塊旋轉外觀不變

  const rotated = rotateMatrix(currentPiece.matrix, dir);
  // 貼牆修正偏移表 (Wall Kick)
  const kicks = [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [-2, 0],
    [2, 0],
    [-1, -1],
    [1, -1]
  ];

  for (let [kx, ky] of kicks) {
    if (isValidPosition(rotated, currentPiece.x + kx, currentPiece.y + ky)) {
      currentPiece.matrix = rotated;
      currentPiece.x += kx;
      currentPiece.y += ky;
      resetLockDelayIfNeeded();
      return true;
    }
  }
  return false;
}

function rotateMatrix(matrix, dir) {
  const N = matrix.length;
  const res = Array.from({ length: N }, () => Array(N).fill(0));
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (dir === 1) {
        res[c][N - 1 - r] = matrix[r][c];
      } else {
        res[N - 1 - c][r] = matrix[r][c];
      }
    }
  }
  return res;
}

function resetLockDelayIfNeeded() {
  if (lockStartTime > 0 && lockMoveCount < 12) {
    lockStartTime = millis();
    lockMoveCount++;
  }
}

function isValidPosition(matrix, offsetX, offsetY) {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const boardX = offsetX + c;
      const boardY = offsetY + r;

      if (boardX < 0 || boardX >= COLS || boardY >= ROWS) {
        return false;
      }
      if (boardY >= 0 && board[boardY][boardX] !== null) {
        return false;
      }
    }
  }
  return true;
}

function getGhostY() {
  if (!currentPiece) return 0;
  let ghostY = currentPiece.y;
  while (isValidPosition(currentPiece.matrix, currentPiece.x, ghostY + 1)) {
    ghostY++;
  }
  return ghostY;
}

function lockPieceToBoard() {
  Sound.sfx('lock');
  for (let r = 0; r < currentPiece.matrix.length; r++) {
    for (let c = 0; c < currentPiece.matrix[r].length; c++) {
      if (!currentPiece.matrix[r][c]) continue;
      const by = currentPiece.y + r;
      const bx = currentPiece.x + c;
      if (by < 0) {
        isGameOver = true;
        return;
      }
      board[by][bx] = currentPiece.color;
    }
  }

  const cleared = checkAndClearLines();
  // 連線對戰：消行送給對手，沒消行時收下累積的攻擊行
  if (match) {
    let attack = [0, 0, 1, 2, 4][cleared] || 0;
    const cancel = min(attack, pendingGarbage);
    attack -= cancel;
    pendingGarbage -= cancel;
    if (attack) Net.send({ t: 'garbage', n: attack });
    if (!cleared && pendingGarbage) addGarbage();
  }
  if (!isGameOver) {
    spawnNextPiece();
  }
}

function checkAndClearLines() {
  let clearedRows = [];
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every((cell) => cell !== null)) {
      clearedRows.push(r);
    }
  }

  if (clearedRows.length > 0) {
    Sound.sfx('clear', clearedRows.length);
    // 觸發消行閃光特效
    for (let r of clearedRows) {
      clearEffects.push({ row: r, progress: 0 });
    }

    // 移除已滿行並在頂部補空行
    const newBoard = board.filter((_, idx) => !clearedRows.includes(idx));
    while (newBoard.length < ROWS) {
      newBoard.unshift(Array(COLS).fill(null));
    }
    board = newBoard;

    // 經典計分規則
    const lineScores = [0, 100, 300, 500, 800];
    const gained = (lineScores[clearedRows.length] || 800) * level;
    addScore(gained);

    lines += clearedRows.length;
    level = floor(lines / 10) + 1;

    const label = clearedRows.length === 4 ? `TETRIS! +${gained}` : `+${gained}`;
    floatingTexts.push({
      text: label,
      x: classicUI.boardX + classicUI.boardW * 0.5,
      y: classicUI.boardY + clearedRows[0] * classicUI.cellSize,
      alpha: 255
    });
  }
  return clearedRows.length;
}

function addGarbage() {
  const hole = floor(garbageRng() * COLS);
  for (let i = 0; i < pendingGarbage; i++) {
    if (board[0].some((c) => c !== null)) isGameOver = true;
    board.shift();
    board.push(Array.from({ length: COLS }, (_, x) => (x === hole ? null : GARBAGE_COLOR)));
  }
  pendingGarbage = 0;
}

function addScore(points) {
  score += points;
  if (score > bestScore && !(playMode === 'CHAOS' && chaosTest)) {
    bestScore = score;
    saveBestScore();
  }
}

function loadBestScore() {
  bestScore = Store.ranks(playMode)[0]?.score || 0;
  if (playMode === 'CLASSIC') {
    try {
      // 沿用舊版的最高分紀錄
      bestScore = max(bestScore, parseInt(localStorage.getItem('tetris_classic_best'), 10) || 0);
    } catch (e) { /* 無法讀取時略過 */ }
  }
}

function saveBestScore() {
  if (playMode !== 'CLASSIC') return;
  try {
    localStorage.setItem('tetris_classic_best', String(bestScore));
  } catch (e) {
    // 忽略無痕模式儲存限制
  }
}

// ==========================================
// 下落式模式：遊戲畫面繪製 (CLASSIC_PLAY)
// ==========================================
function drawClassicPlayScreen() {
  drawBackButton('#00E5FF');
  drawTopHeaderAndFullscreen();

  if (classicUI.isMobileLayout) {
    drawMobileClassicHUD();
  } else {
    drawDesktopLeftPanel();
    drawDesktopRightPanel();
  }

  drawTetrisBoard();
  drawBoardEffects();

  if (match) {
    drawOpponent(classicUI.opp || classicUI.mini, COLS, ROWS, !!classicUI.opp);
    if (pendingGarbage) {   // 左側紅條：即將收到的攻擊行
      push(); noStroke(); fill('#FF5252');
      rect(classicUI.boardX - 8, classicUI.boardY + classicUI.boardH - min(pendingGarbage, ROWS) * classicUI.cellSize, 5, min(pendingGarbage, ROWS) * classicUI.cellSize);
      pop();
    }
    if (isGameOver && !match.ended) {
      const { boardX, boardY, boardW, boardH } = classicUI;
      push(); noStroke(); fill(13, 18, 32, 220); rect(boardX, boardY + boardH / 2 - 36, boardW, 72); pop();
      label('你已出局\n等待結果…', boardX + boardW / 2, boardY + boardH / 2, 18);
    }
  } else if (isPaused || isGameOver) {
    drawBoardOverlay();
  }
}

function drawTopHeaderAndFullscreen(title) {
  title = title || (playMode === 'CHAOS' ? '胡鬧模式' : '下落式模式') + (match ? '・對戰' : '');
  // 頂部中央模式標題
  push();
  textAlign(CENTER, CENTER);
  fill('#FFFFFF');
  textStyle(NORMAL);
  textSize(constrain(backButton.h * 0.44, 15, 20));
  noStroke();
  // 窄螢幕時標題放在返回鍵與聲音鍵中間
  const soundLeft = classicUI.fullscreenBtn.x - 8 - backButton.h;
  const titleX = width < 600 ? (backButton.x + backButton.w + soundLeft) / 2 : width * 0.5;
  if (width < 600 && textWidth(title) > soundLeft - backButton.x - backButton.w - 8) textSize(12);
  text(title, titleX, backButton.y + backButton.h * 0.5);

  // 右上角全螢幕切換按鈕
  const fsBtn = classicUI.fullscreenBtn;
  const isHover = isPointInRect(mouseX, mouseY, fsBtn);
  fill(isHover ? '#262D47' : '#1A1F33');
  stroke('#364166');
  strokeWeight(1.5);
  pxRect(fsBtn.x, fsBtn.y, fsBtn.w, fsBtn.h, 10);

  noStroke();
  fill('#CBD5E1');
  textStyle(NORMAL);
  textSize(constrain(fsBtn.h * 0.34, 12, 14));
  const fsLabel = fullscreen() ? '退出全螢幕' : '全螢幕';
  text(fsLabel, fsBtn.x + fsBtn.w * 0.5, fsBtn.y + fsBtn.h * 0.5);
  pop();
}

function drawDesktopLeftPanel() {
  const p = classicUI.leftPanel;
  const stats = [
    { label: '分數 SCORE', value: score, accent: false },
    { label: '行數 LINES', value: lines, accent: false },
    { label: '等級 LEVEL', value: level, accent: false },
    { label: '最高分 BEST', value: bestScore, accent: true }
  ];

  const gap = 12;
  const cardH = constrain((p.h - gap * 3) / 4, 62, 92);

  for (let i = 0; i < stats.length; i++) {
    const s = stats[i];
    const cy = p.y + i * (cardH + gap);

    push();
    fill(s.accent ? '#172638' : '#1A1F33');
    stroke(s.accent ? '#00E5FF' : '#2C3450');
    strokeWeight(s.accent ? 2 : 1.5);
    pxRect(p.x, cy, p.w, cardH, 12);

    noStroke();
    textAlign(CENTER, CENTER);
    fill(s.accent ? '#00E5FF' : '#8E9BAE');
    textStyle(NORMAL);
    textSize(constrain(cardH * 0.18, 11, 13));
    text(s.label, p.x + p.w * 0.5, cy + cardH * 0.3);

    fill('#FFFFFF');
    textSize(constrain(cardH * 0.34, 18, 26));
    text(s.value, p.x + p.w * 0.5, cy + cardH * 0.68);
    pop();
  }
}

function drawDesktopRightPanel() {
  // 1. Next 預覽框
  drawPreviewCard(classicUI.nextBox, '下一個 NEXT', nextPieceType, true);

  // 2. Hold 暫存框
  drawPreviewCard(classicUI.holdBox, '暫存 HOLD (C)', holdPieceType, canHold);

  // 3. 暫停 / 重新開始按鈕
  drawActionButton(classicUI.pauseBtn, isPaused ? '繼續遊戲' : '暫停', '#00E5FF');
  drawActionButton(classicUI.restartBtn, '重新開始', '#94A3B8');
}

function drawMobileClassicHUD() {
  const hud = classicUI.mobileHud;
  push();
  fill('#1A1F33');
  stroke('#2C3450');
  strokeWeight(1.5);
  pxRect(hud.x, hud.y, hud.w, hud.h, 12);
  pop();

  // 左側數據區 (分數 / 最高 / 等級 / 行數)
  const leftAreaW = classicUI.holdBox.x - hud.x - 6;
  const colW = leftAreaW * 0.5;
  const rowH = hud.h * 0.5;

  drawMiniStat(hud.x + 6, hud.y + 4, colW - 6, rowH - 4, '分數', score, '#FFFFFF');
  drawMiniStat(hud.x + colW + 2, hud.y + 4, colW - 6, rowH - 4, '最高', bestScore, '#00E5FF');
  drawMiniStat(hud.x + 6, hud.y + rowH, colW - 6, rowH - 4, '等級', level, '#E2E8F0');
  drawMiniStat(hud.x + colW + 2, hud.y + rowH, colW - 6, rowH - 4, '行數', lines, '#E2E8F0');

  // 中間 Hold 與 Next 迷你預覽框
  drawPreviewCard(classicUI.holdBox, 'HOLD', holdPieceType, canHold, true);
  drawPreviewCard(classicUI.nextBox, 'NEXT', nextPieceType, true, true);

  // 右側 暫停與重來按鈕
  drawActionButton(classicUI.pauseBtn, isPaused ? '繼續' : '暫停', '#00E5FF');
  drawActionButton(classicUI.restartBtn, '重來', '#94A3B8');
}

function drawMiniStat(x, y, w, h, label, value, valColor) {
  push();
  noStroke();
  textAlign(LEFT, CENTER);
  fill('#8E9BAE');
  textSize(12);
  text(label, x + 4, y + h * 0.5);

  textAlign(RIGHT, CENTER);
  fill(valColor);
  textStyle(NORMAL);
  textSize(14);
  text(value, x + w - 4, y + h * 0.5);
  pop();
}

function drawPreviewCard(box, title, pieceType, active = true, compact = false) {
  push();
  fill('#1A1F33');
  stroke('#2C3450');
  strokeWeight(1.5);
  pxRect(box.x, box.y, box.w, box.h, compact ? 8 : 12);

  noStroke();
  textAlign(CENTER, TOP);
  fill('#8E9BAE');
  textStyle(NORMAL);
  textSize(12);
  text(title, box.x + box.w * 0.5, box.y + (compact ? 4 : 10));

  if (pieceType && TETROMINOES[pieceType]) {
    const info = TETROMINOES[pieceType];
    const m = info.matrix;
    const size = m.length;

    // 計算方塊實際佔用的邊界以便精準置中
    let minR = size, maxR = 0, minC = size, maxC = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (m[r][c]) {
          minR = min(minR, r);
          maxR = max(maxR, r);
          minC = min(minC, c);
          maxC = max(maxC, c);
        }
      }
    }

    const pieceCols = maxC - minC + 1;
    const pieceRows = maxR - minR + 1;
    const headerOffset = compact ? 16 : 28;
    const availH = box.h - headerOffset - 6;
    const availW = box.w - 12;
    const miniCell = floor(min(availW / 4.2, availH / 3.2));

    const startX = box.x + (box.w - pieceCols * miniCell) * 0.5;
    const startY = box.y + headerOffset + (availH - pieceRows * miniCell) * 0.5;

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        if (m[r][c]) {
          drawBlockCell(
            startX + (c - minC) * miniCell,
            startY + (r - minR) * miniCell,
            miniCell,
            info.color,
            active ? 255 : 100
          );
        }
      }
    }
  }
  pop();
}

function drawActionButton(btn, caption, borderColor) {
  if (!btn) return;
  const isHover = isPointInRect(mouseX, mouseY, btn);
  push();
  fill(isHover ? '#262E4A' : '#1A1F33');
  stroke(isHover ? borderColor : '#2C3450');
  strokeWeight(1.5);
  pxRect(btn.x, btn.y, btn.w, btn.h, 8);

  noStroke();
  fill('#FFFFFF');
  textAlign(CENTER, CENTER);
  textStyle(NORMAL);
  textSize(constrain(btn.h * 0.4, 12, 18));
  text(caption, btn.x + btn.w * 0.5, btn.y + btn.h * 0.5);
  pop();
}

function drawTetrisBoard() {
  const { boardX, boardY, boardW, boardH, cellSize } = classicUI;

  push();
  // 棋盤外框
  pxShadow(boardX - 2, boardY - 2, boardW + 4, boardH + 4);
  fill('#0D1220');
  stroke('#2D3859');
  strokeWeight(2);
  pxRect(boardX - 2, boardY - 2, boardW + 4, boardH + 4, 8);

  // 繪製背景網格線
  stroke('#171F36');
  strokeWeight(1);
  for (let c = 1; c < COLS; c++) {
    line(boardX + c * cellSize, boardY, boardX + c * cellSize, boardY + boardH);
  }
  for (let r = 1; r < ROWS; r++) {
    line(boardX, boardY + r * cellSize, boardX + boardW, boardY + r * cellSize);
  }

  // 繪製已鎖定的方塊
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c]) {
        drawBlockCell(
          boardX + c * cellSize,
          boardY + r * cellSize,
          cellSize,
          board[r][c],
          255
        );
      }
    }
  }

  // 繪製幽靈落點提示 (Ghost Piece) 與目前控制中的方塊
  if (currentPiece && !isGameOver) {
    const ghostY = getGhostY();
    for (let r = 0; r < currentPiece.matrix.length; r++) {
      for (let c = 0; c < currentPiece.matrix[r].length; c++) {
        if (!currentPiece.matrix[r][c]) continue;
        const gx = currentPiece.x + c;
        const gy = ghostY + r;
        if (gy >= 0) {
          noFill();
          stroke(currentPiece.color + '66');
          strokeWeight(1.5);
          rect(
            boardX + gx * cellSize + 3,
            boardY + gy * cellSize + 3,
            cellSize - 6,
            cellSize - 6
          );
        }
      }
    }

    // 繪製當前方塊
    for (let r = 0; r < currentPiece.matrix.length; r++) {
      for (let c = 0; c < currentPiece.matrix[r].length; c++) {
        if (!currentPiece.matrix[r][c]) continue;
        const px = currentPiece.x + c;
        const py = currentPiece.y + r;
        if (py >= 0) {
          drawBlockCell(
            boardX + px * cellSize,
            boardY + py * cellSize,
            cellSize,
            currentPiece.color,
            255
          );
        }
      }
    }
  }
  pop();
}

function drawBlockCell(x, y, size, hexColor, alphaVal = 255) {
  drawPixelBlock(x, y, size, hexColor, alphaVal);
}

function drawBoardEffects() {
  const { boardX, boardW, boardY, cellSize } = classicUI;

  // 消行白光動畫
  for (let i = clearEffects.length - 1; i >= 0; i--) {
    const ef = clearEffects[i];
    ef.progress += 0.08;
    if (ef.progress >= 1) {
      clearEffects.splice(i, 1);
      continue;
    }
    push();
    noStroke();
    fill(255, 255, 255, (1 - ef.progress) * 200);
    rect(boardX, boardY + ef.row * cellSize, boardW, cellSize);
    pop();
  }

  // 分數浮動字樣
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 1.2;
    ft.alpha -= 4.5;
    if (ft.alpha <= 0) {
      floatingTexts.splice(i, 1);
      continue;
    }
    push();
    textAlign(CENTER, CENTER);
    textStyle(NORMAL);
    textSize(16);
    fill(0, 229, 255, ft.alpha);
    text(ft.text, ft.x, ft.y);
    pop();
  }
}

function drawBoardOverlay() {
  const { boardX, boardY, boardW, boardH, overlayPrimaryBtn, overlayMenuBtn } = classicUI;

  push();
  fill(13, 18, 32, 215);
  noStroke();
  pxRect(boardX, boardY, boardW, boardH, 8);

  textAlign(CENTER, CENTER);
  textStyle(NORMAL);
  noStroke();
  fill(isGameOver ? '#FF5252' : '#00E5FF');
  textSize(constrain(boardW * 0.11, 22, 32));
  text(isGameOver ? '遊戲結束' : '遊戲暫停', boardX + boardW * 0.5, boardY + boardH * 0.34);

  if (isGameOver) {
    fill('#CBD5E1');
    textStyle(NORMAL);
    textSize(15);
    text(`最終分數：${score}`, boardX + boardW * 0.5, boardY + boardH * 0.43);
  }

  // 主要操作按鈕 (繼續遊戲 / 再玩一局)
  const pHover = isPointInRect(mouseX, mouseY, overlayPrimaryBtn);
  fill(pHover ? '#33EFFF' : '#00E5FF');
  pxRect(overlayPrimaryBtn.x, overlayPrimaryBtn.y, overlayPrimaryBtn.w, overlayPrimaryBtn.h, 10);
  fill('#0D1220');
  textStyle(NORMAL);
  textSize(15);
  text(
    isGameOver ? '再玩一局' : '繼續遊戲',
    overlayPrimaryBtn.x + overlayPrimaryBtn.w * 0.5,
    overlayPrimaryBtn.y + overlayPrimaryBtn.h * 0.5
  );

  // 返回首頁按鈕
  const mHover = isPointInRect(mouseX, mouseY, overlayMenuBtn);
  fill(mHover ? '#2C3554' : '#1E243B');
  stroke('#475569');
  strokeWeight(1.5);
  pxRect(overlayMenuBtn.x, overlayMenuBtn.y, overlayMenuBtn.w, overlayMenuBtn.h, 10);
  noStroke();
  fill('#FFFFFF');
  text(
    '返回首頁',
    overlayMenuBtn.x + overlayMenuBtn.w * 0.5,
    overlayMenuBtn.y + overlayMenuBtn.h * 0.5
  );
  pop();
}

// ==========================================
// 共用元件與其他模式預留畫面
// ==========================================
function drawBackButton(accentColor) {
  push();
  const isHover = isPointInRect(mouseX, mouseY, backButton);
  fill(isHover ? '#2C324D' : '#1E2235');
  stroke(accentColor);
  strokeWeight(1.5);
  pxRect(backButton.x, backButton.y, backButton.w, backButton.h, 10);

  noStroke();
  fill('#FFFFFF');
  textAlign(CENTER, CENTER);
  textStyle(NORMAL);
  textSize(constrain(backButton.h * 0.36, 12, 15));
  text('← 返回首頁', backButton.x + backButton.w * 0.5, backButton.y + backButton.h * 0.5);
  pop();
}

// 胡鬧模式的任務測試按鈕
function buildTestPanel() {
  $('testPanel')?.remove();
  if (!chaosTest || match) return;
  const panel = el('div');
  panel.id = 'testPanel';
  panel.style.cssText = 'position:fixed;left:4px;bottom:56px;z-index:4;display:grid;grid-template-columns:auto auto;gap:3px';
  Object.entries(TASKS).forEach(([id, t], i) => {
    const b = el('button', t.name);
    b.style.cssText = 'padding:4px 6px;font-size:12px;background:#c73e73;color:#fff;border:2px solid #000';
    b.onclick = () => { b.blur(); if (gameState === 'CLASSIC_PLAY' && !isPaused && !isGameOver) chaos.start(id); };
    panel.append(b);
  });
  document.body.append(panel);
}

// ==========================================
// 背景微動態方塊裝飾
// ==========================================
function initBackgroundShapes() {
  const colors = ['#00E5FF', '#00E676', '#FF4081', '#FFD740', '#7C4DFF'];
  bgShapes = [];
  for (let i = 0; i < 14; i++) {
    bgShapes.push({
      x: random(width),
      y: random(height),
      size: random(24, 56),
      speedY: random(0.3, 1.0),
      angle: floor(random(4)) * HALF_PI,
      color: random(colors),
      type: floor(random(4))
    });
  }
}

function drawBackgroundAnimation() {
  push();
  for (let s of bgShapes) {
    s.y += s.speedY;

    if (s.y - s.size * 2 > height) {
      s.y = -s.size * 2;
      s.x = random(width);
    }

    push();
    translate(floor(s.x / 4) * 4, floor(s.y / 4) * 4);
    rotate(s.angle);
    noFill();
    stroke(s.color + '22');
    strokeWeight(2);

    const u = s.size * 0.45;
    if (s.type === 0) {
      rect(-u, -u, u, u);
      rect(0, -u, u, u);
      rect(-u, 0, u, u);
      rect(0, 0, u, u);
    } else if (s.type === 1) {
      rect(-u, -u, u, u);
      rect(-u, 0, u, u);
      rect(-u, u, u, u);
      rect(0, u, u, u);
    } else if (s.type === 2) {
      rect(-u, 0, u, u);
      rect(0, 0, u, u);
      rect(u, 0, u, u);
      rect(0, -u, u, u);
    } else {
      rect(-u, -u, u, u);
      rect(0, -u, u, u);
      rect(0, 0, u, u);
      rect(u, 0, u, u);
    }
    pop();
  }
  pop();
}

// ==========================================
// 電腦鍵盤輸入處理 (方向鍵 / WASD / 快捷鍵)
// ==========================================
function keyPressed() {
  if (isTyping() || gameState !== 'CLASSIC_PLAY') return;
  if (playMode === 'CHAOS' && chaosTest && !isPaused && !isGameOver && key >= '1' && key <= '7') {
    chaos.start(random(variantsOf(TASK_GROUPS[Number(key) - 1])));
    return false;
  }

  // 暫停快捷鍵 (P 或 ESC)
  if (key === 'p' || key === 'P' || keyCode === ESCAPE) {
    if (!isGameOver && !match) isPaused = !isPaused;
    return false;
  }

  if (isPaused || isGameOver) return;

  // 左右移動 (方向鍵 ← → 或 A / D)
  if (keyCode === LEFT_ARROW || key === 'a' || key === 'A') {
    movePieceHorizontal(-1);
    holdDir = -1;
    holdStartTime = millis();
    lastRepeatTime = millis();
    return false;
  }
  if (keyCode === RIGHT_ARROW || key === 'd' || key === 'D') {
    movePieceHorizontal(1);
    holdDir = 1;
    holdStartTime = millis();
    lastRepeatTime = millis();
    return false;
  }

  // 旋轉方塊 (方向鍵 ↑ 或 W)
  if (keyCode === UP_ARROW || key === 'w' || key === 'W') {
    rotatePiece(1);
    return false;
  }

  // 加速下墜 (方向鍵 ↓ 或 S)
  if (keyCode === DOWN_ARROW || key === 's' || key === 'S') {
    softDropStep();
    return false;
  }

  // 瞬間落底 (空白鍵)
  if (key === ' ') {
    hardDrop();
    return false;
  }

  // 暫存方塊 (C 或 Shift)
  if (key === 'c' || key === 'C' || keyCode === SHIFT) {
    holdCurrentPiece();
    return false;
  }
}

// ==========================================
// 滑鼠與手機/平板觸控手勢處理
// ==========================================
// 點到彈窗、輸入框等 HTML 元件時，不要攔截
const fromDom = (e) => {
  const t = (e || window.event)?.target;
  return !!t && t.tagName !== 'CANVAS' && t !== document.body && t !== document.documentElement;
};

function mousePressed(e) {
  if (fromDom(e)) return true;
  // 若剛觸發過觸控事件，略過瀏覽器模擬的滑鼠事件
  if (millis() - lastInputTime < 250) return;

  if (gameState === 'CLASSIC_PLAY') {
    if (handleClassicUIButtons(mouseX, mouseY)) return;
    // 電腦滑鼠直接點擊棋盤區域時也可旋轉
    if (!isPaused && !isGameOver && !chaos?.blocksGesture(mouseX, mouseY) && isPointInBoard(mouseX, mouseY)) {
      rotatePiece(1);
    }
  } else {
    handleGeneralTap(mouseX, mouseY);
  }
}

function touchStarted(e) {
  if (fromDom(e)) return true;
  lastInputTime = millis();
  if (touches.length === 0) return false;

  const tx = touches[0].x;
  const ty = touches[0].y;

  if (gameState === 'CLASSIC_PLAY') {
    // 優先檢查是否點擊到功能按鈕 (返回首頁 / 全螢幕 / 暫停 / 重來 / HOLD / 彈窗按鈕)
    if (handleClassicUIButtons(tx, ty)) {
      touchState.active = false;
      return false;
    }

    if (chaos?.blocksGesture(tx, ty)) {
      touchState.active = false;
      return false;
    }

    // 記錄手指起始位置，準備偵測「左右滑動」、「點擊旋轉」或「快速點兩下加速下墜」
    touchState.active = true;
    touchState.startX = tx;
    touchState.startY = ty;
    touchState.lastStepX = tx;
    touchState.lastStepY = ty;
    touchState.startTime = millis();
    touchState.hasSwiped = false;
  } else {
    handleGeneralTap(tx, ty);
  }
  return false;
}

function touchMoved(e) {
  if (fromDom(e)) return true;
  if (gameState !== 'CLASSIC_PLAY' || !touchState.active || isPaused || isGameOver) {
    return false;
  }
  if (touches.length === 0) return false;

  const tx = touches[0].x;
  const ty = touches[0].y;
  const stepThreshold = max(18, classicUI.cellSize * 0.75);

  const dx = tx - touchState.lastStepX;
  const dy = ty - touchState.lastStepY;

  // 手指往螢幕左右滑動 -> 控制方塊左右移動
  if (abs(dx) >= stepThreshold) {
    const dir = dx > 0 ? 1 : -1;
    movePieceHorizontal(dir);
    touchState.lastStepX += dir * stepThreshold;
    touchState.hasSwiped = true;
  }

  // 若手指明顯向下滑動也輔助軟降
  if (dy >= stepThreshold * 1.15 && abs(dy) > abs(dx)) {
    softDropStep();
    touchState.lastStepY += stepThreshold * 1.15;
    touchState.hasSwiped = true;
  }

  return false;
}

function touchEnded(e) {
  if (fromDom(e)) return true;
  if (gameState !== 'CLASSIC_PLAY' || !touchState.active) return false;
  touchState.active = false;

  if (isPaused || isGameOver || !currentPiece) return false;

  const now = millis();
  const duration = now - touchState.startTime;

  // 未發生滑動且為短時間點擊 -> 判定為「點擊」或「快速點兩下」
  if (!touchState.hasSwiped && duration < 280) {
    if (now - touchState.lastTapTime < 320) {
      // 【快速點螢幕兩下】還原第一下點擊造成的旋轉，並啟動方塊加速下墜
      if (touchState.lastTapUndo) {
        currentPiece.matrix = touchState.lastTapUndo.matrix;
        currentPiece.x = touchState.lastTapUndo.x;
        currentPiece.y = touchState.lastTapUndo.y;
        touchState.lastTapUndo = null;
      }
      fastDropActive = true;
      touchState.lastTapTime = 0;
    } else {
      // 【單次點擊螢幕】立即旋轉方塊方向，並暫存旋轉前狀態以備雙擊判定
      const prevMatrix = currentPiece.matrix.map((row) => [...row]);
      const prevX = currentPiece.x;
      const prevY = currentPiece.y;

      if (rotatePiece(1)) {
        touchState.lastTapUndo = { matrix: prevMatrix, x: prevX, y: prevY };
      } else {
        touchState.lastTapUndo = null;
      }
      touchState.lastTapTime = now;
    }
  }

  return false;
}

function handleGeneralTap(px, py) {
  if (gameState === 'MENU') {
    for (let btn of menuButtons) {
      if (isPointInRect(px, py, btn)) {
        gameState = btn.id + '_INTRO';
        return;
      }
    }
    for (let b of extraButtons) {
      if (isPointInRect(px, py, b)) {
        // 延後開啟，避免同一下點擊穿透到新畫面的按鈕
        setTimeout(() => (b.id === 'LOBBY' ? showLobby() : showRanks()), 60);
        return;
      }
    }
  } else if (gameState.endsWith('_INTRO')) {
    if (isPointInRect(px, py, backButton)) {
      gameState = 'MENU';
    } else if (isPointInRect(px, py, introTestBtn)) {
      chaosTest = !chaosTest;
    } else if (gameState === 'BLAST_INTRO') {
      initBlastGame();
      gameState = 'BLAST';
    } else {
      // 點擊說明頁任意位置（「點擊以繼續」）正式開始遊戲
      playMode = gameState === 'CHAOS_INTRO' ? 'CHAOS' : 'CLASSIC';
      initClassicGame();
      gameState = 'CLASSIC_PLAY';
    }
  } else if (gameState === 'BLAST') {
    if (isPointInRect(px, py, backButton)) leaveGame();
    else if (isPointInRect(px, py, classicUI.fullscreenBtn)) fullscreen(!fullscreen());
  }
}

function handleClassicUIButtons(px, py) {
  // 結凍、傾斜任務中狂點畫面時，不觸發任何按鈕
  if (chaos?.locksButtons && !isPaused && !isGameOver) {
    const locked = [backButton, classicUI.fullscreenBtn, classicUI.pauseBtn, classicUI.restartBtn, classicUI.holdBox];
    return locked.some((r) => isPointInRect(px, py, r));
  }
  // 1. 返回首頁
  if (isPointInRect(px, py, backButton)) {
    leaveGame();
    return true;
  }

  // 2. 全螢幕按鈕
  if (isPointInRect(px, py, classicUI.fullscreenBtn)) {
    try {
      fullscreen(!fullscreen());
    } catch (e) {
      // 若瀏覽器環境不允許全螢幕則略過
    }
    return true;
  }

  // 3. 暫停 / 遊戲結束覆蓋層按鈕
  if ((isPaused || isGameOver) && !match) {
    if (isPointInRect(px, py, classicUI.overlayPrimaryBtn)) {
      if (isGameOver) {
        initClassicGame();
      } else {
        isPaused = false;
      }
      return true;
    }
    if (isPointInRect(px, py, classicUI.overlayMenuBtn)) {
      goMenu();
      return true;
    }
  }

  // 4. 側邊 / 頂部功能按鈕 (暫停、重新開始、點擊 Hold 框)
  if (isPointInRect(px, py, classicUI.pauseBtn)) {
    if (!isGameOver) isPaused = !isPaused;
    return true;
  }
  if (isPointInRect(px, py, classicUI.restartBtn)) {
    initClassicGame();
    return true;
  }
  if (isPointInRect(px, py, classicUI.holdBox)) {
    holdCurrentPiece();
    return true;
  }

  return false;
}

function isPointInBoard(px, py) {
  return (
    px >= classicUI.boardX &&
    px <= classicUI.boardX + classicUI.boardW &&
    py >= classicUI.boardY &&
    py <= classicUI.boardY + classicUI.boardH
  );
}

function isPointInRect(px, py, r) {
  return r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}