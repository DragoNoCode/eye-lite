(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.EyeMap = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const kinds = { ui: '画面', api: 'API', db: 'データ', other: 'その他' };
  const limits = { nodes: 40, edges: 100, title: 80, name: 60, note: 1000, label: 60, file: 262144 };
  const validId = /^[a-zA-Z0-9_-]{1,64}$/;
  const clean = (s, max) => typeof s === 'string' ? s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\r\n?/g, '\n').trim().slice(0,max) : '';
  function id() {
    return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  }
  function normalize(raw) {
    if (!raw || raw.version !== 1 || !Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) throw new Error('EYE LiteのJSON形式ではありません。');
    if (raw.nodes.length > limits.nodes || raw.edges.length > limits.edges) throw new Error('カード40枚・接続100本までです。');
    const seen = new Set();
    const nodes = raw.nodes.map((n) => {
      const name = clean(n?.name, limits.name);
      if (!n || typeof n.id !== 'string' || !validId.test(n.id) || seen.has(n.id) || !name) throw new Error('カードのIDまたは名前が正しくありません。');
      seen.add(n.id);
      return {id:n.id, kind:Object.hasOwn(kinds,n.kind) ? n.kind : 'other', name, note:clean(n.note,limits.note)};
    });
    const edgeIds = new Set(), pairs = new Set();
    const edges = raw.edges.map((e) => {
      if (!e || typeof e.id !== 'string' || !validId.test(e.id) || edgeIds.has(e.id) || !seen.has(e.from) || !seen.has(e.to) || e.from === e.to) throw new Error('接続のIDまたは接続先が正しくありません。');
      const k = e.from + '>' + e.to;
      if (pairs.has(k)) throw new Error('同じ向きの接続が重複しています。');
      pairs.add(k); edgeIds.add(e.id);
      return {id:e.id,from:e.from,to:e.to,label:clean(e.label,limits.label)};
    });
    return {version:1,title:clean(raw.title,limits.title)||'無題のマップ',nodes,edges};
  }
  function empty() { return {version:1,title:'無題のマップ',nodes:[],edges:[]}; }
  function sample() {
    return normalize({version:1,title:'架空の図書貸出アプリ',nodes:[
      {id:'sample-ui',kind:'ui',name:'本の一覧',note:'貸出できる本を表示する。'},
      {id:'sample-api',kind:'api',name:'蔵書API',note:'本の一覧と貸出状況を返す。'},
      {id:'sample-db',kind:'db',name:'蔵書データ',note:'タイトルと貸出状態を管理する。'}
    ],edges:[
      {id:'sample-edge-a',from:'sample-ui',to:'sample-api',label:'一覧を取得'},
      {id:'sample-edge-b',from:'sample-api',to:'sample-db',label:'蔵書を照会'}
    ]});
  }
  function importJSON(value) {
    if (typeof value !== 'string' || new TextEncoder().encode(value).length > limits.file) throw new Error('JSONファイルは256KiBまでです。');
    let raw;
    try {raw=JSON.parse(value);} catch {throw new Error('JSONを読み取れません。');}
    return normalize(raw);
  }
  function deleteNode(state, id) {
    return normalize({...state,nodes:state.nodes.filter(n=>n.id!==id),edges:state.edges.filter(e=>e.from!==id&&e.to!==id)});
  }
  // User text stays plain in Markdown: no active links, HTML or images.
  const md = s => s.replace(/[\n\t]+/g,' ').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(/[\\`*_{}\[\]()#+!|~:.-]/g,'\\$&');
  function markdown(state) {
    const s=normalize(state), byId=new Map(s.nodes.map(n=>[n.id,n]));
    const lines=['# '+md(s.title),'','## カード',''];
    if (!s.nodes.length) lines.push('（カードなし）');
    for(const n of s.nodes) lines.push('- **'+md(n.name)+'**（'+kinds[n.kind]+'）'+(n.note?'：'+md(n.note):''));
    lines.push('','## 接続','');
    if (!s.edges.length) lines.push('（接続なし）');
    for(const e of s.edges) lines.push('- '+md(byId.get(e.from).name)+' → '+md(byId.get(e.to).name)+(e.label?'：'+md(e.label):''));
    return lines.join('\n')+'\n';
  }
  return {kinds,limits,normalize,id,empty,sample,importJSON,deleteNode,markdown};
});
