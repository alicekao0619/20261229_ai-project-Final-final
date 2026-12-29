// 連線對戰：用 PeerJS（WebRTC 點對點），不需要自己架伺服器
const Net = {
  PREFIX: 'tw-tetris-party-',
  // 想改用自己的 PeerServer 時，在這裡填 { host, port, path }
  OPTIONS: window.PEER_OPTIONS || undefined,
  peer: null, conn: null, isHost: false, lastSeen: 0,
  onData: () => {}, onClose: () => {}, beat: null,

  close() {
    clearInterval(this.beat);
    const peer = this.peer, conn = this.conn;
    this.peer = this.conn = null;
    if (conn && conn.open) {
      conn.send({ t: 'bye' });   // 先通知對手，稍後再關閉，訊息才送得出去
      setTimeout(() => peer && peer.destroy(), 300);
    } else if (peer) peer.destroy();
  },

  send(msg) { if (this.conn && this.conn.open) this.conn.send(msg); },

  // 建立房間：回傳 4 位數房號；有人加入時呼叫 onJoin
  host(onJoin, onError, tries = 0) {
    this.close();
    if (!window.Peer) return onError('連線元件載入失敗');
    const code = String(Math.floor(1000 + Math.random() * 9000));
    const peer = this.peer = new Peer(this.PREFIX + code, this.OPTIONS);
    this.isHost = true;
    return new Promise(resolve => {
      peer.on('open', () => resolve(code));
      peer.on('connection', conn => {
        if (this.conn) { conn.on('open', () => { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 500); }); return; }
        this.bind(conn, onJoin);
      });
      peer.on('error', err => {
        if (this.peer !== peer) return;
        if (err.type === 'unavailable-id' && tries < 5) resolve(this.host(onJoin, onError, tries + 1));
        else onError(this.message(err));
      });
    });
  },

  join(code, onJoin, onError) {
    this.close();
    if (!window.Peer) return onError('連線元件載入失敗');
    const peer = this.peer = new Peer(this.OPTIONS);
    this.isHost = false;
    const timer = setTimeout(() => {
      if (this.peer === peer && !(this.conn && this.conn.open)) onError('連線逾時，請確認房號與網路後再試一次');
    }, 15000);
    peer.on('open', () => this.bind(peer.connect(this.PREFIX + code, { reliable: true }), () => { clearTimeout(timer); onJoin(); }));
    peer.on('error', err => { if (this.peer === peer) { clearTimeout(timer); onError(this.message(err)); } });
  },

  bind(conn, onOpen) {
    this.conn = conn;
    conn.on('open', () => {
      this.lastSeen = Date.now();
      this.beat = setInterval(() => {
        this.send({ t: 'ping' });
        if (Date.now() - this.lastSeen > 15000) this.lost(conn);
      }, 2000);
      onOpen();
    });
    conn.on('data', d => {
      if (this.conn !== conn) return;
      this.lastSeen = Date.now();
      if (d && d.t === 'bye') this.lost(conn);
      else if (d && d.t !== 'ping') this.onData(d);
    });
    conn.on('close', () => this.lost(conn));
  },

  lost(conn) {
    if (this.conn !== conn) return;
    this.close();
    this.onClose();
  },

  message(err) {
    if (err.type === 'peer-unavailable') return '找不到這個房間，請確認房號';
    if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') return '無法連到配對伺服器，請檢查網路';
    return '連線發生問題（' + err.type + '）';
  }
};
