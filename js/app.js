'use strict';

const APP_VERSION = 'v1.1.1'; // リリースごとに ChangeLog と合わせて更新すること
const START_FREQ = 440;
const MAX_FREQ = 20000;
// 音量は開始画面で 大/中/小 から選べる。既定の「中」は VOLUME=0.04、小/大は中の ×0.5/×2
const VOLUME_LEVELS = { small: 0.02, medium: 0.04, large: 0.08 };
let volume = VOLUME_LEVELS.medium;

// お題データ(ITEMS)は js/items.js に分離

// ---- ローマ字判定エンジン(MS IME 準拠の複数表記)----
// 各かなの表記候補。先頭の表記が既定表示に使われる。
const ROMAJI_TABLE = {
  'あ': ['a'], 'い': ['i', 'yi'], 'う': ['u', 'wu', 'whu'], 'え': ['e'], 'お': ['o'],
  'か': ['ka', 'ca'], 'き': ['ki'], 'く': ['ku', 'cu', 'qu'], 'け': ['ke'], 'こ': ['ko', 'co'],
  'さ': ['sa'], 'し': ['si', 'shi', 'ci'], 'す': ['su'], 'せ': ['se', 'ce'], 'そ': ['so'],
  'た': ['ta'], 'ち': ['ti', 'chi'], 'つ': ['tu', 'tsu'], 'て': ['te'], 'と': ['to'],
  'な': ['na'], 'に': ['ni'], 'ぬ': ['nu'], 'ね': ['ne'], 'の': ['no'],
  'は': ['ha'], 'ひ': ['hi'], 'ふ': ['hu', 'fu'], 'へ': ['he'], 'ほ': ['ho'],
  'ま': ['ma'], 'み': ['mi'], 'む': ['mu'], 'め': ['me'], 'も': ['mo'],
  'や': ['ya'], 'ゆ': ['yu'], 'よ': ['yo'],
  'ら': ['ra'], 'り': ['ri'], 'る': ['ru'], 'れ': ['re'], 'ろ': ['ro'],
  'わ': ['wa'], 'を': ['wo'], 'ゔ': ['vu'],
  'が': ['ga'], 'ぎ': ['gi'], 'ぐ': ['gu'], 'げ': ['ge'], 'ご': ['go'],
  'ざ': ['za'], 'じ': ['zi', 'ji'], 'ず': ['zu'], 'ぜ': ['ze'], 'ぞ': ['zo'],
  'だ': ['da'], 'ぢ': ['di'], 'づ': ['du'], 'で': ['de'], 'ど': ['do'],
  'ば': ['ba'], 'び': ['bi'], 'ぶ': ['bu'], 'べ': ['be'], 'ぼ': ['bo'],
  'ぱ': ['pa'], 'ぴ': ['pi'], 'ぷ': ['pu'], 'ぺ': ['pe'], 'ぽ': ['po'],
  'ぁ': ['la', 'xa'], 'ぃ': ['li', 'xi', 'lyi', 'xyi'], 'ぅ': ['lu', 'xu'],
  'ぇ': ['le', 'xe', 'lye', 'xye'], 'ぉ': ['lo', 'xo'],
  'ゃ': ['lya', 'xya'], 'ゅ': ['lyu', 'xyu'], 'ょ': ['lyo', 'xyo'], 'ゎ': ['lwa', 'xwa'],
  'っ': ['ltu', 'xtu', 'ltsu', 'xtsu'], // 子音重ねは expandAt で動的生成
  'ん': ['nn', 'xn', "n'"],     // 単独 n は文脈依存のため expandAt で動的付与
  'ー': ['-'],
};

// 拗音・外来音(2かな合成)の表記候補。分割入力(し+ゃ 等)は単かな+小書きで自動的に成立する。
// MS IME デフォルトで打てる2かな合成を全面整備(ぃ・ぇ段、くぁ行、
// てぃ・でぃ系、ふぁ行、うぃ・ゔぁ行など)。お題未登場のかなも今後のお題拡充に備えて収載する
const YOUON_TABLE = {
  'いぇ': ['ye'],
  'うぁ': ['wha'], 'うぃ': ['wi', 'whi'], 'うぇ': ['we', 'whe'], 'うぉ': ['who'],
  'ゔぁ': ['va'], 'ゔぃ': ['vi', 'vyi'], 'ゔぇ': ['ve', 'vye'], 'ゔぉ': ['vo'],
  'ゔゃ': ['vya'], 'ゔゅ': ['vyu'], 'ゔょ': ['vyo'],
  'きゃ': ['kya'], 'きぃ': ['kyi'], 'きゅ': ['kyu'], 'きぇ': ['kye'], 'きょ': ['kyo'],
  'くぁ': ['qa', 'qwa', 'kwa'], 'くぃ': ['qi', 'qwi', 'qyi'], 'くぅ': ['qwu'],
  'くぇ': ['qe', 'qwe', 'qye'], 'くぉ': ['qo', 'qwo', 'kwo'],
  'ぎゃ': ['gya'], 'ぎぃ': ['gyi'], 'ぎゅ': ['gyu'], 'ぎぇ': ['gye'], 'ぎょ': ['gyo'],
  'ぐぁ': ['gwa'], 'ぐぃ': ['gwi'], 'ぐぅ': ['gwu'], 'ぐぇ': ['gwe'], 'ぐぉ': ['gwo'],
  'しゃ': ['sya', 'sha'], 'しぃ': ['syi'], 'しゅ': ['syu', 'shu'],
  'しぇ': ['sye', 'she'], 'しょ': ['syo', 'sho'],
  'じゃ': ['zya', 'ja', 'jya'], 'じぃ': ['zyi', 'jyi'], 'じゅ': ['zyu', 'ju', 'jyu'],
  'じぇ': ['zye', 'je', 'jye'], 'じょ': ['zyo', 'jo', 'jyo'],
  'すぁ': ['swa'], 'すぃ': ['swi'], 'すぅ': ['swu'], 'すぇ': ['swe'], 'すぉ': ['swo'],
  'ちゃ': ['tya', 'cha', 'cya'], 'ちぃ': ['tyi', 'cyi'], 'ちゅ': ['tyu', 'chu', 'cyu'],
  'ちぇ': ['tye', 'che', 'cye'], 'ちょ': ['tyo', 'cho', 'cyo'],
  'ぢゃ': ['dya'], 'ぢぃ': ['dyi'], 'ぢゅ': ['dyu'], 'ぢぇ': ['dye'], 'ぢょ': ['dyo'],
  'つぁ': ['tsa'], 'つぃ': ['tsi'], 'つぇ': ['tse'], 'つぉ': ['tso'],
  'てゃ': ['tha'], 'てぃ': ['thi'], 'てゅ': ['thu'], 'てぇ': ['the'], 'てょ': ['tho'],
  'でゃ': ['dha'], 'でぃ': ['dhi'], 'でゅ': ['dhu'], 'でぇ': ['dhe'], 'でょ': ['dho'],
  'とぁ': ['twa'], 'とぃ': ['twi'], 'とぅ': ['twu'], 'とぇ': ['twe'], 'とぉ': ['two'],
  'どぁ': ['dwa'], 'どぃ': ['dwi'], 'どぅ': ['dwu'], 'どぇ': ['dwe'], 'どぉ': ['dwo'],
  'にゃ': ['nya'], 'にぃ': ['nyi'], 'にゅ': ['nyu'], 'にぇ': ['nye'], 'にょ': ['nyo'],
  'ひゃ': ['hya'], 'ひぃ': ['hyi'], 'ひゅ': ['hyu'], 'ひぇ': ['hye'], 'ひょ': ['hyo'],
  'びゃ': ['bya'], 'びぃ': ['byi'], 'びゅ': ['byu'], 'びぇ': ['bye'], 'びょ': ['byo'],
  'ぴゃ': ['pya'], 'ぴぃ': ['pyi'], 'ぴゅ': ['pyu'], 'ぴぇ': ['pye'], 'ぴょ': ['pyo'],
  'ふぁ': ['fa', 'fwa'], 'ふぃ': ['fi', 'fwi', 'fyi'], 'ふぅ': ['fwu'],
  'ふぇ': ['fe', 'fwe', 'fye'], 'ふぉ': ['fo', 'fwo'],
  'ふゃ': ['fya'], 'ふゅ': ['fyu'], 'ふょ': ['fyo'],
  'みゃ': ['mya'], 'みぃ': ['myi'], 'みゅ': ['myu'], 'みぇ': ['mye'], 'みょ': ['myo'],
  'りゃ': ['rya'], 'りぃ': ['ryi'], 'りゅ': ['ryu'], 'りぇ': ['rye'], 'りょ': ['ryo'],
};

// kana[pos] から始まる1単位(かな1〜2文字)の表記候補を列挙する。
// restricted: 直前の「ん」が n 1文字で確定した直後は、母音・n・y 始まりの表記を除外
// (それらの前では n 1文字が ん にならないため。MS IME 準拠)
function expandAt(kana, pos, restricted) {
  let out = [];
  const two = kana.substr(pos, 2);
  const one = kana[pos];
  if (YOUON_TABLE[two]) {
    for (const sp of YOUON_TABLE[two]) out.push({ sp, consume: 2 });
  }
  if (one === 'っ') {
    // 子音重ね(次の単位の先頭子音を重ねる)を既定表示として優先
    if (pos + 1 < kana.length) {
      for (const o of expandAt(kana, pos + 1, false)) {
        const c = o.sp[0];
        if (!'aiueon'.includes(c)) out.push({ sp: c + o.sp, consume: 1 + o.consume });
      }
    }
    for (const sp of ROMAJI_TABLE[one]) out.push({ sp, consume: 1 });
  } else if (one === 'ん') {
    // 単独 n は語末と、後続が成立しない場合(ナ行・母音・や行の前)は候補に入れない。
    // 死に筋の候補が先頭に残ると未入力部分の表示が途切れるため。既定表示として優先
    if (pos + 1 < kana.length && expandAt(kana, pos + 1, true).length > 0) {
      out.push({ sp: 'n', consume: 1, restrictNext: true });
    }
    for (const sp of ROMAJI_TABLE[one]) out.push({ sp, consume: 1 });
  } else if (ROMAJI_TABLE[one]) {
    for (const sp of ROMAJI_TABLE[one]) out.push({ sp, consume: 1 });
  }
  if (restricted) out = out.filter((o) => !'aiueony'.includes(o.sp[0]));
  return out;
}

function freshStates(kana, pos, restricted) {
  return expandAt(kana, pos, restricted).map((o) => ({
    pos, sp: o.sp, typed: 0, consume: o.consume, restrictNext: !!o.restrictNext,
  }));
}

// 既定表示のローマ字(候補の先頭を優先。ん の単独 n は後続が成立する場合のみ採用)
function defaultRomaji(kana, from, restricted) {
  let s = '';
  let pos = from, res = restricted;
  while (pos < kana.length) {
    const opts = expandAt(kana, pos, res);
    let pick = null;
    for (const o of opts) {
      if (o.restrictNext && expandAt(kana, pos + o.consume, true).length === 0) continue;
      pick = o;
      break;
    }
    if (!pick) return s; // テーブル未収載のかな(お題データの誤り)
    s += pick.sp;
    pos += pick.consume;
    res = !!pick.restrictNext;
  }
  return s;
}

let screen = 'start';   // 'start' | 'play' | 'result'
let freq = START_FREQ;
let combo = 0, maxCombo = 0, correctCount = 0, missCount = 0;
// Lv・出題バンド・上昇量の基準(0〜7)。正打でゲージが100到達するたび+1。ミスでは下げない
let levelIndex = 0;
// レベルアップゲージ(-50〜100)。正打で+1し100到達でレベルアップ(ゲージ0に)、ミスで-50に戻す(ミスペナルティ)
let gauge = 0;
// Lv. MAX 中にミスするとグローを消灯し、そのプレイ中は再開しない
let maxGlowLost = false;
let startTime = 0;
let currentKana = null; // 現在のお題(かな表記。判定・出題バンドの基準)
let currentKanji = null; // 現在のお題(漢字かな交じり表記。表示専用)
let typedStr = '';      // 現在のお題で実際に入力されたローマ字
let candidates = [];    // 進行中のパース候補 { pos, sp, typed, consume, restrictNext }

let audioCtx = null;
let voices = []; // { osc, gain }:蚊1匹につき1ボイス

// ---- 音 ----
// 音の重ね:蚊が1匹増えるごとに、基本音に対する固定倍率の音を重ねて和音にする。
// 倍率・重み・加算方式は聴感で調整した値。
// 各ボイスのゲインは 音量(volume)×重みの加算(蚊が増えると合計音量も増える)。
// 20000Hz を超えるボイスもそのまま鳴らす(最大でも 20000×1.125=22500Hz で不可聴)
const VOICE_RATIOS = [1, 0.875, 1.125, 0.5, 0.625, 0.75]; // n匹目 = 基本音 × VOICE_RATIOS[n-1]
const VOICE_WEIGHTS = [1, 1, 1, 1, 1, 1]; // n匹目のゲイン = volume × VOICE_WEIGHTS[n-1]

function voiceFreq(i) {
  return freq * VOICE_RATIOS[i];
}

// 全ボイスの周波数・音量を現在の基本音に合わせて更新する。ミュート中は音量のみ0にする
function applyVoices() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  voices.forEach((v, i) => {
    v.osc.frequency.setTargetAtTime(voiceFreq(i), t, 0.01);
    v.gain.gain.setTargetAtTime(muted ? 0 : volume * VOICE_WEIGHTS[i], t, 0.05);
  });
}

// ---- ミュート----
// どの画面・状態でもボタンまたは Ctrl+M でモスキート音を消せる。音を消すだけで
// 打鍵判定・スコア・蚊の演出には影響しない。ボイスは鳴らしたままゲインを0にする。
// ボタンは各画面に1つずつ配置し(開始画面は注意書きの下、プレイ中・リザルトは
// 「開始画面に戻る」ボタンの左に横並び)、表示・状態はすべて同期する
let muted = false;

function renderMuteButton() {
  for (const btn of document.querySelectorAll('.mute')) {
    // ラベルは固定幅の span(.mute-label)に分離:ミュートする/ミュート中…の文字幅の差で
    // kbd(Ctrl+M)の位置がずれないようにする。さらに記号(♪/✕)も
    // 固定幅の span(.mute-icon)に分離:記号の字幅差で「ミュート」の開始位置もずれないようにする
    const label = document.createElement('span');
    label.className = 'mute-label';
    const icon = document.createElement('span');
    icon.className = 'mute-icon';
    icon.textContent = muted ? '✕' : '♪';
    label.append(icon, muted ? 'ミュート中…' : 'ミュートする');
    const kbd = document.createElement('kbd');
    kbd.textContent = 'Ctrl+M';
    btn.replaceChildren(label, kbd);
    btn.classList.toggle('muted', muted);
  }
  // 音量ボタンの選択枠もミュート中はオレンジにするため、body にも状態を反映する
  document.body.classList.toggle('muted', muted);
}

function toggleMute() {
  muted = !muted;
  if (muted) stopPreview(); // 試し鳴らし中にミュートへ切り替えたら即止める
  renderMuteButton();
  applyVoices();
}

for (const btn of document.querySelectorAll('.mute')) {
  btn.addEventListener('click', (e) => {
    toggleMute();
    e.currentTarget.blur(); // フォーカスを残さない(プレイ中の Enter で誤って再トグルさせない)
  });
}
renderMuteButton();

// ---- 音量設定(開始画面のみ)----
// 大/中/小から選ぶ。プレイ中は変更する場面がないため開始画面にのみボタンを置く。
// 選択すると、その音量で 880Hz を2秒間試し鳴らしする
// (ミュート中でも試聴できるよう解除する)。ゲーム開始時にも鳴りっぱなしにならないよう止める
const VOLUME_PREVIEW_MS = 2000;
const VOLUME_PREVIEW_FREQ = 880;
let previewCtx = null; // 再生中の試し鳴らし。次の試し鳴らし開始時に止める(連打で音が重ならないように)
let previewCtxHistory = []; // テスト用:生成した試し鳴らしの AudioContext を記録し、停止済みかを検証する

function closePreviewCtx(ctx) {
  if (ctx.__closed) return; // close() の二重呼び出しで例外にならないよう防ぐ
  ctx.__closed = true;
  ctx.close();
}

function stopPreview() {
  if (!previewCtx) return;
  closePreviewCtx(previewCtx);
  previewCtx = null;
}

function previewVolume(v) {
  stopPreview();
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  previewCtx = ctx;
  previewCtxHistory.push(ctx);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = VOLUME_PREVIEW_FREQ;
  const gain = ctx.createGain();
  gain.gain.value = v;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  const t = ctx.currentTime;
  const dur = VOLUME_PREVIEW_MS / 1000;
  gain.gain.setTargetAtTime(0, t + dur - 0.05, 0.02); // 停止直前にフェードアウト
  osc.stop(t + dur);
  setTimeout(() => {
    if (previewCtx === ctx) previewCtx = null;
    closePreviewCtx(ctx);
  }, VOLUME_PREVIEW_MS + 100);
}

function renderVolumeButtons(level) {
  for (const b of document.querySelectorAll('.vol')) b.classList.toggle('active', b.dataset.vol === level);
}

function setVolume(level) {
  volume = VOLUME_LEVELS[level];
  renderVolumeButtons(level);
  applyVoices(); // プレイ中に音量を変えていた場合(通常は開始画面のみ)にも反映
  if (muted) { muted = false; renderMuteButton(); } // 試し鳴らしが聞こえるようミュートは解除する
  previewVolume(volume);
}

for (const btn of document.querySelectorAll('.vol')) {
  btn.addEventListener('click', () => setVolume(btn.dataset.vol));
}
renderVolumeButtons('medium'); // 起動時は選択状態の表示のみ(試し鳴らしはユーザーが選んだときだけ)

function syncVoices() {
  if (!audioCtx) return;
  const want = Math.max(1, desiredMosquitoCount()); // 蚊が0匹でも基本音1本は鳴らす
  while (voices.length < want) {
    const o = audioCtx.createOscillator();
    o.type = 'sine';
    o.frequency.value = voiceFreq(voices.length);
    const g = audioCtx.createGain();
    g.gain.value = 0; // クリックノイズ防止に0から滑らかに立ち上げる
    o.connect(g).connect(audioCtx.destination);
    o.start();
    voices.push({ osc: o, gain: g });
  }
  applyVoices();
}

function startSound() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  voices = [];
  syncVoices();
}

function updateSound() {
  applyVoices();
}

function stopSound() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  for (const v of voices) {
    v.gain.gain.setTargetAtTime(0, t, 0.02);
    v.osc.stop(t + 0.2);
  }
  const ctx = audioCtx;
  setTimeout(() => ctx.close(), 300);
  audioCtx = null;
  voices = [];
}

// ---- 画面 ----
function showScreen(name) {
  screen = name;
  // 画面遷移時は展開中のプライバシーポリシーを閉じる
  document.getElementById('privacy-content').style.display = 'none';
  if (name !== 'result') hideFinishOverlay(); // リザルトを離れたら FINISH! は必ず消す(通信中の Esc 対策)
  if (name === 'start' && mosquitoes.length > 0) {
    // 開始画面へ戻るときも蚊は即消しせず落下させる(画面外に消えたら削除)
    mosquitoFalling = true;
    startMosquitoLoop();
  }
  for (const s of document.querySelectorAll('.screen')) s.classList.remove('active');
  document.getElementById('screen-' + name).classList.add('active');
}

// 開始画面とプレイ画面で下部ボタン行(ミュート・開始画面に戻る)の縦位置を一致させる。
// 両画面ともボタン行が最終要素(行の下端=画面ボックス下端)のため、総高さを揃えれば
// body の上下中央配置のまま位置が一致する。テキスト行の高さはフォントレンダリングにより
// 環境ごとに微妙に変わるため、CSS の固定値ではなく
// ゲーム開始のたびに両画面の実高さを測って margin-top で補正する
function alignHintToStart(startHeight) {
  const hint = document.querySelector('#screen-play .hint');
  const playHeight = document.getElementById('screen-play').getBoundingClientRect().height;
  const margin = parseFloat(getComputedStyle(hint).marginTop) || 0;
  hint.style.marginTop = (margin + startHeight - playHeight) + 'px';
}

// レベルアップゲージの起点0の位置(バー全幅の左1/3)。左1/3が-50〜0、右2/3が0〜100
const GAUGE_ORIGIN = 100 / 3;

function renderStatus() {
  document.getElementById('freq').textContent = freq;
  // 最大レベルは数字ではなく「MAX」と表記して頭打ちを明示する
  document.getElementById('level').textContent = isMaxLevel() ? 'MAX' : level();
  // 1打鍵あたりの上昇量:上昇していくパラメータであることを示す
  document.getElementById('gain').textContent = Math.pow(2, levelIndex);
  // レベルアップゲージ:起点0から右へ0〜100、左へ0〜-50(マイナスはプラスの半分の長さ)
  const posBar = document.getElementById('lv-bar-pos');
  const negBar = document.getElementById('lv-bar-neg');
  // Lv. MAX 中は Lv. 表記とゲージをグローで光らせる。ミス後は消灯したまま
  document.getElementById('level-wrap').classList.toggle('max', isMaxLevel() && !maxGlowLost);
  if (gauge >= 0) {
    posBar.style.width = (gauge / 100) * (100 - GAUGE_ORIGIN) + '%';
    negBar.style.width = '0%';
    negBar.style.left = GAUGE_ORIGIN + '%'; // 起点に戻す(再プレイ・回復後の次のミスでも右端基準で左へ塗るため)
  } else {
    const w = (-gauge / 50) * GAUGE_ORIGIN;
    negBar.style.left = (GAUGE_ORIGIN - w) + '%';
    negBar.style.width = w + '%';
    posBar.style.width = '0%';
  }
  document.getElementById('combo').textContent = combo;
  // 周波数プログレスバー:0〜MAX_FREQ に対する freq の絶対割合(開始時 440Hz でも 440/20000=2.2% 塗られる)
  const ratio = freq / MAX_FREQ;
  document.getElementById('progress-bar').style.width = (ratio * 100) + '%';
}

// 表示用ローマ字:入力済み部分は実際の入力表記、未入力部分は入力と整合する表記
function romajiView() {
  const st = candidates[0];
  const rest = st.sp.slice(st.typed) +
    defaultRomaji(currentKana, st.pos + st.consume, st.restrictNext);
  return { done: typedStr, rest };
}

function renderWord() {
  document.getElementById('kanji').textContent = currentKanji;
  document.getElementById('kana').textContent = currentKana;
  const view = romajiView();
  const el = document.getElementById('romaji');
  el.innerHTML = '';
  const mk = (text, cls) => {
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = text;
    el.appendChild(span);
  };
  if (view.done.length > 0) mk(view.done, 'done');
  if (view.rest.length > 0) {
    mk(view.rest[0], 'current');
    if (view.rest.length > 1) mk(view.rest.slice(1), 'rest');
  }
}

function flashMiss() {
  const el = document.getElementById('romaji');
  el.classList.remove('miss');
  void el.offsetWidth; // アニメーション再始動のためリフローを挟む
  el.classList.add('miss');
}

// ---- ゲーム進行 ----
// 出題長バンド:レベルアップ(ゲージ100到達)ごとに、お題のかな長の範囲を引き上げる。
// ミスでは Lv を下げないため、バンドも下がらない
const LEN_BANDS = [[2, 4], [3, 6], [5, 8], [7, 10], [9, 12], [11, 14], [13, 16], [15, Infinity]];

function bandIndex() {
  return levelIndex;
}

function lenBand() {
  return LEN_BANDS[bandIndex()];
}

// レベル:進行度100の節目(出題バンド・上昇量と同期)を Lv1〜8 として表示する
function level() {
  return bandIndex() + 1;
}

// 最大レベル(進行度700以上)。表示は「Lv. MAX」、ゲージは100で固定する
function isMaxLevel() {
  return levelIndex === LEN_BANDS.length - 1;
}

function nextWord() {
  const band = lenBand();
  let pool = ITEMS.filter((it) => it.kana.length >= band[0] && it.kana.length <= band[1]);
  if (pool.length === 0) pool = ITEMS; // データ不足時の保険
  const item = pool[Math.floor(Math.random() * pool.length)];
  currentKana = item.kana;
  currentKanji = item.kanji;
  typedStr = '';
  candidates = freshStates(currentKana, 0, false);
  renderWord();
}

function startPlay() {
  stopPreview(); // 音量の試し鳴らし中にゲームを開始しても鳴りっぱなしにしない
  // 開始画面が隠れる前に高さを測っておく(プレイ画面表示後の縦位置合わせで使う)
  const startScreenHeight = document.getElementById('screen-start').getBoundingClientRect().height;
  // 前のプレイで付いた miss クラスを外す(残っていると画面の再表示でシェイクが再実行される)
  document.getElementById('romaji').classList.remove('miss');
  freq = START_FREQ;
  combo = 0; maxCombo = 0; correctCount = 0; missCount = 0;
  levelIndex = 0; gauge = 0; maxGlowLost = false;
  startTime = Date.now();
  nextWord();
  renderStatus();
  showScreen('play');
  alignHintToStart(startScreenHeight); // お題表示後・画面表示後に測る
  resetMosquitoes();
  startMosquitoLoop();
  startSound();
}

// 全パース候補に対して1文字進める。1つでも進めば正打鍵
function advance(ch) {
  const next = [];
  const seen = new Set();
  let completed = false;
  const push = (st) => {
    const key = st.pos + '|' + st.sp + '|' + st.typed + '|' + st.restrictNext;
    if (!seen.has(key)) { seen.add(key); next.push(st); }
  };
  for (const st of candidates) {
    if (st.sp[st.typed] !== ch) continue;
    if (st.typed + 1 < st.sp.length) {
      push({ ...st, typed: st.typed + 1 });
      continue;
    }
    const newPos = st.pos + st.consume;
    if (newPos >= currentKana.length) { completed = true; continue; }
    for (const f of freshStates(currentKana, newPos, st.restrictNext)) push(f);
  }
  return { ok: next.length > 0 || completed, next, completed };
}

function judge(ch) {
  const r = advance(ch);
  if (r.ok) {
    typedStr += ch;
    correctCount++;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    gauge++;
    if (gauge >= 100) {
      levelIndex = Math.min(levelIndex + 1, LEN_BANDS.length - 1);
      gauge = isMaxLevel() ? 100 : 0; // レベルアップでゲージを0に。最大 Lv は到達と同時に満タンで固定
    }
    recentKeyTimes.push(Date.now()); // 蚊の演出用の実効速度(判定には不使用)
    freq = Math.min(MAX_FREQ, freq + Math.pow(2, levelIndex));
    syncMosquitoCount(); // しきい値到達で蚊を追加(演出のみ)
    updateSound();
    renderStatus();
    if (freq >= MAX_FREQ) { endPlay(); return; }
    if (r.completed) {
      nextWord();
    } else {
      candidates = r.next;
      renderWord();
    }
  } else {
    missCount++;
    combo = 0; // コンボ(連続正打数)はミスで0に戻る
    fireflyBlocked = true; // そのプレイでは以後蛍は出現しない
    // ミスでは Lv・上昇量は下げず、レベルアップゲージを-50に戻す(ミスペナルティ)。
    // 最大 Lv ではゲージは100固定のまま動かさず、代わりにグローを消灯する(そのプレイ中は再開しない)
    if (isMaxLevel()) maxGlowLost = true;
    else gauge = -50;
    renderStatus();
    flashMiss();
  }
}

// クリア演出中(FINISH!〜モーダル終了まで)のフラグ。この間はゲーム画面の上でモーダルが進行し、
// キー操作を受け付けない。リザルト画面への遷移はモーダルがすべて終わってから行う
let finishing = false;

function endPlay() {
  // 音はクリアの瞬間には止めず、FINISH! 表示中も 20000Hz を鳴らし続ける。
  // 停止は名前入力ダイアログ表示時、またはリザルト遷移時(ダイアログなしの場合)
  const total = correctCount + missCount;
  const timeMs = Date.now() - startTime;
  lastResult = {
    freq,
    maxCombo,
    timeText: fmtTime(timeMs),
    rank: insectRank(timeMs),
    // 正確率はランキング表と同じルール(fmtAcc):ミス0のときだけ小数なしの「100%」
    accText: total === 0 ? '---'
      : fmtAcc({ accuracyPm: Math.floor(correctCount / total * 1000), missCount }),
  };
  const title = document.getElementById('result-title');
  // タイトルロゴ(開始画面の h1 と同一マークアップ)。固定文字列のみでユーザー入力は含まない
  title.innerHTML = 'Mos<span class="logo-key">key</span>to';
  title.className = 'clear';
  document.getElementById('r-rank').textContent = lastResult.rank;
  document.getElementById('r-time').textContent = lastResult.timeText;
  document.getElementById('r-correct').textContent = correctCount;
  document.getElementById('r-miss').textContent = missCount;
  document.getElementById('r-acc').textContent = lastResult.accText;
  document.getElementById('r-maxcombo').textContent = maxCombo;
  document.getElementById('r-freq').textContent = freq + ' Hz';
  finishing = true;
  mosquitoFrozen = true; // クリアの瞬間の位置で静止(落下はリザルト遷移後)
  showFinishOverlay();
  handleRanking({
    timeMs,
    maxCombo,
    accuracyPm: total === 0 ? 0 : Math.floor(correctCount / total * 1000),
    correctCount,
    missCount,
  });
}

// FINISH! モーダル:クリア直後にゲーム画面を覆い、名前入力ダイアログまたはリザルト遷移への間をつなぐ。
// 消すタイミングは handleRanking が制御する(ダイアログを出す場合はダイアログ表示と同時に切り替え、
// ダイアログもゲーム画面の上に表示する。リザルト画面へはモーダルがすべて終わってから遷移する)
function showFinishOverlay() {
  // ノーミスクリアのときは FINISH! の代わりに金色の PERFECT! を表示する
  const fin = document.querySelector('#finish-overlay .finish');
  fin.textContent = missCount === 0 ? 'PERFECT!' : 'FINISH!';
  fin.classList.toggle('perfect', missCount === 0);
  document.getElementById('finish-overlay').style.display = 'flex';
}

function hideFinishOverlay() {
  document.getElementById('finish-overlay').style.display = 'none';
}

// クリア演出の終了:モーダルをすべて閉じてリザルト画面へ遷移する
function finishToResult() {
  stopSound(); // ダイアログなしでリザルトへ遷移する場合の停止(ダイアログ経由なら停止済みで何もしない)
  finishing = false;
  hideFinishOverlay();
  mosquitoFrozen = false;
  mosquitoFalling = true; // リザルト遷移のタイミングで蚊が落ち始める
  showScreen('result');
}

// ---- 蚊の演出----
// 画面を蚊が漂い、実際の打鍵速度が速いほど飛行速度が上がる。純粋な演出であり、
// スコア・判定には一切使わない(打鍵速度をスコアに使わない方針は維持)
const MOSQUITO_BASE_SPEED = 90;  // 漂う速度(px/秒、アイドル時)
const MOSQUITO_MAX_BOOST = 4;    // 打鍵速度による加速倍率の上限
const KEY_RATE_WINDOW_MS = 2000; // 実効打鍵速度を算出する直近の時間窓
const KEY_RATE_FULL_BOOST = 16;  // この打鍵/秒で加速が上限に達する
const MOSQUITO_MARGIN = 60;      // 画面外へ一時的にはみ出せるマージン(px)
const MOSQUITO_SPEED_VAR = 0.25; // 個体ごとの速度差 ±25%
const MOSQUITO_WOBBLE = 0.35;    // 速度の揺らぎ振幅
const MOSQUITO_FALL_SPEED = 250; // 落下演出の速度(px/秒、等速)
const MOSQUITO_FALL_SWAY = 30;   // 落下中に横にゆらゆら揺れる振幅(px)
// 隠し要素:蚊の代わりに蛍(明るく光る点)が現れる確率。何匹目か(1〜6匹目)に
// 応じて 0〜5%(ノーミス継続へのご褒美要素)
const FIREFLY_CHANCES = [0, 0.01, 0.02, 0.03, 0.04, 0.05];
const FIREFLY_FADE_SEC = 3;      // 終了時、蛍は落ちずに飛び続けて光が消えるまでの秒数(見た目で調整した値)

let mosquitoes = [];      // { el, x, y, isFirefly, angle, speedBias, wobbleFreq, wobblePhase, fallT, fallX0 }
let forceFireflyNext = false; // テスト用:次に生成される1匹を必ず蛍にする
let fireflyBlocked = false;   // 1打でもミスすると、そのプレイでは以後蛍は出現しない(出現済みの蛍はそのまま)
let mosquitoFrozen = false;  // クリア演出:FINISH!〜ダイアログ中はクリアの瞬間の位置で静止
let mosquitoFalling = false; // クリア演出:リザルト遷移後、蚊が重力で落ちていく
let mosquitoRaf = null;
let recentKeyTimes = [];  // 直近の正打鍵時刻(実効速度の算出用)

function typingBoost() {
  const now = Date.now();
  recentKeyTimes = recentKeyTimes.filter((t) => now - t < KEY_RATE_WINDOW_MS);
  const rate = recentKeyTimes.length / (KEY_RATE_WINDOW_MS / 1000);
  return 1 + Math.min(rate / KEY_RATE_FULL_BOOST, 1) * (MOSQUITO_MAX_BOOST - 1);
}

function spawnMosquito() {
  const el = document.createElement('div');
  // 隠し要素:低確率で蛍。音は蚊と同じで、見た目は明るく光る点。
  // 蛍は打鍵速度に反応せず、常にアイドル速度で漂う。
  // 出現率は何匹目かで決まり、ミス後のプレイでは出現しない
  const chance = fireflyBlocked ? 0 : (FIREFLY_CHANCES[mosquitoes.length] || 0);
  const isFirefly = forceFireflyNext || Math.random() < chance;
  forceFireflyNext = false;
  el.className = isFirefly ? 'mosquito firefly' : 'mosquito';
  document.getElementById('mosquitoes').appendChild(el);
  // 画面端(マージン上)のランダムな1点から画面内へ向けて登場する
  const w = window.innerWidth || 800, h = window.innerHeight || 600;
  const side = Math.floor(Math.random() * 4); // 0=上 1=下 2=左 3=右
  let x, y;
  if (side === 0) { x = Math.random() * w; y = -MOSQUITO_MARGIN; }
  else if (side === 1) { x = Math.random() * w; y = h + MOSQUITO_MARGIN; }
  else if (side === 2) { x = -MOSQUITO_MARGIN; y = Math.random() * h; }
  else { x = w + MOSQUITO_MARGIN; y = Math.random() * h; }
  el.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
  mosquitoes.push({
    el, x, y, isFirefly,
    angle: Math.atan2(h / 2 - y, w / 2 - x) + (Math.random() - 0.5),
    speedBias: 1 - MOSQUITO_SPEED_VAR + Math.random() * MOSQUITO_SPEED_VAR * 2,
    wobbleFreq: 0.4 + Math.random() * 0.8, // 揺らぎの周期(Hz)にも個体差
    wobblePhase: Math.random() * Math.PI * 2,
  });
}

// 蚊の増加:周波数のしきい値到達で1匹ずつ追加(最大6匹)。
// 周波数はミスでも下がらない仕様のため、増えた蚊が減ることはない。
// 開始時は音だけが鳴っていて蚊は0匹、500Hz 到達で1匹目が姿を見せる
const MOSQUITO_ADD_FREQS = [500, 1000, 2000, 4000, 8000, 16000];

function desiredMosquitoCount() {
  let n = 0;
  for (const f of MOSQUITO_ADD_FREQS) if (freq >= f) n++;
  return n;
}

function syncMosquitoCount() {
  while (mosquitoes.length < desiredMosquitoCount()) spawnMosquito();
  syncVoices(); // 蚊の数と音のボイス数を同期
}

function resetMosquitoes() {
  document.getElementById('mosquitoes').innerHTML = '';
  mosquitoes = [];
  recentKeyTimes = [];
  mosquitoFrozen = false;
  mosquitoFalling = false;
  fireflyBlocked = false; // 蛍の打ち切りはプレイ単位
  syncMosquitoCount();
}

function startMosquitoLoop() {
  if (mosquitoRaf !== null) return;
  let last = performance.now();
  const step = (now) => {
    // 落下演出はどの画面でも最後まで動かし、通常の飛行はプレイ画面のみ
    if (screen !== 'play' && !mosquitoFalling) { mosquitoRaf = null; return; }
    const dt = Math.min((now - last) / 1000, 0.1); // タブ非表示明けの大ジャンプを抑える
    last = now;
    const w = window.innerWidth, h = window.innerHeight;
    if (mosquitoFrozen) {
      // クリア演出:FINISH!〜ダイアログ中はクリアの瞬間の位置で静止
      mosquitoRaf = requestAnimationFrame(step);
      return;
    }
    if (mosquitoFalling) {
      // 落下演出:リザルト遷移後・開始画面へ戻ったとき、蚊が力尽きて
      // 等速で落ちていく。木の葉のように横にゆらゆら揺れる(揺れの周期は個体差を流用)
      for (let i = mosquitoes.length - 1; i >= 0; i--) {
        const m = mosquitoes[i];
        if (m.isFirefly) {
          // 蛍は落ちずに飛び続け、光がすうっと消えていく。
          // fading で CSS の明滅を止め、JS の opacity でフェードさせる
          if (m.fadeT === undefined) { m.fadeT = 0; m.el.classList.add('fading'); }
          m.fadeT += dt;
          if (m.fadeT >= FIREFLY_FADE_SEC) {
            m.el.remove();
            mosquitoes.splice(i, 1);
            continue;
          }
          m.el.style.opacity = 1 - m.fadeT / FIREFLY_FADE_SEC;
          flyStep(m, dt, now, w, h, MOSQUITO_BASE_SPEED);
          continue;
        }
        m.fallT = (m.fallT || 0) + dt;
        if (m.fallX0 === undefined) m.fallX0 = m.x; // 落下開始時の x を基準に揺れる
        m.y += MOSQUITO_FALL_SPEED * dt;
        m.x = m.fallX0 + MOSQUITO_FALL_SWAY * Math.sin(m.fallT * m.wobbleFreq * Math.PI * 2 + m.wobblePhase);
        m.el.style.transform = 'translate(' + m.x + 'px, ' + m.y + 'px)';
        if (m.y > h + MOSQUITO_MARGIN) { // 画面外に消えたらそれでおしまい
          m.el.remove();
          mosquitoes.splice(i, 1);
        }
      }
      if (mosquitoes.length === 0) { mosquitoRaf = null; return; }
      mosquitoRaf = requestAnimationFrame(step);
      return;
    }
    const speed = MOSQUITO_BASE_SPEED * typingBoost();
    for (const m of mosquitoes) {
      // 蛍は打鍵速度に反応しない:加速せずアイドル速度のまま(揺らぎ・個体差は維持)
      flyStep(m, dt, now, w, h, m.isFirefly ? MOSQUITO_BASE_SPEED : speed);
    }
    mosquitoRaf = requestAnimationFrame(step);
  };
  mosquitoRaf = requestAnimationFrame(step);
}

// 1匹分の飛行(ランダムウォーク)を dt 秒ぶん進める。通常の飛行と、
// 終了後もフェードしながら飛び続ける蛍で共用する
function flyStep(m, dt, now, w, h, speed) {
  m.angle += (Math.random() - 0.5) * 6 * dt; // ふらふらと向きを変えながら漂う
  // 個体差(speedBias)+正弦波の揺らぎで速度が一定にならないようにする
  const wobble = 1 + MOSQUITO_WOBBLE * Math.sin((now / 1000) * m.wobbleFreq * Math.PI * 2 + m.wobblePhase);
  const s = speed * m.speedBias * wobble;
  m.x += Math.cos(m.angle) * s * dt;
  m.y += Math.sin(m.angle) * s * dt;
  // 画面端では跳ね返らず、マージンまではみ出したら画面内へ向き直す
  if (m.x < -MOSQUITO_MARGIN || m.x > w + MOSQUITO_MARGIN || m.y < -MOSQUITO_MARGIN || m.y > h + MOSQUITO_MARGIN) {
    m.x = Math.min(Math.max(m.x, -MOSQUITO_MARGIN), w + MOSQUITO_MARGIN);
    m.y = Math.min(Math.max(m.y, -MOSQUITO_MARGIN), h + MOSQUITO_MARGIN);
    m.angle = Math.atan2(h / 2 - m.y, w / 2 - m.x) + (Math.random() - 0.5); // 画面内へ向き直す
  }
  m.el.style.transform = 'translate(' + m.x + 'px, ' + m.y + 'px)';
}

// ---- 入力 ----
document.addEventListener('keydown', (e) => {
  // IME 変換処理中は打鍵としても操作キーとしても扱わない
  if (e.isComposing || e.keyCode === 229) return;

  // ミュート切替(プレイ中の修飾キー併用は元々計数しないため、打鍵判定には影響しない)
  if ((screen === 'start' || screen === 'play') &&
      e.ctrlKey && !e.altKey && !e.metaKey && (e.key === 'm' || e.key === 'M')) {
    e.preventDefault();
    toggleMute();
    return;
  }

  if (dialogOpen) {
    // 名前入力ダイアログのキー操作:フォーカス位置によらず Enter=登録・Esc=登録しない。
    // ゲーム側のキー処理は行わない。ここで処理を完結させるため二重処理は起きない
    if (dialogKeys && e.key === 'Enter' && e.target !== dialogKeys.skipBtn) {
      // 「登録しない」ボタンにフォーカスがあるときはネイティブの click(=登録しない)を優先する。
      // それ以外は preventDefault で「登録する」ボタンの click との二重発火を防いで登録
      e.preventDefault();
      dialogKeys.ok();
    } else if (dialogKeys && e.key === 'Escape') {
      e.preventDefault();
      dialogKeys.skip();
    }
    return;
  }
  if (finishing) return;  // クリア演出中(FINISH!〜リザルト遷移前)もキー操作を受け付けない

  if (rankingDialogOpen) {
    // ランキングモーダル表示中(開始画面・リザルト共通):Esc / 閉じるボタンで閉じる。
    // 他のキーは無効(Space で開始しない。R で閉じるのは要求外だったため v1.1.1 で削除)
    if (e.key === 'Escape') {
      e.preventDefault();
      closeRankingDialog();
    }
    return;
  }

  if (screen === 'start') {
    if (e.key === ' ' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      startPlay();
    }
    // R でランキングモーダルを開く
    if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      openRankingDialog();
    }
    // P でプライバシーポリシーを開閉
    if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      togglePrivacy();
    }
    return; // スペース・R・P 以外には反応しない
  }

  if (screen === 'play') {
    if (e.key === 'Escape') {
      stopSound();
      showScreen('start'); // 記録は破棄
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return; // ショートカット併用は計数しない
    if (e.key.length !== 1) return; // 修飾キー単独・機能キーは計数しない
    e.preventDefault();
    judge(e.key);
    return;
  }

  if (screen === 'result') {
    if (e.key === 'Escape') { showScreen('start'); return; }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    // ボタンのショートカット(ボタンクリックと同等の操作をキーでも許容)。
    // preventDefault は必須:R でダイアログが開くと入力欄へフォーカスが移り、
    // 既定動作の文字入力が「r」をその入力欄に挿入してしまうため
    // R は排他表示中のボタンに対応:登録し直しボタンが出ていれば登録、
    // 出ていなければランキングモーダルを開く
    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      if (lateRegister) document.getElementById('register-late').click();
      else document.getElementById('btn-ranking-result').click();
    }
    if (e.key === 'x' || e.key === 'X') { e.preventDefault(); document.getElementById('tweet').click(); }
    // P でプライバシーポリシーを開閉(開始画面と同じ)
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); togglePrivacy(); }
  }
});

// ---- 画面上の操作ボタン(キー操作と同じ動作をクリックでも)----
// モーダル表示中は overlay が画面を覆うため、下のボタンはクリックできない(ガードは画面のみで足りる)
document.getElementById('btn-start').addEventListener('click', () => {
  if (screen === 'start') startPlay();
});
document.getElementById('btn-ranking').addEventListener('click', () => {
  if (screen === 'start' && !rankingDialogOpen) openRankingDialog();
});
document.getElementById('btn-quit-play').addEventListener('click', () => {
  if (screen !== 'play' || finishing) return;
  stopSound();
  showScreen('start'); // 記録は破棄
});
document.getElementById('btn-quit-result').addEventListener('click', () => {
  if (screen === 'result' && !dialogOpen) showScreen('start');
});
// リザルトのランキングも開始画面と同じモーダルで表示する
document.getElementById('btn-ranking-result').addEventListener('click', () => {
  if (screen === 'result' && !rankingDialogOpen && !dialogOpen) openRankingDialog();
});

// ---- ローカル実行の判定 ----
const IS_LOCALHOST = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
const DEBUG_TOKEN_STORE_KEY = 'moskeyto-appcheck-debug-token';
let appCheckDebugToken = null;
if (IS_LOCALHOST) {
  appCheckDebugToken = localStorage.getItem(DEBUG_TOKEN_STORE_KEY);
  if (!appCheckDebugToken) {
    appCheckDebugToken = crypto.randomUUID();
    localStorage.setItem(DEBUG_TOKEN_STORE_KEY, appCheckDebugToken);
  }
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = appCheckDebugToken;
}

// ---- バージョン表示(フッター内)----
// ローカル実行では実行元がわかるよう末尾に付記する:file:// は「（file）」、localhost は
// 「（localhost）」
const versionEl = document.getElementById('version');
versionEl.textContent = APP_VERSION;
if (location.protocol === 'file:') {
  versionEl.textContent += '（file）';
} else if (IS_LOCALHOST) {
  versionEl.appendChild(document.createTextNode('（'));
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.id = 'debug-token-copy';
  copyBtn.textContent = 'localhost';
  copyBtn.addEventListener('click', () => navigator.clipboard.writeText(appCheckDebugToken));
  versionEl.appendChild(copyBtn);
  versionEl.appendChild(document.createTextNode('）'));
}

// ---- プライバシーポリシー----
// クリックまたは P キー(開始・リザルト画面のみ。プレイ中の P は打鍵、ダイアログ表示中は無効)で開閉する。
// 開いたらページ最下部(ポリシー全文が見える位置)までスクロールし、閉じたら開く前の位置に戻す
let privacyScrollBefore = 0;
function togglePrivacy() {
  const content = document.getElementById('privacy-content');
  const opening = content.style.display !== 'block';
  content.style.display = opening ? 'block' : 'none';
  if (opening) {
    privacyScrollBefore = window.scrollY;
    window.scrollTo(0, document.documentElement.scrollHeight);
  } else {
    window.scrollTo(0, privacyScrollBefore);
  }
}
document.getElementById('privacy-toggle').addEventListener('click', togglePrivacy);

// モーダル(名前入力・ランキング)表示中はフッターとプライバシーポリシーを隠す(CSS の body.modal-open)
function syncModalOpenClass() {
  document.body.classList.toggle('modal-open', dialogOpen || rankingDialogOpen);
}

// ---- オンラインランキング(Firebase 匿名認証+Firestore)----
// SDK は CDN から動的 import する。読み込み・接続に失敗してもゲーム本体には影響させない。
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyD-SvjY6Jw28QN1pn6_kewmz2fSuVEoe74',
  authDomain: 'mosquito-ranking.firebaseapp.com',
  projectId: 'mosquito-ranking',
  appId: '1:632196198946:web:b9187023a2f8962037907b',
};
const SDK_BASE = 'https://www.gstatic.com/firebasejs/10.12.2/';
// App Check(reCAPTCHA v3):スコア改竄対策として、正規に配信されたページ以外からの
// Firestore アクセスを拒否する(拒否の強制は Firebase コンソール側で適用する)。
// App Check を通らない環境(file:// など)ではランキングのみ無効化され、ゲーム本体は動作する。
// キーを空文字にすると App Check ごと無効化できる(セキュリティルールの検証は常に有効)
const RECAPTCHA_SITE_KEY = '6Lf18kwtAAAAAF_r0rK71gT2qqF7TY0PykfwhOzU';
const RANKING_FETCH_LIMIT = 100; // 取得・表示する件数(圏外はこれ以下に表示されない)
const NAME_STORE_KEY = 'mosquito-name';
// クリアから名前入力ダイアログ表示までの間。プレイの勢いでの誤入力を防ぐ。
// この間は FINISH! モーダルを表示し、リザルトがいきなりダイアログで隠れる印象を避ける
const NAME_DIALOG_DELAY_MS = 1000;

let fbCache = null;
let dialogOpen = false;
// 表示中のダイアログのキー操作。document の keydown ハンドラから参照する
// (input 個別のリスナーだと「閉じた後に同じイベントが document へバブリングして二重処理される」
// バグがあるため、キー処理を document 側に一元化している)
let dialogKeys = null; // { ok, skip, skipBtn }

// ---- ローカルランキング(file:// 実行時のデバッグ用)----
// file:// では App Check を通らずオンラインランキングを利用できないため、fbInit の戻り値
// (fs/db/uid)と同じ形の localStorage 実装に差し替え、登録〜表示の全経路を通信なしで
// 疑似的に動かせるようにする。データはこのブラウザの localStorage にのみ保存される。
// 本番(https 配信)・localhost の挙動には影響しない
const IS_LOCAL_RANKING = location.protocol === 'file:';
const LOCAL_RANKING_STORE_KEY = 'moskeyto-local-ranking';
const LOCAL_UID_STORE_KEY = 'moskeyto-local-uid';

function localRankingInit() {
  // uid を localStorage に固定し、自己ベスト判定・「あなた」行をオンラインと同様に再現する
  let uid = localStorage.getItem(LOCAL_UID_STORE_KEY);
  if (!uid) {
    uid = 'local-' + crypto.randomUUID();
    localStorage.setItem(LOCAL_UID_STORE_KEY, uid);
  }
  // 保存形式:{ uid: { name, timeMs, maxCombo, accuracyPm, correctCount, missCount, updatedAt(エポックms) } }
  const load = () => {
    try { return JSON.parse(localStorage.getItem(LOCAL_RANKING_STORE_KEY)) || {}; }
    catch (e) { return {}; } // 手編集などで壊れた JSON は空として扱う(デバッグ用途のため復旧しない)
  };
  const SERVER_TS = { local: 'serverTimestamp' }; // serverTimestamp の代替(setDoc が現在時刻に置換)
  const toData = (rec) => Object.assign({}, rec, {
    updatedAt: { toDate: () => new Date(rec.updatedAt) }, // fmtDateTime が toDate() を呼ぶ
  });
  const fsLocal = {
    doc: (db, col, id) => id,
    getDoc: async (id) => {
      const rec = load()[id];
      return { exists: () => rec !== undefined, data: () => toData(rec) };
    },
    setDoc: async (id, data) => {
      const all = load();
      const rec = {};
      for (const k of Object.keys(data)) rec[k] = data[k] === SERVER_TS ? Date.now() : data[k];
      all[id] = rec;
      localStorage.setItem(LOCAL_RANKING_STORE_KEY, JSON.stringify(all));
    },
    serverTimestamp: () => SERVER_TS,
    // クエリは「timeMs 昇順 → maxCombo 降順 → accuracyPm 降順 → limit 件」の1種類しか
    // ないため、query は limit 値だけを取り出して getDocs へ渡す
    collection: () => null,
    orderBy: () => null,
    limit: (n) => ({ localLimit: n }),
    query: (...args) => args.reduce((n, a) => (a && a.localLimit) || n, RANKING_FETCH_LIMIT),
    getDocs: async (limitN) => {
      const all = load();
      const docs = Object.keys(all).map((id) => ({ id, data: () => toData(all[id]) }));
      docs.sort((a, b) => {
        const x = a.data(); const y = b.data();
        return (x.timeMs - y.timeMs) || (y.maxCombo - x.maxCombo) || (y.accuracyPm - x.accuracyPm);
      });
      return { docs: docs.slice(0, limitN) };
    },
  };
  return { fs: fsLocal, db: null, uid };
}

async function fbInit() {
  if (fbCache) return fbCache;
  if (IS_LOCAL_RANKING) {
    fbCache = localRankingInit();
    return fbCache;
  }
  const [appM, authM, fsM] = await Promise.all([
    import(SDK_BASE + 'firebase-app.js'),
    import(SDK_BASE + 'firebase-auth.js'),
    import(SDK_BASE + 'firebase-firestore.js'),
  ]);
  const app = appM.initializeApp(FIREBASE_CONFIG);
  if (RECAPTCHA_SITE_KEY) {
    // App Check は他の Firebase サービスを使う前に初期化する
    const acM = await import(SDK_BASE + 'firebase-app-check.js');
    acM.initializeAppCheck(app, {
      provider: new acM.ReCaptchaV3Provider(RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
  }
  const cred = await authM.signInAnonymously(authM.getAuth(app));
  fbCache = { fs: fsM, db: fsM.getFirestore(app), uid: cred.user.uid };
  return fbCache;
}

// 成績比較:負なら a が上位(タイム昇順 → 最大コンボ降順 → 正確率降順)。0 は同成績=同順位。
// タイムは秒単位に丸めて比較する:表示(fmtTime)が秒までのため、
// 「表示は同じタイムなのに順位が違う」を避ける。データ(timeMs)はミリ秒のまま保持し、
// 将来判定を変えたくなった場合に備える。自己ベスト判定・1位判定・同順位判定もこの関数を共有する
function compareEntries(a, b) {
  return (Math.floor(a.timeMs / 1000) - Math.floor(b.timeMs / 1000))
    || (b.maxCombo - a.maxCombo) || (b.accuracyPm - a.accuracyPm);
}

// 名前の無害化:制御文字を除去し、前後空白を落として12文字に制限。
// 表示は必ず textContent 経由のため HTML としては解釈されない(インジェクション対策)
function sanitizeName(raw) {
  return String(raw || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 12);
}

function fmtTime(ms) {
  const sec = Math.floor(ms / 1000);
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}

// 虫の称号(UI 上の呼称は「称号」):クリア時間のみで判定(ランキングの主キーと同じ基準)。
// しきい値は 1/2/3/4/5 分
const INSECT_RANKS = [
  [60000, '蝶'],
  [120000, '蛍'],
  [180000, '蚊'],
  [240000, '蠅'],
  [300000, '蟻'],
];

function insectRank(timeMs) {
  for (const [limit, name] of INSECT_RANKS) if (timeMs < limit) return name;
  return '蛾';
}

// 正確率の表示(ランキング表・リザルト・ポスト文言共通):ミス0のときだけ小数なしの「100%」にする。
// 値(accuracyPm === 1000)ではなく「ミスが0か」で判定する:正確な100%でないのに
// 1000 になる丸めの問題があった場合、100.0% と表示されて気づけるようにする意図。
// 旧レコード(missCount 未保存)は小数第1位まで表示する
function fmtAcc(e) {
  if (e.missCount === 0) return '100%';
  return (e.accuracyPm / 10).toFixed(1) + '%';
}

// 登録日時(Firestore の updatedAt サーバータイムスタンプ)の表示
function fmtDateTime(ts) {
  if (!ts || typeof ts.toDate !== 'function') return '-';
  const d = ts.toDate();
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
    + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

// 名前入力ダイアログ。登録なら名前文字列、スキップなら null を返す
function askName(defaultName) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('name-dialog');
    const input = document.getElementById('name-input');
    const okBtn = document.getElementById('name-ok');
    const skipBtn = document.getElementById('name-skip');
    input.value = defaultName || '';
    overlay.style.display = 'flex';
    dialogOpen = true;
    syncModalOpenClass();
    const ok = () => {
      // 空欄(空白のみ含む)は「（匿名）」で登録する
      done(sanitizeName(input.value) || '（匿名）');
    };
    const skip = () => done(null);
    function done(val) {
      overlay.style.display = 'none';
      dialogOpen = false;
      syncModalOpenClass();
      dialogKeys = null;
      okBtn.removeEventListener('click', ok);
      skipBtn.removeEventListener('click', skip);
      resolve(val);
    }
    okBtn.addEventListener('click', ok);
    skipBtn.addEventListener('click', skip);
    // Enter/Esc は document の keydown ハンドラが処理する(フォーカス位置によらず有効。
    // IME 変換中の Enter はハンドラ先頭の既存ガードで無視される)
    dialogKeys = { ok, skip, skipBtn };
    input.focus();
    input.select();
  });
}

async function saveEntry(fs, myRef, entry, name) {
  try { localStorage.setItem(NAME_STORE_KEY, name); } catch (e) {}
  await fs.setDoc(myRef, {
    name,
    timeMs: entry.timeMs,
    maxCombo: entry.maxCombo,
    accuracyPm: entry.accuracyPm,
    correctCount: entry.correctCount,
    missCount: entry.missCount,
    updatedAt: fs.serverTimestamp(),
  });
}

// Firestore はミリ秒(timeMs)順のため、秒丸めの順位(compareEntries)とは同秒内の順序が
// 一致しないことがある。取得後にクライアント側で並べ直す(保存データ・クエリ・
// インデックスはミリ秒のまま)。取得窓(ミリ秒順の上位 N 件)の境界で同秒グループが切れた場合、
// 窓の外の記録が同秒のコンボ差で本来上位になる可能性はあるが、実用上無視できる範囲とする
function sortDocsByRank(docs) {
  return docs.slice().sort((a, b) => compareEntries(a.data(), b.data()));
}

// 現在の1位の成績を取得する(1位ランクインの事前判定用)。記録が0件なら null。
// ミリ秒最速の1件が秒丸めの1位とは限らないため、上位10件を取得して並べ直してから先頭を返す
async function fetchTopEntry(fs, db) {
  const q = fs.query(
    fs.collection(db, 'ranking'),
    fs.orderBy('timeMs'),
    fs.orderBy('maxCombo', 'desc'),
    fs.orderBy('accuracyPm', 'desc'),
    fs.limit(10)
  );
  const snap = await fs.getDocs(q);
  const sorted = sortDocsByRank(snap.docs);
  return sorted.length > 0 ? sorted[0].data() : null;
}

async function refreshRanking(fs, db, uid, statusEl, tableEl, youEl) {
  const q = fs.query(
    fs.collection(db, 'ranking'),
    fs.orderBy('timeMs'),
    fs.orderBy('maxCombo', 'desc'),
    fs.orderBy('accuracyPm', 'desc'),
    fs.limit(RANKING_FETCH_LIMIT)
  );
  const snap = await fs.getDocs(q);
  renderRanking(sortDocsByRank(snap.docs), uid, statusEl, tableEl, youEl);
}

let lateRegister = null; // 「登録しない」を選んだ後に登録し直す処理(クリアごとに設定)

async function handleRanking(entry) {
  const clearedAt = Date.now();
  // クリア直後はプレイの勢いでダイアログに誤入力しやすいため、最低でもこの時間は FINISH! を表示し続ける
  const waitFinishMinimum = async () => {
    const wait = clearedAt + NAME_DIALOG_DELAY_MS - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  };
  // ランキング表はモーダル(開始画面と共通)に統一したため、リザルトには登録の状態表示のみ残す
  const statusEl = document.getElementById('ranking-status');
  const lateWrap = document.getElementById('register-late-wrap');
  const viewBtn = document.getElementById('btn-ranking-result');
  // 「ランキングに登録する」と「ランキング」ボタンは排他表示(R キーは表示中のボタンに対応)
  const showLateRegister = (on) => {
    lateWrap.style.display = on ? '' : 'none';
    viewBtn.style.display = on ? 'none' : '';
  };
  showLateRegister(false);
  lateRegister = null;
  statusEl.textContent = '';
  try {
    const { fs, db, uid } = await fbInit();
    const myRef = fs.doc(db, 'ranking', uid);
    const mySnap = await fs.getDoc(myRef);
    const old = mySnap.exists() ? mySnap.data() : null;
    // 登録済み記録と同点(秒・コンボ・正確率が全て同じ)は更新扱いにせずダイアログを出さない(v1.0.1 で修正)
    if (!old || compareEntries(entry, old) < 0) {
      let def = old && old.name;
      try { def = def || localStorage.getItem(NAME_STORE_KEY) || ''; } catch (e) {}
      // 1位にランクインするかを FINISH! 表示中にあらかじめ確認し、ダイアログの見出しを
      // 「新記録樹立！」(1位)/「自己新記録樹立！」(それ以外)に切り替える。
      // 取得失敗時は「自己新記録樹立！」にフォールバック
      let isTop = false;
      try {
        const top = await fetchTopEntry(fs, db);
        isTop = !top || compareEntries(entry, top) <= 0;
      } catch (e) {}
      document.querySelector('#name-dialog .dialog-title').textContent =
        isTop ? '新記録樹立！' : '自己新記録樹立！';
      // FINISH! から名前入力ダイアログへ直接切り替える(間にリザルトを見せない)。
      // ダイアログはゲーム画面の上に表示し、閉じてからリザルト画面へ遷移する
      await waitFinishMinimum();
      stopSound(); // 音の停止は名前入力ダイアログの表示時
      hideFinishOverlay();
      const name = await askName(def);
      finishToResult();
      if (name !== null) {
        statusEl.textContent = 'ランキングに登録中…';
        await saveEntry(fs, myRef, entry, name);
        statusEl.textContent = 'ランキングに登録しました';
      } else {
        // 「登録しない」を選んでも、リザルト画面のボタンから登録し直せる
        lateRegister = async () => {
          const n = await askName(def);
          if (n === null) return; // 再スキップ:ボタンは残す
          statusEl.textContent = 'ランキングに登録中…';
          try {
            await saveEntry(fs, myRef, entry, n);
            showLateRegister(false);
            lateRegister = null;
            statusEl.textContent = 'ランキングに登録しました';
          } catch (err) {
            statusEl.textContent = 'ランキングを利用できません(オフラインまたは接続エラー)';
          }
        };
        showLateRegister(true);
      }
    } else {
      // 自己ベスト未満(ダイアログなし):FINISH! からリザルトへ切り替える
      await waitFinishMinimum();
      finishToResult();
    }
  } catch (err) {
    statusEl.textContent = 'ランキングを利用できません(オフラインまたは接続エラー)';
    await waitFinishMinimum();
    finishToResult();
  }
}

document.getElementById('register-late').addEventListener('click', () => {
  if (lateRegister && !dialogOpen) lateRegister();
});

// ---- ランキングモーダル----
// 開始画面・リザルト画面の R キー/ボタンでランキング(上位100件+自分の順位、
// 枠内スクロール)をモーダル表示する。開くたびに最新を取得する(refreshRanking/renderRanking)
let rankingDialogOpen = false;

function closeRankingDialog() {
  document.getElementById('ranking-dialog').style.display = 'none';
  rankingDialogOpen = false;
  syncModalOpenClass();
}

async function openRankingDialog() {
  const statusEl = document.getElementById('rd-status');
  const tableEl = document.getElementById('rd-table');
  const youEl = document.getElementById('rd-you');
  tableEl.innerHTML = '';
  document.getElementById('rd-head').style.display = 'none'; // 読み込み中は項目名も出さない
  youEl.textContent = '';
  statusEl.textContent = 'ランキングに接続中…';
  document.getElementById('ranking-dialog').style.display = 'flex';
  rankingDialogOpen = true;
  syncModalOpenClass();
  try {
    const { fs, db, uid } = await fbInit();
    await refreshRanking(fs, db, uid, statusEl, tableEl, youEl);
  } catch (err) {
    statusEl.textContent = 'ランキングを利用できません(オフラインまたは接続エラー)';
  }
}

document.getElementById('rd-close').addEventListener('click', closeRankingDialog);

// ---- 結果ポスト(X の Web Intent 方式:サーバー・外部ライブラリ不要)----
const TWEET_INTENT_URL = 'https://x.com/intent/post?text=';

let lastResult = null; // 直近のクリア結果(endPlay で設定)

function buildTweetText(r) {
  return 'Moskeytoをプレイしました\n'
    + '称号：' + r.rank + '\n'
    + 'タイム：' + r.timeText + '\n'
    + '#Moskeyto\n'
    + location.href;
}

document.getElementById('tweet').addEventListener('click', () => {
  if (!lastResult || dialogOpen) return;
  window.open(TWEET_INTENT_URL + encodeURIComponent(buildTweetText(lastResult)), '_blank', 'noopener');
});

// 項目名テーブル(#rd-head)とデータテーブル(#rd-table)の列幅を揃える。
// 項目名の行はスクロール要素の外にあり2つのテーブルに分かれるため、両者の自然幅を測って
// 列ごとに大きい方を両方に適用する(「最大コンボ」等は
// 項目名の方が、「名前」等はデータの方が広い)。データ表はスクロールバーの分だけ中央が
// 左に寄るため、最後に項目名テーブルの左端位置も合わせる。表示済み(レイアウト確定後)が前提
function alignRankingHeader() {
  const headEl = document.getElementById('rd-head');
  const tableEl = document.getElementById('rd-table');
  const firstRow = tableEl.querySelector('tr');
  if (!firstRow || headEl.style.display === 'none') return;
  const ths = headEl.querySelectorAll('th');
  const tds = firstRow.children;
  // 再表示に備えてテーブルレベルの指定をリセットしてから自然幅を測る(セルは描画のたびに新規生成)
  for (const t of [headEl, tableEl]) { t.style.tableLayout = ''; t.style.width = ''; }
  headEl.style.marginLeft = '';
  const widths = [];
  let total = 0;
  for (let i = 0; i < ths.length; i++) {
    widths[i] = Math.ceil(Math.max(
      ths[i].getBoundingClientRect().width, tds[i].getBoundingClientRect().width));
    total += widths[i];
  }
  // 固定レイアウトで両テーブルに同じ列幅を適用する
  for (let i = 0; i < ths.length; i++) {
    ths[i].style.width = widths[i] + 'px';
    tds[i].style.width = widths[i] + 'px'; // fixed layout は1行目のセル幅で全行の列幅が決まる
  }
  for (const t of [headEl, tableEl]) { t.style.tableLayout = 'fixed'; t.style.width = total + 'px'; }
  // 横位置の同期
  const tableRect = tableEl.getBoundingClientRect();
  const parent = headEl.parentElement;
  headEl.style.alignSelf = 'flex-start';
  headEl.style.marginLeft =
    (tableRect.left - (parent.getBoundingClientRect().left + parent.clientLeft)) + 'px';
}
window.addEventListener('resize', () => { if (rankingDialogOpen) alignRankingHeader(); });

function renderRanking(docs, uid, statusEl, tableEl, youEl) {
  // ローカルランキング(file:// デバッグ用)では、オンラインの記録でないことが分かる表示を出す
  statusEl.textContent = docs.length === 0 ? 'まだ記録がありません'
    : (IS_LOCAL_RANKING ? 'ローカルランキング（デバッグ用）' : '');
  tableEl.innerHTML = '';
  // 項目名はスクロール要素の外の別テーブルに描画する
  // (記録が1件もないときはヘッダーも出さない)
  const headEl = document.getElementById('rd-head');
  headEl.innerHTML = '';
  headEl.style.display = docs.length > 0 ? '' : 'none';
  if (docs.length > 0) {
    const tr = document.createElement('tr');
    for (const text of ['順位', '名前', '称号', 'タイム', '最大コンボ', '正確率', '正打鍵数', 'ミス数', '登録日時']) {
      const th = document.createElement('th');
      th.textContent = text;
      tr.appendChild(th);
    }
    headEl.appendChild(tr);
  }
  let rank = 0;
  let prev = null;
  let myRank = null;
  let myEntry = null;
  docs.forEach((d, i) => {
    const e = d.data();
    if (prev === null || compareEntries(e, prev) !== 0) rank = i + 1; // 同成績は同順位
    prev = e;
    if (d.id === uid) { myRank = rank; myEntry = e; }
    // 取得した全件(最大 RANKING_FETCH_LIMIT 件)を表示し、枠内スクロールで見る
    const tr = document.createElement('tr');
    if (d.id === uid) tr.className = 'ranking-me';
    if (rank <= 3) tr.classList.add('rank-' + rank); // 1〜3位は金・銀・銅。同順位なら全員光る
    const cells = [
      rank + '位',
      e.name,
      insectRank(e.timeMs), // 称号。Firestore には保存せずタイムから導出(旧レコードにも表示できる)
      fmtTime(e.timeMs),
      String(e.maxCombo), // 項目名の行があるため「コンボ」の接頭辞は不要
      fmtAcc(e),
      // 正打鍵数・ミス打鍵数は後から追加したフィールドのため、旧レコードは「-」表示
      e.correctCount === undefined ? '-' : String(e.correctCount),
      e.missCount === undefined ? '-' : String(e.missCount),
      fmtDateTime(e.updatedAt),
    ];
    for (const text of cells) {
      const td = document.createElement('td');
      td.textContent = text; // インジェクション対策:HTML として解釈させない
      tr.appendChild(td);
    }
    tableEl.appendChild(tr);
  });
  // 称号を含め表の列順(称号→タイム→コンボ→正確率)、コンボは「xxx コンボ」表記、
  // コロン・括弧は全角
  youEl.textContent = myRank !== null
    ? 'あなた：' + myRank + '位（' + insectRank(myEntry.timeMs) + ' / ' + fmtTime(myEntry.timeMs) + ' / ' + myEntry.maxCombo + ' コンボ / ' + fmtAcc(myEntry) + '）'
    : 'あなたの記録は未登録、または ' + RANKING_FETCH_LIMIT + ' 位圏外です';
  alignRankingHeader();
}

// ---- テスト用フック ----
window.__mosquitoTest = {
  getState: () => {
    const view = currentKana ? romajiView() : null;
    return {
      version: APP_VERSION,
      screen, frequency: freq, combo, maxCombo, gauge, levelIndex, level: level(),
      mosquitoCount: mosquitoes.length, mosquitoBoost: typingBoost(),
      voiceCount: voices.length, muted, volume,
      previewPlaying: previewCtx !== null, // 音量の試し鳴らし中かどうか(テスト用)
      previewStates: previewCtxHistory.map((c) => c.state), // 各試し鳴らしの再生/停止状態(テスト用)
      correctCount, missCount,
      rank: lastResult ? lastResult.rank : null,
      kana: currentKana,
      kanji: currentKanji,
      romaji: view ? view.done + view.rest : null,
      pos: view ? view.done.length : 0,
    };
  },
  insectRank, // しきい値の境界テスト用
  // お題をかな指定で差し替える(お題約1000件でプールのインデックス指定は
  // 現実的でないため、テストは本フックで決定的にお題を選ぶ)
  setWord: (kana) => {
    if (screen !== 'play') return;
    const item = ITEMS.find((it) => it.kana === kana);
    if (!item) return;
    currentKana = item.kana;
    currentKanji = item.kanji;
    typedStr = '';
    candidates = freshStates(currentKana, 0, false);
    renderWord();
  },
  setFrequency: (hz) => {
    if (screen !== 'play') return;
    freq = Math.min(MAX_FREQ, hz);
    syncMosquitoCount();
    updateSound();
    renderStatus();
  },
  setCombo: (n) => {
    if (screen !== 'play') return;
    combo = n;
    // ノーミスで n 正打した状態を再現:Lv と、その Lv 内のゲージ(0〜100)に分解する
    levelIndex = Math.min(Math.floor(n / 100), LEN_BANDS.length - 1);
    gauge = isMaxLevel() ? 100 : Math.min(n - levelIndex * 100, 100); // 最大 Lv はゲージ100固定
    if (combo > maxCombo) maxCombo = combo;
    renderStatus();
  },
  compareEntries,
  sanitizeName,
  buildTweetText,
  fmtAcc,
  // 名前入力ダイアログを直接開く(通常は Firebase 接続時のみ開くため、キー操作のテスト用)
  openNameDialog: (def) => askName(def || ''),
  // 次に生成される1匹を必ず蛍にする(蛍は低確率の抽選のため、狙って出して
  // 挙動を確認できるようにするテスト用)
  forceNextFirefly: () => { forceFireflyNext = true; },
  // ランキングモーダルに任意の成績データを描画する(レイアウトのテスト用。
  // 通信を伴わないため gstatic 遮断下でもデータ描画経路を検証できる)
  renderRankingWith: (entries, uid) => {
    const docs = entries.map((e, i) => ({ id: 'u' + i, data: () => e }))
      .sort((a, b) => compareEntries(a.data(), b.data()));
    document.getElementById('ranking-dialog').style.display = 'flex';
    rankingDialogOpen = true;
    syncModalOpenClass();
    renderRanking(docs, uid,
      document.getElementById('rd-status'),
      document.getElementById('rd-table'),
      document.getElementById('rd-you'));
  },
};
