// 接続先バックエンドを実行環境で自動切替（本番ドメイン=本番GAS / Vercelプレビュー・ローカル=テストGAS）
const GAS_PROD    = 'https://script.google.com/macros/s/AKfycbzMqsT8BLQvl8C1-VORWTyv1cPjRZtN0UIFh-NiAIZv1eqApo0Np_vrCW5PknLnGWLD/exec';
const GAS_STAGING = 'https://script.google.com/macros/s/AKfycbyo6KmMkvvZx4C-sfL90SSADdqh2c4M-fggdH0BddSbNODyd0K--nfRrpZn2OTUEfcq/exec';
// 本番: 独自ドメイン(kizai-kanri-virid) と main別名(-git-main-) は本番GAS。
// テスト: dev等のブランチプレビュー(-git-xxx-) と ローカル は テストGAS。
const _host = location.hostname;
const _isLocal = _host === 'localhost' || _host === '127.0.0.1';
const _isBranchPreview = _host.includes('-git-') && !_host.includes('-git-main-');
const GAS_API_URL = (_isLocal || _isBranchPreview) ? GAS_STAGING : GAS_PROD;

// スタッフスケジュール表で表示する担当者列（0始まり・A=0,B=1,C=2…）。日付(0)・曜日(1)は常に表示。
// 大阪: C〜J（三宅代表・谷垣社長・楠目取締役・萩原取締役・本田主任・玉田主任・川本・仲野）
const STAFF_SHIFT_COLS = [2, 3, 4, 5, 6, 7, 8, 9];

// 拠点間 貸し借りの相手拠点名（大阪→東京 / 東京→大阪）。表示ラベル用。
const PEER_LABEL = '東京';

// 自拠点ラベルと現場スケジュールのフォルダ識別子（PEER_LABEL から自動導出＝両サイト共通コード）。
// 大阪アプリ→SELF_LABEL='大阪'/loc='osaka'、東京アプリ→'東京'/'tokyo'。
const SELF_LABEL = PEER_LABEL === '東京' ? '大阪' : (PEER_LABEL === '大阪' ? '東京' : '現場');
const SELF_LOC   = SELF_LABEL === '大阪' ? 'osaka' : (SELF_LABEL === '東京' ? 'tokyo' : '');

// ★アプリの版番号（画面表示用）。デプロイのたびに service-worker.js の CACHE_NAME と揃えて上げる
const APP_VERSION = 'v173';

const SC = {
  'IN':        {cls:'s-in',    icon:'ti-circle-check'},
  'PARTIAL':   {cls:'s-partial',icon:'ti-circle-half'},
  'OUT':       {cls:'s-out',   icon:'ti-circle-x'},
  '修理中':    {cls:'s-repair', icon:'ti-tool'},
  'レンタル中':{cls:'s-rental', icon:'ti-building-store'},
  '長期不在':  {cls:'s-absent', icon:'ti-clock-off'},
};

const RAW = [
  ['SP','CODA','LA-8',16,''],['SP','CODA','SC-4',4,''],
  ['SP','JBL','VRX932',8,''],['SP','JBL','VRX918S',4,''],
  ['SP','EV','SX300(XLR)',7,''],['SP','EV','SX300(NL4)',6,''],
  ['SP','EV','SX300PI',10,'ヨドコウ:2/倉庫:8'],['SP','EV','SX80',2,''],
  ['SP','turbosound','TFM122M',6,''],['SP','EAW','155',4,''],
  ['SP','BOSE','101',11,''],['SP','BOSE','302',5,'白'],
  ['SP','YAMAHA','MS101',2,''],['SP','YAMAHA','MS101-4',8,''],
  ['SP','octorocks','石スピーカー',4,''],
  ['SP','TANNOY','DVS6',6,''],['SP','TANNOY','AMS6',4,'白'],
  ['SP','TOA','トランペットSP',4,''],
  ['SPスタンド','K&M','21450(SXスタンド)',6,''],['SPスタンド','K&M','21302',2,''],
  ['SPスタンド','K&M','21339(ディスタンスロッド)',4,''],['SPスタンド','ULTIMATE','TS-80S',17,''],
  ['SP付属品','EV','フライング',12,''],['SP付属品','EV','スイング',10,''],
  ['SP付属品','EV','F200コロガシ',8,''],['SP付属品','BOSE','GMA-3',10,''],['SP付属品','BOSE','GMK-4',5,''],
  ['POWRACK','CODA','RC20',2,''],['POWRACK','CODA','LINUS14D',2,''],
  ['POWAMP','QSC','PL230',3,''],['POWAMP','QSC','PL224',2,''],['POWAMP','QSC','PLD4.2',6,''],
  ['POWAMP','LAB.GRUPPEN','PLM10000Q',1,''],['POWAMP','Powersoft','T604',2,''],
  ['POWAMP','Powersoft','T904',2,''],['POWAMP','Powersoft','fP2400Q',2,''],
  ['POWAMP','BEHRINGER','NX4',2,''],['POWAMP','AMCRON','IT4000',2,''],
  ['Mixer','YAMAHA','DM7＋DM7CTL',1,''],['Mixer','YAMAHA','DM7 Compact',1,''],
  ['Mixer','YAMAHA','DM3',2,''],['Mixer','YAMAHA','M7CL-32',1,''],
  ['Mixer','YAMAHA','TF-3',1,''],['Mixer','YAMAHA','TF-1',2,''],
  ['Mixer','YAMAHA','MG16',2,''],['Mixer','YAMAHA','MG10',2,''],['Mixer','YAMAHA','MG06',6,''],
  ['STAGERACK','YAMAHA','Rio3224-D2 RACK',1,''],['STAGERACK','YAMAHA','Rio1608-D2 RACK',1,''],
  ['switchHUB','YAMAHA','SWP1-8',2,''],
  ['Cat5eケーブル','Belden','80m',2,''],['Cat5eケーブル','Belden','50m',2,''],
  ['Cat5eケーブル','Belden','30m',1,''],['Cat5eケーブル','Belden','1m',8,''],
  ['Player','TASCAM','SSCDR200',3,''],['Player','TASCAM','SSCDR250N',2,''],
  ['Player','TASCAM','DR680',1,''],['Player','TASCAM','SSR-100',3,''],
  ['Player','ROLAND','SP404',1,''],['Player','ROLAND','SP404 MK Ⅱ',1,''],
  ['Player','ROLAND','AR200',6,''],['Player','ROLAND','R-09',3,''],
  ['DISTRIB','FURMAN','M-8S',1,''],['DISTRIB','FURMAN','M-8Lx',4,''],
  ['DISTRIB','FURMAN','PL-8C',4,''],['DISTRIB','TOA','PD-15',1,''],
  ['プレスBOX','TASCOM','LA-40 Mk-Ⅱ',2,''],['プレスBOX','DRAWMER','DA-6',3,''],
  ['WL','SHURE','UR4D M6 RACK',1,'WS帯'],['WL','SHURE','UR4D L3 RACK',1,'WS帯'],
  ['WL','SHURE','UR4D J5 RACK',1,'WS帯'],['WL','SHURE','UR4D H4 RACK',1,'WS帯'],
  ['WL','SHURE','UR4D MW RACK',1,'B帯'],['WL','SHURE','ULXD4Q Z16',1,'1.2G帯'],
  ['WL','SHURE','ULXD2 Z16',4,'1.2G帯'],['WL','SHURE','UA845UWB',2,'分配器'],
  ['WL','SHURE','UA874WB セット',2,'アンテナ'],['WL','SHURE','UA874Z16',2,'アンテナ'],
  ['WL','Belden','同軸20m',4,''],['WL','Belden','同軸10m',2,''],
  ['WL','TOMOKA','BNC-JJ',7,'同軸ジョイント'],
  ['Microphone','SHURE','SM58',32,''],['Microphone','SHURE','SM58S',20,''],
  ['Microphone','SHURE','SM57',8,''],['Microphone','SHURE','SM86',3,''],
  ['Microphone','SHURE','BETA57',4,''],['Microphone','SHURE','565SD',1,''],
  ['Microphone','SHURE','BETA91A',1,''],['Microphone','SHURE','BETA52A',1,''],
  ['Microphone','SHURE','SM35',6,''],['Microphone','SENNHEISER','MD421',6,''],
  ['Microphone','SENNHEISER','e904',4,''],['Microphone','AKG','C414',2,''],
  ['Microphone','AKG','C451',5,''],['Microphone','DPA','d-fine',2,''],
  ['Microphone','DPA','4088',4,''],['Microphone','DPA','4080',6,''],
  ['Microphone','audio-technica','AT857QMLa',2,''],
  ['ウインドスクリーン','SHURE','SM58用',16,''],['ウインドスクリーン','SHURE','SM57用',9,''],
  ['ウインドスクリーン','SHURE','C451用',5,''],
  ['DI','BOSS','DI-1',8,''],['DI','COUNTRYMAN','TYPE85',3,''],
  ['DI','Radial','J48',2,''],['DI','Radial','J48s',2,''],['Isolator','Radial','ISO',2,''],
  ['MICスタンド','K&M','ST210',38,''],['MICスタンド','K&M','ST259',15,''],
  ['MICスタンド','K&M','小物置き',2,''],['MICスタンド','Panasonic','WN-FS140',3,''],
  ['MICスタンド','Pearl','小物置き',2,''],
  ['卓上スタンド','高砂','MS20',5,''],['卓上スタンド','K&M','23220 円形ベース',10,''],
  ['卓上スタンド','TOMOCA','DS40K',10,''],
  ['カフBOX','TOMOCA','TCC100',4,''],['カフBOX','TOMOCA','TCC60',4,''],
  ['マルチケーブル','CANARE','32P-50m',1,''],['マルチケーブル','CANARE','32P-BOX',2,''],
  ['マルチケーブル','CANARE','16P-50m',2,''],['マルチケーブル','CANARE','16P-30m',2,''],
  ['マルチケーブル','CANARE','16P-10m',2,''],['マルチケーブル','CANARE','16P-BOX',10,''],
  ['マルチケーブル','CANARE','12P-50m',1,''],['マルチケーブル','CANARE','12P-BOX',2,''],
  ['マルチケーブル','CANARE','8P-10m',1,''],
  ['マルチケーブル','CANARE','16ch-先バラ12C',2,''],['マルチケーブル','CANARE','16ch-先バラ11C',2,''],
  ['Clear-Com','Clear-Com','MS702（親機）',1,''],['Clear-Com','Clear-Com','PS20（親機）',2,''],
  ['Clear-Com','Clear-Com','RS701（ベルトパック）',5,''],['Clear-Com','Clear-Com','RS601（ベルトパック）',1,''],
  ['Clear-Com','Clear-Com','RS501（ベルトパック）',7,''],['Clear-Com','Clear-Com','CC-100（ヘッドセット）',13,''],
  ['Clear-Com','Clear-Com','KB-111A（ステーション）',2,''],['Clear-Com','Clear-Com','KB-702（盤）',3,''],
  ['インカム','Hollyland','Solidcom C1 Pro HUB',2,''],
  ['トランシーバー','アイコム','IC-DRP7S PLUS',6,''],['トランシーバー','アイコム','HM 163A',6,''],
  ['トランシーバー','アイコム','充電器',6,''],['トランシーバー','アルインコ','DJ-P221',6,''],
  ['タブレット','Apple','IPAD セット',3,''],['機器','—','ルーター',3,''],
  ['機器','SONY','MDR-CD900（ヘッドホン）',4,''],['機器','ENCORE Light','C3S30B（手元明かり）',6,''],
  ['機器','BEHRINGER','UCA222（USB IF）',9,''],['機器','—','スライダック 2kw',2,''],
  ['機器','Panasonic','eneloop 16本セット',4,'充電池'],
  ['養生','—','シルバー 2K-3K',13,''],['養生','—','透明シート',16,''],['養生','—','黒げんたん',12,''],
  ['ラッシングベルト','—','ロング オレンジ',2,''],['ラッシングベルト','—','ロング 緑',2,''],
  ['ラッシングベルト','—','ショート 黒',2,''],['ラッシングベルト','—','ショート 白',4,''],
  ['ラッシングベルト','—','ショート 緑',2,''],
  ['マット','—','ゴムマット',13,''],['マット','—','絨毯マット 四角',15,''],['マット','—','絨毯マット 縦長',19,''],
  ['台車','—','大',12,''],['台車','—','小',10,''],['台車','—','手押し',1,''],['台車','—','天使のかご台車',1,''],
  ['脚立','—','10尺',2,''],['脚立','—','7尺',1,''],['脚立','—','6尺',1,''],['脚立','—','5尺',1,''],
  ['単管','—','4m',4,''],['単管','—','3m',1,''],
  ['その他資材','—','ショットバック 5kg',23,''],['その他資材','—','マイク置き スポンジ',17,''],
  ['その他資材','—','黒布',15,''],['その他資材','—','シルバースポンジ',4,''],
  ['その他資材','モノタロウ','作業明かり M8108-K',6,''],
  ['その他資材','—','赤コーン',18,''],['その他資材','—','紅白ポール',5,''],
  ['その他資材','—','黄黒ポール',8,''],['その他資材','—','扇風機',2,''],
  ['その他資材','—','サーキュレーター',3,''],['その他資材','—','ヘルメット',13,''],
  ['その他資材','—','安全帯',4,''],['その他資材','—','ロープ',1,''],
  ['その他資材','—','レバブル',4,''],['その他資材','—','チェーンモーター',4,''],['その他資材','—','スロープ',1,''],
  ['SPケーブル','—','NL4 40m',4,''],['SPケーブル','—','NL4 20m',9,''],
  ['SPケーブル','—','NL4 10m',19,''],['SPケーブル','—','NL4 5m',9,''],
  ['SPケーブル','—','NL4 Yパラ',10,''],['SPケーブル','—','NL4 M-M',12,''],
  ['SPケーブル','—','NL4-11c',17,''],['SPケーブル','—','NL4-12c',6,''],
  ['SPケーブル','—','XLR 15m',21,''],['SPケーブル','—','XLR 10m',18,''],
  ['SPケーブル','—','XLR 3m',17,''],['SPケーブル','—','バラ-11C',8,''],
  ['SPケーブル','—','SBNL18444',4,'ブレイクアウトBOX'],['SPケーブル','—','SBNL18442',4,'ブレイクアウトBOX'],
  ['SPケーブル','—','マルチ4P 40m',1,''],['SPケーブル','—','マルチ3P 30m',1,''],
  ['SPケーブル','—','マルチ3P 15m',4,''],['SPケーブル','—','マルチNL8 20m',1,''],['SPケーブル','—','マルチNL8 40m',2,''],
  ['MICケーブル','—','ソロ 20m',21,''],['MICケーブル','—','ソロ 10m',65,''],['MICケーブル','—','ソロ 5m',28,''],
  ['MICケーブル','—','マルチ4P 30m',3,''],['MICケーブル','—','マルチ4P 20m',3,''],['MICケーブル','—','マルチ4P 10m',3,''],
  ['変換ケーブル','—','マルチ4P 11C-12C',20,''],['変換ケーブル','—','ソロ 11C-12C',75,''],
  ['変換ケーブル','—','ソロ 11C-11C',34,''],['変換ケーブル','—','ソロ 12C-12C',36,''],
  ['変換ケーブル','—','ソロ 2P-11C',18,''],['変換ケーブル','—','ソロ 2P-12C',14,''],
  ['変換ケーブル','—','ソロ RCA-12C',26,''],['変換ケーブル','—','ソロ 2P-2P',11,''],
  ['変換ケーブル','—','ソロ 3P-12C',6,''],['変換ケーブル','—','Yパラ 11C<12C',4,''],
  ['変換ケーブル','—','Yパラ 12C<11C',2,''],['変換ケーブル','—','Yパラ 11C<RCA',4,''],
  ['変換ケーブル','—','Yパラ 12C<RCA',4,''],
  ['電源ケーブル','—','三相四線',1,''],['電源ケーブル','—','単相三線',1,''],
  ['電源ケーブル','—','三相四線BOX',1,''],['電源ケーブル','—','C型 2P 20m',1,''],
  ['電源ケーブル','—','C型 20m',4,''],['電源ケーブル','—','ソロ 10m',2,''],
  ['電源ケーブル','—','C-H',6,''],['電源ケーブル','—','H-C',5,''],
  ['電源ケーブル','—','H型ソロ 20m',15,''],['電源ケーブル','—','H型ソロ 10m',15,''],
  ['電源ケーブル','—','H型ソロ 3m',27,''],['電源ケーブル','—','電ドラ',2,''],
];

let inv = RAW.map(c => ({cat:c[0],maker:c[1],model:c[2],total:c[3],out:0,special:0,status:'IN',note:c[4]||''}));
let outItems = [], history = [];
let dataLoaded = false; // 一度でもGASから在庫を取得できたか（失敗時に空表示せず再試行/エラー表示するため）

// 日付文字列を堅牢にパース（"2026/9/23 11:00" / "2026年9月23日 11:00" 両対応）
function parseDate(str) {
  if (!str) return null;
  const s = String(str).trim();
  const m = s.match(/(\d{4})年(\d{1,2})月(\d{1,2})日(?:[\s　]*(\d{1,2}):(\d{2}))?/);
  if (m) return new Date(+m[1], +m[2]-1, +m[3], m[4]?+m[4]:0, m[5]?+m[5]:0);
  const d = new Date(s.replace(/　/g, ' '));
  return isNaN(d.getTime()) ? null : d;
}

// 搬入日から yyyyMMdd キー（持ち出しリストの現場を区別する用）
function dateKeyOf(str) {
  const d = parseDate(str);
  if (!d) return '';
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
}
let currentTab = 'all';
let _bgRefresh = false; // true=自動更新(5分毎)中。見ている画面を作り直さない（スクロール飛び/案件が閉じるのを防ぐ）
let coIdx=-1, retIdx=-1, retOutIdx=-1, spIdx=-1, noteIdx=-1;
let rentalRanking = [];
let conflicts = [];
let loans = { out: [], in: [] }; // 拠点間 貸し借り：out=自拠点が貸している / in=借りている
let loadChecks = new Set();   // 積込チェック済みキー "案件｜搬入日キー｜機材名"（予約タブのチェックボックス・全員共有）
let expandedGroups = new Set(); // 展開中グループ(project|dateKey)。自動更新の再描画でも開いたままにする
let loadCheckBy = {};         // キー → チェックした人の名前（表示用）
function loadCheckKey(project, dateKey, itemName) { return (project||'') + '｜' + (dateKey||'') + '｜' + (itemName||''); }
function buildLoadCheckSet(arr) { const s = new Set(); loadCheckBy = {}; (arr||[]).forEach(c => { const k = loadCheckKey(c.project, c.dateKey, c.itemName); s.add(k); if (c.by) loadCheckBy[k] = c.by; }); return s; }
// 案件編集での「新規追加/数量変更」ハイライト。キー "案件｜搬入日｜機材名" → {kind:'new'|'qty', detail:'3→5'}。積込チェックONで消える。
let itemFlags = {};
function buildItemFlagMap(arr) { const m = {}; (arr||[]).forEach(x => { m[loadCheckKey(x.project, x.dateKey, x.itemName)] = { kind:x.kind||'', detail:x.detail||'' }; }); return m; }
function itemFlagOf(project, dateKey, itemName) { return itemFlags[loadCheckKey(project, dateKey, itemName)] || null; }
function itemFlagBadgeHtml(fl) {
  if (!fl) return '';
  if (fl.kind === 'new') return `<span class="item-flag-badge is-new"><i class="ti ti-sparkles" aria-hidden="true"></i> 新規</span>`;
  if (fl.kind === 'qty') return `<span class="item-flag-badge is-qty"><i class="ti ti-arrows-exchange" aria-hidden="true"></i> 数量変更${fl.detail ? ' ' + escHtml(fl.detail) : ''}</span>`;
  return '';
}
// 現場メモ（案件×搬入日ごとに1つ・全員共有）。積み込み時に気づいたことを記入。
let memos = {};  // "案件｜搬入日キー" -> {memo, by, at}
let memoModalProject = '', memoModalDateKey = '';
function memoKey(project, dateKey) { return (project||'') + '｜' + (dateKey||''); }
function buildMemoMap(arr) { const m = {}; (arr||[]).forEach(x => { m[memoKey(x.project, x.dateKey)] = { memo:x.memo||'', by:x.by||'', at:x.at||'' }; }); return m; }
// 現場メモの「保存/削除の意図」を再取得後も維持するガード。
//   空保存(=削除)やメモ編集の直後に自動更新(fetchFromSpreadsheet)が走ると、サーバーへ反映される前の
//   内容で memos を作り直してしまい、消したはずのメモが復活表示される。保存意図を覚えておき、
//   サーバーが追いつくまで再取得結果に上書き適用する（追いついたら自動で解除）。
let memoPending = {};  // memoKey -> { text:'<保存したい内容。空=削除>', ts }
function applyMemoPending() {
  const now = Date.now();
  Object.keys(memoPending).forEach(k => {
    const p = memoPending[k];
    if (now - p.ts > 120000) { delete memoPending[k]; return; }  // 2分で諦めてサーバーを信頼
    const serverHas = !!(memos[k] && memos[k].memo);
    if (p.text === '') {
      if (!serverHas) delete memoPending[k];  // サーバーも消えた＝解除
      else delete memos[k];                   // まだ残っている＝握りつぶす
    } else {
      if (memos[k] && memos[k].memo === p.text) delete memoPending[k];  // 一致＝解除
      else memos[k] = { memo:p.text, by:(memos[k]&&memos[k].by)||'', at:(memos[k]&&memos[k].at)||'' };
    }
  });
}
function memoBlockHtml(project, dateKey) {
  const mm = memos[memoKey(project, dateKey)];
  const hasMemo = !!(mm && mm.memo);
  const onclick = `openMemoModal('${String(project).replace(/'/g,"\\'")}','${String(dateKey).replace(/'/g,"\\'")}',event)`;
  const bodyHtml = hasMemo
    ? `<div class="proj-memo-text">${escHtml(mm.memo).replace(/\n/g,'<br>')}</div>`
    + ((mm.by || mm.at) ? `<div class="proj-memo-by">${mm.by ? '✍ '+escHtml(mm.by) : ''}${mm.at ? '　'+escHtml(mm.at) : ''}</div>` : '')
    : `<div class="proj-memo-empty">積み込み時に気づいたことをメモできます</div>`;
  return `<div class="proj-memo${hasMemo ? ' has-memo' : ''}">
    <div class="proj-memo-head"><span><i class="ti ti-note" aria-hidden="true"></i> 積込メモ</span>
      <button class="act" style="font-size:11px" onclick="${onclick}"><i class="ti ti-pencil"></i> ${hasMemo ? '編集' : '追加'}</button>
    </div>${bodyHtml}
  </div>`;
}
// 履歴タブ用：この案件の現場メモを探して閲覧専用で表示（編集不可）。
//   履歴行には搬入日キーが無いため、案件名が一致するメモのうち機材の日付に最も近いものを採用。
//   別日の同名案件のメモを誤って出さないよう、±3日より離れていれば表示しない。
function historyMemoHtml(project, items) {
  const prefix = (project || '') + '｜';
  const cands = Object.keys(memos)
    .filter(k => k.indexOf(prefix) === 0 && memos[k] && memos[k].memo)
    .map(k => {
      const dk = k.slice(prefix.length);
      const y = parseInt(dk.slice(0,4),10), mo = parseInt(dk.slice(4,6),10), da = parseInt(dk.slice(6,8),10);
      const d = (y && mo && da) ? new Date(y, mo-1, da) : null;
      return { dk, d, mm: memos[k] };
    });
  if (!cands.length) return '';
  const itemDs = (items || []).map(h => new Date(h.date)).filter(d => !isNaN(d.getTime()));
  let best = cands[0];
  if (itemDs.length) {
    let bestDiff = Infinity;
    cands.forEach(c => {
      if (!c.d) return;
      const diff = Math.min.apply(null, itemDs.map(id => Math.abs(id.getTime() - c.d.getTime())));
      if (diff < bestDiff) { bestDiff = diff; best = c; }
    });
    if (bestDiff > 3 * 86400000) return '';  // 近い搬入日のメモが無い＝別日の同名案件のメモなので出さない
  }
  const mm = best.mm;
  return `<div class="proj-memo has-memo" style="margin:6px 8px 2px">
    <div class="proj-memo-head"><span><i class="ti ti-note" aria-hidden="true"></i> 現場メモ</span></div>
    <div class="proj-memo-text">${escHtml(mm.memo).replace(/\n/g,'<br>')}</div>
    ${(mm.by || mm.at) ? `<div class="proj-memo-by">${mm.by ? '✍ '+escHtml(mm.by) : ''}${mm.at ? '　'+escHtml(mm.at) : ''}</div>` : ''}
  </div>`;
}
// 積込チェックの「自分の名前」（端末ごとにlocalStorageで保持）
function myNameLabel() { try { return (localStorage.getItem('kizai_my_name')||'').trim() || '(未設定)'; } catch(_) { return '(未設定)'; } }
function getMyName(forcePrompt) {
  let n = ''; try { n = (localStorage.getItem('kizai_my_name')||'').trim(); } catch(_) {}
  if (!n || forcePrompt) {
    const v = prompt('積込チェックに記録する「あなたの名前」を入力してください（この端末に保存されます）', n || '');
    if (v === null) return n;                 // キャンセル＝変更しない
    n = v.trim();
    try { localStorage.setItem('kizai_my_name', n); } catch(_) {}
  }
  return n;
}
function changeMyName() { getMyName(true); try { render(); } catch(_) {} }
// 現場メモの編集モーダルを開く（グループ見出しのクリック=展開と干渉しないよう stopPropagation）
function openMemoModal(project, dateKey, ev) {
  if (ev) ev.stopPropagation();
  memoModalProject = project; memoModalDateKey = dateKey;
  const mm = memos[memoKey(project, dateKey)];
  const titleEl = document.getElementById('memo-title'); if (titleEl) titleEl.textContent = project || '';
  const ta = document.getElementById('memo-text'); if (ta) ta.value = mm ? mm.memo : '';
  openModal('modal-memo');
  setTimeout(function(){ const t=document.getElementById('memo-text'); if(t) t.focus(); }, 50);
}
// 現場メモを保存（サーバーへ・全員共有）。空で保存＝削除。
function saveMemo() {
  const text = (document.getElementById('memo-text').value || '').trim();
  const project = memoModalProject, dateKey = memoModalDateKey;
  // 記入者名は任意。未設定でもプロンプトは出さず空のまま保存（getMyNameは未設定時にprompt()を呼ぶため使わない）。
  let by = ''; try { by = (localStorage.getItem('kizai_my_name')||'').trim(); } catch(_) {}
  const btn = document.getElementById('memo-save-btn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="ti ti-loader"></i> 保存中...'; }
  const k = memoKey(project, dateKey);
  // 保存意図を記録（送信中に自動更新が走っても、消した/変えた内容が復活しないようにする）
  memoPending[k] = { text: text, ts: Date.now() };
  gasJsonp({ action:'memo_set', project: project, dateKey: dateKey, memo: text, by: by }, function(res){
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-check"></i> 保存'; }
    if (res && res.status === 'ok') {
      if (text) memos[k] = { memo: text, by: res.by || by, at: res.at || '' }; else delete memos[k];
      memoPending[k] = { text: text, ts: Date.now() };  // ガードのタイマーを更新（後続の再取得に備える）
      closeModal('modal-memo');
      try { render(); } catch(_) {}
    } else {
      delete memoPending[k];  // 失敗＝意図を取り消してサーバーの状態を尊重
      alert('メモの保存に失敗しました：' + ((res && res.message) || '通信エラー。もう一度お試しください'));
    }
  }, 0, 20000);
}
let loanHistory = [];        // 拠点間 貸し借りの履歴（専用タブ用）
let _loanHistLoaded = false; // 一度でも取得できたか
let _loanHistFetching = false;
let pdDateKey = '';
let pdProject = '';

function calcSt(item) {
  if (['修理中','レンタル中','長期不在'].includes(item.status) && item.special > 0) return item.status;
  const a = item.total - item.out - item.special;
  if (item.out === 0 && item.special === 0) return 'IN';
  if (a <= 0) return 'OUT';
  return 'PARTIAL';
}
function avail(item) { return Math.max(0, item.total - item.out - item.special - (item.lentOut||0)); }
function badge(st) {
  const c = SC[st] || SC['IN'];
  return `<span class="badge ${c.cls}"><i class="ti ${c.icon}"></i>${st}</span>`;
}
// 拠点間 貸し借りバッジ（貸出中/借用中）
function loanBadge(item) {
  let h = '';
  if (item && item.lentOut > 0) h += `<span class="badge s-info" title="${escHtml(item.lentTo||'')}へ貸出中"><i class="ti ti-transfer"></i>貸出 ${item.lentOut}</span>`;
  if (item && item.borrowed > 0) h += `<span class="badge s-info" title="${escHtml(item.borrowedFrom||'')}から借用中"><i class="ti ti-download"></i>借用 ${item.borrowed}</span>`;
  return h;
}

function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ============================================================
// 数量ステッパー（サイト共通）：− / 入力 / ＋ を1つの部品に統一
//   既存の <input type="number"> を stepperInput() で包むだけ。
//   ＋/− は input の min/max を尊重し、変更後に input イベントを発火して
//   既存の oninput 検証・状態更新をそのまま活かす。
// ============================================================
function _stepBound(input, which) {
  const v = input && input.getAttribute(which);
  if (v === null || v === '' || v === undefined) return which === 'min' ? 0 : Infinity;
  const n = parseInt(v); return isNaN(n) ? (which === 'min' ? 0 : Infinity) : n;
}
function qtyStep(btn, delta) {
  const wrap = btn.closest('.stepper'); if (!wrap) return;
  const input = wrap.querySelector('input'); if (!input || input.disabled) return;
  const min = _stepBound(input, 'min'), max = _stepBound(input, 'max');
  let v = (parseInt(input.value) || 0) + delta;
  if (v < min) v = min; if (v > max) v = max;
  input.value = v;
  input.dispatchEvent(new Event('input', { bubbles: true })); // 既存の検証/状態更新を発火
  syncStepper(input);
}
// ＋/− の有効・無効を現在値と min/max から同期
function syncStepper(input) {
  const wrap = input && input.closest ? input.closest('.stepper') : null; if (!wrap) return;
  const min = _stepBound(input, 'min'), max = _stepBound(input, 'max');
  const v = parseInt(input.value) || 0;
  const btns = wrap.querySelectorAll('.step-btn');
  if (btns[0]) btns[0].disabled = (v <= min);
  if (btns[1]) btns[1].disabled = (v >= max);
}
// 完成した <input class="step-input" ...> HTMLをステッパーで包んで返す（動的生成用）
function stepperHtml(inputHtml, sm) {
  return `<span class="stepper${sm ? ' sm' : ''}">`
    + `<button type="button" class="step-btn" onclick="qtyStep(this,-1)" aria-label="減らす">−</button>`
    + inputHtml
    + `<button type="button" class="step-btn" onclick="qtyStep(this,1)" aria-label="増やす">+</button>`
    + `</span>`;
}

// 車種→カレンダー色クラス（複数車両対応）
const VEHICLE_COLORS = {
  caravan: { bg: '#dbeafe', fg: '#1e40af' },
  truck:   { bg: '#fef3c7', fg: '#92400e' },
  rental:  { bg: '#dcfce7', fg: '#166534' },
  other:   { bg: '#e5e7eb', fg: '#4b5563' },
};
function vehicleKinds(v) {
  const s = String(v || '');
  const kinds = [];
  if (/キャラバン|caravan/i.test(s)) kinds.push('caravan');
  if (/トラック|truck/i.test(s)) kinds.push('truck');
  if (/レンタカー|レンタル|rental/i.test(s)) kinds.push('rental');
  return kinds.length ? kinds : ['other'];
}
function vehicleClass(v) {
  const k = vehicleKinds(v)[0];
  return 'veh-' + k;
}
// カレンダーチップHTML生成（複数=2色以上のグラデーション、1つ=単色）
function vehicleChipStyle(v) {
  const kinds = vehicleKinds(v);
  if (kinds.length === 1) return '';
  const n = kinds.length;
  const stops = kinds.map((k, i) => {
    const from = Math.round(i * 100 / n);
    const to   = Math.round((i + 1) * 100 / n);
    return `${VEHICLE_COLORS[k].bg} ${from}% ${to}%`;
  }).join(', ');
  return `background:linear-gradient(90deg, ${stops});color:${VEHICLE_COLORS[kinds[0]].fg};`;
}

// 貸出機能は一旦停止：バッジは表示しない
function loanBadge(projectName) {
  return '';
}

// 日本の祝日を算出（ハッピーマンデー・春分/秋分・振替休日・国民の休日に対応）。年ごとにキャッシュ。
const _jpHolCache = {};
function jpHolidaySet(year) {
  if (_jpHolCache[year]) return _jpHolCache[year];
  const H = new Set();
  const key = (m,d) => m + '-' + d;
  const add = (m,d) => H.add(key(m,d));
  add(1,1); add(2,11); add(2,23); add(4,29); add(5,3); add(5,4); add(5,5);
  add(8,11); add(11,3); add(11,23);
  const nthMon = (month, n) => {
    const first = new Date(year, month-1, 1).getDay(); // 0=日
    const firstMon = 1 + ((8 - first) % 7);            // その月の第1月曜の日
    return firstMon + (n-1)*7;
  };
  add(1, nthMon(1,2));   // 成人の日
  add(7, nthMon(7,3));   // 海の日
  add(9, nthMon(9,3));   // 敬老の日
  add(10, nthMon(10,2)); // スポーツの日
  const shunbun = Math.floor(20.8431 + 0.242194*(year-1980) - Math.floor((year-1980)/4)); // 春分の日
  const shubun  = Math.floor(23.2488 + 0.242194*(year-1980) - Math.floor((year-1980)/4)); // 秋分の日
  add(3, shunbun); add(9, shubun);
  const keiro = nthMon(9,3);
  if (shubun - keiro === 2) add(9, keiro+1); // 国民の休日（敬老の日と秋分の日に挟まれた日）
  // 振替休日：日曜が祝日ならその後の非祝日を振替休日に
  Array.from(H).forEach(k => {
    const [m,d] = k.split('-').map(Number);
    if (new Date(year, m-1, d).getDay() === 0) {
      let nx = new Date(year, m-1, d+1);
      while (H.has(key(nx.getMonth()+1, nx.getDate()))) nx.setDate(nx.getDate()+1);
      H.add(key(nx.getMonth()+1, nx.getDate()));
    }
  });
  _jpHolCache[year] = H;
  return H;
}
function isJpHoliday(year, month1, day) { // month1 は 1始まり
  return jpHolidaySet(year).has(month1 + '-' + day);
}

function render() {
  renderStats();
  renderCats();
  if (currentTab === 'all')       renderTopPage();
  if (currentTab === 'inventory') renderInventory();
  if (currentTab === 'out')       renderOut();
  if (currentTab === 'special')   renderSpecial();
  if (currentTab === 'reserve')   renderReservations();
  if (currentTab === 'loan')      renderLoanTab();
  // 履歴は汎用renderでは描き直さない（自動更新(1分/5分)でスクロールや「さらに古い履歴」がリセットされるのを防ぐ）。
  //   履歴の描画は fetchHistory（タブを開く/さらに読み込む/手動更新）だけが行う。
  if (currentTab === 'dashboard') renderDashboard();
  // チャットは汎用renderでは描き直さない（自動更新で会話ログが消えるのを防ぐ）。renderChatはタブを開いた時だけ。
}

// ========== AIチャットボット（機材Q&A / GAS action=chat 経由でGemini） ==========
let chatMsgs = [];      // {role:'user'|'assistant', text:string} の会話ログ（端末内のみ）
let chatBusy = false;   // 送信中の二重送信ロック
function _chatEsc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
// AI回答の軽量マークダウン整形：**太字**→<strong>、行頭の * / - →中黒、改行→<br>（エスケープ後に適用で安全）
function _chatFmt(s){ let h=_chatEsc(s); h=h.replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>'); h=h.replace(/^\s*[*\-]\s+/gm,'・'); h=h.replace(/\n/g,'<br>'); return h; }
function renderChat() {
  const log = document.getElementById('chat-log');
  if (!log) return;
  if (!chatMsgs.length) {
    log.innerHTML = '<div class="chat-hint">' +
      '<i class="ti ti-message-chatbot"></i><div><b>機材について聞いてください</b>' +
      '<div class="chat-hint-sub">在庫データをもとにAIが答えます。例：</div>' +
      '<div class="chat-examples">' +
      '<button class="chat-eg" onclick="chatAskExample(this)">SM58は今いくつ残ってる？</button>' +
      '<button class="chat-eg" onclick="chatAskExample(this)">ワイヤレスマイクの総数は？</button>' +
      '<button class="chat-eg" onclick="chatAskExample(this)">○○を前回使ったのはいつ？</button>' +
      '</div></div></div>';
    return;
  }
  let html = '';
  chatMsgs.forEach(m => {
    const cls = m.role === 'user' ? 'chat-msg chat-user' : 'chat-msg chat-ai';
    const body = m.pending
      ? ('<span class="chat-typing"><span></span><span></span><span></span></span>' + (m.slow ? '<span class="chat-slow-hint">回答に時間がかかっています…</span>' : ''))
      : (m.role === 'user' ? _chatEsc(m.text).replace(/\n/g, '<br>') : _chatFmt(m.text));
    html += '<div class="' + cls + '"><div class="chat-bubble' + (m.error ? ' chat-err' : '') + '">' + body + '</div></div>';
  });
  log.innerHTML = html;
  log.scrollTop = log.scrollHeight;
}
function chatAskExample(btn) {
  const ci = document.getElementById('chat-input');
  if (ci) { ci.value = btn.textContent; ci.focus(); }
}
function chatKeydown(ev) {
  // Enterで送信、Shift+Enterで改行（スマホIME変換確定中のEnterは無視）
  if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); sendChatMessage(); }
}
function sendChatMessage() {
  if (chatBusy) return;
  const ci = document.getElementById('chat-input');
  const q = ci ? ci.value.trim() : '';
  if (!q) return;
  if (ci) ci.value = '';
  chatMsgs.push({ role:'user', text:q });
  const pending = { role:'assistant', text:'', pending:true };
  chatMsgs.push(pending);
  chatBusy = true;
  const sendBtn = document.getElementById('chat-send');
  if (sendBtn) sendBtn.disabled = true;
  renderChat();
  // 15秒経過しても応答が来ていなければ「回答に時間がかかっています…」を表示
  const slowTimer = setTimeout(function(){ if (pending.pending) { pending.slow = true; renderChat(); } }, 15000);
  // 直近4ターン（user/assistant各4件まで=8メッセージ）を履歴として送る。pendingは除外。
  const hist = chatMsgs.filter(m => !m.pending && m.text).slice(-9, -1).map(m => ({ role:m.role, text:m.text }));
  gasJsonp({ action:'chat', q:q, history:JSON.stringify(hist) }, function(res){
    clearTimeout(slowTimer);
    pending.pending = false;
    if (res && res.status === 'ok' && res.answer) {
      pending.text = res.answer;
    } else {
      pending.text = (res && res.message) ? ('うまく答えられませんでした：' + res.message) : 'うまく答えられませんでした。通信状況を確認してもう一度お試しください。';
      pending.error = true;
    }
    chatBusy = false;
    if (sendBtn) sendBtn.disabled = false;
    renderChat();
  }, 0, 60000); // 重い質問(履歴スキャン+長文)はGemini応答が20数秒かかるため、余裕を持って60秒まで待つ
}

function renderStats() {
  const t=inv.length, inC=inv.filter(i=>calcSt(i)==='IN').length,
    outC=inv.filter(i=>['OUT','PARTIAL'].includes(calcSt(i))).length,
    repC=inv.filter(i=>calcSt(i)==='修理中').length,
    renC=inv.filter(i=>calcSt(i)==='レンタル中').length,
    absC=inv.filter(i=>calcSt(i)==='長期不在').length;
  const cards = [
    { label:'総品目数',      val:t,         icon:'ti-package',        accent:'primary' },
    { label:'在庫中（IN）',  val:inC,       icon:'ti-circle-check',   accent:'success' },
    { label:'持ち出し中',    val:outC,      icon:'ti-arrow-up-right', accent:'danger' },
    { label:'修理・レンタル', val:repC+renC, icon:'ti-tool',           accent:'purple' },
    { label:'長期不在',      val:absC,      icon:'ti-clock-off',      accent:'gray' },
  ];
  document.getElementById('stats').innerHTML = cards.map(c => `
    <div class="stat stat-${c.accent}">
      <div class="stat-icon"><i class="ti ${c.icon}"></i></div>
      <div class="stat-body">
        <div class="stat-label">${c.label}</div>
        <div class="stat-val">${c.val}</div>
      </div>
    </div>`).join('');
}

let currentCat = '';

function renderCats() {
  const sidebar = document.getElementById('cat-sidebar');
  if (!sidebar) return;
  const cats = [...new Set(inv.map(i => i.cat))];
  const counts = {};
  cats.forEach(c => counts[c] = inv.filter(i => i.cat === c).length);
  // モバイル用ドロップダウン + デスクトップ用サイドバー（CSSで切替）
  const selectHTML =
    `<select class="cat-select" onchange="selectCat(this.value)">` +
    `<option value=""${currentCat===''?' selected':''}>すべてのカテゴリ (${inv.length})</option>` +
    cats.map(c => `<option value="${escHtml(c)}"${currentCat===c?' selected':''}>${escHtml(c)} (${counts[c]})</option>`).join('') +
    `</select>`;
  const listHTML =
    `<div class="cat-sidebar-list">` +
    `<div class="cat-sidebar-item${currentCat===''?' on':''}" onclick="selectCat('')">すべて <span class="cat-sidebar-count">${inv.length}</span></div>` +
    cats.map(c => `<div class="cat-sidebar-item${currentCat===c?' on':''}" onclick="selectCat('${escHtml(c)}')">${escHtml(c)} <span class="cat-sidebar-count">${counts[c]}</span></div>`).join('') +
    `</div>`;
  sidebar.innerHTML = selectHTML + listHTML;
}

function selectCat(cat) {
  currentCat = cat;
  render();
}

const CAT_ICONS = {
  'SP':'ti-speakerphone','SPスタンド':'ti-line-height','SP付属品':'ti-puzzle',
  'POWRACK':'ti-server','POWAMP':'ti-bolt','Mixer':'ti-adjustments-horizontal',
  'STAGERACK':'ti-box','switchHUB':'ti-network','Player':'ti-player-play',
  'DISTRIB':'ti-share','プレスBOX':'ti-broadcast','WL':'ti-wifi',
  'Microphone':'ti-microphone','ウインドスクリーン':'ti-wind','DI':'ti-plug',
  'MICスタンド':'ti-line-dashed','卓上スタンド':'ti-table','カフBOX':'ti-toggle-left',
  'マルチケーブル':'ti-cable','Clear-Com':'ti-headset','インカム':'ti-headset',
  'トランシーバー':'ti-radio','タブレット':'ti-device-tablet','機器':'ti-device-desktop',
  'SPケーブル':'ti-cable','MICケーブル':'ti-cable','変換ケーブル':'ti-transfer',
  '電源ケーブル':'ti-plug','Cat5eケーブル':'ti-network',
  '養生':'ti-barrier-block','ラッシングベルト':'ti-link','マット':'ti-square',
  '台車':'ti-forklift','脚立':'ti-stairs','単管':'ti-line','その他資材':'ti-package',
};

// ===== 一括ステータス変更（選択モード）=====
// カテゴリをまたいで複数選択→まとめて 修理中/レンタル中/長期不在 に。行番号ベースで確実保存。
let selectMode = false;
const selectedRows = new Set();
const selectedQty = {};   // row -> 一括変更に回す数量（既定=残数）。選択中のカードで直接調整できる。

function toggleSelectMode() {
  selectMode = !selectMode;
  if (!selectMode) { selectedRows.clear(); for (const k in selectedQty) delete selectedQty[k]; }
  renderInventory();
  updateBulkBar();
}
function toggleSelectItem(row) {
  if (!row) return;
  if (selectedRows.has(row)) { selectedRows.delete(row); delete selectedQty[row]; }
  else {
    selectedRows.add(row);
    const it = inv.find(i => i.row === row);
    selectedQty[row] = it ? avail(it) : 1;   // 選択時は残数を初期値に
  }
  renderInventory();
  updateBulkBar();
}
// 選択カードの数量入力（＋/−・直接入力の両方から呼ばれる）
function updateSelQty(input) {
  syncStepper(input);
  const row = parseInt(input.dataset.row);
  const max = parseInt(input.dataset.max) || 0;
  let q = parseInt(input.value);
  if (isNaN(q)) return;                 // 入力途中（空欄）は保存しない
  if (q > max) { q = max; input.value = max; }
  if (q < 0)   { q = 0;   input.value = 0; }
  selectedQty[row] = q;
}
function clearSelection() {
  selectMode = false; selectedRows.clear();
  for (const k in selectedQty) delete selectedQty[k];
  renderInventory(); updateBulkBar();
}
function updateBulkBar() {
  const bar = document.getElementById('bulk-bar');
  if (!bar) return;
  if (selectMode && selectedRows.size > 0) {
    bar.style.display = 'flex';
    const cnt = document.getElementById('bulk-count');
    if (cnt) cnt.textContent = selectedRows.size + '件選択中';
  } else {
    bar.style.display = 'none';
  }
  // 選択ボタンの見た目
  const btn = document.getElementById('select-btn');
  if (btn) {
    btn.classList.toggle('on', selectMode);
    btn.innerHTML = selectMode
      ? '<i class="ti ti-x" aria-hidden="true"></i> 選択終了'
      : '<i class="ti ti-checkbox" aria-hidden="true"></i> 選択';
  }
}
// 「適用」→ 選択カードで指定した数量のまま、その場で一括反映（モーダルを挟まない）
function applyBulkSpecial() {
  const status = document.getElementById('bulk-status').value;
  const payload = [];
  const localApply = [];
  const skipped = [];
  selectedRows.forEach(row => {
    const item = inv.find(i => i.row === row);
    if (!item) return;
    const av = avail(item);
    if (av <= 0) { skipped.push(item.model); return; }   // 在庫0は対象外
    let q = (selectedQty[row] != null) ? selectedQty[row] : av;
    if (q > av) q = av;
    if (q < 1) return;                                     // 0は変更しない
    payload.push({ row: row, qty: q });
    localApply.push({ item: item, qty: q });
  });
  if (!payload.length) { alert('数量を1以上にした機材が選択されていません。'); return; }
  _sendBulkSpecial(status, payload, localApply);
}
// ローカル反映＋サーバー一括送信（applyBulkSpecial / モーダル確定の共通処理）
function _sendBulkSpecial(status, payload, localApply) {
  const now = new Date().toLocaleString('ja-JP');
  localApply.forEach(t => {
    t.item.special += t.qty; t.item.status = status;
    history.push({ date: now, project:'', staff:'', model: `${t.item.maker} ${t.item.model}`, qty: t.qty, action: status, note:'' });
  });
  clearSelection();
  render();
  if (GAS_API_URL && GAS_API_URL !== 'ここにGASのURLを貼り付け') {
    const cbB = 'cb_' + Date.now();
    const params = new URLSearchParams({ action: 'special_bulk', status: status, items: JSON.stringify(payload), callback: cbB });
    window[cbB] = function(json) {
      delete window[cbB];
      const el = document.getElementById('jsonp_' + cbB); if (el) el.remove();
      if (!json || json.status !== 'ok') alert('一括変更の保存に失敗しました。再度お試しください。');
      fetchFromSpreadsheet();
    };
    const script = document.createElement('script');
    script.id = 'jsonp_' + cbB;
    script.src = GAS_API_URL + '?' + params.toString();
    script.onerror = function(){ delete window[cbB]; script.remove(); alert('通信エラー：一括変更を保存できませんでした。'); };
    document.body.appendChild(script);
  }
}

// モーダルで入力した数量で一括適用（行番号ベース＋ロック）
function confirmBulkSpecial() {
  const status = window._bulkStatus || document.getElementById('bulk-status').value;
  const inputs = [...document.querySelectorAll('#bulk-qty-list .bulk-qty-input')];
  const payload = [];
  const localApply = [];
  inputs.forEach(inp => {
    const row = parseInt(inp.dataset.row);
    const max = parseInt(inp.dataset.max) || 0;
    let q = parseInt(inp.value) || 0;
    if (q < 1) return;            // 0/空欄はスキップ
    if (q > max) q = max;
    const item = inv.find(i => i.row === row);
    if (!item) return;
    payload.push({ row: row, qty: q });
    localApply.push({ item: item, qty: q });
  });
  if (!payload.length) { alert('数量を1以上で入力してください。'); return; }
  closeModal('modal-bulk-qty');

  // 楽観的にローカル反映
  const now = new Date().toLocaleString('ja-JP');
  localApply.forEach(t => {
    t.item.special += t.qty; t.item.status = status;
    history.push({ date: now, project:'', staff:'', model: `${t.item.maker} ${t.item.model}`, qty: t.qty, action: status, note:'' });
  });
  clearSelection();
  render();

  // サーバーへ一括送信
  if (GAS_API_URL && GAS_API_URL !== 'ここにGASのURLを貼り付け') {
    const cbB = 'cb_' + Date.now();
    const params = new URLSearchParams({
      action: 'special_bulk',
      status: status,
      items: JSON.stringify(payload),
      callback: cbB,
    });
    window[cbB] = function(json) {
      delete window[cbB];
      const el = document.getElementById('jsonp_' + cbB); if (el) el.remove();
      if (!json || json.status !== 'ok') alert('一括変更の保存に失敗しました。再度お試しください。');
      fetchFromSpreadsheet();
    };
    const script = document.createElement('script');
    script.id = 'jsonp_' + cbB;
    script.src = GAS_API_URL + '?' + params.toString();
    script.onerror = function(){ delete window[cbB]; script.remove(); alert('通信エラー：一括変更を保存できませんでした。'); };
    document.body.appendChild(script);
  }
}

function renderInventory() {
  const srch = document.getElementById('srch').value.toLowerCase();
  const stF  = document.getElementById('stF').value;

  const filtered = inv.filter(item => {
    const st = calcSt(item);
    const m = !srch || [item.cat,item.maker,item.model,item.note].some(v=>String(v).toLowerCase().includes(srch));
    return m && (!currentCat || item.cat===currentCat) && (!stF || st===stF);
  });

  const main = document.getElementById('card-main');
  if (!filtered.length) { main.innerHTML=`<div class="empty">該当なし</div>`; return; }

  const groups = {};
  filtered.forEach(item => {
    if (!groups[item.cat]) groups[item.cat] = [];
    groups[item.cat].push(item);
  });

  main.innerHTML = Object.entries(groups).map(([cat, items]) => {
    const icon = CAT_ICONS[cat] || 'ti-package';
    const cards = items.map(item => {
      const idx = inv.indexOf(item), st = calcSt(item), av = avail(item);
      const cntCls = st==='OUT'||av===0?'c-red':st==='PARTIAL'?'c-amber':'c-green';
      if (selectMode) {
        const on = selectedRows.has(item.row);
        // 選択中は数量ステッパーを表示（この機材を何台 変更するか）。既定=残数。
        //   ステッパー操作で選択がトグルされないよう onclick は stopPropagation。
        const q = (selectedQty[item.row] != null) ? Math.min(selectedQty[item.row], av) : av;
        const rightUi = on
          ? `<div class="item-card-right sel-qty" onclick="event.stopPropagation()" style="align-items:flex-end;gap:2px">
               ${stepperHtml(`<input type="number" class="step-input bulk-qty-input" data-row="${item.row}" data-max="${av}" value="${q}" min="1" max="${av}" inputmode="numeric" oninput="updateSelQty(this)">`, true)}
               <div class="item-card-total">/ ${av}</div>
             </div>`
          : `<div class="item-card-right">
               <div class="item-card-count ${cntCls}">${av}</div>
               <div class="item-card-total">/ ${item.total}</div>
             </div>`;
        return `
        <div class="item-card sel-card${on?' sel-on':''}" onclick="toggleSelectItem(${item.row||0})">
          <div class="sel-check">${on?'<i class="ti ti-check" aria-hidden="true"></i>':''}</div>
          <div class="item-card-info">
            <div class="item-card-name">${escHtml(item.model)}</div>
            <div class="item-card-maker">${escHtml(item.maker)}</div>
            ${badge(st)}
          </div>
          ${rightUi}
        </div>`;
      }
      const cls = st==='OUT'?'card-out':st==='PARTIAL'?'card-partial':'';
      return `
        <div class="item-card ${cls}" onclick="openItemDetail(${idx})">
          <div class="item-card-icon"><i class="ti ${icon}" aria-hidden="true"></i></div>
          <div class="item-card-info">
            <div class="item-card-name">${escHtml(item.model)}</div>
            <div class="item-card-maker">${escHtml(item.maker)}</div>
            ${badge(st)}${loanBadge(item)}
          </div>
          <div class="item-card-right">
            <div class="item-card-count ${cntCls}">${av}</div>
            <div class="item-card-total">/ ${item.total}</div>
          </div>
        </div>`;
    }).join('');
    return `<div class="card-section-label">${cat}</div><div class="card-grid">${cards}</div>`;
  }).join('');
}

function openItemDetail(idx) {
  const item = inv[idx];
  const st = calcSt(item);
  const av = avail(item);
  const canOut = av>0 && !['修理中','レンタル中','長期不在'].includes(st);
  document.getElementById('detail-name').textContent = item.model;
  document.getElementById('detail-maker').textContent = item.maker + ' / ' + item.cat;
  document.getElementById('detail-badge').innerHTML = badge(st) + loanBadge(item);
  document.getElementById('detail-counts').innerHTML =
    `残数: <strong>${av}</strong> / 総数: ${item.total}` + (item.out>0?` / 持ち出し中: ${item.out}`:'')
    + (item.lentOut>0?` / <span style="color:var(--info-text,#2563eb)">貸出中: ${item.lentOut}（${escHtml(item.lentTo||'')}）</span>`:'')
    + (item.borrowed>0?` / <span style="color:var(--info-text,#2563eb)">借用中: ${item.borrowed}（${escHtml(item.borrowedFrom||'')}）</span>`:'');
  document.getElementById('detail-note').textContent = item.note || '—';
  const acts = document.getElementById('detail-actions');
  acts.innerHTML =
    (canOut?`<button class="btn btn-primary" onclick="closeModal('modal-detail');openCheckout(${idx})"><i class="ti ti-arrow-up-right"></i> 持ち出し</button>`:'') +
    (item.out>0?`<button class="btn" onclick="closeModal('modal-detail');openReturn(${idx})"><i class="ti ti-arrow-down-left"></i> 返却</button>`:'') +
    (av>0?`<button class="btn" onclick="closeModal('modal-detail');openSpecial(${idx})"><i class="ti ti-tool"></i> 特殊</button>`:'') +
    `<button class="btn" onclick="closeModal('modal-detail');openNoteModal(${idx})"><i class="ti ti-pencil"></i> 備考</button>` +
    `<button class="btn" onclick="closeModal('modal-detail');openEditItem(${idx})"><i class="ti ti-edit"></i> 編集</button>` +
    `<button class="btn act d" onclick="closeModal('modal-detail');deleteItem(${idx})"><i class="ti ti-trash"></i></button>`;
  openModal('modal-detail');
}

function renderOut() {
  const container = document.getElementById('out-container');
  if (!outItems.length) {
    container.innerHTML = `<div class="empty">持ち出し中の機材はありません</div>`;
    return;
  }
  const groups = {};
  outItems.forEach((o,i) => {
    const proj = o.project || '（案件名未入力）';
    const dk = dateKeyOf(o.dateOut);
    const key = proj + '｜' + dk;  // 同名現場でも搬入日で分ける
    if (!groups[key]) groups[key] = {items:[], project:proj, dateKey:dk, staff:o.staff, returnDate:o.returnDate, dateOut:o.dateOut};
    groups[key].items.push({...o, outIdx:i});
  });
  // 予約タブと同様に搬入日が早い順に並べる
  const sortedGroups = Object.values(groups).sort((a, b) => {
    const da = parseDate(a.dateOut); const db = parseDate(b.dateOut);
    return (da ? da.getTime() : Infinity) - (db ? db.getTime() : Infinity);
  });
  const _whoami = `<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;margin-bottom:8px;font-size:12px;color:var(--text2);background:var(--card);border:1px solid var(--border);border-radius:8px"><i class="ti ti-user-check"></i> 積込チェック担当: <b style="color:var(--text)">${escHtml(myNameLabel())}</b><button class="act" style="font-size:11px" onclick="changeMyName()"><i class="ti ti-edit"></i> 変更</button></div>`;
  container.innerHTML = _whoami + sortedGroups.map(g => {
    const project = g.project;
    const _d = parseDate(g.dateOut);
    const _md = _d ? `（${_d.getMonth()+1}/${_d.getDate()}）` : '';
    // 予約タブと同じ「搬入」バッジ（日付は整形して表示）
    const introBadge = `<span class="badge s-info" style="font-size:10px"><i class="ti ti-calendar"></i> 搬入 ${escHtml(fmtDateDisp(g.dateOut))}</span>`;
    const autoLabel = g.returnDate
      ? `<span class="badge s-info" style="font-size:10px"><i class="ti ti-clock"></i> 自動返却 ${escHtml(fmtDateDisp(g.returnDate))}</span>`
      : `<span class="badge s-absent" style="font-size:10px">手動返却</span>`;
    const ownItems    = g.items.filter(o => o.note !== '[レンタル]' && o.note !== '(在庫管理外)');
    const rentalItems = g.items.filter(o => o.note === '[レンタル]');
    const freeItems   = g.items.filter(o => o.note === '(在庫管理外)');
    const makeRow = o => {
      const nm = String(o.model||'');
      const mkLabel = (o.note === '[レンタル]' && o.maker) ? `<span style="font-size:10px;color:var(--info-text);margin-left:6px">（${escHtml(o.maker)}）</span>` : '';
      const _ck = loadCheckKey(project, g.dateKey, nm);
      const checked = loadChecks.has(_ck);
      const by = loadCheckBy[_ck] || '';
      const fl = checked ? null : itemFlagOf(project, g.dateKey, nm);
      return `
      <div class="proj-item-row load-check-row${checked ? ' is-checked' : ''}${fl ? ' item-changed item-changed-' + fl.kind : ''}">
        <input type="checkbox" class="load-check-box" ${checked ? 'checked' : ''}
          data-proj="${escHtml(project)}" data-dk="${escHtml(g.dateKey)}" data-item="${escHtml(nm)}"
          onchange="toggleLoadCheck(this)">
        <span class="proj-item-name">${escHtml(nm)}${mkLabel}${itemFlagBadgeHtml(fl)}</span>
        <span class="load-check-by" style="font-size:10px;color:var(--info-text);margin-left:auto;margin-right:8px;white-space:nowrap">${checked && by ? '✓ '+escHtml(by) : ''}</span>
        <span class="proj-item-qty">${(o.qty|0) > 0 ? '×'+(o.qty|0) : ''}</span>
        <button class="act" style="padding:3px 8px;font-size:11px" onclick="openReturnFromOut(${o.outIdx})">
          <i class="ti ti-arrow-down-left"></i> 返却
        </button>
      </div>`;
    };
    // カテゴリでまとめて縦に表示
    const groupByCat = list => {
      let html = '', last = null;
      list.forEach(o => { const c = o.category || 'その他'; if (c !== last) { html += `<div class="pd-cat-head">${escHtml(c)}</div>`; last = c; } html += makeRow(o); });
      return html;
    };
    const itemRows = groupByCat(ownItems) +
      (rentalItems.length ? `<div class="pd-cat-head pd-cat-rental">レンタル品</div>` + rentalItems.map(makeRow).join('') : '') +
      (freeItems.length ? `<div class="pd-cat-head pd-cat-free">備考（フリー機材）</div>` + freeItems.map(makeRow).join('') : '');
    const _gkey = project + '|' + g.dateKey;
    const _open = expandedGroups.has(_gkey);
    return `
      <div class="proj-group" data-gkey="${escHtml(_gkey)}">
        <div class="proj-group-head" onclick="toggleGroup(this)">
          <div class="proj-group-left">
            <i class="ti ti-chevron-down proj-chevron" style="transform:${_open ? '' : 'rotate(-90deg)'}"></i>
            <span class="proj-group-name">${project}${_md}${loanBadge(project)}</span>
            <span class="proj-group-meta">${g.staff||'担当未入力'}</span>
            ${introBadge}${autoLabel}
          </div>
          <div class="proj-group-right">
            <span class="proj-count">${g.items.length}品目</span>
            <button class="act" onclick="downloadPickupList('${project}','${g.dateKey}',event)" style="font-size:11px">
              <i class="ti ti-file-download"></i> DL
            </button>
            <button class="act btn-bulk-return" onclick="bulkReturn('${project}','${g.dateKey}',event)">
              <i class="ti ti-rotate"></i> 一括返却
            </button>
          </div>
        </div>
        <div class="proj-group-body" style="display:${_open ? 'block' : 'none'}">${itemRows}${memoBlockHtml(project, g.dateKey)}</div>
      </div>`;
  }).join('');
}

function renderSpecial() {
  const box = document.getElementById('special-container');
  const sp = inv.filter(i => ['修理中','レンタル中','長期不在'].includes(calcSt(i)));
  if (!sp.length) { box.innerHTML = `<div class="empty">修理・レンタル・長期不在の機材はありません</div>`; return; }
  // ステータスごとにグループ化（修理中→レンタル中→長期不在）＋カード表示（スマホでも横スクロール無し）
  const order = ['修理中','レンタル中','長期不在'];
  const stCls = st => st==='修理中' ? 'sp-repair' : (st==='レンタル中' ? 'sp-rental' : 'sp-absent');
  const groups = {}; sp.forEach(it => { const s = calcSt(it); (groups[s] = groups[s] || []).push(it); });
  let html = '';
  order.forEach(st => {
    const list = groups[st]; if (!list || !list.length) return;
    const totalQty = list.reduce((s,it)=>s+(parseInt(it.special)||0),0);
    html += `<div class="sp-group ${stCls(st)}">
      <div class="sp-group-bar">
        <span>${badge(st)}<span class="sp-group-count">${list.length}品目・計${totalQty}台</span></span>
        <button class="act act-primary" onclick="bulkResolveGroup('${st}')"><i class="ti ti-rotate"></i> まとめて復帰</button>
      </div>
      <div class="sp-cards">`
      + list.map(item => {
        const idx = inv.indexOf(item);
        const spq = parseInt(item.special) || 0;
        const mk = (item.maker && item.maker !== '—') ? ' ・ ' + escHtml(item.maker) : '';
        return `<div class="sp-card ${stCls(st)}">
          <div class="sp-card-info">
            <div class="sp-card-name">${escHtml(item.model)}</div>
            <div class="sp-card-sub">${escHtml(item.cat||'')}${mk}　<span class="sp-card-qty">${spq}台</span></div>
            ${item.note ? `<div class="sp-card-note"><i class="ti ti-note" aria-hidden="true"></i> ${escHtml(item.note)}</div>` : ''}
          </div>
          <div class="sp-card-act">
            ${spq > 1 ? `<span class="sp-ret-label">戻す数</span>${stepperHtml(`<input type="number" class="step-input sp-ret-qty" min="1" max="${spq}" value="${spq}" data-idx="${idx}" inputmode="numeric" oninput="syncStepper(this)">`, true)}` : ''}
            <button class="act" onclick="${spq > 1 ? 'resolveSpecialRow(this)' : `resolveSpecial(${idx})`}"><i class="ti ti-rotate"></i> 復帰</button>
          </div>
        </div>`;
      }).join('')
      + `</div></div>`;
  });
  box.innerHTML = html;
}

function renderHistory() {
  const container = document.getElementById('hist-container');
  try {
    buildHistProjectList();
    _renderHistoryInner(container);
  } catch(e) {
    container.innerHTML = `<div class="empty" style="color:#f99;padding:1rem;text-align:left;white-space:pre-wrap;font-family:monospace;font-size:11px">renderHistoryエラー: ${e.message}\n\nstack:\n${e.stack||''}</div>`;
  }
}

function _renderHistoryInner(container) {
  if (!history.length) {
    container.innerHTML = `<div class="empty">履歴がありません</div>`;
    return;
  }

  const q = (document.getElementById('hist-srch')?.value || '').toLowerCase();

  // 修理・レンタル・復帰は非表示
  const SPECIAL_ACTIONS = new Set(['修理中','レンタル中','長期不在','復帰']);

  // 年月でグループ化
  const monthGroups = {};
  [...history].reverse().forEach(h => {
    if (SPECIAL_ACTIONS.has(h.action)) return;
    if (h.kind === '拠点間') return; // 拠点間 貸し借りは専用タブの履歴に表示
    if (!h.project) return;
    if (_histProjectFilter && String(h.project).trim() !== _histProjectFilter) return; // 現場で絞り込み（完全一致）
    if (q) {
      const hit = [h.project, h.staff, h.model, h.note].some(v => String(v||'').toLowerCase().includes(q));
      if (!hit) return;
    }
    // 日付から年月を取得
    let ym = '日付不明';
    try {
      const d = new Date(h.date);
      if (!isNaN(d)) {
        ym = d.getFullYear() + '年' + (d.getMonth()+1) + '月';
      } else {
        // 日本語形式の日付を変換
        const m = String(h.date).match(/(\d+)年(\d+)月/);
        if (m) ym = m[1] + '年' + parseInt(m[2]) + '月';
      }
    } catch(e) {}

    if (!monthGroups[ym]) monthGroups[ym] = {};
    const project = h.project || '（案件名未入力）';
    if (!monthGroups[ym][project]) monthGroups[ym][project] = {items:[], staff:h.staff};
    monthGroups[ym][project].items.push(h);
  });

  // 機材名→カテゴリの逆引き（在庫マスター inv から）
  const lookupCategory = (modelName) => {
    const mn = String(modelName || '');
    if (!mn) return null;
    // 完全一致（maker+model または model 単独）
    for (const it of inv) {
      const im = String(it.model || '');
      const imk = String(it.maker || '');
      if (im === mn) return it.cat;
      if ((imk + ' ' + im) === mn) return it.cat;
    }
    // 最長部分一致
    let bestCat = null, bestLen = 0;
    for (const it of inv) {
      const im = String(it.model || '');
      if (!im) continue;
      if (mn.includes(im) && im.length > bestLen) {
        bestCat = it.cat; bestLen = im.length;
      }
    }
    return bestCat;
  };
  // 在庫マスターでのカテゴリ出現順
  const catOrder = [...new Set(inv.map(i => i.cat))];

  const monthsHtml = Object.entries(monthGroups).map(([ym, projects]) => {
    const projectRows = Object.entries(projects).map(([project, g]) => {
      const makeRow = h => {
        const cls = h.action==='OUT'?'s-out':
          h.action==='自動返却'||h.action==='一括返却'?'s-info':
          h.action==='持ち出し中'?'s-out':'s-in';
        const actionLabel = h.action==='持ち出し中' ? 'OUT' : h.action;
        const makerLabel = (h.kind === '[レンタル]' && h.maker) ? `<span style="font-size:10px;color:var(--info-text);margin-left:6px">（${escHtml(h.maker)}）</span>` : '';
        // 日付・返却予定は案件ヘッダーにまとめて出すので、各機材行からは省く（返却予定以外の備考は残す）
        const noteText = String(h.note||'').replace(/返却予定[:：].*/s, '').trim();
        return `
          <div class="proj-item-row">
            <span class="proj-item-name">${escHtml(String(h.model||''))}${makerLabel}</span>
            <span class="proj-item-qty">${(h.qty|0) > 0 ? '×'+(h.qty|0) : ''}</span>
            <span class="badge ${cls}" style="font-size:10px">${actionLabel}</span>
            ${noteText ? `<span style="font-size:11px;color:var(--text2)">${escHtml(noteText)}</span>` : ''}
          </div>`;
      };
      // 種別で先に振り分け（履歴シートのkind列を優先、無ければ在庫マスター逆引き）
      const byCat = {};
      const rentals = [];
      const frees = [];
      const others = [];
      g.items.forEach(h => {
        if (h.kind === '[レンタル]') { rentals.push(h); return; }
        if (h.kind === '(在庫管理外)') { frees.push(h); return; }
        // 履歴シートにカテゴリがあればそれを使う、無ければ逆引き
        const cat = h.category || lookupCategory(h.model);
        if (cat) {
          if (!byCat[cat]) byCat[cat] = [];
          byCat[cat].push(h);
        } else {
          others.push(h);
        }
      });
      let itemRows = '';
      // 在庫マスター出現順に並べ、その後に履歴のみに存在するカテゴリを追加
      const seenCats = new Set();
      catOrder.forEach(cat => {
        if (!byCat[cat] || !byCat[cat].length) return;
        itemRows += `<div class="pd-cat-head">${escHtml(cat)}</div>`;
        byCat[cat].forEach(h => itemRows += makeRow(h));
        seenCats.add(cat);
      });
      Object.keys(byCat).forEach(cat => {
        if (seenCats.has(cat)) return;
        itemRows += `<div class="pd-cat-head">${escHtml(cat)}</div>`;
        byCat[cat].forEach(h => itemRows += makeRow(h));
      });
      if (rentals.length) {
        itemRows += `<div class="pd-cat-head pd-cat-rental">レンタル品</div>`;
        rentals.forEach(h => itemRows += makeRow(h));
      }
      if (frees.length) {
        itemRows += `<div class="pd-cat-head pd-cat-free">備考（フリー機材）</div>`;
        frees.forEach(h => itemRows += makeRow(h));
      }
      if (others.length) {
        itemRows += `<div class="pd-cat-head">その他</div>`;
        others.forEach(h => itemRows += makeRow(h));
      }
      // 案件の日付（持ち出し日〜返却予定）を算出してヘッダーに表示（全機材共通なので1回だけ）
      let outD = null, retD = null, anyD = null;
      g.items.forEach(h => {
        const d = new Date(h.date);
        if (!isNaN(d)) {
          if (!anyD || d < anyD) anyD = d;
          if ((h.action==='OUT' || h.action==='持ち出し中') && (!outD || d < outD)) outD = d;
        }
        const mm = String(h.note||'').match(/返却予定[:：]\s*(.+)/);
        if (mm) { const rd = new Date(mm[1]); if (!isNaN(rd) && (!retD || rd > retD)) retD = rd; }
      });
      const startD = outD || anyD;
      const _wd = '日月火水木金土';
      const fmtD = d => d ? `${d.getMonth()+1}/${d.getDate()}(${_wd[d.getDay()]})` : '';
      let dateLabel = '';
      if (startD && retD && retD > startD) dateLabel = `${fmtD(startD)}〜${fmtD(retD)}`;
      else if (startD) dateLabel = fmtD(startD);
      const dateChip = dateLabel ? `<span class="proj-group-date">${dateLabel}</span>` : '';
      return `
        <div class="proj-group" style="margin:6px 0 0 0">
          <div class="proj-group-head" onclick="toggleGroup(this)" style="background:var(--bg)">
            <div class="proj-group-left">
              <i class="ti ti-chevron-down proj-chevron" style="transform:rotate(-90deg)"></i>
              <span class="proj-group-name" style="font-size:13px">${project}${loanBadge(project)}</span>
              ${dateChip}
              <span class="proj-group-meta">${g.staff||''}</span>
            </div>
            <div class="proj-group-right" style="display:flex;align-items:center;gap:8px">
              <button class="btn" style="padding:3px 8px;font-size:11px" onclick="event.stopPropagation();downloadHistoryPickupList('${project.replace(/'/g,"\\'")}')"><i class="ti ti-file-download"></i> リストDL</button>
              <button class="btn" style="padding:3px 8px;font-size:11px" onclick="event.stopPropagation();triggerReingest('${project.replace(/'/g,"\\'")}')" title="修正版の荷だし表を投げ直してこの案件を上書き更新"><i class="ti ti-refresh"></i> 投げ直し</button>
            </div>
          </div>
          <div class="proj-group-body" style="display:none">${historyMemoHtml(project, g.items)}${itemRows}</div>
        </div>`;
    }).join('');

    return `
      <div class="proj-group" style="margin-bottom:10px">
        <div class="proj-group-head" onclick="toggleGroup(this)">
          <div class="proj-group-left">
            <i class="ti ti-chevron-down proj-chevron" style="transform:rotate(-90deg)"></i>
            <span class="proj-group-name"><i class="ti ti-calendar" style="font-size:14px;margin-right:4px"></i>${ym}</span>
          </div>
          <div class="proj-group-right">
            <span class="proj-count">${Object.keys(projects).length}案件</span>
          </div>
        </div>
        <div class="proj-group-body" style="padding:6px 8px;display:none">${projectRows}</div>
      </div>`;
  }).join('');

  // 「さらに古い履歴を読み込む」ボタン（サーバーにまだ古い履歴が残っている時だけ・検索/現場絞り込み中は出さない）
  let moreHtml = '';
  if (_histHasMore && !q && !_histProjectFilter) {
    const remain = Math.max(0, _histTotal - _gasHist.length);
    moreHtml = `<div style="text-align:center;padding:14px 0 4px">
      <button id="hist-more-btn" class="btn" style="padding:8px 18px;font-size:13px" onclick="fetchHistory(true)">
        <i class="ti ti-chevron-down"></i> さらに古い履歴を読み込む${remain>0?`（残り約${remain}件）`:''}
      </button></div>`;
  }
  container.innerHTML = (monthsHtml || `<div class="empty">該当する履歴がありません</div>`) + moreHtml;
}

function downloadHistoryPickupList(project, dateKey) {
  // Dropboxの持ち出しリスト現物（受注書コピー＋転記済み）をダウンロード
  downloadPickupList(project, dateKey || '');
}

// 履歴からの「修正版の荷だし表 投げ直し」：この案件を上書き更新
let _reingestProject = '';
function triggerReingest(project) {
  _reingestProject = project || '';
  const inp = document.getElementById('reingest-file-input');
  if (inp) { inp.value = ''; inp.click(); }
}
function reingestUploadFile(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const project = _reingestProject;
  if (!project) { alert('対象の案件が不明です。もう一度お試しください。'); return; }
  if (!/\.(xlsx|xls)$/i.test(file.name)) { alert('xlsx / xls ファイルを選んでください'); return; }
  if (!confirm(`「${project}」を、選んだ荷だし表「${file.name}」の内容で上書き更新します。\n\n・この案件の現在の持ち出し/予約はいったん解除（在庫を戻し）\n・荷だし表の内容で登録し直し\n・持ち出しリストも作り直します\n※搬入日は変えずに使ってください（変えると別案件になります）。\n\nよろしいですか？`)) return;
  const reader = new FileReader();
  reader.onload = () => {
    const b64 = String(reader.result).split(',')[1] || '';
    const payload = { filename: file.name, contentB64: b64, origProject: project };
    const body = JSON.stringify({ action: 'reingest_edit', data: JSON.stringify(payload) });
    fetch(GAS_API_URL, {
      method: 'POST', mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: body
    }).catch(err => console.warn('[reingest_edit]送信警告:', err));
    alert('投げ直しました。30〜60秒ほどで反映され、LINE/Slackに結果が通知されます。画面は自動で更新されます。\n※在庫不足などで失敗した場合も通知で分かります。');
    setTimeout(() => { try { reloadData(); } catch(_){} }, 40000);
    setTimeout(() => { try { reloadData(); } catch(_){} }, 75000);
  };
  reader.onerror = () => alert('ファイルの読み込みに失敗しました');
  reader.readAsDataURL(file);
}

function switchTab(tab, el) {
  currentTab = tab;
  // 上部タブ＋スマホ下部ボトムナビの両方を data-tab で同期
  document.querySelectorAll('[data-tab]').forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
  // スマホ下部ナビの「もっと」は、その中のタブ（修理他/貸し借り/履歴/AI）が開いている時に点灯
  const _moreBtn = document.getElementById('bnav-more');
  if (_moreBtn) _moreBtn.classList.toggle('on', ['special','loan','history','chat'].includes(tab));
  // ① 在庫タブのときだけ統計/凡例を畳む（body.tab-inventory）＋ ④ 固定見出しの位置を更新
  document.body.classList.toggle('tab-inventory', tab === 'inventory');
  document.body.classList.toggle('tab-chat', tab === 'chat'); // AIチャットは統計/凡例を畳んで入力欄を画面内に
  if (tab === 'inventory') setTimeout(updateInvStickyTop, 0);
  ['all','inventory','out','special','reserve','loan','history','dashboard','chat'].forEach(t => {
    const v = document.getElementById('view-'+t);
    if (v) v.style.display = t===tab ? 'block' : 'none';
  });
  if (tab !== 'inventory' && selectMode) { selectMode = false; selectedRows.clear(); }
  render();
  updateBulkBar();
  if (tab === 'history') fetchHistory(); // 履歴はタブを開いた時だけ取得（初回表示を高速化）
  if (tab === 'loan') fetchLoanHistory(); // 拠点間の履歴もタブを開いた時に取得
  if (tab === 'dashboard') { renderDashboard(); fetchShiftFile(); }
  if (tab === 'all') { renderTopPage(); fetchStaffShiftFile(); if (!window._shiftWb) setTimeout(function(){ fetchShiftFile(); }, 500); }
  if (tab === 'chat') { chatMsgs = []; chatBusy = false; renderChat(); setTimeout(function(){ const ci=document.getElementById('chat-input'); if(ci){ try{ ci.focus({ preventScroll: true }); }catch(_e){ ci.focus(); } } }, 50); } // 開くたびにスタート画面へ（前の会話は残さない）。preventScrollで入力欄フォーカス時に画面がずれないように
  // ビュー切替時は最上部へスクロール（スマホで見やすく）
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

function toggleGroup(head) {
  const body = head.nextElementSibling;
  const chevron = head.querySelector('.proj-chevron');
  const isOpen = body.style.display !== 'none';
  body.style.display = isOpen ? 'none' : 'block';
  chevron.style.transform = isOpen ? 'rotate(-90deg)' : '';
  // 展開状態を記録（自動更新の再描画でも開いたままにする）
  const grp = head.closest('.proj-group');
  const k = grp && grp.dataset ? grp.dataset.gkey : '';
  if (k) { if (isOpen) expandedGroups.delete(k); else expandedGroups.add(k); }
}

function bulkReturn(project, dateKey, e) {
  if (e) e.stopPropagation();
  if (dateKey && typeof dateKey === 'object') { e = dateKey; dateKey = ''; }
  if (!confirm(`「${project}」の機材を全て返却しますか？`)) return;
  const now = new Date().toLocaleString('ja-JP');
  const match = o => (o.project||'（案件名未入力）') === project && (!dateKey || dateKeyOf(o.dateOut) === dateKey);
  outItems.filter(match).forEach(o => {
    if (o.invIdx >= 0 && o.invIdx < inv.length) {
      inv[o.invIdx].out = Math.max(0, inv[o.invIdx].out - o.qty);
    }
    history.push({date:now, project:o.project, staff:o.staff, model:o.model, qty:o.qty, action:'一括返却', note:''});
  });
  for (let i = outItems.length-1; i >= 0; i--) {
    if (match(outItems[i])) outItems.splice(i,1);
  }
  render();

  // スプレッドシートにも反映（JSONP）、完了後にデータ再取得
  if (GAS_API_URL && GAS_API_URL !== 'ここにGASのURLを貼り付け') {
    const cbName2 = 'cb_' + Date.now();
    window[cbName2] = function(json) {
      delete window[cbName2];
      const el2 = document.getElementById('jsonp_' + cbName2);
      if (el2) el2.remove();
      if (json.status === 'ok') {
        if (json.updated === 0) {
          alert('⚠️ スプレッドシートで該当案件が見つかりませんでした。\n案件名: ' + json.project);
        }
        fetchFromSpreadsheet();
      } else {
        alert('返却の保存に失敗しました。再度お試しください。');
      }
    };
    const script2 = document.createElement('script');
    script2.id = 'jsonp_' + cbName2;
    script2.onerror = function() {
      delete window[cbName2]; script2.remove();
      alert('返却の保存に失敗しました。再度お試しください。');
    };
    script2.src = GAS_API_URL + '?action=return&project=' + encodeURIComponent(project) + (dateKey ? '&dateKey=' + dateKey : '') + '&callback=' + cbName2;
    document.body.appendChild(script2);
  }
}

function openCheckout(idx) {
  coIdx=idx; const item=inv[idx];
  document.getElementById('co-item').value=`${item.maker} ${item.model}`;
  document.getElementById('co-avail').textContent=avail(item);
  document.getElementById('co-qty').value=1;
  document.getElementById('co-qty').max=avail(item);
  syncStepper(document.getElementById('co-qty'));
  ['co-proj','co-staff','co-ret'].forEach(id=>document.getElementById(id).value='');
  openModal('modal-checkout');
}
function doCheckout() {
  const item=inv[coIdx], qty=parseInt(document.getElementById('co-qty').value)||0;
  const proj=document.getElementById('co-proj').value;
  const staff=document.getElementById('co-staff').value;
  const ret=document.getElementById('co-ret').value;
  if(qty<1||qty>avail(item)){alert('数量が無効です');return;}
  item.out+=qty;
  const now=new Date().toLocaleString('ja-JP');
  outItems.push({id:Date.now(),invIdx:coIdx,model:`${item.maker} ${item.model}`,qty,project:proj,staff,returnDate:ret,date:now});
  history.push({date:now,project:proj,staff,model:`${item.maker} ${item.model}`,qty,action:'OUT',note:ret?`返却予定:${ret}`:''});
  closeModal('modal-checkout'); render();

  // スプレッドシートにも反映（JSONP）
  if (GAS_API_URL && GAS_API_URL !== 'ここにGASのURLを貼り付け') {
    const cbName = 'cb_' + Date.now();
    const params = new URLSearchParams({
      action:     'checkout',
      model:      item.maker + ' ' + item.model,
      qty:        qty,
      project:    proj || '',
      staff:      staff || '',
      dateOut:    '',
      dateReturn: ret || '',
      callback:   cbName,
    });
    window[cbName] = function(json) {
      delete window[cbName];
      const el = document.getElementById('jsonp_' + cbName);
      if (el) el.remove();
      if (json.status === 'error') alert('⚠️ ' + json.message);
    };
    const script = document.createElement('script');
    script.id = 'jsonp_' + cbName;
    script.src = GAS_API_URL + '?' + params.toString();
    document.body.appendChild(script);
  }
}

// 拠点間貸出のin-app機能は撤去（受注書の[貸出][東京]タグ方式に統一）

function openReturn(idx) {
  retIdx=idx; const item=inv[idx];
  document.getElementById('ret-item').value=`${item.maker} ${item.model}`;
  document.getElementById('ret-qty').value=item.out;
  document.getElementById('ret-qty').max=item.out;
  syncStepper(document.getElementById('ret-qty'));
  openModal('modal-return');
}
function openReturnFromOut(oi) {
  const o=outItems[oi]; retIdx=o.invIdx; retOutIdx=oi;
  document.getElementById('ret-item').value=o.model;
  document.getElementById('ret-qty').value=o.qty;
  document.getElementById('ret-qty').max=o.qty;
  syncStepper(document.getElementById('ret-qty'));
  openModal('modal-return');
}
function doReturn() {
  const item=inv[retIdx], qty=parseInt(document.getElementById('ret-qty').value)||0;
  const note='';
  if(qty<1||qty>item.out){alert('数量が無効です');return;}
  item.out=Math.max(0,item.out-qty);
  const now=new Date().toLocaleString('ja-JP');
  // retOutIdxがあればそのoutItemsのプロジェクトを使う
  const oi = (typeof retOutIdx !== 'undefined' && retOutIdx >= 0 && retOutIdx < outItems.length)
    ? retOutIdx
    : outItems.findLastIndex(o=>o.invIdx===retIdx);
  const project = oi>=0 ? (outItems[oi].project || '') : '';
  const retModel = oi>=0 ? (outItems[oi].model || item.model || '') : (item.model || '');
  const retDK = oi>=0 ? (dateKeyOf(outItems[oi].dateOut || outItems[oi].date) || '') : ''; // 同名別日の取り違え防止：搬入日で絞る
  if(oi>=0) outItems.splice(oi,1);
  retOutIdx = -1;
  history.push({date:now,project:project,staff:'',model:`${item.maker} ${item.model}`,qty,action:'返却',note});
  closeModal('modal-return'); render();

  // スプレッドシートにも反映（JSONP）
  if (GAS_API_URL && GAS_API_URL !== 'ここにGASのURLを貼り付け') {
    const cbName3 = 'cb_' + Date.now();
    window[cbName3] = function(json) {
      delete window[cbName3];
      const el3 = document.getElementById('jsonp_' + cbName3);
      if (el3) el3.remove();
      console.log('返却API結果:', json.status);
    };
    const script3 = document.createElement('script');
    script3.id = 'jsonp_' + cbName3;
    script3.src = GAS_API_URL + '?action=return&project=' + encodeURIComponent(project) + '&dateKey=' + encodeURIComponent(retDK||'') + '&item=' + encodeURIComponent(retModel) + '&qty=' + qty + '&callback=' + cbName3;
    document.body.appendChild(script3);
  }
}

function openSpecial(idx) {
  spIdx=idx; const item=inv[idx];
  document.getElementById('sp-item').value=`${item.maker} ${item.model}`;
  document.getElementById('sp-qty').value=1;
  document.getElementById('sp-qty').max=avail(item);
  syncStepper(document.getElementById('sp-qty'));
  document.getElementById('sp-note').value=item.note||'';
  openModal('modal-special');
}
function doSpecial() {
  const item=inv[spIdx], status=document.getElementById('sp-status').value;
  const qty=parseInt(document.getElementById('sp-qty').value)||0;
  const note=document.getElementById('sp-note').value;
  if(qty<1||qty>avail(item)){alert('数量が無効です');return;}
  item.special+=qty; item.status=status; item.note=note;
  const now=new Date().toLocaleString('ja-JP');
  history.push({date:now,project:'',staff:'',model:`${item.maker} ${item.model}`,qty,action:status,note});
  closeModal('modal-special'); render();

  // スプレッドシートにも反映（JSONP）
  if (GAS_API_URL && GAS_API_URL !== 'ここにGASのURLを貼り付け') {
    const cbSp = 'cb_' + Date.now();
    const params = new URLSearchParams({
      action: 'special',
      model:  item.maker + ' ' + item.model,
      row:    item.row || '',
      status: status,
      qty:    qty,
      note:   note || '',
      callback: cbSp,
    });
    window[cbSp] = function(json) {
      delete window[cbSp];
      const el = document.getElementById('jsonp_' + cbSp);
      if (el) el.remove();
    };
    const script = document.createElement('script');
    script.id = 'jsonp_' + cbSp;
    script.src = GAS_API_URL + '?' + params.toString();
    document.body.appendChild(script);
  }
}
// カードの数量ステッパーの値を読んで復帰
function resolveSpecialRow(btn) {
  const wrap = btn.closest('.sp-card-act') || btn.closest('.sp-card');
  const input = wrap ? wrap.querySelector('.sp-ret-qty') : null; if (!input) return;
  const idx = parseInt(input.getAttribute('data-idx'));
  const qty = parseInt(input.value) || 0;
  resolveSpecial(idx, qty);
}
// 特殊ステータスを復帰（qty指定で一部復帰。未指定/全量なら通常復帰）
function resolveSpecial(idx, qty) {
  const item = inv[idx]; if (!item) return;
  const max = parseInt(item.special) || 0;
  let q = (qty && qty > 0) ? Math.min(qty, max) : max;
  if (q <= 0) return;
  const partial = q < max;
  const st = calcSt(item);
  const msg = partial
    ? `「${item.model}」を ${q}台 だけ在庫に戻します（残り ${max - q}台は「${st}」のまま）。よろしいですか？`
    : `「${item.model}」${max}台 を「${st}」から在庫に戻します。よろしいですか？`;
  if (!confirm(msg)) return;
  const now = new Date().toLocaleString('ja-JP');
  history.push({date:now,project:'',staff:'',model:`${item.maker} ${item.model}`,qty:q,action:(partial?'一部復帰':'復帰'),note:item.note});
  // ローカル反映：special を減らす（0なら通常在庫へ）
  item.special = Math.max(0, max - q);
  if (item.special === 0) item.status = 'IN';
  render();

  // バックエンドで復帰→完了後に必ず再取得して「表示（マスター基準）」と実データを一致させる。
  // （以前は投げっぱなしで、失敗しても見た目だけ消えて再読込で戻る＝反映されない事故があった）
  gasJsonp({ action: 'resolve', model: item.maker + ' ' + item.model, qty: String(q) }, function(json) {
    if (!json || json.status !== 'ok') {
      alert('返却（復帰）の登録に失敗しました。通信環境を確認して、もう一度お試しください。');
    }
    setTimeout(function(){ try { reloadData(); } catch(_){} }, 400);
  });
}
// ステータスごとにまとめて復帰（レンタルはレンタル、長期は長期で）
function bulkResolveGroup(status) {
  const list = inv.filter(i => calcSt(i) === status);
  if (!list.length) return;
  const totalQty = list.reduce((s,i)=>s+(parseInt(i.special)||0),0);
  if (!confirm(`「${status}」の機材 ${list.length}品目・計${totalQty}台 をまとめて復帰（在庫に戻す）します。よろしいですか？`)) return;
  const now = new Date().toLocaleString('ja-JP');
  list.forEach(i => { history.push({date:now,project:'',staff:'',model:`${i.maker} ${i.model}`,qty:i.special,action:'一括復帰',note:i.note}); i.special=0; i.status='IN'; });
  render();
  gasJsonp({ action:'resolve_bulk', status: status }, function(json) {
    setTimeout(function(){ try { reloadData(); } catch(_){} }, 600);
  });
}

function openNoteModal(idx) {
  noteIdx=idx; const item=inv[idx];
  document.getElementById('note-item').value=`${item.maker} ${item.model}`;
  document.getElementById('note-text').value=item.note||'';
  openModal('modal-note');
}
function doEditNote() {
  const item = inv[noteIdx];
  const newNote = document.getElementById('note-text').value;
  item.note = newNote;
  closeModal('modal-note'); render();
  // ★サーバー（在庫マスターD列）へ保存。これが無いと次のデータ再取得で備考が消える。
  if (!item.row) return; // 合成在庫（借用など）はマスター行が無いので保存不可
  gasJsonp({ action: 'edit_inventory_item', data: JSON.stringify({
    row: item.row, cat: item.cat, maker: item.maker, model: item.model,
    note: newNote, total: item.total, origModel: item.model
  })}, json => {
    if (!json || json.status !== 'ok') {
      alert('備考の保存に失敗しました: ' + ((json && json.message) || '通信エラー') + '\nもう一度お試しください。');
    }
  });
}

// GASへJSONPで送信（レスポンスのstatusを受け取れる）
// GAS通信（JSONP）。GASのコールドスタート対策として自動リトライ＋タイムアウトを備える。
//  - script読み込みエラー（＝コールドの一時HTMLをJSとして読めない＝サーバー未実行）のときだけ再送。
//  - 応答が来ない（タイムアウト）ときは、サーバーで実行済みの可能性があるため再送せず失敗として返す（二重反映防止）。
function gasJsonp(params, onDone, _attempt, timeoutMs) {
  if (!GAS_API_URL || GAS_API_URL === 'ここにGASのURLを貼り付け') { if(onDone) onDone({status:'error',message:'API未設定'}); return; }
  _attempt = _attempt || 1;
  const MAX_ATTEMPTS = 3;                 // 初回＋2リトライ
  const base = Object.assign({}, params); // リトライ用に元paramsを保持（callbackは毎回振り直す）
  delete base.callback;
  // 自動リトライは「冪等な読み取り系」だけに限定する。
  //   書き込み系(edit_project等)はサーバー実行済みでも応答が欠けることがあり、再送すると二重登録になるため不可
  //   (edit_project は旧行削除→再登録・skipDedup=true・日付変更時は旧キーに一致せず重複する)。
  const SAFE_RETRY = /^(all|inventory|reservations|history|loan_history|shift_file|staff_shift_file|shortage_log|error_list|warmup|loans)$/.test(String(base.action||''));
  const cbName = 'cb_' + Date.now() + '_' + Math.floor(Math.random()*1000);
  let settled = false, timer = null;
  const cleanup = function(){
    try { delete window[cbName]; } catch(_) {}
    const el = document.getElementById('jsonp_' + cbName); if (el) el.remove();
    if (timer) { clearTimeout(timer); timer = null; }
  };
  const succeed = function(json){ if (settled) return; settled = true; cleanup(); if (onDone) onDone(json||{}); };
  // script読み込みエラー→ 安全な読み取り系のみ再送。書き込み系は再送せず失敗を返す（二重登録防止）。
  const softFail = function(msg){
    if (settled) return;
    cleanup();
    if (SAFE_RETRY && _attempt < MAX_ATTEMPTS) { setTimeout(function(){ gasJsonp(base, onDone, _attempt + 1, timeoutMs); }, 700 * _attempt); }
    else { settled = true; if (onDone) onDone({status:'error', message: msg || '通信エラー'}); }
  };
  window[cbName] = succeed;
  const script = document.createElement('script');
  script.id = 'jsonp_' + cbName;
  script.src = GAS_API_URL + '?' + new URLSearchParams(Object.assign({}, base, {callback: cbName})).toString();
  script.onerror = function(){ softFail('通信エラー'); };
  timer = setTimeout(function(){
    if (settled) return; settled = true; cleanup();
    if (onDone) onDone({status:'error', timeout:true, message:'応答がありませんでした（時間切れ）。もう一度お試しください。'});
  }, timeoutMs || 20000);
  document.body.appendChild(script);
}
// GASを事前に温める（コールドスタート緩和）。編集画面を開いた時などに先行で呼ぶ＝保存時には温まっている。
function warmupGas() { try { gasJsonp({ action:'warmup' }, function(){}); } catch(_) {} }

// ============================================================
// 拠点間 貸し借り（アプリ内で完結）
// ============================================================
// 指定期間[sT,eT]における model の消費ピーク（予約・持ち出し・既存の貸出）
function _loanPeakUsage(model, sT, eT) {
  const FAR = new Date(2999,0,1).getTime();
  const evs = [];
  const addBk = (mname, qty, dOut, dRet, note) => {
    if (note === '[レンタル]' || note === '(在庫管理外)') return; // レンタル/在庫外は自社在庫を消費しない
    if (!_epSameStockItem(mname, model)) return;                 // 部分一致でなくマスター厳密一致（別機材の誤カウント防止）
    const bs = parseDate(dOut); if (!bs) return;
    const be = parseDate(dRet) || new Date(FAR);
    const bsT = bs.getTime(), beT = be.getTime();
    if (!(bsT <= eT && sT <= beT)) return;
    const q = parseInt(qty) || 0; if (q <= 0) return;
    evs.push({ t: bsT, q: q }); evs.push({ t: beT, q: -q });
  };
  (outItems||[]).forEach(o => addBk(o.model, o.qty, o.dateOut||o.date, o.returnDate||o.dateReturn, o.note));
  (reservations||[]).forEach(r => addBk(r.itemName, r.qty, r.dateOut, r.dateReturn, r.note));
  ((loans&&loans.out)||[]).forEach(l => addBk(l.model, l.qty, l.dateOut, l.dateReturn, ''));
  evs.sort((a,b) => (a.t - b.t) || (a.q - b.q)); // 同時刻は終了(-q)を開始(+q)より先に＝境界で瞬間的に両方数えない
  let cur = 0, peak = 0, prevT = -Infinity;
  for (const ev of evs) {
    if (cur > peak && prevT < eT && ev.t > sT) peak = cur;
    cur += ev.q; prevT = ev.t;
  }
  return peak;
}
// 貸出期間における model の貸出可能数（未入力期間なら現在の空き）
function loanAvailFor(item) {
  const base = Math.max(0, (item.total||0) - (item.special||0));
  const S = parseDate((document.getElementById('loan-dateout')||{}).value);
  const E = parseDate((document.getElementById('loan-dateret')||{}).value) || S;
  if (!S) return avail(item);
  const peak = _loanPeakUsage(item.model, S.getTime(), E.getTime());
  return Math.max(0, base - peak);
}
let loanOpId = '';   // 冪等化：拠点間貸出セッションの操作ID（再送時の二重登録を防ぐ）
function openLoanModal() {
  warmupGas();                 // コールドスタート対策：先にGASを温める
  loanOpId = newOpId();        // この貸出セッションの操作ID
  // ラベル
  const pl = document.getElementById('loan-peer-label'); if (pl) pl.textContent = PEER_LABEL;
  document.querySelectorAll('.loan-peer-name').forEach(el => el.textContent = PEER_LABEL);
  // 既定日（搬出=今日 / 返却=7日後）
  const fmt = d => d.toISOString().slice(0,10);
  const t = new Date(); const t7 = new Date(Date.now()+7*86400000);
  const dOut = document.getElementById('loan-dateout'); if (dOut) dOut.value = fmt(t);
  const dRet = document.getElementById('loan-dateret'); if (dRet) dRet.value = fmt(t7);
  ['loan-staff','loan-note'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const st = document.getElementById('loan-status'); if (st) st.textContent = '';
  loanSelected = [];
  loanFillCats();
  renderLoanSelected();
  openModal('modal-loan');
}
// 追加した機材の一覧（プルダウンで選び「追加」→ここに貯める。切替や再描画で消えない）
let loanSelected = [];   // [{model, cat, maker, qty}]
// 貸せる在庫（自社在庫のみ・借用の合成在庫は貸せない）
function loanLoanable() { return (inv||[]).filter(it => !it.synthetic && (it.total||0) > 0); }
function loanStatus(msg, kind) {
  const st = document.getElementById('loan-status'); if (!st) return;
  st.textContent = msg || '';
  st.style.color = kind === 'err' ? 'var(--danger,#dc2626)' : 'var(--text2)';
}
// カテゴリのプルダウンを構築
function loanFillCats() {
  const sel = document.getElementById('loan-cat'); if (!sel) return;
  const cats = [];
  loanLoanable().forEach(it => { const c = it.cat || 'その他'; if (!cats.includes(c)) cats.push(c); });
  sel.innerHTML = '<option value="">すべてのカテゴリ</option>' + cats.map(c => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join('');
  loanFillModels();
}
// 機材のプルダウンを（カテゴリで絞って）構築
function loanFillModels() {
  const modSel = document.getElementById('loan-model'); if (!modSel) return;
  const cat = (document.getElementById('loan-cat')||{}).value || '';
  const list = loanLoanable().filter(it => !cat || (it.cat || 'その他') === cat);
  modSel.innerHTML = '<option value="">機材を選択…</option>' + list.map(it => {
    const av = loanAvailFor(it);
    const label = `${it.model}${it.maker ? '（' + it.maker + '）' : ''}　空き${av}`;
    return `<option value="${escHtml(it.model)}"${av <= 0 ? ' disabled' : ''}>${escHtml(label)}</option>`;
  }).join('');
  loanOnModelChange();
}
// 機材選択時：数量ステッパーの上限・空きヒントを更新
function loanOnModelChange() {
  const model = (document.getElementById('loan-model')||{}).value || '';
  const item = loanLoanable().find(x => String(x.model) === model);
  const qty = document.getElementById('loan-qty');
  const hint = document.getElementById('loan-avail-hint');
  const av = item ? loanAvailFor(item) : 0;
  if (qty) {
    qty.disabled = !item || av <= 0;
    qty.max = Math.max(1, av);
    if (!item) qty.value = 1;
    else if ((parseInt(qty.value) || 0) > av) qty.value = Math.max(1, av);
    else if ((parseInt(qty.value) || 0) < 1) qty.value = 1;
    syncStepper(qty);
  }
  if (hint) hint.textContent = item ? (av > 0 ? `この期間の空き ${av}台` : 'この期間に貸せる在庫がありません') : '';
}
// 「追加」：選択中の機材＋数量を一覧に加える（同じ機材は最新の台数で上書き）
function loanAddSelected() {
  const model = (document.getElementById('loan-model')||{}).value || '';
  if (!model) { loanStatus('貸す機材を選んでください', 'err'); return; }
  const item = loanLoanable().find(x => String(x.model) === model);
  if (!item) { loanStatus('貸す機材を選んでください', 'err'); return; }
  const av = loanAvailFor(item);
  const qv = parseInt((document.getElementById('loan-qty')||{}).value) || 0;
  if (qv <= 0) { loanStatus('数量を1台以上にしてください', 'err'); return; }
  if (qv > av) { loanStatus(`この期間に貸せる上限は ${av}台です`, 'err'); return; }
  const ex = loanSelected.find(s => s.model === model);
  if (ex) ex.qty = qv;
  else loanSelected.push({ model: model, cat: item.cat || '', maker: item.maker || '', qty: qv });
  loanStatus('', '');
  // 次の追加に備えてプルダウンを戻す
  const modSel = document.getElementById('loan-model'); if (modSel) modSel.value = '';
  loanOnModelChange();
  renderLoanSelected();
}
// 一覧から削除（indexで指定＝機材名のエスケープ不要）
function loanRemoveSelected(i) { loanSelected.splice(i, 1); renderLoanSelected(); }
// 追加済み一覧を描画
function renderLoanSelected() {
  const box = document.getElementById('loan-selected-list'); if (!box) return;
  if (!loanSelected.length) {
    box.innerHTML = '<div style="padding:14px;text-align:center;color:var(--text2);font-size:12px;border:1px dashed var(--border2);border-radius:8px">まだ機材が追加されていません</div>';
    updateLoanPickSummary(); return;
  }
  box.innerHTML = loanSelected.map((s, i) => {
    const item = loanLoanable().find(x => String(x.model) === s.model);
    const av = item ? loanAvailFor(item) : 0;
    const bad = s.qty > av;
    const sub = escHtml(s.cat || '') + (s.maker ? '・' + escHtml(s.maker) : '')
      + (bad ? ` <span style="color:var(--danger-text);font-weight:600">空き${av}台を超過</span>` : '');
    return `<div class="loan-sel-row${bad ? ' bad' : ''}">
      <div class="loan-sel-info">
        <div class="loan-sel-name">${escHtml(s.model)}</div>
        <div class="loan-sel-sub">${sub}</div>
      </div>
      <div class="loan-sel-qty"><b>${s.qty}</b>台</div>
      <button type="button" class="loan-sel-del" onclick="loanRemoveSelected(${i})" aria-label="削除"><i class="ti ti-x" aria-hidden="true"></i></button>
    </div>`;
  }).join('');
  updateLoanPickSummary();
}
// 選択中の合計を下部に表示
function updateLoanPickSummary() {
  const el = document.getElementById('loan-pick-summary'); if (!el) return;
  const items = loanSelected.length;
  const qty = loanSelected.reduce((a, s) => a + (parseInt(s.qty) || 0), 0);
  el.innerHTML = items ? `選択中：<b>${items}品目・計${qty}台</b>` : '機材を選んで「追加」してください';
}
// 期間変更時：機材プルダウンの空き数と、追加済みの超過判定を更新
function loanRevalidateQty() {
  loanFillModels();
  renderLoanSelected();
}
function submitLoan() {
  const dateOut = (document.getElementById('loan-dateout')||{}).value || '';
  const dateReturn = (document.getElementById('loan-dateret')||{}).value || '';
  const st = document.getElementById('loan-status');
  if (!dateOut || !dateReturn) { if (st) { st.style.color='var(--danger,#dc2626)'; st.textContent='搬出日・返却日を入力してください'; } return; }
  const items = []; let hasBad = false;
  loanSelected.forEach(s => {
    const item = loanLoanable().find(x => String(x.model) === s.model);
    const av = item ? loanAvailFor(item) : 0;
    if (s.qty > av) hasBad = true;
    items.push({ model: s.model, category: s.cat, maker: s.maker, qty: s.qty });
  });
  if (!items.length) { if (st) { st.style.color='var(--danger,#dc2626)'; st.textContent='貸す機材を「追加」してください'; } return; }
  if (hasBad) { if (st) { st.style.color='var(--danger,#dc2626)'; st.textContent='空きを超えている機材があります'; } renderLoanSelected(); return; }
  const btn = document.getElementById('loan-submit-btn');
  if (btn && !btn.dataset.orig) btn.dataset.orig = btn.innerHTML;
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="ti ti-loader-2 spinning" aria-hidden="true"></i> 登録中…'; }
  if (st) { st.style.color='var(--text2)'; st.textContent='登録中…（数秒かかることがあります）'; }
  const restoreBtn = () => { if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.orig || '貸出登録'; } };
  const payload = { items, dateOut, dateReturn, staff:(document.getElementById('loan-staff')||{}).value||'', note:(document.getElementById('loan-note')||{}).value||'' };
  if (!loanOpId) loanOpId = newOpId();
  gasJsonp({ action:'loan', data: JSON.stringify(payload), opId: loanOpId }, function(json) {
    if (json && json.status === 'ok') {
      loanOpId = '';   // 成功したら操作IDを破棄
      if (btn) { btn.disabled = true; btn.innerHTML = '<i class="ti ti-check" aria-hidden="true"></i> 登録しました'; }
      if (st) { st.style.color='var(--success-text, #16a34a)'; st.textContent = '✓ ' + PEER_LABEL + 'へ貸出登録しました'; }
      setTimeout(function(){ restoreBtn(); closeModal('modal-loan'); reloadData(); fetchLoanHistory(); if (currentTab==='loan') renderLoanTab(); }, 1000);
    } else {
      restoreBtn();
      if (st) { st.style.color='var(--danger,#dc2626)'; st.textContent = (json && json.message) ? json.message : '登録に失敗しました（通信環境を確認して、もう一度お試しください）'; }
    }
  });
}
// 拠点間 貸し借りタブの中身を描画
function renderLoanTab() {
  const box = document.getElementById('loan-tab-body'); if (!box) return;
  const out = (loans&&loans.out)||[], inn = (loans&&loans.in)||[];
  const rows = (arr, dir) => {
    if (!arr.length) return `<div class="empty">${dir==='out'?'貸している機材はありません':'借りている機材はありません'}</div>`;
    const byId = {};
    arr.forEach(l => { (byId[l.loanId] = byId[l.loanId] || []).push(l); });
    return Object.keys(byId).map(id => {
      const g = byId[id]; const h = g[0];
      const totalQty = g.reduce((s,l)=>s+(parseInt(l.qty)||0),0);
      const summary = g.length === 1
        ? `${escHtml(g[0].model)} <span style="color:var(--text2)">×${g[0].qty}</span>`
        : `${escHtml(g[0].model)} 他${g.length-1}件 <span style="color:var(--text2)">（計${totalQty}台）</span>`;
      const who = dir === 'out' ? `<i class="ti ti-arrow-right"></i> ${escHtml(h.peer)}へ貸出中` : `<i class="ti ti-arrow-left"></i> ${escHtml(h.peer)}から借用中`;
      return `<div class="item-card" style="cursor:pointer;align-items:center" onclick="openLoanDetail('${id}','${dir}')">
        <div class="item-card-info" style="flex:1">
          <div class="item-card-name">${summary}</div>
          <div style="font-size:12px;color:var(--text2);margin-top:4px">${who}</div>
          <div style="font-size:12px;color:var(--text2);margin-top:2px"><i class="ti ti-calendar"></i> ${escHtml(fmtDateDisp(h.dateOut))} 〜 ${escHtml(fmtDateDisp(h.dateReturn))}${h.staff?'　担当:'+escHtml(h.staff):''}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <button class="btn" style="font-size:13px;padding:6px 12px;white-space:nowrap" onclick="event.stopPropagation();returnLoan('${id}')"><i class="ti ti-arrow-back-up" aria-hidden="true"></i> 返却</button>
          <i class="ti ti-chevron-right" style="color:var(--text2)" aria-hidden="true"></i>
        </div>
      </div>`;
    }).join('');
  };
  box.innerHTML =
    `<div class="card-section-label"><i class="ti ti-arrow-up-right" aria-hidden="true"></i> ${escHtml(PEER_LABEL)}へ貸している</div><div class="card-grid">` + rows(out, 'out') + `</div>` +
    `<div class="card-section-label" style="margin-top:18px"><i class="ti ti-arrow-down-left" aria-hidden="true"></i> 借りている</div><div class="card-grid">` + rows(inn, 'in') + `</div>` +
    `<div class="card-section-label" style="margin-top:18px"><i class="ti ti-history" aria-hidden="true"></i> 貸し借りの履歴</div>` + renderLoanHistoryHtml();
}
// 貸し借り履歴を年月ごとの折りたたみ（履歴タブと同じ形式）で描画
function renderLoanHistoryHtml() {
  if (!_loanHistLoaded && !loanHistory.length) {
    return `<div style="text-align:center;padding:16px;color:var(--text2);font-size:13px">履歴を読み込み中...</div>`;
  }
  if (!loanHistory.length) {
    return `<div class="empty" style="padding:16px 4px;color:var(--text2);font-size:13px">履歴はまだありません</div>`;
  }
  const actIcon = a => a==='拠点間貸出' ? '<i class="ti ti-arrow-up-right"></i>' : (a==='拠点間借用' ? '<i class="ti ti-arrow-down-left"></i>' : (a==='拠点間自動返却' ? '<i class="ti ti-refresh"></i>' : '<i class="ti ti-arrow-back-up"></i>'));
  const actCls  = a => a==='拠点間貸出' ? 's-out' : (a==='拠点間借用' ? 's-partial' : 's-info');
  // 年月でグループ化（loanHistory は新しい順）
  const groups = {}; const order = [];
  loanHistory.forEach(h => {
    let ym = '日付不明';
    const d = new Date(h.date);
    if (!isNaN(d)) ym = d.getFullYear() + '年' + (d.getMonth()+1) + '月';
    else { const m = String(h.date).match(/(\d+)年(\d+)月/) || String(h.date).match(/(\d{4})\/(\d{1,2})/); if (m) ym = m[1] + '年' + parseInt(m[2]) + '月'; }
    if (!groups[ym]) { groups[ym] = []; order.push(ym); }
    groups[ym].push(h);
  });
  return order.map(ym => {
    const rowsHtml = groups[ym].map(h => `
      <div class="proj-item-row">
        <span class="badge ${actCls(h.action)}" style="font-size:10px">${actIcon(h.action)} ${escHtml(String(h.action||'').replace('拠点間',''))}</span>
        <span class="proj-item-name">${escHtml(h.model)}${h.peer?`<span style="font-size:11px;color:var(--text2);margin-left:6px">${escHtml(h.peer)}</span>`:''}</span>
        <span class="proj-item-qty">${(h.qty|0)>0?'×'+(h.qty|0):''}</span>
        <span style="font-size:11px;color:var(--text2)">${escHtml(fmtDateDisp(h.date))}${h.staff?'・'+escHtml(h.staff):''}${h.note?'・'+escHtml(h.note):''}</span>
      </div>`).join('');
    return `
      <div class="proj-group" style="margin-bottom:10px">
        <div class="proj-group-head" onclick="toggleGroup(this)">
          <div class="proj-group-left">
            <i class="ti ti-chevron-down proj-chevron" style="transform:rotate(-90deg)"></i>
            <span class="proj-group-name"><i class="ti ti-calendar" style="font-size:14px;margin-right:4px"></i>${ym}</span>
          </div>
          <div class="proj-group-right"><span class="proj-count">${groups[ym].length}件</span></div>
        </div>
        <div class="proj-group-body" style="padding:6px 8px;display:none">${rowsHtml}</div>
      </div>`;
  }).join('');
}
// 貸し借り1件の詳細（何を何台・期間・担当・備考）を表示
function openLoanDetail(loanId, dir) {
  const isOut = dir === 'out';
  const src = isOut ? ((loans&&loans.out)||[]) : ((loans&&loans.in)||[]);
  const g = src.filter(l => l.loanId === loanId);
  if (!g.length) { alert('この貸し借りは既に返却/更新されています。'); if (currentTab==='loan') renderLoanTab(); return; }
  const h = g[0];
  const title = document.getElementById('loan-detail-title');
  const meta = document.getElementById('loan-detail-meta');
  const body = document.getElementById('loan-detail-body');
  if (title) title.innerHTML = isOut
    ? `<i class="ti ti-arrow-right" aria-hidden="true"></i> ${escHtml(h.peer)}へ貸出中`
    : `<i class="ti ti-arrow-left" aria-hidden="true"></i> ${escHtml(h.peer)}から借用中`;
  const totalQty = g.reduce((s,l)=>s+(parseInt(l.qty)||0),0);
  if (meta) meta.innerHTML =
    `<div><i class="ti ti-calendar"></i> 搬出 ${escHtml(fmtDateDisp(h.dateOut))} 〜 返却予定 ${escHtml(fmtDateDisp(h.dateReturn))}</div>`
    + (h.staff ? `<div style="margin-top:3px"><i class="ti ti-user"></i> 担当: ${escHtml(h.staff)}</div>` : '')
    + (h.note ? `<div style="margin-top:3px"><i class="ti ti-note"></i> 備考: ${escHtml(h.note)}</div>` : '')
    + `<div style="margin-top:3px"><i class="ti ti-package"></i> ${g.length}品目・計${totalQty}台</div>`;
  if (body) body.innerHTML = g.map(l => `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 2px;border-bottom:0.5px solid var(--border)">
      <div style="min-width:0">
        <div style="font-size:14px;font-weight:600">${escHtml(l.model)}</div>
        <div style="font-size:12px;color:var(--text2);margin-top:2px">${escHtml(l.category||'')}${l.maker?' ・ '+escHtml(l.maker):''}</div>
      </div>
      <div style="font-size:15px;font-weight:700;white-space:nowrap">×${parseInt(l.qty)||0}</div>
    </div>`).join('');
  const rbtn = document.getElementById('loan-detail-return-btn');
  if (rbtn) rbtn.onclick = function(){ closeModal('modal-loan-detail'); returnLoan(loanId); };
  openModal('modal-loan-detail');
}
function returnLoan(loanId) {
  if (!loanId) return;
  if (!confirm('この貸し借りを返却（両拠点から削除）します。よろしいですか？')) return;
  const box = document.getElementById('loan-tab-body');
  if (box) box.style.opacity = '0.5';
  gasJsonp({ action:'loan_return', loanId: loanId }, function(json) {
    if (box) box.style.opacity = '';
    if (json && json.status === 'ok') {
      reloadData();
      fetchLoanHistory();
      setTimeout(function(){ if (currentTab==='loan') renderLoanTab(); }, 900);
    } else {
      alert((json && json.message) ? json.message : '返却に失敗しました');
    }
  });
}

let addEditRow = null;      // 編集対象の在庫マスター行番号（nullなら新規追加）
let addEditOrigModel = '';  // 誤更新防止用の元型番
function openAddModal() {
  addEditRow = null; addEditOrigModel = '';
  const h3=document.querySelector('#modal-add h3'); if(h3) h3.innerHTML='<i class="ti ti-plus"></i> 機材追加';
  const sb=document.querySelector('#modal-add .btn-primary'); if(sb) sb.innerHTML='追加';
  const cats=[...new Set(inv.map(i=>i.cat))].sort();
  const catSel=document.getElementById('add-cat-sel');
  catSel.innerHTML='<option value="">— 新規入力 —</option>'+cats.map(c=>`<option value="${c}">${c}</option>`).join('');
  const makers=[...new Set(inv.map(i=>i.maker))].filter(m=>m!=='—').sort();
  const makerSel=document.getElementById('add-maker-sel');
  makerSel.innerHTML='<option value="">— 新規入力 —</option>'+makers.map(m=>`<option value="${m}">${m}</option>`).join('');
  ['add-cat','add-maker','add-model','add-note'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('add-qty').value=1;
  syncStepper(document.getElementById('add-qty'));
  catSel.value=''; makerSel.value='';
  const _am=document.getElementById('add-model'); if(_am) addCheckDup(_am);  // 赤枠リセット
  clearAddSug();  // 「これかも？」候補もクリア
  openModal('modal-add');
}
// 在庫一覧から既存機材を編集（追加モーダルを流用）
function openEditItem(idx) {
  const item = inv[idx];
  if (!item) return;
  openAddModal();
  addEditRow = item.row || null;
  addEditOrigModel = item.model || '';
  const h3=document.querySelector('#modal-add h3'); if(h3) h3.innerHTML='<i class="ti ti-edit"></i> 機材を編集';
  const sb=document.querySelector('#modal-add .btn-primary'); if(sb) sb.innerHTML='保存';
  document.getElementById('add-cat').value = item.cat||'';
  document.getElementById('add-maker').value = item.maker && item.maker!=='—' ? item.maker : '';
  document.getElementById('add-model').value = item.model||'';
  document.getElementById('add-qty').value = item.total||0;
  syncStepper(document.getElementById('add-qty'));
  document.getElementById('add-note').value = item.note||'';
  const _am=document.getElementById('add-model'); if(_am) addCheckDup(_am);  // 自分自身は重複扱いしない
  clearAddSug();
}
function syncCombo(selId, inputId) {
  const val=document.getElementById(selId).value;
  if(val) document.getElementById(inputId).value=val;
}
// 同じ型番が既に在庫マスターにあるか（追加＝重複防止用）。編集中は自分自身を除外。トリム＋大文字小文字無視。
function addModelDuplicate(model) {
  const m = String(model||'').trim().toLowerCase();
  if (!m) return null;
  return (inv||[]).find(i => {
    if (addEditRow && i.row === addEditRow) return false;   // 編集中の自分は対象外
    return String(i.model||'').trim().toLowerCase() === m;
  }) || null;
}
// 型番入力欄を、既存機材と重複する場合だけ赤枠に（入力の都度）
function addCheckDup(el) {
  const dup = addModelDuplicate(el.value);
  el.style.borderColor = dup ? 'var(--danger,#dc2626)' : '';
  el.style.background  = dup ? 'color-mix(in srgb,var(--danger,#dc2626) 8%,transparent)' : '';
  el.title = dup ? `「${dup.model}」は既に登録済みです（総数${dup.total}）。数を変えたい時は既存機材の「編集」から変更してください` : '';
}
// ===== 「これかも？」似た既存値の候補（カテゴリ/メーカー/型番の表記ゆれ・打ち間違い対策）=====
function _normMatch(s) {
  return String(s||'').trim().toLowerCase()
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)) // 全角英数→半角
    .replace(/[\s\-−ー_・.,／/()（）]/g, '');   // 空白・記号を除去して比較
}
function _lev(a, b) {   // レーベンシュタイン距離（打ち間違い検出用）
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({length:n+1}, (_,j)=>j), cur = new Array(n+1);
  for (let i=1;i<=m;i++) {
    cur[0] = i;
    for (let j=1;j<=n;j++) cur[j] = Math.min(prev[j]+1, cur[j-1]+1, prev[j-1] + (a[i-1]===b[j-1]?0:1));
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}
function similarCandidates(input, pool, max) {
  max = max || 6;
  const rawLower = String(input||'').trim().toLowerCase();
  const q = _normMatch(input);
  if (q.length < 1) return [];
  const seen = new Set(), scored = [];
  for (const item of pool) {
    const v = String(item||'').trim();
    if (!v || v.toLowerCase() === rawLower) continue;   // 空 or 入力そのもの → 除外
    const nv = _normMatch(v);
    if (!nv || seen.has(nv)) continue; seen.add(nv);
    let score = -1;
    if (nv === q) score = 200;                                                            // 表記ゆれ（記号/空白/全半角の違いだけ）＝最有力
    else if (q.length >= 3 && nv.length >= 2 && q.includes(nv)) score = 150 - (q.length - nv.length);  // 入力が既存を丸ごと含む
    else if (q.length >= 3 && nv.startsWith(q)) score = 120 - (nv.length - q.length);                  // 前方一致
    else if (q.length >= 3 && nv.includes(q) && (nv.length - q.length) <= Math.max(3, q.length)) score = 90 - (nv.length - q.length); // 部分一致（長さ差が小さい時だけ）
    else if (q.length >= 3) { const d = _lev(nv, q); const tol = Math.max(1, Math.floor(Math.max(nv.length, q.length) / 3)); if (d <= tol && Math.abs(nv.length - q.length) <= 2) score = 60 - d * 10; }  // 打ち間違い（長さに応じた許容）
    if (score > 0) scored.push({ v, score });
  }
  scored.sort((a,b)=>b.score-a.score);
  return scored.slice(0, max).map(x=>x.v);
}
function renderSug(field, val) {
  const cont = document.getElementById('add-'+field+'-sug');
  if (!cont) return;
  const pool = field==='cat'   ? (inv||[]).map(i=>i.cat)
             : field==='maker' ? (inv||[]).map(i=>i.maker).filter(m=>m && m!=='—')
             :                    (inv||[]).map(i=>i.model);
  const cands = similarCandidates(val, pool, 6);
  cont.innerHTML = cands.length
    ? '<span class="add-sug-label">これかも？</span>' + cands.map(c =>
        `<button type="button" class="add-sug-chip" data-v="${escHtml(c)}" onclick="pickSug('${field}',this.dataset.v)">${escHtml(c)}</button>`).join('')
    : '';
}
function pickSug(field, val) {
  const id = field==='cat' ? 'add-cat' : field==='maker' ? 'add-maker' : 'add-model';
  const el = document.getElementById(id);
  if (el) { el.value = val; el.dispatchEvent(new Event('input')); el.focus(); }
}
function clearAddSug() {
  ['cat','maker','model'].forEach(f => { const c=document.getElementById('add-'+f+'-sug'); if(c) c.innerHTML=''; });
}
function doAdd() {
  let cat=document.getElementById('add-cat').value.trim();
  if(!cat){ const cs=document.getElementById('add-cat-sel'); if(cs && cs.value.trim()) cat=cs.value.trim(); } // ドロップダウン選択がコピーされなくても拾う（その他に落ちる不具合対策）
  let maker=document.getElementById('add-maker').value.trim();
  if(!maker){ const ms=document.getElementById('add-maker-sel'); if(ms && ms.value.trim()) maker=ms.value.trim(); }
  const model=document.getElementById('add-model').value.trim();
  const total=parseInt(document.getElementById('add-qty').value);
  const note=document.getElementById('add-note').value.trim();
  if(!model||isNaN(total)||total<0){alert('型番と総在庫数（0以上）は必須です');return;}

  // ===== 編集モード：既存行を更新してスプレッドシートに保存 =====
  if (addEditRow) {
    // 型番を他の既存機材と同じに変えようとしたらブロック（重複防止）
    const dupE = addModelDuplicate(model);
    if (dupE) { alert(`「${dupE.model}」は別の機材として既に登録済みです。\n型番が他の機材と重複しないようにしてください。`); return; }
    const data = { row: addEditRow, cat: cat||'その他', maker: maker||'—', model, note, total, origModel: addEditOrigModel };
    const item = inv.find(i => i.row === addEditRow);
    if (item) { item.cat=cat||'その他'; item.maker=maker||'—'; item.model=model; item.note=note; item.total=total; item.stock=Math.max(0,total-(item.out||0)); }
    closeModal('modal-add'); render();
    gasJsonp({ action:'edit_inventory_item', data: JSON.stringify(data) }, json => {
      if (json.status==='error') { alert('⚠️ 保存できませんでした: ' + (json.message||'')); }
      setTimeout(()=>{ try{ reloadData(); }catch(_){} }, 1200);
    });
    return;
  }

  // ===== 追加モード：同じ型番があればエラーでブロック（重複追加を防止）=====
  const existing = addModelDuplicate(model);
  if (existing) {
    alert(`「${existing.model}」は既に登録済みです（総数 ${existing.total}）。\n\n同じ機材は二重に追加できません。数を変えたい場合は、その機材の「編集」から総在庫数を変更してください。`);
    return;
  }

  // ===== 似た機材が既にある場合は確認（打ち方違い・表記ゆれの二重登録を防止）=====
  const _similar = similarCandidates(model, (inv||[]).map(i=>i.model), 5);
  if (_similar.length) {
    if (!confirm(`似た機材が既に登録されています：\n・${_similar.join('\n・')}\n\n「${model}」はこれらとは別の機材として追加しますか？\n\n［OK］別物として追加する\n［キャンセル］追加しない（同じ物なら、その既存機材の「編集」から数を増やしてください）`)) return;
  }

  // ===== 追加モード：新規行を作成 =====
  inv.push({row:null,cat:cat||'その他',maker:maker||'—',model,total,stock:total,out:0,special:0,status:'IN',note});
  closeModal('modal-add'); render();
  gasJsonp({ action:'add_inventory_item', data: JSON.stringify({cat:cat||'その他',maker:maker||'—',model,note,total}) }, json => {
    if (json.status==='error') alert('⚠️ 追加できませんでした: ' + (json.message||''));
    setTimeout(()=>{ try{ reloadData(); }catch(_){} }, 1200);  // 実際の行番号を取り込む
  });
}
function deleteItem(idx) {
  const item = inv[idx];
  if(!item) return;
  if(!confirm(`「${item.model}」を在庫マスターから削除しますか？\n（この操作はスプレッドシートに保存されます）`))return;
  const row = item.row, origModel = item.model;
  inv.splice(idx,1); render();
  gasJsonp({ action:'delete_inventory_item', data: JSON.stringify({row, origModel}) }, json => {
    if (json.status==='error') alert('⚠️ 削除できませんでした: ' + (json.message||''));
    setTimeout(()=>{ try{ reloadData(); }catch(_){} }, 1200);
  });
}



function fmtDateDisp(str) {
  if (!str) return '—';
  const d = parseDate(str);
  if (!d) return String(str).replace(/　/g, ' ');
  let s = `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`;
  if (d.getHours() || d.getMinutes()) s += ` ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
  return s;
}

function showProjectDetail(project, dateKey, ev) {
  if (ev) ev.stopPropagation();
  if (dateKey && typeof dateKey === 'object') { ev = dateKey; dateKey = ''; } // 旧呼び出し互換
  const matchKey = p => (p || '（案件名未入力）') === project;
  // クリックした日(dateKey)が「搬入〜返却」の期間内に入るレコードを一致とみなす。
  // マルチデイ案件で搬入日以外の日を選んでも同じ案件の機材が出るようにし、
  // 履歴フォールバック（処理時刻や履歴明細が誤表示される原因）を防ぐ。
  const inSpan = (dOut, dRet) => {
    if (!dateKey) return true;
    const kOut = dateKeyOf(dOut);
    if (!kOut) return false;
    const kRet = dateKeyOf(dRet) || kOut;
    return kOut <= dateKey && dateKey <= kRet;
  };
  const projectItems = outItems.filter(o => matchKey(o.project) && inSpan(o.dateOut || o.date, o.returnDate || o.dateReturn));
  // 予約中の機材（itemName→model, dateReturn→returnDate に正規化）
  const resItems = (reservations || []).filter(r => matchKey(r.project) && inSpan(r.dateOut, r.dateReturn)).map(r => ({
    model: r.itemName, qty: r.qty, category: r.category, note: r.note,
    dateOut: r.dateOut, returnDate: r.dateReturn, staff: r.staff, vehicle: r.vehicle, venue: r.venue, date: r.dateOut
  }));
  const histItems = history.filter(h => matchKey(h.project)); // 履歴は搬入日が無いので案件名のみ
  const items = projectItems.length > 0 ? projectItems : (resItems.length > 0 ? resItems : histItems);
  if (!items.length) return;

  const dateOut = fmtDateDisp(items[0].dateOut || items[0].date);
  const dateRet = fmtDateDisp(items[0].returnDate || items[0].dateReturn);
  const staff   = items[0].staff || '—';
  const vehicle = items[0].vehicle || '';
  pdProject = project;
  // 編集/DLは搬入日を正とする（クリックした日が搬入日以外でも案件を正しく特定）
  pdDateKey = dateKeyOf(items[0].dateOut || items[0].date) || dateKey;
  // タイトルに搬入日を付けて同名現場を区別
  const _d = parseDate(items[0].dateOut || items[0].date);
  const _md = _d ? `（${_d.getMonth()+1}/${_d.getDate()}）` : '';

  const ownItems    = items.filter(function(o) { return o.note !== '[レンタル]' && o.note !== '(在庫管理外)'; });
  const rentalItems = items.filter(function(o) { return o.note === '[レンタル]'; });
  const freeItems   = items.filter(function(o) { return o.note === '(在庫管理外)'; });
  const makeItemRow = function(o) {
    return '<div class="proj-item-row"><span class="proj-item-name">' + escHtml(o.model||'') + '</span><span class="proj-item-qty">×' + o.qty + '</span></div>';
  };
  // エクセルの読み込み順（セクション→A-D→G-J→M-P）を保ち、カテゴリが変わったら見出しを出す
  const groupByCat = function(list) {
    let html = '', last = null;
    list.forEach(function(o) {
      const c = o.category || 'その他';
      if (c !== last) { html += '<div class="pd-cat-head">' + escHtml(c) + '</div>'; last = c; }
      html += makeItemRow(o);
    });
    return html;
  };
  const itemRows = groupByCat(ownItems) +
    (rentalItems.length ? '<div class="pd-cat-head pd-cat-rental">レンタル品</div>' + rentalItems.map(makeItemRow).join('') : '') +
    (freeItems.length ? '<div class="pd-cat-head pd-cat-free">備考（フリー機材）</div>' + freeItems.map(makeItemRow).join('') : '');

  document.getElementById('pd-project').textContent = project + _md;
  // 現場名（タイトル＝案件名とは別。あって、かつタイトルと異なる時だけ表示）
  const _venue = items[0].venue || '';
  const pdVenueEl = document.getElementById('pd-venue');
  if (pdVenueEl) {
    const _showVenue = _venue && _venue !== project;
    pdVenueEl.textContent = _venue;
    const _row = pdVenueEl.closest('.pd-venue-row');
    if (_row) _row.style.display = _showVenue ? '' : 'none';
  }
  document.getElementById('pd-staff').textContent   = staff;
  document.getElementById('pd-dateout').textContent = dateOut;
  document.getElementById('pd-dateret').textContent = dateRet;
  document.getElementById('pd-items').innerHTML     = itemRows;
  const pdVehicle = document.getElementById('pd-vehicle');
  if (pdVehicle) {
    pdVehicle.textContent = vehicle || '—';
    pdVehicle.closest('.pd-vehicle-row').style.display = vehicle ? '' : 'none';
  }
  document.getElementById('modal-project-detail').classList.add('open');
}


function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
// スマホ下部ナビの「もっと」ボトムシート（ヘッダー「⋯」= openActionSheet とは別物）
function openMoreNav()  { openModal('modal-more'); }
function closeMoreNav() { closeModal('modal-more'); }
function moreNavGo(tab) { closeMoreNav(); switchTab(tab); }

// ==================== 案件編集モーダル ====================
let epItemsState = [];
let epCreateMode = false;
let epOpId = '';   // 冪等化：この編集/新規セッションの操作ID。保存成功まで使い回し、再送されても二重登録しない
function newOpId() { return 'op_' + Date.now() + '_' + Math.random().toString(36).slice(2,10); }
// ヘッダー「エクセル投入」：記入済みの荷出しエクセルをアプリからアップロード＝Dropbox投入と同じ処理
function triggerIngestUpload() {
  const inp = document.getElementById('ingest-file-input');
  if (inp) { inp.value = ''; inp.click(); }
}
function ingestUploadFile(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (!/\.(xlsx|xls)$/i.test(file.name)) { alert('xlsx / xls ファイルを選んでください'); return; }
  if (!confirm(`「${file.name}」を投入します。\n記入済みの荷出しエクセルとして処理され、予約/持ち出し登録・荷出しリスト作成・通知まで自動で行われます。よろしいですか？`)) return;
  const btn = document.getElementById('ingest-btn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="ti ti-loader"></i> 投入中...'; }
  const reader = new FileReader();
  reader.onload = () => {
    // dataURL の "base64," 以降を取り出す
    const b64 = String(reader.result).split(',')[1] || '';
    const payload = { filename: file.name, contentB64: b64 };
    const body = JSON.stringify({ action: 'ingest_upload', data: JSON.stringify(payload) });
    console.log('[ingest_upload] POST body size:', body.length, 'file:', file.name);
    fetch(GAS_API_URL, {
      method: 'POST', mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: body
    }).catch(err => console.warn('[ingest_upload]送信警告:', err));
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-file-upload"></i> エクセル投入'; }
    alert('投入しました。30〜60秒ほどで処理が完了し、LINE/Slackに結果が通知されます。画面は自動で更新されます。\n※在庫不足やエラーの場合も通知で分かります。');
    setTimeout(() => { try { reloadData(); } catch(_){} }, 40000);
    setTimeout(() => { try { reloadData(); } catch(_){} }, 75000);
  };
  reader.onerror = () => { alert('ファイルの読み込みに失敗しました'); if (btn) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-file-upload"></i> エクセル投入'; } };
  reader.readAsDataURL(file);
}
// ヘッダー「…」その他メニュー：もっとシートと同じボトムシート動作
function openActionSheet()  { openModal('modal-actions'); }
function closeActionSheet() { closeModal('modal-actions'); }

// ===== ⑤ テーマ切替（OS追従 / 手動ライト / 手動ダーク）=====
function currentThemePref() { return localStorage.getItem('kizai_theme') || 'auto'; } // auto | light | dark
function isDarkNow() {
  const t = currentThemePref();
  if (t === 'dark') return true;
  if (t === 'light') return false;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}
function applyTheme(pref) {
  const root = document.documentElement;
  if (pref === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', pref);
  updateThemeTile();
}
function updateThemeTile() {
  const dark = isDarkNow();
  const icon = document.querySelector('#theme-tile i');
  const label = document.getElementById('theme-tile-label');
  // タップすると「今と逆」に切り替わる案内にする
  if (icon)  icon.className = 'ti ' + (dark ? 'ti-sun' : 'ti-moon');
  if (label) label.textContent = dark ? 'ライトにする' : 'ダークにする';
}
function toggleTheme() {
  // 今の見た目と逆を“手動固定”する（auto からでも確実に切り替わる）
  const target = isDarkNow() ? 'light' : 'dark';
  localStorage.setItem('kizai_theme', target);
  applyTheme(target);
}
// 起動時に保存済みテーマを即時適用（色のFOUC回避。<html>は既に存在する）
applyTheme(currentThemePref());
// OSテーマ変更に追従（auto時のみタイル表示を更新）
if (window.matchMedia) {
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(){ if (currentThemePref()==='auto') updateThemeTile(); }); } catch(_){}
}

// ===== ②/④ 在庫：固定見出しの top 位置を検索バーの高さに合わせる =====
function updateInvStickyTop() {
  const c = document.querySelector('#view-inventory .controls');
  if (c && c.offsetHeight) document.documentElement.style.setProperty('--inv-top', c.offsetHeight + 'px');
}
window.addEventListener('resize', function(){ if (currentTab === 'inventory') updateInvStickyTop(); });

// ===== ④ 先頭へ戻るボタン（下にスクロールしたら表示）=====
window.addEventListener('scroll', function() {
  const b = document.getElementById('scroll-top-btn');
  if (b) b.classList.toggle('show', window.scrollY > 500);
}, { passive: true });

// ===== ③ 引っ張って更新（pull-to-refresh）=====
function initPullToRefresh(){
  const ind = document.getElementById('ptr-indicator');
  if (!ind) return;
  let startY = 0, pulling = false, dist = 0;
  const THRESHOLD = 70, MAX = 110;
  document.addEventListener('touchstart', function(e){
    // 最上部にいる時だけ・モーダルが開いていない時だけ有効
    if (window.scrollY > 0) { pulling = false; return; }
    if (document.querySelector('.modal-backdrop.open')) { pulling = false; return; }
    startY = e.touches[0].clientY; pulling = true; dist = 0;
  }, { passive: true });
  document.addEventListener('touchmove', function(e){
    if (!pulling) return;
    dist = e.touches[0].clientY - startY;
    if (dist <= 0) { ind.classList.remove('visible','ready'); return; }
    const d = Math.min(dist, MAX);
    ind.style.top = (6 + d * 0.4) + 'px';
    ind.classList.add('visible');
    ind.classList.toggle('ready', dist >= THRESHOLD);
  }, { passive: true });
  document.addEventListener('touchend', function(){
    if (!pulling) return;
    pulling = false;
    if (dist >= THRESHOLD) {
      ind.classList.add('spinning');
      ind.querySelector('i').className = 'ti ti-refresh';
      reloadData();
      setTimeout(function(){
        ind.classList.remove('visible','ready','spinning');
        ind.querySelector('i').className = 'ti ti-arrow-down';
        ind.style.top = '6px';
      }, 1400);
    } else {
      ind.classList.remove('visible','ready');
      ind.style.top = '6px';
    }
  }, { passive: true });
}

// DOM構築後に、要素依存のUI初期化をまとめて実行（app.jsは要素より前で実行されるため）
function _initUiEnhancements(){ updateThemeTile(); initPullToRefresh(); if (currentTab === 'inventory') updateInvStickyTop(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _initUiEnhancements); else _initUiEnhancements();
// 荷だし表テンプレの最終更新日を取得して、DLボタン横に表示
function fetchTemplateUpdated() {
  const el = document.getElementById('template-updated');
  if (!el) return;
  gasJsonp({ action: 'template_meta' }, function(json) {
    if (json && json.status === 'ok' && json.updated) {
      el.innerHTML = '<i class="ti ti-file-spreadsheet" aria-hidden="true"></i> 荷だし表 ' + json.updated;
      el.title = '荷だし表テンプレの最終更新日: ' + json.updated;
      el.style.display = '';
    }
  });
}

// 現在の荷だし表テンプレをアプリからダウンロード
function downloadTemplate() {
  const btn = document.getElementById('template-dl-btn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="ti ti-loader-2 spinning"></i> 取得中…'; }
  const restore = () => { if (btn) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-file-download"></i> 荷だし表DL'; } };
  const cbName = 'tplDl_' + Date.now();
  let settled = false;
  const cleanup = () => { try { delete window[cbName]; } catch(e){} const el = document.getElementById('jsonp_' + cbName); if (el) el.remove(); };
  // GASがコールドだと数十秒かかることがある。固まったように見えないよう、途中でヒントを出し、最終的にタイムアウト＋再試行案内。
  const hint = setTimeout(() => { if (!settled && btn) btn.innerHTML = '<i class="ti ti-loader-2 spinning"></i> 取得中…(少々お待ちを)'; }, 6000);
  const timer = setTimeout(() => {
    if (settled) return; settled = true; clearTimeout(hint); cleanup(); restore();
    alert('取得に時間がかかっています。混み合っている可能性があります。もう一度お試しください。');
  }, 55000);
  window[cbName] = function(json) {
    if (settled) return; settled = true; clearTimeout(hint); clearTimeout(timer); cleanup(); restore();
    if (!json || json.status !== 'ok') { alert('取得失敗: ' + ((json && json.message) || 'エラー')); return; }
    const bytes = Uint8Array.from(atob(json.data), c => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = json.filename || '荷だし表.xlsx';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const script = document.createElement('script');
  script.id = 'jsonp_' + cbName;
  script.src = GAS_API_URL + '?action=template_download&callback=' + cbName;
  script.onerror = function() { if (settled) return; settled = true; clearTimeout(hint); clearTimeout(timer); cleanup(); restore(); alert('取得に失敗しました'); };
  document.body.appendChild(script);
}
// 荷だし表テンプレを更新（アップロード→テンプレ差し替え＋直下アーカイブ＋Slack通知）
function triggerTemplateUpload() {
  const inp = document.getElementById('template-file-input');
  if (inp) { inp.value = ''; inp.click(); }
}
function templateUploadFile(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (!/\.(xlsx|xls)$/i.test(file.name)) { alert('xlsx / xls ファイルを選んでください'); return; }
  if (!confirm(`「${file.name}」で荷だし表テンプレを更新します。\n荷出しリスト生成に使うテンプレが差し替わり、Slack/LINEに更新通知が届きます。よろしいですか？`)) return;
  const btn = document.getElementById('template-btn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="ti ti-loader"></i> 更新中...'; }
  const restore = () => { if (btn) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-file-spreadsheet"></i> 荷だし表更新'; } };
  const reader = new FileReader();
  reader.onload = () => {
    // テンプレのbase64は大きいので POST(no-cors)。レスポンスはopaqueだが完了はSlack/LINE通知で分かる
    const b64 = String(reader.result).split(',')[1] || '';
    const body = JSON.stringify({ action: 'update_template', data: JSON.stringify({ filename: file.name, contentB64: b64 }) });
    fetch(GAS_API_URL, {
      method: 'POST', mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: body
    }).catch(err => console.warn('[update_template]送信警告:', err));
    restore();
    // 最終更新日の表示を当日に即更新（送信は no-cors で結果を待てないため楽観更新）＋少し後に再取得
    try {
      const _tu = document.getElementById('template-updated');
      if (_tu) { const _n = new Date(); const _s = _n.getFullYear() + '/' + (_n.getMonth()+1) + '/' + _n.getDate(); _tu.innerHTML = '<i class="ti ti-file-spreadsheet" aria-hidden="true"></i> 荷だし表 ' + _s; _tu.title = '荷だし表テンプレの最終更新日: ' + _s; _tu.style.display = ''; }
    } catch(_e){}
    setTimeout(fetchTemplateUpdated, 4000);
    alert('荷だし表を更新しました。数秒後にSlack/LINEへ更新通知が届きます。');
  };
  reader.onerror = () => { alert('ファイルの読み込みに失敗しました'); restore(); };
  reader.readAsDataURL(file);
}
// 担当者・車両の入力候補を既存データから生成
function populateEpCandidates() {
  const src = [].concat(outItems||[], reservations||[], history||[]);
  const staffs = [...new Set(src.map(x => x.staff).filter(s => s && s !== '未入力'))];
  const vehicles = [...new Set(src.map(x => x.vehicle).filter(Boolean))];
  const sEl = document.getElementById('ep-staff-datalist');
  const vEl = document.getElementById('ep-vehicle-datalist');
  if (sEl) sEl.innerHTML = staffs.map(s => `<option value="${escHtml(s)}"></option>`).join('');
  if (vEl) vEl.innerHTML = vehicles.map(v => `<option value="${escHtml(v)}"></option>`).join('');
}
// ヘッダー「＋新規案件」：編集モーダルを空の作成モードで開く（UI/オートコンプリートを流用）
function openCreateProject() {
  warmupGas();            // 保存時のコールドスタート対策：先にGASを温める
  epOpId = newOpId();     // この新規セッションの操作ID（再送時の二重登録を防ぐ）
  epCreateMode = true;
  pdProject = '';
  pdDateKey = '';
  epItemsState = [];
  document.getElementById('ep-title').textContent = '（新規）';
  const h3 = document.querySelector('#modal-edit-project h3');
  if (h3) h3.innerHTML = '<i class="ti ti-plus" aria-hidden="true"></i> 案件を新規作成 <span id="ep-title" style="color:var(--text2);font-size:13px;margin-left:8px">（新規）</span>';
  ['ep-project','ep-staff','ep-vehicle','ep-dateout','ep-dateret'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
  populateEpCandidates();
  renderEpItems();
  openModal('modal-edit-project');
}
function openEditProject() {
  if (!pdProject) return;
  warmupGas();            // 保存時のコールドスタート対策：先にGASを温める
  epOpId = newOpId();     // この編集セッションの操作ID（再送時の二重登録を防ぐ）
  epCreateMode = false;
  populateEpCandidates();
  const h3 = document.querySelector('#modal-edit-project h3');
  if (h3) h3.innerHTML = '<i class="ti ti-edit" aria-hidden="true"></i> 案件を編集 <span id="ep-title" style="color:var(--text2);font-size:13px;margin-left:8px"></span>';
  const projectItems = outItems.filter(o => (o.project||'（案件名未入力）') === pdProject && (!pdDateKey || dateKeyOf(o.dateOut||o.date) === pdDateKey));
  const resItems = (reservations||[]).filter(r => r.project === pdProject && (!pdDateKey || dateKeyOf(r.dateOut) === pdDateKey));
  // itemName/category/maker は必ず文字列化（型番を数値入力した現場＝例「11940」でも .trim() で落ちないように）
  const rows = projectItems.length ? projectItems.map(o => ({
    kind: o.note === '[レンタル]' ? 'rental' : (o.note === '(在庫管理外)' ? 'free' : 'own'),
    category: String(o.category||''), maker: String(o.maker||''), itemName: String(o.model||''), qty: o.qty||0, note: String(o.note||'')
  })) : resItems.map(r => ({
    kind: r.note === '[レンタル]' ? 'rental' : (r.note === '(在庫管理外)' ? 'free' : 'own'),
    category: String(r.category||''), maker: String(r.maker||''), itemName: String(r.itemName||''), qty: r.qty||0, note: String(r.note||'')
  }));
  // 人員のみプレースホルダは編集画面から除外
  epItemsState = rows.filter(r => !(r.category === '人員のみ' && r.itemName === '人員のみ'));
  const src = projectItems[0] || resItems[0] || {};
  document.getElementById('ep-title').textContent = '';
  document.getElementById('ep-project').value = pdProject;
  document.getElementById('ep-staff').value = src.staff || '';
  document.getElementById('ep-vehicle').value = src.vehicle || '';
  // 生のDate文字列(例: Wed Sep 23 2026 09:00:00 GMT+0900…)は読みにくいので「2026/9/23 9:00」形式に整形して表示（再保存もparseDate/normalizeMetaDateで問題なし）
  const _dOut = src.dateOut || src.date || '';
  const _dRet = src.dateReturn || src.returnDate || '';
  document.getElementById('ep-dateout').value = _dOut ? fmtDateDisp(_dOut) : '';
  document.getElementById('ep-dateret').value = _dRet ? fmtDateDisp(_dRet) : '';
  renderEpItems();
  openModal('modal-edit-project');
}
// 自社(own)機材が在庫マスターに存在するか（バックエンド findMasterIndex と同じ照合＝完全一致→部分一致）
function epOwnInInventory(name) {
  name = String(name || '').trim();
  if (!name) return false;
  const list = inv || [];
  if (list.some(x => String(x.model || '').trim() === name)) return true;   // 完全一致
  return list.some(x => {                                                   // 部分一致（どちらかが含む）
    const kw = String(x.model || '').trim();
    return kw && (kw.indexOf(name) !== -1 || name.indexOf(kw) !== -1);
  });
}
// 型番入力欄を、自社在庫に無い場合だけ赤枠に（入力の都度・再描画なしで反映）
function epMarkNameValidity(el, i) {
  const it = epItemsState[i];
  const bad = it && it.kind === 'own' && el.value.trim() && !epOwnInInventory(el.value);
  el.style.borderColor = bad ? 'var(--danger, #dc2626)' : '';
  el.style.background  = bad ? 'color-mix(in srgb, var(--danger, #dc2626) 8%, transparent)' : '';
  el.title = bad ? '自社在庫にない機材です。候補から選ぶか、レンタル/フリーで追加してください' : '';
}
// 名前から在庫マスターの機材を取得（epOwnInInventory と同じ照合）
function epMatchInvItem(name) {
  name = String(name || '').trim();
  if (!name) return null;
  const list = inv || [];
  return list.find(x => String(x.model||'').trim() === name)
      || list.find(x => { const kw=String(x.model||'').trim(); return kw && (kw.indexOf(name)!==-1 || name.indexOf(kw)!==-1); })
      || null;
}
// 在庫消費の照合は「同じ在庫マスター品か」で厳密に判定する。
//   単純な部分一致だと「H-H 3m」(ケーブル)と「H-H 3m 8口」(電源)や「SX300」と「SX300(NL4)」など
//   “名前が部分的に被る別機材”を同一視して空きを誤計算してしまうため、マスターへ解決して同一かを見る（完全一致優先）。
function _epSameStockItem(bookingName, masterModel) {
  bookingName = String(bookingName||'').trim(); masterModel = String(masterModel||'').trim();
  if (!bookingName || !masterModel) return false;
  if (bookingName === masterModel) return true;      // 完全一致
  const a = epMatchInvItem(bookingName), b = epMatchInvItem(masterModel);
  return !!(a && b && a === b);                        // 双方を在庫マスターへ解決して同一itemなら一致
}
// 編集中の期間における、その機材の実質空き数
//   = 総数 − 特殊(修理/レンタル/不在) − この期間に重なる他の持ち出し・予約のピーク使用数
//   （編集中の案件自身の予約/持ち出しは除外）。日付未入力なら現在の空き(avail)。
function epAvailFor(name) {
  const item = epMatchInvItem(name);
  if (!item) return Infinity; // 自社在庫に無い → 型番の赤枠側で扱う
  const base = Math.max(0, (item.total||0) - (item.special||0));
  const S = parseDate((document.getElementById('ep-dateout')||{}).value);
  if (!S) return avail(item); // 搬入日未入力なら現在の空き数
  const E = parseDate((document.getElementById('ep-dateret')||{}).value) || S;
  const s0 = S.getTime(), e0 = E.getTime();
  const FAR = new Date(2999,0,1).getTime();
  const evs = [];
  const addBk = (mname, qty, dOut, dRet, proj, dk, note) => {
    if (note === '[レンタル]' || note === '(在庫管理外)') return; // レンタル/在庫外は自社在庫を消費しない
    if (!_epSameStockItem(mname, item.model)) return;
    if (proj === pdProject && (!pdDateKey || dk === pdDateKey)) return; // 編集中の案件自身は除外
    const bs = parseDate(dOut); if (!bs) return;
    const be = parseDate(dRet) || new Date(FAR);
    const bsT = bs.getTime(), beT = be.getTime();
    if (!(bsT <= e0 && s0 <= beT)) return; // 編集期間と重ならない
    const q = parseInt(qty) || 0; if (q <= 0) return;
    evs.push({ t: bsT, q: q }); evs.push({ t: beT, q: -q });
  };
  (outItems||[]).forEach(o => addBk(o.model, o.qty, o.dateOut||o.date, o.returnDate||o.dateReturn, o.project, dateKeyOf(o.dateOut||o.date), o.note));
  (reservations||[]).forEach(r => addBk(r.itemName, r.qty, r.dateOut, r.dateReturn, r.project, dateKeyOf(r.dateOut), r.note));
  ((loans&&loans.out)||[]).forEach(l => addBk(l.model, l.qty, l.dateOut, l.dateReturn, '[貸出]'+(l.peer||''), dateKeyOf(l.dateOut), ''));
  evs.sort((a,b) => (a.t - b.t) || (a.q - b.q)); // 同時刻は終了(-q)を開始(+q)より先に＝境界で瞬間的に両方数えない
  let cur = 0, peak = 0, prevT = -Infinity;
  for (const ev of evs) {
    // 区間[prevT, ev.t)の使用数は cur。編集期間(s0,e0]と重なるならピーク更新
    if (cur > peak && prevT < e0 && ev.t > s0) peak = cur;
    cur += ev.q; prevT = ev.t;
  }
  return Math.max(0, base - peak);
}
// 編集期間にその機材がかぶっている「他の現場」一覧（編集中の案件自身は除外）。保存前警告で相手を明示する用。
function epConflictPeersFor(name) {
  const item = epMatchInvItem(name);
  if (!item) return [];
  const S = parseDate((document.getElementById('ep-dateout')||{}).value);
  if (!S) return [];
  const E = parseDate((document.getElementById('ep-dateret')||{}).value) || S;
  const s0 = S.getTime(), e0 = E.getTime();
  const FAR = new Date(2999,0,1).getTime();
  const peers = [];
  const addBk = (mname, qty, dOut, dRet, proj, dk, note) => {
    if (note === '[レンタル]' || note === '(在庫管理外)') return; // レンタル/在庫外は自社在庫を消費しない
    if (!_epSameStockItem(mname, item.model)) return;
    if (proj === pdProject && (!pdDateKey || dk === pdDateKey)) return; // 自分は除外
    const bs = parseDate(dOut); if (!bs) return;
    const be = parseDate(dRet) || new Date(FAR);
    if (!(bs.getTime() <= e0 && s0 <= be.getTime())) return;
    const q = parseInt(qty) || 0; if (q <= 0) return;
    peers.push({ project: proj, qty: q });
  };
  (outItems||[]).forEach(o => addBk(o.model, o.qty, o.dateOut||o.date, o.returnDate||o.dateReturn, o.project, dateKeyOf(o.dateOut||o.date), o.note));
  (reservations||[]).forEach(r => addBk(r.itemName, r.qty, r.dateOut, r.dateReturn, r.project, dateKeyOf(r.dateOut), r.note));
  ((loans&&loans.out)||[]).forEach(l => addBk(l.model, l.qty, l.dateOut, l.dateReturn, '[貸出]'+(l.peer||''), dateKeyOf(l.dateOut), ''));
  return peers;
}
// 数量が空きを超えていたら赤枠に（own のみ対象）
function epMarkQtyValidity(el, i) {
  const it = epItemsState[i];
  const wrap = el.closest ? el.closest('.stepper') : null;
  if (!it || it.kind !== 'own' || !it.itemName || !epOwnInInventory(it.itemName)) {
    el.classList.remove('bad'); if (wrap) wrap.classList.remove('bad'); el.title=''; el.removeAttribute('max');
    if (wrap) syncStepper(el); return false;
  }
  const max = epAvailFor(it.itemName);
  const q = parseInt(el.value) || 0;
  const bad = isFinite(max) && q > max;
  el.classList.toggle('bad', bad);
  if (wrap) wrap.classList.toggle('bad', bad);
  el.title = bad ? `在庫を超えています（この期間の空き: ${max}台）` : '';
  if (isFinite(max)) el.max = max; else el.removeAttribute('max');
  if (wrap) syncStepper(el);
  return bad;
}
// 全数量欄を再検証（日付変更時などに呼ぶ）
function epRevalidateQty() {
  document.querySelectorAll('#ep-items .ep-in-qty').forEach(el => {
    const i = parseInt(el.getAttribute('data-i'));
    if (!isNaN(i)) epMarkQtyValidity(el, i);
  });
}

function renderEpItems() {
  const kindLabel = { own:'自社', rental:'レンタル', free:'フリー' };
  const invList = inv || [];
  // メーカー候補（在庫マスターの会社/メーカー一覧・重複除去）
  const makers = [...new Set(invList.map(x => x.maker).filter(Boolean))];
  const makerDatalist = `<datalist id="ep-maker-datalist">${makers.map(m => `<option value="${escHtml(m)}"></option>`).join('')}</datalist>`;
  // 全型番候補
  const allModels = [...new Set(invList.map(x => x.model).filter(Boolean))];
  const html = epItemsState.map((it, i) => {
    const showMaker = it.kind !== 'free';
    // 自社行：メーカーが入っていればそのメーカーの型番に絞った候補、無ければ全型番
    let rowModels = allModels;
    if (it.kind === 'own' && it.maker && it.maker.trim()) {
      const mk = it.maker.trim();
      const filtered = [...new Set(invList.filter(x => String(x.maker) === mk).map(x => x.model).filter(Boolean))];
      if (filtered.length) rowModels = filtered;
    }
    const modelListId = `ep-model-dl-${i}`;
    const modelDatalist = it.kind === 'own'
      ? `<datalist id="${modelListId}">${rowModels.map(m => `<option value="${escHtml(m)}"></option>`).join('')}</datalist>` : '';
    const nameListAttr  = it.kind === 'own' ? `list="${modelListId}"` : '';
    const makerListAttr = (showMaker && it.kind === 'own') ? 'list="ep-maker-datalist"' : '';
    const ownInvalid = it.kind === 'own' && it.itemName && it.itemName.trim() && !epOwnInInventory(it.itemName);
    const invalidStyle = ownInvalid ? ' style="border-color:var(--danger,#dc2626);background:color-mix(in srgb,var(--danger,#dc2626) 8%,transparent)" title="自社在庫にない機材です。候補から選ぶか、レンタル/フリーで追加してください"' : '';
    // 自社機材：この期間の実質空き数を上限に。超過は赤枠。
    const qMax = (it.kind === 'own' && it.itemName && epOwnInInventory(it.itemName)) ? epAvailFor(it.itemName) : Infinity;
    const qOver = isFinite(qMax) && (parseInt(it.qty)||0) > qMax;
    const qtyStyle = qOver ? ` style="border-color:var(--danger,#dc2626);background:color-mix(in srgb,var(--danger,#dc2626) 8%,transparent)" title="在庫を超えています（この期間の空き: ${qMax}台）"` : '';
    const qtyMaxAttr = isFinite(qMax) ? ` max="${qMax}"` : '';
    return `<div class="ep-item-row ep-item-${it.kind}" data-i="${i}">
      ${modelDatalist}
      <span class="ep-badge ep-${it.kind}">${kindLabel[it.kind]||it.kind}</span>
      ${showMaker ? `<input class="ep-in-maker" ${makerListAttr} placeholder="会社/メーカー" value="${escHtml(it.maker||'')}" oninput="epItemsState[${i}].maker=this.value" onchange="epOnMakerChange(${i},this.value)">` : ''}
      <input class="ep-in-name" ${nameListAttr}${invalidStyle} placeholder="型番/機材名" value="${escHtml(it.itemName||'')}" oninput="epItemsState[${i}].itemName=this.value;epMarkNameValidity(this,${i});epMarkQtyValidity(this.parentNode.querySelector('.ep-in-qty'),${i})" onchange="epOnNameChange(${i},this.value)">
      ${stepperHtml(`<input class="ep-in-qty step-input${qOver?' bad':''}" data-i="${i}" type="number" min="0"${qtyMaxAttr} value="${it.qty}" oninput="epItemsState[${i}].qty=parseInt(this.value)||0;epMarkQtyValidity(this,${i})">`, true)}
      <button class="btn ep-del" onclick="epDeleteItem(${i})"><i class="ti ti-trash"></i></button>
    </div>`;
  }).join('');
  document.getElementById('ep-items').innerHTML = makerDatalist + (html || '<div style="color:var(--text2);font-size:12px;padding:8px 0">（機材なし＝人員のみ現場として登録されます）</div>');
  const epCnt = document.getElementById('ep-count'); if (epCnt) epCnt.textContent = epItemsState.length ? `（${epItemsState.length}）` : '';
}
// メーカーを入れ/選んだら、その行の型番候補をそのメーカーの機材に絞り直す
function epOnMakerChange(i, val) {
  const it = epItemsState[i];
  if (!it) return;
  it.maker = val;
  if (it.kind === 'own') renderEpItems();
}
// 候補から型番を選んだら、自社機材はメーカーを在庫マスターから自動補完
function epOnNameChange(i, val) {
  const it = epItemsState[i];
  if (!it) return;
  it.itemName = val;
  if (it.kind === 'own') {
    const hit = epMatchInvItem(val);
    if (hit) {
      let needRender = false;
      if ((!it.maker || it.maker.trim() === '') && hit.maker) { it.maker = hit.maker; needRender = true; }
      if (hit.cat) it.category = hit.cat;   // ジャンルをマスターから補完（その他に落ちる不具合対策）
      if (needRender) renderEpItems();
    }
  }
}
function epAddItem(kind) {
  // 最下部だと気づかれにくいので先頭に追加
  epItemsState.unshift({ kind, category:'', maker:'', itemName:'', qty:1, note:'' });
  renderEpItems();
  // 追加行を見やすく：一覧を先頭までスクロールし入力欄にフォーカス
  const box = document.getElementById('ep-items');
  if (box) {
    box.scrollTop = 0;
    const inp = box.querySelector('.ep-item-row .ep-in-name') || box.querySelector('.ep-item-row .ep-in-maker');
    if (inp) inp.focus();
  }
}
function epDeleteItem(i) {
  epItemsState.splice(i, 1);
  renderEpItems();
}
function saveEditProject() {
  const btn = document.getElementById('ep-save-btn');
  const meta = {
    project:    document.getElementById('ep-project').value.trim(),
    staff:      document.getElementById('ep-staff').value.trim(),
    vehicle:    document.getElementById('ep-vehicle').value.trim(),
    dateOut:    document.getElementById('ep-dateout').value.trim(),
    dateReturn: document.getElementById('ep-dateret').value.trim(),
  };
  const items = epItemsState.filter(it => it.itemName && it.itemName.trim() !== '' && ((it.qty|0) > 0 || it.kind === 'rental' || it.kind === 'free'));
  // 自社機材はジャンルをマスターから確定（空のままだと保存時に「その他」になるのを防ぐ）
  items.forEach(it => {
    if (it.kind === 'own' && (!it.category || !String(it.category).trim())) {
      const hit = epMatchInvItem(it.itemName);
      if (hit && hit.cat) it.category = hit.cat;
    }
  });
  if (!meta.project) { alert('案件名は必須です'); return; }
  // 自社(own)機材で在庫マスターに無いものはブロック（在庫外はレンタル/フリーで追加してもらう）
  const badOwn = items.filter(it => it.kind === 'own' && !epOwnInInventory(it.itemName));
  if (badOwn.length) {
    alert('次の機材は自社在庫にありません。候補から選ぶか、レンタル／フリーに変更してください：\n\n・' + badOwn.map(it => it.itemName.trim()).join('\n・'));
    return;
  }
  // 自社(own)機材で在庫（この期間の空き）を超える数量はブロック（触っていない機材も含め全点検＋相手現場を明示）
  const overStock = items.filter(it => {
    if (it.kind !== 'own' || !epOwnInInventory(it.itemName)) return false;
    const m = epAvailFor(it.itemName);
    return isFinite(m) && (it.qty|0) > m;
  });
  if (overStock.length) {
    alert('次の機材は在庫（この期間の空き）を超えています。数量か日程を調整してください：\n\n'
      + overStock.map(it => {
          const peers = epConflictPeersFor(it.itemName);
          const pstr = peers.length ? `\n　↳ かぶり: ${peers.map(p => `${p.project}×${p.qty}`).join('、')}` : '';
          return `・${it.itemName.trim()}（空き ${epAvailFor(it.itemName)}台 / 入力 ${it.qty}台）${pstr}`;
        }).join('\n'));
    return;
  }
  const action = epCreateMode ? 'create_project' : 'edit_project';
  const payload = epCreateMode
    ? { meta, items }
    : { origProject: pdProject, origDateKey: pdDateKey || '', meta, items };
  const confirmMsg = epCreateMode
    ? 'この内容で新規案件を登録します。搬入日が未来なら予約、当日以降なら持ち出しとして登録され、荷出しリストも作成されます。よろしいですか？'
    : 'この内容で反映します。マスターの残在庫も差分だけ調整されます。よろしいですか？';
  if (!confirm(confirmMsg)) return;
  // JSONPで結果を受け取る（従来の no-cors では失敗が握りつぶされ、編集が黙って破棄されていた）
  console.log('[' + action + '] items:', items.length);
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="ti ti-loader"></i> 反映中…'; }
  if (!epOpId) epOpId = newOpId();
  let _epSettled = false;  // 応答が来たか（来たら30秒の裏同期はスキップ＝余計なリロードを増やさない）
  gasJsonp({ action, data: JSON.stringify(payload), opId: epOpId }, function(json) {
    _epSettled = true;
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-check"></i> 保存'; }
    json = json || {};
    if (json.status === 'ok') {
      epOpId = '';   // 成功したら操作IDを破棄（次の編集は新しいIDに）
      closeModal('modal-edit-project');
      closeModal('modal-project-detail');
      try { reloadData(); } catch(_) {}
      alert('反映しました。荷出しリストの再生成が続く場合があります（20〜40秒）。画面は自動で更新されます。');
      return;
    }
    // 時間切れ＝応答が返らなかっただけで、サーバー側は反映が続いている（＝実際にはほぼ成功している）。
    //   編集画面に戻さず閉じて、自動リロードに任せる。かぶり/在庫超過などの本当の失敗は即statusが返るのでここには来ない。
    if (json.timeout) {
      epOpId = '';
      closeModal('modal-edit-project');
      closeModal('modal-project-detail');
      try { reloadData(); } catch(_) {}
      alert('反映に時間がかかっています。バックグラウンドで処理が続いています（20〜40秒）。画面は自動で更新されるので、少し待って内容をご確認ください。');
      return;
    }
    // 失敗はここで必ず表示する（かぶり/在庫超過は理由も出す）。モーダルは開いたまま＝そのまま直せる
    if (json.conflict && json.conflict.message) {
      alert('保存できませんでした（元の内容はそのまま残っています）。\n\n' + json.conflict.message);
    } else if (json.status === 'duplicate') {
      alert(json.message || '既に登録済みです。編集で内容を変更してください。');
      closeModal('modal-edit-project');
      closeModal('modal-project-detail');
    } else {
      alert('保存できませんでした：' + (json.message || '通信エラー') + '\nもう一度お試しください。');
    }
  }, 1, 90000);   // 案件編集は再生成に時間がかかるため待ち時間を長めに（既定20秒→90秒）
  // 遅い編集（応答前にデータ反映は完了済み）向け：30秒時点でまだ応答が無ければ、裏で静かにデータだけ同期。
  //   画面は作り直さない（＝余計なリロードを増やさない）。最終的な表示更新は上の応答コールバックの reloadData が1回だけ行う。
  setTimeout(() => { if (!_epSettled) { try { fetchFromSpreadsheet(0, true); } catch(_){} } }, 30000);
}

// エラーフォルダ一覧を取得して表示
function openErrorList() {
  openModal('modal-error');
  const body = document.getElementById('error-list-body');
  body.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text2)">読み込み中...</div>';
  const cb = 'cbErrList' + Date.now();
  window[cb] = (json) => {
    delete window[cb]; s.remove();
    if (json.status !== 'ok') { body.innerHTML = '<div class="empty">取得に失敗しました：' + escHtml(json.message||'') + '</div>'; return; }
    if (!json.files.length) { body.innerHTML = '<div class="empty">エラーフォルダにファイルはありません</div>'; return; }
    body.innerHTML = json.files.map(f => `
      <div style="display:flex;align-items:center;gap:10px;padding:10px;border-bottom:1px solid var(--border)">
        <div style="flex:1;min-width:0">
          <div style="font-weight:600;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(f.name)}</div>
          <div style="font-size:11px;color:var(--text2)">${escHtml(f.modified.slice(0,10))}</div>
        </div>
        <button class="btn btn-primary" style="padding:6px 12px;font-size:12px" onclick="reingestError('${f.name.replace(/'/g,"\\'")}',this)"><i class="ti ti-rotate"></i> 再投入</button>
      </div>`).join('');
  };
  const s = document.createElement('script');
  s.src = GAS_API_URL + '?action=error_list&callback=' + cb;
  document.body.appendChild(s);
}

function reingestError(name, btn) {
  if (btn) { btn.disabled = true; btn.textContent = '処理中...'; }
  const cb = 'cbReingest' + Date.now();
  window[cb] = (json) => {
    delete window[cb]; s.remove();
    if (json.status === 'ok') {
      if (btn) { btn.textContent = '✓ 完了'; btn.classList.remove('btn-primary'); }
      setTimeout(openErrorList, 800);
    } else {
      alert('再投入に失敗：' + (json.message||''));
      if (btn) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-rotate"></i> 再投入'; }
    }
  };
  const s = document.createElement('script');
  s.src = GAS_API_URL + '?action=error_reingest&name=' + encodeURIComponent(name) + '&callback=' + cb;
  document.body.appendChild(s);
}
document.querySelectorAll('.modal-backdrop').forEach(b => {
  b.addEventListener('click', e => { if(e.target===b) b.classList.remove('open'); });
});

function exportCSV() {
  const rows=[['カテゴリ','メーカー','型番・品名','総在庫','残在庫','ステータス','備考']];
  inv.forEach(i=>rows.push([i.cat,i.maker,i.model,i.total,avail(i),calcSt(i),i.note]));
  const csv=rows.map(r=>r.map(c=>`"${c}"`).join(',')).join('\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
  a.download='機材在庫.csv'; a.click();
}

function handleFile(e) {
  const file=e.target.files[0]; if(!file) return;
  const reader=new FileReader();
  reader.onload=ev=>{
    try {
      const wb=XLSX.read(ev.target.result,{type:'binary'});
      const wsName=wb.SheetNames.includes('受注書_A4横')?'受注書_A4横':wb.SheetNames[0];
      const ws=wb.Sheets[wsName];
      const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:''});

      const projectName=String(rows[2]?.[2]||'').trim();
      const staff=String(rows[3]?.[14]||'').trim();
      const dateOut=String(rows[4]?.[2]||'').trim();
      const dateReturn=String(rows[4]?.[8]||'').trim();

      const equipmentList=[];
      for(let i=6;i<rows.length;i++){
        const row=rows[i];
        const itemName=String(row[4]||'').trim();
        const qtyRaw=row[10]!==''?row[10]:row[11];
        const qty=parseInt(qtyRaw)||0;
        const category=String(row[0]||'').trim();
        const note=String(row[12]||'').trim();
        if(!itemName||qty<=0) continue;
        equipmentList.push({category,itemName,qty,note});
      }

      if(!equipmentList.length){
        alert('数量が入力された機材が見つかりませんでした。');
        return;
      }

      const now=new Date().toLocaleString('ja-JP');
      const notFound=[];
      let appliedCount=0;

      equipmentList.forEach(eq=>{
        const masterIdx=inv.findIndex(item=>
          item.model.includes(eq.itemName)||eq.itemName.includes(item.model)
        );
        if(masterIdx===-1){notFound.push(eq.itemName);return;}
        const item=inv[masterIdx];
        const av=avail(item);
        const applyQty=Math.min(eq.qty,av);
        if(applyQty<=0){notFound.push(`${eq.itemName}（在庫不足）`);return;}
        item.out+=applyQty;
        outItems.push({
          id:Date.now()+masterIdx, invIdx:masterIdx,
          model:`${item.maker} ${item.model}`,
          qty:applyQty, project:projectName||'（未入力）',
          staff:staff||'（未入力）', returnDate:dateReturn||'', date:now,
        });
        history.push({
          date:now, project:projectName||'（未入力）', staff:staff||'（未入力）',
          model:`${item.maker} ${item.model}`, qty:applyQty, action:'OUT',
          note:dateReturn?`返却予定:${dateReturn}`:'',
        });
        appliedCount++;
      });

      render();

      let msg=`✅ 受注書を読み込みました\n\n`;
      msg+=`案件名: ${projectName||'（未入力）'}\n`;
      msg+=`担当者: ${staff||'（未入力）'}\n`;
      msg+=`持出予定: ${dateOut||'（未入力）'}\n`;
      msg+=`返却予定: ${dateReturn||'（未入力）'}\n\n`;
      msg+=`反映した機材: ${appliedCount}件`;
      if(notFound.length>0) msg+=`\n\n⚠️ マスターで見つからなかった機材:\n${notFound.join('\n')}`;
      alert(msg);

    } catch(err){ alert('ファイルの読み込みに失敗しました。\nエラー: '+err.message); }
  };
  reader.readAsBinaryString(file);
  e.target.value='';
}

// ============================================================
// スプレッドシートから在庫データを取得（JSONP）
// ============================================================
let _loadingStart = Date.now();
function showLoading(on) {
  const el = document.getElementById('loading-screen');
  if (!el) return;
  if (on) {
    // 再試行時などにエラー表示が残らないよう、毎回スピナーに戻す
    el.innerHTML = '<div class="spinner"></div><div class="loading-label">読み込み中...</div>';
    _loadingStart = Date.now();
    el.classList.remove('hidden');
  } else {
    const elapsed = Date.now() - _loadingStart;
    const delay = Math.max(0, 800 - elapsed);
    setTimeout(() => el.classList.add('hidden'), delay);
  }
}

// ============================================================
// 起動を一瞬にするためのデータキャッシュ（前回の在庫を即表示→裏で最新に差し替え）
//   ※GASのコールドスタート(10〜22秒)を体感ゼロにするのが目的。鮮度は「最終更新/更新中」で明示。
// ============================================================
const _CACHE_KEY = 'kizai_data_cache_v1';
try { localStorage.removeItem('kizai_data_cache'); } catch(e) {} // 旧キー掃除
let _lastDataTs = 0;
function saveDataCache(json) {
  try {
    localStorage.setItem(_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), json: {
      inventory: json.inventory, out: json.out, specialItems: json.specialItems,
      reservations: json.reservations, loans: json.loans, conflicts: json.conflicts,
      rentalRanking: json.rentalRanking
    }}));
  } catch(e) {}
}
function loadDataCache() {
  try { const raw = localStorage.getItem(_CACHE_KEY); if (!raw) return null; const o = JSON.parse(raw); return (o && o.json && o.json.inventory) ? o : null; } catch(e) { return null; }
}
// 「最終更新 HH:MM」「更新中…」の表示（ヘッダーのタイトル横）
function setLastUpdated(ts, updating) {
  if (ts) _lastDataTs = ts;
  const el = document.getElementById('last-updated'); if (!el) return;
  const t = _lastDataTs ? new Date(_lastDataTs) : null;
  const hhmm = t ? (t.getHours() + ':' + String(t.getMinutes()).padStart(2, '0')) : '';
  if (updating) {
    el.style.display = '';
    el.innerHTML = '<i class="ti ti-loader-2 spinning" aria-hidden="true"></i> データ更新中…' + (hhmm ? ` <span style="opacity:.6">最終 ${hhmm}</span>` : '');
  } else if (hhmm) {
    el.style.display = '';
    el.innerHTML = '<i class="ti ti-refresh" aria-hidden="true"></i> データ更新 ' + hhmm;
  } else {
    el.style.display = 'none';
    el.textContent = '';
  }
}

function applyData(json) {
  if (json.inventory && json.inventory.length > 0) {
    inv = json.inventory.map(function(r) {
      const total  = parseInt(r.total) || 0;
      const stock  = parseInt(r.stock) || 0;
      const out    = parseInt(r.out)   || 0;
      const status = String(r.status || 'IN');
      const isSpecial = ['修理中','レンタル中','長期不在'].includes(status);
      const special = isSpecial ? Math.max(0, total - stock - out) : 0;
      return {
        row:     r.row || null,
        cat:     String(r.cat   || ''),
        maker:   String(r.maker || ''),
        model:   String(r.model || ''),
        note:    String(r.note  || ''),
        total:   total,
        out:     out,
        special: special,
        status:  status,
        // 拠点間 在庫連動（バッジ表示用）
        lentOut:      parseInt(r.lentOut)  || 0,
        lentTo:       String(r.lentTo || ''),
        borrowed:     parseInt(r.borrowed) || 0,
        borrowedFrom: String(r.borrowedFrom || ''),
        synthetic:    !!r.synthetic,
      };
    });
  }

  if (json.out && json.out.length > 0) {
    outItems = json.out
      .filter(function(r) { return r.model && String(r.model) !== ''; })
      .map(function(r, i) {
        const rModel = String(r.model || '');
        const invIdx = inv.findIndex(function(item) {
          const iModel = String(item.model || '');
          return rModel.includes(iModel) || iModel.includes(rModel);
        });
        return {
          id:         i,
          invIdx:     invIdx >= 0 ? invIdx : 0,
          model:      rModel,
          qty:        parseInt(r.qty) || 0,
          project:    String(r.project    || ''),
          staff:      String(r.staff      || ''),
          category:   String(r.category   || ''),
          dateOut:    String(r.dateOut    || ''),
          returnDate: String(r.dateReturn || ''),
          date:       String(r.date       || ''),
          vehicle:    String(r.vehicle    || ''),
          note:       String(r.note       || ''),
          maker:      String(r.maker      || ''),
        };
      });

    history = outItems.map(function(o) {
      return {
        date:    o.date,
        project: o.project,
        staff:   o.staff,
        model:   o.model,
        qty:     o.qty,
        action:  'OUT',
        note:    o.returnDate ? '返却予定:' + o.returnDate : '',
      };
    });
  }

  if (json.loadChecks) loadChecks = buildLoadCheckSet(json.loadChecks);
  itemFlags = json.itemFlags ? buildItemFlagMap(json.itemFlags) : {};
  if (json.memos) { memos = buildMemoMap(json.memos); applyMemoPending(); }
  if (json.reservations) {
    reservations = json.reservations;
    if (!_bgRefresh && currentTab === 'reserve') renderReservations();
  }

  if (!_bgRefresh && currentTab === 'out') renderOut();

  rentalRanking = json.rentalRanking || [];
  conflicts = json.conflicts || [];
  // 拠点間 貸し借り（後方互換：旧形式の配列/未定義も吸収）
  if (json.loans && !Array.isArray(json.loans)) {
    loans = { out: json.loans.out || [], in: json.loans.in || [] };
  } else {
    loans = { out: [], in: [] };
  }
  renderConflictBanner();
  if (!_bgRefresh && currentTab === 'dashboard') renderDashboard();

  // action=all は履歴を返さない（初回表示の高速化）。互換のため来ていればマージ。
  if (json.history && json.history.length > 0) mergeGasHistory(json.history);
}

// サーバー履歴の累積（古い→新しい順）。ページングで継ぎ足す。
let _gasHist = [];
// GAS履歴（action=history・新しい順ページ）を累積し、ローカルOUT履歴とマージして history に反映
function mergeGasHistory(arr, more) {
  const page = (arr || []).map(function(h) {
    return {
      date:     h.date     || '',
      project:  h.project  || '',
      staff:    h.staff    || '',
      model:    h.model    || '',
      qty:      parseInt(h.qty) || 0,
      action:   h.action   || 'OUT',
      note:     h.note     || '',
      category: h.category || '',
      kind:     h.kind     || '',
      maker:    h.maker    || '',
    };
  });
  const pageOld = page.slice().reverse();                 // サーバーは新しい順→古い順に直す
  _gasHist = more ? pageOld.concat(_gasHist) : pageOld;   // 追加分(より古い)は前に継ぎ足す
  const gasKeys = new Set(_gasHist.map(function(h) { return h.date + h.model; }));
  // history に残っているローカル専用行（まだサーバーに無い当セッションの操作）だけ後ろに保持
  const localOnly = history.filter(function(h) { return !gasKeys.has(h.date + h.model); });
  history = _gasHist.concat(localOnly);
}

// 履歴タブを開いた時だけGASから履歴を取得（action=all から分離）
let _historyFetching = false;
let _historyLoaded = false;
let _histHasMore = false;
let _histTotal = 0;
let _histOffset = 0;
const HIST_PAGE = 600;   // 1ページの件数（直近だけ即表示→必要なら「さらに読み込む」）
function fetchHistory(more) {
  if (!GAS_API_URL || GAS_API_URL === 'ここにGASのURLを貼り付け') { renderHistory(); return; }
  if (_historyFetching) return;
  if (more && !_histHasMore) return;
  _historyFetching = true;
  const cont = document.getElementById('hist-container');
  if (more) {
    const b = document.getElementById('hist-more-btn');
    if (b) { b.disabled = true; b.innerHTML = '<i class="ti ti-loader"></i> 読み込み中...'; }
  } else if (cont && !_historyLoaded) {
    // 初回だけローディング表示。再取得は裏で差し替え。
    cont.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text2)">履歴を読み込み中...</div>';
  }
  const offset = more ? _histOffset : 0;
  if (!more) { _gasHist = []; _histOffset = 0; _histAllLoaded = false; }   // 新規取得はリセット
  const cb = 'histCb_' + Date.now();
  window[cb] = function(json) {
    delete window[cb];
    const el = document.getElementById('jsonp_' + cb); if (el) el.remove();
    _historyFetching = false;
    if (json && json.status === 'ok' && json.history) {
      mergeGasHistory(json.history, more);
      _historyLoaded = true;
      _histTotal = json.total || _gasHist.length;
      _histHasMore = !!json.hasMore;
      _histOffset = offset + json.history.length;
    }
    if (currentTab === 'history') renderHistory();
  };
  const s = document.createElement('script');
  s.id = 'jsonp_' + cb;
  s.src = GAS_API_URL + '?action=history&limit=' + HIST_PAGE + '&offset=' + offset + '&callback=' + cb;
  s.onerror = function() { delete window[cb]; s.remove(); _historyFetching = false; if (currentTab === 'history') renderHistory(); };
  document.body.appendChild(s);
}

// 全履歴を一度だけ取得（検索は全期間を対象にしたいので検索語が入った時に使う）
let _histAllLoaded = false;
function fetchAllHistory() {
  if (!GAS_API_URL || GAS_API_URL === 'ここにGASのURLを貼り付け') return;
  if (_historyFetching || _histAllLoaded) return;
  _historyFetching = true;
  const cb = 'histAllCb_' + Date.now();
  window[cb] = function(json) {
    delete window[cb];
    const el = document.getElementById('jsonp_' + cb); if (el) el.remove();
    _historyFetching = false;
    if (json && json.status === 'ok' && json.history) {
      mergeGasHistory(json.history, false);   // 全件で置き換え
      _historyLoaded = true; _histAllLoaded = true;
      _histTotal = json.total || _gasHist.length;
      _histHasMore = false;
      _histOffset = json.history.length;
    }
    if (currentTab === 'history') renderHistory();
  };
  const s = document.createElement('script');
  s.id = 'jsonp_' + cb;
  s.src = GAS_API_URL + '?action=history&callback=' + cb;   // limit未指定=全件
  s.onerror = function() { delete window[cb]; s.remove(); _historyFetching = false; };
  document.body.appendChild(s);
}

// 履歴検索：検索語があってサーバーに未取得の古い履歴が残っていれば、全件を取り寄せてから描画
function onHistSearch() {
  const q = (document.getElementById('hist-srch')?.value || '').trim();
  if (q && _histHasMore && !_histAllLoaded && !_historyFetching) fetchAllHistory();
  renderHistory();
}

// ===== 現場（案件）で履歴を絞り込む：現場を選ぶとその現場の全期間の履歴だけを表示 =====
let _histProjectFilter = '';
let _histProjListSig = '';
function buildHistProjectList() {
  const dl = document.getElementById('hist-project-list');
  if (!dl) return;
  const set = new Set();
  for (const h of history) {
    if (!h || !h.project) continue;
    if (h.kind === '拠点間') continue;
    set.add(String(h.project).trim());
  }
  const sig = String(set.size);
  if (sig === _histProjListSig) return; // 件数が変わらなければ作り直さない（描画のたびの再構築を避ける）
  _histProjListSig = sig;
  const list = [...set].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ja'));
  dl.innerHTML = list.map(p => `<option value="${escHtml(p)}"></option>`).join('');
}
function ensureAllHistoryForPicker() {
  // 現場ピッカーを使う時は全期間を対象にしたいので、未取得の古い履歴があれば全件取り寄せる
  if (!_histAllLoaded && !_historyFetching && _histHasMore) fetchAllHistory();
}
function onHistProjectPick() {
  const v = (document.getElementById('hist-project')?.value || '').trim();
  _histProjectFilter = v;
  const clr = document.getElementById('hist-clear-project');
  if (clr) clr.style.display = v ? '' : 'none';
  // 全期間を確実に対象にする（取得完了時に自動で再描画される）
  if (v && !_histAllLoaded && !_historyFetching && _histHasMore) fetchAllHistory();
  renderHistory();
}
function clearHistProject() {
  _histProjectFilter = '';
  const i = document.getElementById('hist-project'); if (i) i.value = '';
  const clr = document.getElementById('hist-clear-project'); if (clr) clr.style.display = 'none';
  renderHistory();
}

// 拠点間 貸し借りの履歴を取得（貸し借りタブを開いた時）
function fetchLoanHistory() {
  if (!GAS_API_URL || GAS_API_URL === 'ここにGASのURLを貼り付け') { if (currentTab==='loan') renderLoanTab(); return; }
  if (_loanHistFetching) return;
  _loanHistFetching = true;
  const cb = 'loanHistCb_' + Date.now();
  window[cb] = function(json) {
    delete window[cb];
    const el = document.getElementById('jsonp_' + cb); if (el) el.remove();
    _loanHistFetching = false;
    if (json && json.status === 'ok' && Array.isArray(json.loanHistory)) { loanHistory = json.loanHistory; _loanHistLoaded = true; }
    if (currentTab === 'loan') renderLoanTab();
  };
  const s = document.createElement('script');
  s.id = 'jsonp_' + cb;
  s.src = GAS_API_URL + '?action=loan_history&callback=' + cb;
  s.onerror = function() { delete window[cb]; s.remove(); _loanHistFetching = false; if (currentTab === 'loan') renderLoanTab(); };
  document.body.appendChild(s);
}

function fetchFromSpreadsheet() {
  if (!GAS_API_URL || GAS_API_URL === 'ここにGASのURLを貼り付け') {
    render();
    showLoading(false);
    return;
  }

  // ※重いDropboxのシフト表(shift_file/staff_shift_file)は起動時に同時発火しない。
  //   GASは同一デプロイへの同時実行を直列化するため、action=all と競合して開くのが遅くなる。
  //   → action=all を最優先で取得し、スタッフシフトは成功後に読む（下の callback）。
  const _retry = arguments[0] || 0;
  const _bg = arguments[1] || false; // true=自動更新(バックグラウンド)。履歴タブは再取得しない
  if (_retry === 0) setLastUpdated(null, true); // 取得中は「更新中…」（キャッシュ表示中でも分かるように）
  const cbName = 'gasCallback_' + Date.now();
  let settled = false;
  const script = document.createElement('script');
  const cleanup = function() {
    try { delete window[cbName]; } catch(e) {}
    if (script && script.parentNode) script.remove();
  };
  // 通信エラー/タイムアウト/status!=ok 時：まだ一度も読めていなければ自動リトライ、
  // 数回ダメならエラー表示。空表示のまま放置しない。
  const onFail = function() {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    cleanup();
    if (_retry < 2) {
      setTimeout(function() { fetchFromSpreadsheet(_retry + 1, _bg); }, 1500); // ローディング表示は維持したまま再試行
    } else {
      showLoading(false);
      setLastUpdated(null, false); // 「更新中…」を止める（キャッシュ表示のまま最終更新時刻を残す）
      if (!dataLoaded) showLoadError(); else render();
    }
  };
  const timer = setTimeout(onFail, 35000); // 応答が来ない/GASコールド時の保険（東京はコールドで20秒超あり→余裕を持たせる）

  window[cbName] = function(json) {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    cleanup();
    if (json && json.status === 'ok') {
      _bgRefresh = _bg;             // 自動更新中は再描画を抑止（applyData内の描画も含む）
      applyData(json);
      dataLoaded = true;
      saveDataCache(json);              // 次回起動で即表示するため保存
      setLastUpdated(Date.now(), false); // 「最終更新 HH:MM」
      if (_bg) {
        // 自動更新（バックグラウンド）：見ている画面は作り直さない。件数だけ静かに更新。
        //   最新の一覧は、タブ切替・手動更新・操作後の更新で反映される。
        try { renderStats(); } catch(_) {}
      } else {
        render();
        if (currentTab === 'dashboard') renderDashboard();
        if (currentTab === 'history') fetchHistory(); // 履歴は手動更新/タブ再表示の時だけ最新化
        // アプリが使える状態になってから、重いシフト/スケジュール表を読む（ホーム表示用・GAS競合回避）。
        // スタッフ→現場の順にずらして取得（同一GASのDropbox往復が重なるのを避ける）。自動更新では再取得しない＝画面が動かない。
        setTimeout(function() {
          if (currentTab === 'all' || currentTab === 'dashboard') {
            fetchStaffShiftFile();
            setTimeout(function(){ if (currentTab === 'all') fetchShiftFile(); }, 700);
          }
        }, 300);
      }
      _bgRefresh = false;
      showLoading(false);
    } else {
      onFail(); // status=error 等はリトライ扱い
    }
  };

  script.id = 'jsonp_' + cbName;
  script.src = GAS_API_URL + '?action=all&callback=' + cbName;
  script.onerror = onFail;
  document.body.appendChild(script);
}

// 読み込み失敗時：空表示ではなく再試行ボタンを出す（ローディング画面を流用）
function showLoadError() {
  const el = document.getElementById('loading-screen');
  if (!el) return;
  el.innerHTML = '<div style="text-align:center;padding:24px;max-width:300px">'
    + '<div style="font-size:40px;margin-bottom:10px">📡</div>'
    + '<div style="font-size:14px;color:var(--text);line-height:1.6;margin-bottom:18px">データの読み込みに失敗しました。<br>通信環境を確認して、もう一度お試しください。</div>'
    + '<button class="btn btn-primary" onclick="reloadData()"><i class="ti ti-refresh" aria-hidden="true"></i> 再試行</button></div>';
  el.classList.remove('hidden');
}


// ============================================================
// ダッシュボード（カレンダー＋レポート）
// ============================================================
let calOffset = 0; // 今月からの月オフセット

function changeCalMonth(delta) {
  calOffset = Math.max(-6, Math.min(6, calOffset + delta));
  if (currentTab === 'all') renderTopPage();
  else renderDashboard();
}

function renderConflictBanner() {
  const el = document.getElementById('conflict-banner');
  if (!el) return;
  if (!conflicts || !conflicts.length) { el.innerHTML = ''; return; }
  const items = conflicts.map(c => `${escHtml(c.model)}（${c.shortage}不足）`).join('、');
  el.innerHTML = `<div class="conflict-alert" onclick="openConflictModal()"><i class="ti ti-alert-triangle"></i> <strong>予約重複で在庫超過：</strong>${items}<span style="opacity:.75"> — タップで詳細</span></div>`;
}

// 在庫超過（予約重複）の詳細をモーダルで表示（旧ダッシュボードの代替）
function openConflictModal() {
  const body = document.getElementById('conflict-detail-body');
  if (!body) return;
  if (!conflicts || !conflicts.length) {
    body.innerHTML = '<div style="color:var(--text2);padding:8px 0">現在、在庫超過はありません。</div>';
  } else {
    body.innerHTML = conflicts.map(c => `
      <div style="padding:10px 2px;border-bottom:0.5px solid var(--border)">
        <div style="font-weight:700;font-size:14px">${escHtml(c.model)} <span style="color:var(--danger-text)">必要${c.peak} / 総数${c.total}（${c.shortage}個不足）</span></div>
        ${(c.bookings||[]).map(b => `<div style="font-size:12px;color:var(--text2);margin-top:3px">・${escHtml(b.project||'（未入力）')} ×${b.qty}　${escHtml(fmtDateDisp(b.dateOut))} 〜 ${escHtml(fmtDateDisp(b.dateReturn))}</div>`).join('')}
      </div>`).join('');
  }
  openModal('modal-conflict');
}

// カレンダーの「+N件」タップ：その日の予定を一覧表示。項目タップで個別詳細へ
function openCalDayModal(dateKey, e) {
  if (e) e.stopPropagation();
  const y = parseInt(dateKey.slice(0,4)), m = parseInt(dateKey.slice(4,6))-1, d = parseInt(dateKey.slice(6,8));
  const day = new Date(y, m, d); day.setHours(0,0,0,0);
  const nextDay = new Date(y, m, d+1); nextDay.setHours(0,0,0,0);
  const parse = (v) => { const dd = parseDate(v); return dd ? dd : null; };
  const inSpan = (src) => {
    const s = parse(src.dateOut || src.date); if (!s) return false;
    const e2 = parse(src.dateReturn || src.returnDate) || s;
    const sd = new Date(s.getFullYear(), s.getMonth(), s.getDate());
    const ed = new Date(e2.getFullYear(), e2.getMonth(), e2.getDate());
    return sd <= day && day <= ed;
  };
  // 案件単位で集約（機材が複数行あっても1件）
  const byKey = new Map();
  const push = (src, kind) => {
    if (!inSpan(src)) return;
    const proj = (src.project || '（案件名未入力）');
    const dOutRaw = src.dateOut || src.date || '';
    const dOutKey = dateKeyOf(dOutRaw) || '';
    const key = proj + '|' + dOutKey;
    if (byKey.has(key)) return;
    byKey.set(key, {
      project: proj,
      dateOut: dOutRaw, dateReturn: src.dateReturn || src.returnDate || '',
      dateOutKey: dOutKey, staff: src.staff || '', vehicle: src.vehicle || '', kind,
    });
  };
  (outItems || []).forEach(o => push(o, 'out'));
  (reservations || []).forEach(r => push(r, 'res'));
  const items = [...byKey.values()].sort((a,b) => {
    const ka = a.dateOutKey || '', kb = b.dateOutKey || '';
    return ka.localeCompare(kb);
  });
  document.getElementById('cal-day-title').textContent = `${y}年${m+1}月${d}日 の予定（${items.length}件）`;
  const body = document.getElementById('cal-day-body');
  if (!items.length) {
    body.innerHTML = '<div style="color:var(--text2);padding:12px 0">この日に予定はありません。</div>';
  } else {
    body.innerHTML = items.map(it => {
      const kindBadge = it.kind === 'out'
        ? '<span class="badge s-danger" style="font-size:10px">持ち出し中</span>'
        : '<span class="badge s-info" style="font-size:10px">予約</span>';
      const vc = vehicleClass(it.vehicle);
      const vs = vehicleChipStyle(it.vehicle);
      const veh = it.vehicle ? `<span class="cal-event ${vc}" style="font-size:10px;padding:1px 6px;height:auto;line-height:1.2;${vs}">${escHtml(it.vehicle)}</span>` : '';
      const dateRange = `${escHtml(fmtDateDisp(it.dateOut))} 〜 ${escHtml(fmtDateDisp(it.dateReturn))}`;
      return `
        <div style="padding:10px 4px;border-bottom:0.5px solid var(--border);cursor:pointer" onclick="closeModal('modal-cal-day');showProjectDetail('${it.project.replace(/'/g,"\\'")}','${it.dateOutKey}')">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">${kindBadge}${veh}</div>
          <div style="font-weight:700;font-size:14px">${escHtml(it.project)}</div>
          <div style="font-size:12px;color:var(--text2);margin-top:2px">${dateRange}${it.staff ? ' ・ 担当: ' + escHtml(it.staff) : ''}</div>
        </div>`;
    }).join('');
  }
  openModal('modal-cal-day');
}

function renderDashboard() {
  const container = document.getElementById('dashboard-container');
  if (!container) return;

  // カレンダーデータ作成
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
  const year = base.getFullYear();
  const month = base.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month+1, 0).getDate();

  // 案件を日付マップに（持ち出し中＋履歴）
  const dateMap = {};
  const pushEntry = (key, proj, vehicle, category, span, sortKey) => {
    if (!dateMap[key]) dateMap[key] = [];
    let existing = dateMap[key].find(e => e.proj === proj);
    if (!existing) {
      existing = { proj, vehicle: vehicle || '', cats: new Set(), span: span || 'single', sortKey: sortKey || 0 };
      dateMap[key].push(existing);
    } else if (span) {
      existing.span = span;
    }
    if (category) existing.cats.add(category);
  };
  // 期間を日ごとに分割して pushEntry する（開始日=start, 終了日=end, 中間=mid）
  const spanDays = (dOut, dRet, proj, vehicle, category) => {
    const start = new Date(dOut.getFullYear(), dOut.getMonth(), dOut.getDate());
    const end = dRet ? new Date(dRet.getFullYear(), dRet.getMonth(), dRet.getDate()) : start;
    if (end < start) return spanDays(dOut, null, proj, vehicle, category);
    const sortKey = start.getTime();  // 開始日でソートすると帯が同じ高さで並ぶ
    let first = true;
    for (let cur = new Date(start); cur <= end; cur.setDate(cur.getDate()+1)) {
      const isLast = (cur.getTime() === end.getTime());
      const span = (first && isLast) ? 'single' : (first ? 'start' : (isLast ? 'end' : 'mid'));
      const key = cur.getFullYear() + '-' + (cur.getMonth()+1) + '-' + cur.getDate();
      pushEntry(key, proj, vehicle, category, span, sortKey);
      first = false;
    }
  };
  history.forEach(h => {
    if (!h.project) return;
    const d = parseDate(h.date);
    if (!d) return;
    const key = d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate();
    pushEntry(key, h.project, h.vehicle || '', h.category || '', 'single', d.getTime());
  });
  outItems.forEach(o => {
    const dOut = parseDate(o.dateOut || o.date);
    if (!dOut) return;
    const dRet = parseDate(o.returnDate || o.dateReturn) || dOut;
    spanDays(dOut, dRet, o.project || '（案件名未入力）', o.vehicle || '', o.category || '');
  });
  // 各日のイベントを開始日順にソート（複数日案件が上に来る／同じ高さで揃う）
  Object.values(dateMap).forEach(arr => arr.sort((a, b) => (a.sortKey||0) - (b.sortKey||0)));

  // 在庫不足ランキング（shortageDataから）
  const top10 = Object.entries(shortageData)
    .sort((a,b) => b[1]-a[1])
    .slice(0, 10);
  const maxFreq = top10.length ? top10[0][1] : 1;

  const monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  const dayNames = ['日','月','火','水','木','金','土'];

  // カレンダーHTML
  let calCells = '';
  dayNames.forEach(d => {
    calCells += `<div class="cal-head">${d}</div>`;
  });
  // 日曜始まりカレンダー：firstDay(0=日..6=土)ぶんの空セルを詰める
  for (let i = 0; i < firstDay; i++) {
    calCells += `<div class="cal-cell empty"></div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const key = year + '-' + (month+1) + '-' + d;
    const events = dateMap[key] || [];
    const isToday = d === now.getDate() && month === now.getMonth() && year === now.getFullYear();
    const maxShow = 3;
    const eventDots = events.map(function(ev) {  // 全ての現場を表示（上限なし）
      const proj = ev.proj;
      const isPersonOnly = ev.cats && ev.cats.size > 0 && [...ev.cats].every(c => c === '人員のみ');
      const rawLabel = proj.length > 8 ? proj.slice(0,8)+'…' : proj;
      // 複数日案件は先頭日と末尾日にラベル表示、中間だけ空白（帯感を保ちつつ視認性UP）
      const showLabel = (ev.span !== 'mid');
      const label = showLabel ? (isPersonOnly ? '👤 ' + rawLabel : rawLabel) : '';
      const spanClass = ev.span ? 'cal-span-' + ev.span : '';
      const _dk = year + String(month+1).padStart(2,'0') + String(d).padStart(2,'0');
      const vc = vehicleClass(ev.vehicle);
      const vs = vehicleChipStyle(ev.vehicle);
      return '<div class="cal-event ' + vc + ' ' + spanClass + '" data-project="' + proj.replace(/"/g,'&quot;') + '" data-datekey="' + _dk + '" onclick="showProjectDetail(this.dataset.project,this.dataset.datekey,event)" style="cursor:pointer;' + vs + '">' + label + '</div>';
    }).join('');
    const overflow = events.length > maxShow ? `<div class="cal-more">+${events.length - maxShow}</div>` : '';
    const dowIdx = new Date(year, month, d).getDay();
    const isHol = isJpHoliday(year, month+1, d);
    const dowCls = (isHol || dowIdx === 0) ? ' sun' : (dowIdx === 6 ? ' sat' : '');
    calCells += `<div class="cal-cell${isToday ? ' today' : ''}${events.length ? ' has-event' : ''}${dowCls}${isHol?' holiday':''}">
      <span class="cal-day"><span class="cal-day-num">${d}</span></span>
      ${eventDots}${overflow}
    </div>`;
  }

  // レポートHTML
  const reportRows = top10.length ? top10.map(([model, count], i) => {
    const pct = Math.round(count / maxFreq * 100);
    return `<div class="rep-row">
      <span class="rep-rank">${i+1}</span>
      <span class="rep-name">${model}</span>
      <div class="rep-bar-wrap">
        <div class="rep-bar" style="width:${pct}%"></div>
      </div>
      <span class="rep-count">${count}回</span>
    </div>`;
  }).join('') : `<div style="text-align:center;padding:2rem;color:var(--text2);font-size:13px">在庫不足の記録がありません</div>`;

  // レンタル品ランキング（自社以外から借りた機材。拠点間貸出は除外）
  const rentTop = (rentalRanking || []).slice(0, 10);
  const rentMax = rentTop.length ? rentTop[0].count : 1;
  const rentRows = rentTop.length ? rentTop.map((r, i) => {
    const pct = Math.round(r.count / rentMax * 100);
    return `<div class="rep-row">
      <span class="rep-rank">${i+1}</span>
      <span class="rep-name">${escHtml(r.model)}${r.companies?`<span style="color:var(--text2);font-size:10px"> / ${escHtml(r.companies)}</span>`:''}</span>
      <div class="rep-bar-wrap"><div class="rep-bar" style="width:${pct}%;background:var(--warn-text)"></div></div>
      <span class="rep-count">${r.count}回</span>
    </div>`;
  }).join('') : `<div style="text-align:center;padding:2rem;color:var(--text2);font-size:13px">レンタルの記録がありません</div>`;

  // 予約重複（在庫超過）アラート
  const conflictCard = (conflicts && conflicts.length) ? `
    <div class="dash-card" style="margin-bottom:14px;border:1px solid var(--danger-text)">
      <div class="dash-card-head" style="color:var(--danger-text)">
        <i class="ti ti-alert-triangle" aria-hidden="true"></i>
        <span>予約重複で在庫超過（${conflicts.length}件）</span>
      </div>
      <div style="font-size:11px;color:var(--text2);padding:0 4px 6px">同じ機材を期間（日時）が重なって予約/持ち出ししています</div>
      ${conflicts.map(c => `
        <div style="padding:8px 4px;border-bottom:0.5px solid var(--border)">
          <div style="font-weight:700;font-size:13px">${escHtml(c.model)} <span style="color:var(--danger-text)">必要${c.peak} / 総数${c.total}（${c.shortage}個不足）</span></div>
          ${c.bookings.map(b => `<div style="font-size:11px;color:var(--text2);margin-top:2px">・${escHtml(b.project||'（未入力）')} ×${b.qty}　${escHtml(fmtDateDisp(b.dateOut))} 〜 ${escHtml(fmtDateDisp(b.dateReturn))}</div>`).join('')}
        </div>`).join('')}
    </div>` : '';

  container.innerHTML = conflictCard + `
    <div class="dash-card">
      <div class="dash-card-head">
        <i class="ti ti-building-store" aria-hidden="true"></i>
        <span>レンタル品 TOP${rentTop.length}（購入検討の参考）</span>
      </div>
      <div style="font-size:11px;color:var(--text2);padding:0 4px 6px">自社以外から借りた回数が多い機材（拠点間貸出は除く）</div>
      <div class="rep-list">${rentRows}</div>
    </div>
  `;
}

// ============================================================
// 自動返却チェック（1分ごと）
// ============================================================
function checkAutoReturn() {
  const now=new Date();
  for(let i=outItems.length-1;i>=0;i--){
    const o=outItems[i];
    if(!o.returnDate) continue;
    const dt=new Date(o.returnDate);
    if(isNaN(dt)||now<dt) continue;
    if(o.invIdx >= 0 && o.invIdx < inv.length){
      inv[o.invIdx].out=Math.max(0,inv[o.invIdx].out-o.qty);
    }
    history.push({date:now.toLocaleString('ja-JP'),project:o.project,staff:o.staff,
      model:o.model,qty:o.qty,action:'自動返却',note:`返却予定:${o.returnDate}`});
    outItems.splice(i,1);
  }
  render();
}

// 汎用「取得中…」インジケータ（DL等の待ちを"固まった"ように見せない・どのボタンからでも使える）
let _busyEl = null;
function showBusy(msg) {
  if (!_busyEl) {
    _busyEl = document.createElement('div');
    _busyEl.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:99998;background:var(--bg2,#1e293b);color:var(--text,#e5e7eb);border:1px solid var(--border,#334155);border-radius:999px;padding:9px 18px;font-size:13px;box-shadow:0 6px 20px rgba(0,0,0,.4);display:flex;align-items:center;gap:8px;white-space:nowrap';
    document.body.appendChild(_busyEl);
  }
  _busyEl.innerHTML = '<i class="ti ti-loader-2 spinning" aria-hidden="true"></i> ' + escHtml(msg || '取得中…');
  _busyEl.style.display = 'flex';
}
function hideBusy() { if (_busyEl) _busyEl.style.display = 'none'; }

function downloadPickupList(project, dateKey, event) {
  if (event) event.stopPropagation();
  if (!project) { alert('案件を選択してください'); return; }
  showBusy('持ち出しリストを取得中…');
  let settled = false;
  const cbName = 'pickupCallback_' + Date.now();
  const cleanup = () => { try { delete window[cbName]; } catch(e){} const el = document.getElementById('jsonp_' + cbName); if (el) el.remove(); };
  const hint = setTimeout(() => { if (!settled) showBusy('持ち出しリストを取得中…(少々お待ちを)'); }, 6000);
  const timer = setTimeout(() => { if (settled) return; settled = true; clearTimeout(hint); cleanup(); hideBusy(); alert('取得に時間がかかっています。混み合っている可能性があります。もう一度お試しください。'); }, 55000);
  window[cbName] = function(json) {
    if (settled) return; settled = true; clearTimeout(hint); clearTimeout(timer); cleanup(); hideBusy();
    if (!json || json.status !== 'ok') { alert('取得失敗: ' + ((json && json.message) || 'エラー')); return; }
    // Dropboxの持ち出しリスト現物（受注書コピー＋転記済み）をそのままダウンロード
    const bytes = Uint8Array.from(atob(json.data), c => c.charCodeAt(0));
    const blob = new Blob([bytes], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = json.filename || ('持ち出しリスト_' + project + '.xlsx');
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const script = document.createElement('script');
  script.id = 'jsonp_' + cbName;
  script.src = GAS_API_URL + '?action=pickupfile&callback=' + cbName + '&project=' + encodeURIComponent(project) + (dateKey ? '&dateKey=' + encodeURIComponent(dateKey) : '');
  script.onerror = function() {
    if (settled) return; settled = true; clearTimeout(hint); clearTimeout(timer); cleanup(); hideBusy();
    alert('取得に失敗しました');
  };
  document.body.appendChild(script);
}

let reservations = [];
let shortageData = {};

// ============================================================
// シフトExcel取得・表示
// ============================================================
function fetchShiftFile(retry) {
  if (!GAS_API_URL || GAS_API_URL === 'ここにGASのURLを貼り付け') return;
  retry = retry || 0;
  const MAX_RETRY = 2;  // GASコールドスタートで初回失敗しても自動再試行（読み込み失敗のまま固まらない）
  const content0 = document.getElementById('shift-content');
  if (content0 && !window._shiftWb) content0.innerHTML = '<div style="padding:2rem;text-align:center;color:var(--text2);font-size:13px">読み込み中...</div>';
  const cbName = 'shiftCb_' + Date.now();
  const retryOrFail = function(msg) {
    if (retry < MAX_RETRY) { setTimeout(function(){ fetchShiftFile(retry + 1); }, 1200); return; }
    const content = document.getElementById('shift-content');
    if (content) content.innerHTML = '<div style="padding:2rem;text-align:center;color:var(--text2);font-size:13px">' + escHtml(msg) + '<br><button class="btn" style="margin-top:10px" onclick="fetchShiftFile()"><i class="ti ti-refresh"></i> 再試行</button></div>';
  };
  window[cbName] = function(json) {
    delete window[cbName];
    document.getElementById('jsonp_'+cbName)?.remove();
    if (!json || json.status !== 'ok' || !json.data) { retryOrFail((json && json.message) ? json.message : 'ファイルが見つかりません'); return; }
    const content = document.getElementById('shift-content');
    if (!content) return;
    const fname = document.getElementById('shift-filename');
    if (fname) fname.textContent = json.filename || 'シフト';
    const bytes = Uint8Array.from(atob(json.data), c => c.charCodeAt(0));
    const wb = XLSX.read(bytes, {type:'array', cellStyles:true});  // cellStyles=セル塗り色/フォント色/太字も読む
    window._shiftWb = wb;
    renderShiftSheet(0);
  };
  const script = document.createElement('script');
  script.id = 'jsonp_' + cbName;
  script.src = GAS_API_URL + '?action=shift_file&loc=' + encodeURIComponent(SELF_LOC) + '&callback=' + cbName;
  script.onerror = function() {
    delete window[cbName]; script.remove();
    retryOrFail('読み込み失敗');
  };
  document.body.appendChild(script);
}


function renderShiftSheet(idx) {
  const wb = window._shiftWb;
  if (!wb) return;
  const content = document.getElementById('shift-content');
  if (!content) return;
  const sheetNames = wb.SheetNames.slice(0, 6);
  const tabs = sheetNames.map((name, i) =>
    `<button onclick="renderShiftSheet(${i})" style="padding:4px 10px;font-size:11px;border:1px solid var(--border2);border-radius:4px;cursor:pointer;background:${i===idx?'var(--accent)':'var(--bg2)'};color:${i===idx?'#fff':'var(--text1)'}">${escHtml(name)}</button>`
  ).join('');
  const ws = wb.Sheets[sheetNames[idx] || wb.SheetNames[0]];
  const html = shiftSheetToColoredHtml(ws);
  content.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${tabs}</div><div class="shift-table-wrap">${html}</div>`;
}

// 現場スケジュールを「A1:Y列×95行」に固定し、結合セル＋元エクセルのセル色/文字色/太字を反映して描画。
// （標準の sheet_to_html は色を落とすため、cellStyles で読んだ cell.s を使って自前で組む）
const SHIFT_MAX_COL = 18;  // S列(0始まり=18)まで表示（右側T列以降は省略）
const SHIFT_MAX_ROW = 94;  // 95行目(0始まり=94)まで
function shiftSheetToColoredHtml(ws) {
  if (!ws || !ws['!ref']) return '<div style="padding:1rem;color:var(--text2)">データがありません</div>';
  const full = XLSX.utils.decode_range(ws['!ref']);
  const maxR = Math.min(full.e.r, SHIFT_MAX_ROW);
  const maxC = Math.min(full.e.c, SHIFT_MAX_COL);
  // 結合セル：範囲内にクランプ。top-left は colspan/rowspan、それ以外は「覆われた」印を付けスキップ。
  const spanAt = {}, covered = {};
  (ws['!merges'] || []).forEach(function(m) {
    if (m.s.r > maxR || m.s.c > maxC) return;
    const er = Math.min(m.e.r, maxR), ec = Math.min(m.e.c, maxC);
    spanAt[m.s.r + ',' + m.s.c] = { rs: er - m.s.r + 1, cs: ec - m.s.c + 1 };
    for (var r = m.s.r; r <= er; r++) for (var c = m.s.c; c <= ec; c++) {
      if (r === m.s.r && c === m.s.c) continue;
      covered[r + ',' + c] = true;
    }
  });
  var html = '<table>';
  for (var r = 0; r <= maxR; r++) {
    html += '<tr>';
    for (var c = 0; c <= maxC; c++) {
      if (covered[r + ',' + c]) continue;
      const cell = ws[XLSX.utils.encode_cell({ r: r, c: c })];
      const sp = spanAt[r + ',' + c];
      var attrs = '';
      if (sp) { if (sp.rs > 1) attrs += ' rowspan="' + sp.rs + '"'; if (sp.cs > 1) attrs += ' colspan="' + sp.cs + '"'; }
      const val = (cell && cell.v != null) ? String(cell.v) : '';
      html += '<td' + attrs + shiftCellStyle(cell) + '>' + escHtml(val) + '</td>';
    }
    html += '</tr>';
  }
  html += '</table>';
  return html;
}
function shiftCellStyle(cell) {
  const st = cell && cell.s;
  if (!st) return '';
  var styles = '', attrs = '';
  // この XLSX 版は塗り情報を s 直下(patternType/fgColor)に持つ。他版の s.fill.* もフォールバック。
  var fg  = st.fgColor || (st.fill && (st.fill.fgColor || st.fill.bgColor));
  var pat = (st.patternType !== undefined) ? st.patternType : (st.fill && st.fill.patternType);
  if (fg && fg.rgb && pat !== 'none') {
    var bg = String(fg.rgb).slice(-6).toUpperCase();
    // 色は CSS 変数 --cell で渡し、明/暗の見せ方は CSS 側でテーマ連動させる（ダークで浮かないように）。
    if (bg !== 'FFFFFF') { attrs += ' data-fill=""'; styles += '--cell:#' + bg + ';'; }
  }
  if (st.bold || (st.font && st.font.bold)) styles += 'font-weight:700;';
  return attrs + (styles ? ' style="' + styles + '"' : '');
}

function fetchStaffShiftFile() {
  if (!GAS_API_URL || GAS_API_URL === 'ここにGASのURLを貼り付け') return;
  const cbName = 'staffShiftCb_' + Date.now();
  window[cbName] = function(json) {
    delete window[cbName];
    document.getElementById('jsonp_'+cbName)?.remove();
    const content = document.getElementById('staff-shift-content');
    if (!content) return;
    if (json.status !== 'ok') {
      content.innerHTML = '<div style="padding:2rem;text-align:center;color:var(--text2);font-size:13px">ファイルが見つかりません: ' + escHtml(json.message||'エラー') + '</div>';
      return;
    }
    const fname = document.getElementById('staff-shift-filename');
    if (fname) fname.textContent = json.filename || 'スタッフシフト';
    const bytes = Uint8Array.from(atob(json.data), c => c.charCodeAt(0));
    const wb = XLSX.read(bytes, {type:'array'});
    window._staffShiftWb = wb;
    renderStaffShiftSheet(0);
  };
  const script = document.createElement('script');
  script.id = 'jsonp_' + cbName;
  script.src = GAS_API_URL + '?action=staff_shift_file&callback=' + cbName;
  script.onerror = function() {
    delete window[cbName]; script.remove();
    const content = document.getElementById('staff-shift-content');
    if (content) content.innerHTML = '<div style="padding:2rem;text-align:center;color:var(--text2)">読み込み失敗</div>';
  };
  document.body.appendChild(script);
}

function renderStaffShiftSheet(idx) {
  const wb = window._staffShiftWb;
  if (!wb) return;
  const content = document.getElementById('staff-shift-content');
  if (!content) return;
  const sheetNames = wb.SheetNames.slice(0, 6);
  const tabs = sheetNames.map((name, i) =>
    `<button onclick="renderStaffShiftSheet(${i})" style="padding:4px 10px;font-size:11px;border:1px solid var(--border2);border-radius:4px;cursor:pointer;background:${i===idx?'var(--accent)':'var(--bg2)'};color:${i===idx?'#fff':'var(--text1)'}">${escHtml(name)}</button>`
  ).join('');
  const ws = wb.Sheets[sheetNames[idx] || wb.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json(ws, {header:1, defval:'', range:0});

  // 表示する担当者列（サイトごとに STAFF_SHIFT_COLS で指定）。交互列を淡く強調。
  const cols = STAFF_SHIFT_COLS;

  let html = '<table style="border-collapse:collapse;table-layout:fixed;width:100%">';
  html += '<colgroup><col style="width:26px"><col style="width:24px">';
  for (let i = 0; i < cols.length; i++) html += '<col>';
  html += '</colgroup>';

  data.slice(0, 35).forEach((row, r) => {
    const youbi = String(row[1] || '');
    const isSat = youbi === '土';
    const isSun = youbi === '日';
    const rowCls = isSat ? 'sft-sat' : isSun ? 'sft-sun' : '';

    if (r === 0) {
      html += '<tr>';
      html += `<td colspan="2" class="sft-cell sft-hd" style="font-size:11px">${escHtml(String(row[0]||''))}</td>`;
      cols.forEach((c, i) => {
        const cls = (i % 2 === 1) ? 'sft-cell sft-hd sft-hd-blue' : 'sft-cell sft-hd';
        html += `<td class="${cls}">${escHtml(String(row[c]||''))}</td>`;
      });
      html += '</tr>';
    } else {
      html += '<tr>';
      const txtCls = isSat ? ' sft-sat-txt' : isSun ? ' sft-sun-txt' : '';
      // 日付
      html += `<td class="sft-cell sft-dt ${rowCls}${txtCls}" style="font-size:14px">${escHtml(String(row[0]||''))}</td>`;
      // 曜日
      html += `<td class="sft-cell sft-dt ${rowCls}${txtCls}" style="font-size:13px">${escHtml(youbi)}</td>`;
      // スタッフ列
      cols.forEach((c, i) => {
        const val = String(row[c] !== undefined ? row[c] : '');
        const cls = rowCls ? `sft-cell ${rowCls}` : (i % 2 === 1) ? 'sft-cell sft-blue' : 'sft-cell';
        html += `<td class="${cls}">${escHtml(val)}</td>`;
      });
      html += '</tr>';
    }
  });

  html += '</table>';
  content.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${tabs}</div><div style="overflow-x:auto">${html}</div>`;
}

// ============================================================
// トップページ（カレンダー＋シフト）
// ============================================================
function renderTopPage() {
  const calContainer = document.getElementById('top-calendar');
  if (!calContainer) return;

  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
  const year = base.getFullYear();
  const month = base.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month+1, 0).getDate();

  // 現場ごとに「期間バー」を作る（複数日は固定の段=レーンに乗せ、帯が日をまたいでも同じ段に揃うようにする）
  const barsByProj = {};
  const addBar = (dOut, dRet, proj, vehicle, category) => {
    const start = new Date(dOut.getFullYear(), dOut.getMonth(), dOut.getDate());
    let end = dRet ? new Date(dRet.getFullYear(), dRet.getMonth(), dRet.getDate()) : start;
    if (end < start) end = new Date(start);
    let b = barsByProj[proj];
    if (!b) { b = barsByProj[proj] = { proj, vehicle: vehicle || '', cats: new Set(), start, end }; }
    else { if (start < b.start) b.start = start; if (end > b.end) b.end = end; if (vehicle && !b.vehicle) b.vehicle = vehicle; }
    if (category) b.cats.add(category);
  };
  outItems.forEach(o => {
    const dOut = parseDate(o.dateOut || o.date); if (!dOut) return;
    const dRet = parseDate(o.returnDate || o.dateReturn) || dOut;
    addBar(dOut, dRet, o.project || '（案件名未入力）', o.vehicle || '', o.category || '');
  });
  (reservations || []).forEach(r => {
    if (!r.project) return;
    const dOut = parseDate(r.dateOut); if (!dOut) return;
    const dRet = parseDate(r.dateReturn) || dOut;
    addBar(dOut, dRet, r.project, r.vehicle || '', r.category || '');
  });
  // レーン割当：開始が早い順→長い順。期間が重ならない現場は同じレーンを再利用、重なる物は下の段へ。
  const bars = Object.values(barsByProj);
  bars.sort((a, b) => (a.start - b.start) || (b.end - a.end) || (a.proj < b.proj ? -1 : 1));
  const laneBars = [];
  bars.forEach(bar => {
    let lane = 0;
    const overlaps = pb => (bar.start.getTime() <= pb.end.getTime() && pb.start.getTime() <= bar.end.getTime());
    while (laneBars[lane] && laneBars[lane].some(overlaps)) lane++;
    (laneBars[lane] || (laneBars[lane] = [])).push(bar);
    bar.lane = lane;
  });
  const _dayT = dd => new Date(year, month, dd).getTime();
  const barAt = (dd, lane) => {
    const t = _dayT(dd); const arr = laneBars[lane] || [];
    for (let i = 0; i < arr.length; i++) { if (arr[i].start.getTime() <= t && t <= arr[i].end.getTime()) return arr[i]; }
    return null;
  };
  const maxLaneAt = dd => {
    const t = _dayT(dd); let mx = -1;
    for (let i = 0; i < laneBars.length; i++) { const arr = laneBars[i] || []; if (arr.some(b => b.start.getTime() <= t && t <= b.end.getTime())) mx = i; }
    return mx;
  };

  const monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  const dayNames = ['日','月','火','水','木','金','土'];
  let calCells = '';
  dayNames.forEach(d => { calCells += `<div class="cal-head">${d}</div>`; });
  // 日曜始まりカレンダー：firstDay(0=日..6=土)ぶんの空セルを詰める
  for (let i = 0; i < firstDay; i++) calCells += `<div class="cal-cell empty"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const dowIdx = new Date(year, month, d).getDay();
    const isToday = d === now.getDate() && month === now.getMonth() && year === now.getFullYear();
    const _dk = year + String(month+1).padStart(2,'0') + String(d).padStart(2,'0');
    const t = _dayT(d);
    const mx = maxLaneAt(d); // この日に使われている最大レーン
    const CAL_MAX_ROWS = 4;  // マスに表示するイベント行の上限（超過分は「+N件」で畳む＝マスの高さを一定に保つ）
    const _ovf = (mx + 1) > CAL_MAX_ROWS;              // 行数が上限を超えるか
    const _lastLane = _ovf ? (CAL_MAX_ROWS - 2) : mx;  // 超過時は最後の1行を「+N件」に充てる
    let eventRows = '';
    for (let lane = 0; lane <= _lastLane; lane++) {
      const bar = barAt(d, lane);
      if (!bar) { eventRows += '<div class="cal-event cal-lane-empty"></div>'; continue; } // 空き段はスペーサーで段位置を合わせる
      const s = bar.start.getTime(), e = bar.end.getTime();
      const span = (s === e) ? 'single' : (t === s ? 'start' : (t === e ? 'end' : 'mid'));
      const isPersonOnly = bar.cats && bar.cats.size > 0 && [...bar.cats].every(c => c === '人員のみ');
      // 名前は「開始日」「週頭(日曜)」「月初」に表示。それ以外の継続日は名前なしの連続バー。
      const showLabel = (span === 'single' || span === 'start' || dowIdx === 0 || d === 1);
      const label = showLabel ? (isPersonOnly ? '👤 ' + bar.proj : bar.proj) : '';
      const contCls = (span !== 'single' && !showLabel) ? ' cal-span-cont' : '';
      const spanClass = 'cal-span-' + span;
      const vc = vehicleClass(bar.vehicle);
      const vs = vehicleChipStyle(bar.vehicle);
      eventRows += '<div class="cal-event ' + vc + ' ' + spanClass + contCls + '" data-project="' + bar.proj.replace(/"/g,'&quot;') + '" data-datekey="' + _dk + '" onclick="showProjectDetail(this.dataset.project,this.dataset.datekey,event)" style="cursor:pointer;' + vs + '" title="' + bar.proj.replace(/"/g,'&quot;') + '">' + label + '</div>';
    }
    if (_ovf) {  // 上限を超えた分は「+N件」に畳む（タップでその日の予定一覧モーダル）
      let _extra = 0;
      for (let lane = _lastLane + 1; lane <= mx; lane++) { if (barAt(d, lane)) _extra++; }
      eventRows += `<div class="cal-more" onclick="openCalDayModal('${_dk}',event)">+${_extra}件</div>`;
    } else {
      // 予定が少ない日も同じ高さに揃える：空き段で CAL_MAX_ROWS 行までパディング（全マスの高さを統一）
      for (let _r = mx + 1; _r < CAL_MAX_ROWS; _r++) eventRows += '<div class="cal-event cal-lane-empty"></div>';
    }
    const isHol = isJpHoliday(year, month+1, d);
    const dowCls = (isHol || dowIdx === 0) ? ' sun' : (dowIdx === 6 ? ' sat' : '');
    calCells += `<div class="cal-cell${isToday?' today':''}${mx>=0?' has-event':''}${dowCls}${isHol?' holiday':''}"><span class="cal-day"><span class="cal-day-num">${d}</span></span><div class="cal-events">${eventRows}</div></div>`;
  }

  calContainer.innerHTML = `
    <div class="dash-card">
      <div class="dash-card-head" style="justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <i class="ti ti-calendar"></i>
          <span>${year}年${monthNames[month]}</span>
        </div>
        <div style="display:flex;gap:4px">
          <button class="btn" style="padding:4px 8px" onclick="changeCalMonth(-1)"><i class="ti ti-chevron-left"></i></button>
          ${calOffset !== 0 ? `<button class="btn" style="padding:4px 8px;font-size:11px" onclick="calOffset=0;renderTopPage()">今月</button>` : ''}
          <button class="btn" style="padding:4px 8px" onclick="changeCalMonth(1)"><i class="ti ti-chevron-right"></i></button>
        </div>
      </div>
      <div class="cal-grid">${calCells}</div>
      <div class="cal-legend">
        <span class="cal-event veh-caravan">キャラバン</span>
        <span class="cal-event veh-truck">トラック</span>
        <span class="cal-event veh-rental">レンタカー</span>
        <span class="cal-event veh-other">その他</span>
        <span class="cal-event" style="background:linear-gradient(90deg,#dbeafe 0% 50%,#fef3c7 50% 100%);color:#1e40af">複数車両</span>
      </div>
    </div>
  `;

  // 本日から1週間の予定を右カラムに表示（本日時点でアクティブ or 開始が本日〜7日後の案件）
  const upcomingEl = document.getElementById('upcoming-content');
  if (upcomingEl) {
    const today = new Date(); today.setHours(0,0,0,0);
    const weekEnd = new Date(today); weekEnd.setDate(weekEnd.getDate() + 7);
    const dayNames = ['日','月','火','水','木','金','土'];
    const dayOnly = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = (a, b) => Math.round((dayOnly(a) - dayOnly(b)) / 86400000);
    const fmtMd = d => `${d.getMonth()+1}/${d.getDate()}`;
    const fmtMdWd = d => `${d.getMonth()+1}/${d.getDate()}（${dayNames[d.getDay()]}）`;

    // 案件ごとに集約
    const projMap = {};
    const addProj = (project, dateOut, dateReturn, staff, vehicle, type) => {
      if (!project) return;
      const dOut = parseDate(dateOut);
      if (!dOut) return;
      const dRet = parseDate(dateReturn) || dOut;
      const startInRange = (dOut >= today && dOut <= weekEnd);
      const activeNow    = (dOut < today && dRet >= today);
      if (!startInRange && !activeNow) return;
      const key = project + '|' + dateKeyOf(dateOut);
      if (!projMap[key]) {
        projMap[key] = { dOut, dRet, project, staff: staff || '', vehicle: vehicle || '', type, dateKey: dateKeyOf(dateOut) };
      }
    };
    (reservations || []).forEach(r => addProj(r.project, r.dateOut, r.dateReturn, r.staff, r.vehicle, 'reserve'));
    (outItems || []).forEach(o => addProj(o.project, o.dateOut, o.returnDate || o.dateReturn, o.staff, o.vehicle, 'out'));

    const rows = Object.values(projMap).sort((a,b) => a.dOut - b.dOut);
    if (rows.length === 0) {
      upcomingEl.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--text2);font-size:13px">本日から1週間の予定はありません</div>';
    } else {
      upcomingEl.innerHTML = rows.map(r => {
        const totalDays = diffDays(r.dRet, r.dOut) + 1;
        const isMultiDay = totalDays > 1;
        // 日付範囲
        const dateRange = isMultiDay
          ? `${fmtMdWd(r.dOut)}<span style="color:var(--text2);margin:0 4px">〜</span>${fmtMd(r.dRet)}（${dayNames[r.dRet.getDay()]}）`
          : fmtMdWd(r.dOut);
        // ステータスバッジ
        const startDiff = diffDays(r.dOut, today);
        let statusText, statusBg, statusColor;
        if (startDiff < 0) {
          // 進行中：何日目/何日中
          const dayIdx = diffDays(today, r.dOut) + 1;
          statusText = `進行中 ${dayIdx}/${totalDays}日目`;
          statusBg = 'var(--warn-bg)'; statusColor = 'var(--warn-text)';
        } else if (startDiff === 0) {
          statusText = '今日'; statusBg = 'var(--primary)'; statusColor = '#fff';
        } else if (startDiff === 1) {
          statusText = '明日'; statusBg = 'var(--info-bg)'; statusColor = 'var(--info-text)';
        } else {
          statusText = `${startDiff}日後`; statusBg = 'var(--bg3)'; statusColor = 'var(--text2)';
        }
        // 車両カラーチップ
        const vc = vehicleClass(r.vehicle);
        const vs = vehicleChipStyle(r.vehicle);
        const vehBadge = r.vehicle
          ? `<span class="cal-event ${vc}" style="font-size:10px;padding:1px 6px;height:auto;line-height:1.2;${vs}">${escHtml(r.vehicle)}</span>`
          : '';
        return `
          <div class="upc-row" data-project="${escHtml(r.project)}" data-datekey="${r.dateKey||''}" onclick="showProjectDetail(this.dataset.project,this.dataset.datekey,event)">
            <div class="upc-left">
              <div class="upc-date">${dateRange}</div>
              <div class="upc-project">${escHtml(r.project)}</div>
              <div class="upc-meta">
                <span class="upc-status" style="background:${statusBg};color:${statusColor}">${statusText}</span>
                ${r.staff ? `<span class="upc-staff"><i class="ti ti-user"></i> ${escHtml(r.staff)}</span>` : ''}
                ${vehBadge}
              </div>
            </div>
            <i class="ti ti-chevron-right upc-chev"></i>
          </div>`;
      }).join('');
    }
  }
  renderHomeFeeds();
}

// ホーム右カラム：現場メモ / 積込進捗 の表示を更新（保存された表示を復元）
function renderHomeFeeds() {
  renderHomeMemos();
  let feed = 'memos';
  try { feed = localStorage.getItem('homeFeed') || 'memos'; } catch (_e) {}
  _setHomeFeed(feed, null);
}
// タブ押下で切り替え（選択を保存）
function switchHomeFeed(feed, btn) {
  try { localStorage.setItem('homeFeed', feed); } catch (_e) {}
  _setHomeFeed(feed, btn);
}
function _setHomeFeed(feed, btn) {
  document.querySelectorAll('.home-feed-tab').forEach(b => b.classList.toggle('on', btn ? b === btn : b.dataset.feed === feed));
  const m = document.getElementById('home-memos');
  const l = document.getElementById('home-loadprog');
  if (!m || !l) return;
  if (feed === 'load') { m.style.display = 'none'; l.style.display = ''; renderHomeLoadProgress(); }
  else { l.style.display = 'none'; m.style.display = ''; }
}

// ホーム右カラム：積込進捗（搬入が近い順・現場ごとのチェック済み/全体）
function renderHomeLoadProgress() {
  const el = document.getElementById('home-loadprog');
  if (!el) return;
  if (!reservations || !reservations.length) {
    el.innerHTML = '<div style="text-align:center;padding:1.2rem;color:var(--text2);font-size:13px">積込予定はありません</div>';
    return;
  }
  const groups = {};
  reservations.forEach(r => {
    const proj = r.project || '（案件名未入力）';
    const dk = dateKeyOf(r.dateOut);
    const key = proj + '｜' + dk;
    if (!groups[key]) groups[key] = { project: proj, dateKey: dk, dateOut: r.dateOut, items: [] };
    groups[key].items.push(r);
  });
  const list = Object.values(groups).sort((a, b) => {
    const da = parseDate(a.dateOut), db = parseDate(b.dateOut);
    return (da ? da.getTime() : Infinity) - (db ? db.getTime() : Infinity);
  });
  el.innerHTML = list.slice(0, 8).map(g => {
    const total = g.items.length;
    const checked = g.items.filter(r => loadChecks.has(loadCheckKey(g.project, g.dateKey, (r.itemName || r.model || '')))).length;
    const pct = total ? Math.round(checked / total * 100) : 0;
    const done = total > 0 && checked === total;
    const dispDate = (g.dateKey && g.dateKey.length === 8) ? `${+g.dateKey.slice(4,6)}/${+g.dateKey.slice(6,8)}` : '';
    const onclick = `openReserveGroup('${String(g.project).replace(/'/g,"\\'")}','${String(g.dateKey).replace(/'/g,"\\'")}',event)`;
    return `<div class="home-load-item" onclick="${onclick}">
      <div class="home-load-top">
        <span class="home-memo-proj">${escHtml(g.project)}</span>
        <span class="home-load-count${done ? ' done' : ''}">${done ? '<i class="ti ti-checks"></i> 完了 ' : ''}積込 ${checked}/${total}</span>
      </div>
      <div class="home-load-bar"><div class="home-load-fill${done ? ' done' : ''}" style="width:${pct}%"></div></div>
      ${dispDate ? `<div class="home-memo-by"><i class="ti ti-calendar"></i> 搬入 ${dispDate}</div>` : ''}
    </div>`;
  }).join('');
}

// 積込進捗アイテム → 予約タブの該当グループを展開してスクロール
function openReserveGroup(project, dateKey, e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  const gkey = (project || '') + '|' + (dateKey || '');
  expandedGroups.add(gkey);
  const btn = document.querySelector('.tab[data-tab="reserve"]');
  switchTab('reserve', btn);
  setTimeout(function() {
    const groupsEl = document.querySelectorAll('#reserve-container .proj-group');
    for (const gEl of groupsEl) {
      if (gEl.dataset && gEl.dataset.gkey === gkey) { gEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); break; }
    }
  }, 120);
}

// ホーム右カラム：現場メモ（新着を最大5件）
function renderHomeMemos() {
  const el = document.getElementById('home-memos');
  if (!el) return;
  const items = [];
  for (const k in memos) {
    const mm = memos[k];
    if (!mm || !mm.memo) continue;
    const parts = String(k).split('｜');
    const t = mm.at ? new Date(mm.at).getTime() : 0;
    items.push({ project: parts[0] || '', dateKey: parts[1] || '', memo: mm.memo, by: mm.by || '', at: mm.at || '', t: isNaN(t) ? 0 : t });
  }
  if (!items.length) {
    el.innerHTML = '<div style="text-align:center;padding:1.2rem;color:var(--text2);font-size:13px">メモはまだありません</div>';
    return;
  }
  items.sort((a, b) => b.t - a.t);
  el.innerHTML = items.slice(0, 5).map(m => {
    const dispDate = (m.dateKey && m.dateKey.length === 8)
      ? `${+m.dateKey.slice(4,6)}/${+m.dateKey.slice(6,8)}` : '';
    const onclick = `openMemoModal('${String(m.project).replace(/'/g,"\\'")}','${String(m.dateKey).replace(/'/g,"\\'")}',event)`;
    return `<div class="home-memo-item" onclick="${onclick}">
      <div class="home-memo-top">
        <span class="home-memo-proj">${escHtml(m.project)}</span>
        ${dispDate ? `<span class="home-memo-date"><i class="ti ti-calendar"></i> 搬入 ${dispDate}</span>` : ''}
      </div>
      <div class="home-memo-text">${escHtml(m.memo).replace(/\n/g,'<br>')}</div>
      ${(m.by || m.at) ? `<div class="home-memo-by">${m.by ? '✍ '+escHtml(m.by) : ''}${m.at ? '　'+escHtml(m.at) : ''}</div>` : ''}
    </div>`;
  }).join('');
}

function fetchShortageLog() {
  if (!GAS_API_URL || GAS_API_URL === 'ここにGASのURLを貼り付け') return;
  const cbName = 'shortageCb_' + Date.now();
  window[cbName] = function(json) {
    delete window[cbName];
    document.getElementById('jsonp_'+cbName)?.remove();
    if (json.shortage) {
      shortageData = json.shortage;
      if (currentTab === 'dashboard') renderDashboard();
    }
  };
  const script = document.createElement('script');
  script.id = 'jsonp_' + cbName;
  script.src = GAS_API_URL + '?action=shortage_log&callback=' + cbName;
  document.body.appendChild(script);
}

function renderReservations() {
  const container = document.getElementById('reserve-container');
  if (!reservations.length) {
    container.innerHTML = '<div class="empty">予約中の機材はありません</div>';
    return;
  }
  const groups = {};
  reservations.forEach(r => {
    const proj = r.project || '（案件名未入力）';
    const dk = dateKeyOf(r.dateOut);
    const key = proj + '｜' + dk;  // 同名現場でも搬入日で分ける
    if (!groups[key]) groups[key] = { items: [], project: proj, dateKey: dk, staff: r.staff, dateOut: r.dateOut, dateReturn: r.dateReturn, vehicle: r.vehicle || '' };
    groups[key].items.push(r);
  });
  // 搬入日が早い順に並べる
  const sortedGroups = Object.values(groups).sort((a, b) => {
    const da = parseDate(a.dateOut); const db = parseDate(b.dateOut);
    const ta = da ? da.getTime() : Infinity;
    const tb = db ? db.getTime() : Infinity;
    return ta - tb;
  });
  const _whoami = `<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;margin-bottom:8px;font-size:12px;color:var(--text2);background:var(--card);border:1px solid var(--border);border-radius:8px"><i class="ti ti-user-check"></i> 積込チェック担当: <b style="color:var(--text)">${escHtml(myNameLabel())}</b><button class="act" style="font-size:11px" onclick="changeMyName()"><i class="ti ti-edit"></i> 変更</button></div>`;
  container.innerHTML = _whoami + sortedGroups.map(g => {
    const project = g.project;
    const _d = parseDate(g.dateOut);
    const _md = _d ? `（${_d.getMonth()+1}/${_d.getDate()}）` : '';
    const makeRow = r => {
      const nm = r.itemName || r.model || '';
      const mkLabel = (r.note === '[レンタル]' && r.maker) ? `<span style="font-size:10px;color:var(--info-text);margin-left:6px">（${escHtml(r.maker)}）</span>` : '';
      const _ck = loadCheckKey(project, g.dateKey, nm);
      const checked = loadChecks.has(_ck);
      const by = loadCheckBy[_ck] || '';
      const fl = checked ? null : itemFlagOf(project, g.dateKey, nm);
      return `
      <label class="proj-item-row load-check-row${checked ? ' is-checked' : ''}${fl ? ' item-changed item-changed-' + fl.kind : ''}">
        <input type="checkbox" class="load-check-box" ${checked ? 'checked' : ''}
          data-proj="${escHtml(project)}" data-dk="${escHtml(g.dateKey)}" data-item="${escHtml(nm)}"
          onchange="toggleLoadCheck(this)">
        <span class="proj-item-name">${escHtml(nm)}${mkLabel}${itemFlagBadgeHtml(fl)}</span>
        <span class="load-check-by" style="font-size:10px;color:var(--info-text);margin-left:auto;margin-right:8px;white-space:nowrap">${checked && by ? '✓ '+escHtml(by) : ''}</span>
        <span class="proj-item-qty">${(r.qty|0) > 0 ? '×'+(r.qty|0) : ''}</span>
      </label>`;
    };
    const checkedCount = g.items.filter(r => loadChecks.has(loadCheckKey(project, g.dateKey, (r.itemName || r.model || '')))).length;
    const total = g.items.length;
    const allDone = total > 0 && checkedCount === total;
    const own    = g.items.filter(r => r.note !== '[レンタル]' && r.note !== '(在庫管理外)');
    const rental = g.items.filter(r => r.note === '[レンタル]');
    const free   = g.items.filter(r => r.note === '(在庫管理外)');
    const groupByCat = list => {
      let html = '', last = null;
      list.forEach(r => { const c = r.category || 'その他'; if (c !== last) { html += `<div class="pd-cat-head">${escHtml(c)}</div>`; last = c; } html += makeRow(r); });
      return html;
    };
    const rows = groupByCat(own) +
      (rental.length ? `<div class="pd-cat-head pd-cat-rental">レンタル品</div>` + rental.map(makeRow).join('') : '') +
      (free.length ? `<div class="pd-cat-head pd-cat-free">備考（フリー機材）</div>` + free.map(makeRow).join('') : '');
    const _gkey = project + '|' + g.dateKey;
    const _open = expandedGroups.has(_gkey);
    return `
      <div class="proj-group" data-gkey="${escHtml(_gkey)}">
        <div class="proj-group-head" onclick="toggleGroup(this)">
          <div class="proj-group-left">
            <i class="ti ti-chevron-down proj-chevron" style="transform:${_open ? '' : 'rotate(-90deg)'}"></i>
            <span class="proj-group-name">${escHtml(project)}${_md}${loanBadge(project)}</span>
            <span class="proj-group-meta">${escHtml(g.staff||'担当未入力')}</span>
            <span class="badge s-info" style="font-size:10px"><i class="ti ti-calendar"></i> 搬入 ${escHtml(g.dateOut)}</span>
            ${g.vehicle ? `<span class="badge" style="font-size:10px;background:var(--border);color:var(--text2)"><i class="ti ti-car"></i> ${escHtml(g.vehicle)}</span>` : ''}
          </div>
          <div class="proj-group-right">
            <span class="load-check-progress${allDone ? ' done' : ''}" title="積込チェック"><i class="ti ${allDone ? 'ti-checks' : 'ti-checkbox'}"></i> 積込 ${checkedCount}/${total}</span>
            <span class="proj-count">${g.items.length}品目</span>
            <button class="act" style="font-size:11px" onclick="openEditReservation('${project.replace(/'/g,"\\'")}','${g.dateKey}',event)">
              <i class="ti ti-edit"></i> 編集
            </button>
            <button class="act" style="font-size:11px" onclick="downloadPickupList('${project.replace(/'/g,"\\'")}','${g.dateKey}',event)">
              <i class="ti ti-file-download"></i> DL
            </button>
            <button class="act" style="color:var(--danger-text)" onclick="cancelReservation('${project.replace(/'/g,"\\'")}','${g.dateKey}',event)">
              <i class="ti ti-x"></i> キャンセル
            </button>
          </div>
        </div>
        <div class="proj-group-body" style="display:${_open ? 'block' : 'none'}">${rows}${memoBlockHtml(project, g.dateKey)}</div>
      </div>`;
  }).join('');
}

// 積込チェック：チェックボックスのON/OFF → 楽観更新＋サーバー保存（全員共有）
function toggleLoadCheck(cb) {
  const project = cb.dataset.proj || '';
  const dk = cb.dataset.dk || '';
  const item = cb.dataset.item || '';
  const checked = cb.checked;
  const key = loadCheckKey(project, dk, item);
  const row = cb.closest('.load-check-row');
  const byEl = row ? row.querySelector('.load-check-by') : null;
  let by = '';
  if (checked) {
    by = getMyName(false);
    if (!by) { cb.checked = false; alert('先に「あなたの名前」を設定してください（上の「変更」から設定できます）'); return; }
  }
  const prevBy = loadCheckBy[key] || '';
  const prevFlag = itemFlags[key] || null;
  if (checked) { loadChecks.add(key); loadCheckBy[key] = by; } else { loadChecks.delete(key); delete loadCheckBy[key]; }
  if (row) row.classList.toggle('is-checked', checked);
  if (byEl) byEl.textContent = checked ? ('✓ ' + by) : '';
  // チェックONで「新規/数量変更」ハイライトを即座に消す
  if (checked && prevFlag) {
    delete itemFlags[key];
    if (row) {
      row.classList.remove('item-changed', 'item-changed-new', 'item-changed-qty');
      const _b = row.querySelector('.item-flag-badge'); if (_b) _b.remove();
    }
  }
  const group = cb.closest('.proj-group');
  updateLoadProgress(group);
  // 保存はリトライ付き（GASのコールドスタートで初回が一時失敗しても数回試す）
  saveLoadCheck(project, dk, item, checked, by, 0, function(ok) {
    if (ok) return;
    if (checked) { loadChecks.delete(key); delete loadCheckBy[key]; } else { loadChecks.add(key); if (prevBy) loadCheckBy[key] = prevBy; }
    cb.checked = !checked;
    if (row) row.classList.toggle('is-checked', !checked);
    if (byEl) byEl.textContent = (!checked && prevBy) ? ('✓ ' + prevBy) : '';
    // 失敗時はハイライトも元に戻す（チェックONで消していた分を復活）
    if (checked && prevFlag) { itemFlags[key] = prevFlag; try { render(); } catch(_) {} }
    updateLoadProgress(group);
    alert('積込チェックの保存に失敗しました。通信環境を確認して、もう一度お試しください。');
  });
}
function saveLoadCheck(project, dk, item, checked, by, attempt, done) {
  gasJsonp({ action: 'checkload_set', project, dateKey: dk, itemName: item, checked: checked ? '1' : '0', by: by||'' }, function(json) {
    if (json && json.status === 'ok') { done(true); return; }
    if (attempt < 3) { setTimeout(function() { saveLoadCheck(project, dk, item, checked, by, attempt + 1, done); }, 900); }
    else { done(false); }
  });
}
function updateLoadProgress(groupEl) {
  if (!groupEl) return;
  const boxes = groupEl.querySelectorAll('.load-check-box');
  const total = boxes.length; let checked = 0;
  boxes.forEach(b => { if (b.checked) checked++; });
  const badge = groupEl.querySelector('.load-check-progress');
  if (badge) {
    const done = total > 0 && checked === total;
    badge.classList.toggle('done', done);
    badge.innerHTML = `<i class="ti ${done ? 'ti-checks' : 'ti-checkbox'}"></i> 積込 ${checked}/${total}`;
  }
}

// 予約タブから案件編集モーダルを開く（既存 openEditProject を pdProject/pdDateKey 経由で流用）
function openEditReservation(project, dateKey, e) {
  if (e) e.stopPropagation();
  pdProject = project;
  pdDateKey = dateKey;
  openEditProject();
}

function cancelReservation(project, dateKey, e) {
  if (e) e.stopPropagation();
  if (dateKey && typeof dateKey === 'object') { e = dateKey; dateKey = ''; }
  if (!confirm(`「${project}」の予約をキャンセルしますか？`)) return;
  reservations = reservations.filter(r => !((r.project || '（案件名未入力）') === project && (!dateKey || dateKeyOf(r.dateOut) === dateKey)));
  renderReservations();
  if (GAS_API_URL && GAS_API_URL !== 'ここにGASのURLを貼り付け') {
    const cbName = 'cancelCb_' + Date.now();
    window[cbName] = function(json) {
      delete window[cbName];
      document.getElementById('jsonp_'+cbName)?.remove();
      const n = (json && typeof json.deleted === 'number') ? json.deleted : null;
      if (n === 0) {
        alert(`⚠️ 「${project}」がスプレッドシート上に見つからず、キャンセル処理は0件でした。\n（既に持ち出し中に移行している可能性があります）`);
      } else if (n != null) {
        // 軽量トースト（右下に2秒）
        const t = document.createElement('div');
        t.style.cssText = 'position:fixed;right:16px;bottom:90px;background:#16a34a;color:#fff;padding:10px 16px;border-radius:8px;font-size:13px;box-shadow:0 4px 12px rgba(0,0,0,.2);z-index:200';
        t.textContent = `✓ ${n}件キャンセルしました`;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 2200);
      }
      // GAS の deleteRow が反映するまで300ms待ってから再取得（ラグ対策）
      setTimeout(() => fetchFromSpreadsheet(), 300);
    };
    const script = document.createElement('script');
    script.id = 'jsonp_' + cbName;
    script.src = GAS_API_URL + '?action=cancel_reservation&project=' + encodeURIComponent(project) + (dateKey ? '&dateKey=' + dateKey : '') + '&callback=' + cbName;
    document.body.appendChild(script);
  }
}

function fetchReservations() {
  if (!GAS_API_URL || GAS_API_URL === 'ここにGASのURLを貼り付け') return;
  const cbName = 'resCb_' + Date.now();
  window[cbName] = function(json) {
    delete window[cbName];
    document.getElementById('jsonp_'+cbName)?.remove();
    if (json.reservations) {
      reservations = json.reservations;
      if (currentTab === 'reserve') renderReservations();
    }
  };
  const script = document.createElement('script');
  script.id = 'jsonp_' + cbName;
  script.src = GAS_API_URL + '?action=reservations&callback=' + cbName;
  document.body.appendChild(script);
}

function reloadData() {
  const btn = document.getElementById('reload-btn');
  if (btn) { btn.disabled = true; btn.querySelector('i').classList.add('spin-icon'); }
  showLoading(true);
  fetchFromSpreadsheet();
  setTimeout(() => {
    if (btn) { btn.disabled = false; btn.querySelector('i').classList.remove('spin-icon'); }
  }, 1500);
}

// 起動時：前回の在庫が localStorage にあれば「即表示」→ 裏で最新を取得して差し替え。
//   これで GAS のコールドスタート(10〜22秒)を待たずに一瞬で開く。鮮度は「最終更新/更新中」で明示。
//   ※fetchReservations()（=action=all と重複）と fetchShortageLog()（=到達不能なダッシュボード専用）は
//     起動時に発火しない＝GASの同時実行競合を減らして開くのを速くする。
(function initialLoad() {
  const cached = loadDataCache();
  if (cached && cached.json) {
    try {
      applyData(cached.json);   // 前回データで即描画
      dataLoaded = true;
      _lastDataTs = cached.savedAt || 0;
      render();
      showLoading(false);       // ローディング画面を出さずに即表示
    } catch (e) { showLoading(true); }
  } else {
    showLoading(true);          // 初回（キャッシュ無し）は従来どおりローディング表示
  }
  fetchFromSpreadsheet();       // いずれにせよ裏で最新を取得
  fetchTemplateUpdated();        // 荷だし表テンプレの最終更新日を表示
})();
// 5分ごとに自動更新（バックグラウンド＝履歴タブは触らない）
setInterval(function(){ fetchFromSpreadsheet(0, true); }, 300000);
setInterval(checkAutoReturn, 60000);


// Service Worker 登録＋自動更新チェック
if ('serviceWorker' in navigator) {
  let _swReloading = false;
  // 新SWが制御を握ったら一度だけリロード（最新アプリに切替）
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (_swReloading) return;
    _swReloading = true;
    location.reload();
  });
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/service-worker.js', { updateViaCache: 'none' });
      const checkUpdate = () => { reg.update().catch(() => {}); };
      // アプリを前面に戻した時＋1分ごとに更新チェック（インストール済みPWAでも最新を検知）
      document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
      setInterval(checkUpdate, 60 * 1000);
      // 既に待機中の新SWがあればバナー表示
      if (reg.waiting && navigator.serviceWorker.controller) showUpdateBanner(reg.waiting);
      // 新SW検知→インストール完了でバナー
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdateBanner(nw);
        });
      });
    } catch (err) { console.warn('SW registration failed:', err); }
  });
}
function showUpdateBanner(worker) {
  // 新版を検知したら強制リロードせず、バナーを出してユーザーの任意タイミングで更新させる。
  window._pendingSW = worker;
  var b = document.getElementById('update-banner');
  if (b) b.style.display = 'flex';
}
function applyUpdate() {
  const w = window._pendingSW;
  if (w) w.postMessage({ type: 'SKIP_WAITING' }); // 新SWを有効化→controllerchange→自動リロード
  setTimeout(() => location.reload(), 1500);       // 念のためのフォールバック
}
// 版番号を画面に表示（フッターはこの<script>より後に解析されるためDOM構築後にセット）
function _setAppVersion(){
  const v = document.getElementById('app-version'); if (v) v.textContent = APP_VERSION;
  const vh = document.getElementById('app-version-hd'); if (vh) vh.textContent = APP_VERSION;   // ヘッダーにも常時表示
  const sl = document.getElementById('site-shift-title'); if (sl) sl.textContent = SELF_LABEL + 'スケジュール';
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _setAppVersion); else _setAppVersion();

// 在庫を持ち出し中レコードから再計算（ズレの手動訂正）
function resyncStock() {
  if (!confirm('持ち出し中の記録をもとに在庫数を再計算します。よろしいですか？')) return;
  const btn = document.getElementById('resync-btn');
  if (btn) { btn.disabled = true; }
  const cb = 'resyncCb_' + Date.now();
  window[cb] = function(json) {
    delete window[cb];
    const s = document.getElementById('jsonp_' + cb); if (s) s.remove();
    if (btn) btn.disabled = false;
    if (json && json.status === 'ok') {
      alert(`在庫を再計算しました（${json.fixed}件を修正）`);
      reloadData();
    } else {
      alert('再計算に失敗しました: ' + ((json && json.message) || '不明なエラー'));
    }
  };
  const s = document.createElement('script');
  s.id = 'jsonp_' + cb;
  s.src = GAS_API_URL + '?action=debug_resync_master&callback=' + cb;
  s.onerror = function() { delete window[cb]; s.remove(); if (btn) btn.disabled = false; alert('接続エラー'); };
  document.body.appendChild(s);
}
