(function () {
  'use strict';
  const M = EyeMap, key = 'dragonocode.eye-lite.map.v1', $ = id => document.getElementById(id);
  const SVG = 'http://www.w3.org/2000/svg';
  let data = M.sample(), nodeEdit = '', edgeEdit = '', storageWarning = '';
  try {
    const saved = localStorage.getItem(key);
    if (saved) data = M.importJSON(saved);
  } catch { storageWarning = '保存済みデータを読み取れませんでした。必要に応じてJSONを読み込んでください。'; }
  function say(message, error = false) {
    $('status').textContent = message;
    $('status').classList.toggle('error',error);
  }
  function save(next, msg) {
    try { data = M.normalize(next); } catch (e) { say(e.message,true); return false; }
    try { localStorage.setItem(key,JSON.stringify(data)); say(msg); }
    catch { say(msg + ' 端末に保存できません。ページを閉じる前にJSONを出力してください。',true); }
    return true;
  }
  function textElement(tag,value) { const el=document.createElement(tag);el.textContent=value;return el; }
  function svgElement(tag,attrs,text) {
    const el=document.createElementNS(SVG,tag);
    Object.entries(attrs).forEach(([name,value])=>el.setAttribute(name,value));
    if (text !== undefined) el.textContent=text;
    return el;
  }
  const truncate = s => {
    const chars = Array.from(s.replace(/\s+/g,' '));
    return chars.length > 12 ? chars.slice(0,11).join('')+'…' : s;
  };
  function graph() {
    const svg=$('graph'), pos=new Map(), groups=Object.keys(M.kinds).map(k=>data.nodes.filter(n=>n.kind===k));
    const height=Math.max(220,90+Math.max(...groups.map(g=>g.length))*56);
    svg.replaceChildren(svgElement('title',{id:'graph-title'},'構成図。詳細と接続名はカード・つながり欄に表示。'));
    svg.setAttribute('viewBox','0 0 780 '+height);
    const defs=svgElement('defs',{}), arrow=svgElement('marker',{id:'arrow',viewBox:'0 0 10 10',refX:8,refY:5,markerWidth:7,markerHeight:7,orient:'auto-start-reverse'});
    arrow.append(svgElement('path',{d:'M 0 0 L 10 5 L 0 10 z',fill:'#82b8c8'}));defs.append(arrow);svg.append(defs);
    groups.forEach((group,j)=>{
      const x=24+190*j;
      svg.append(svgElement('text',{x,y:33,class:'graph-title'},'0'+(j+1)+' / '+Object.values(M.kinds)[j]));
      group.forEach((n,i)=>pos.set(n.id,{x,y:74+56*i,w:156}));
    });
    if(!data.nodes.length) svg.append(svgElement('text',{x:390,y:125,'text-anchor':'middle',class:'graph-empty'},'カードを追加すると、この場所に表示されます。'));
    for(const e of data.edges) {
      const a=pos.get(e.from),b=pos.get(e.to);let d;
      if(a.x===b.x) d='M '+(a.x+a.w)+' '+(a.y+17)+' C '+(a.x+a.w+23)+' '+(a.y+17)+' '+(b.x+b.w+23)+' '+(b.y+17)+' '+(b.x+b.w)+' '+(b.y+17);
      else {
        const right=b.x>a.x, start=a.x+(right?a.w:0), end=b.x+(right?0:b.w), ay=a.y+17, by=b.y+17;
        if(Math.abs(a.x-b.x)>190) d='M '+start+' '+ay+' C '+(start+(right?18:-18))+' '+ay+' '+(start+(right?15:-15))+' 53 '+(start+(right?28:-28))+' 53 H '+(end+(right?-26:26))+' Q '+(end+(right?-12:12))+' 53 '+end+' '+by;
        else d='M '+start+' '+ay+' C '+((start+end)/2)+' '+ay+' '+((start+end)/2)+' '+by+' '+end+' '+by;
      }
      svg.append(svgElement('path',{d,class:'graph-edge','marker-end':'url(#arrow)'}));
    }
    for(const n of data.nodes) {
      const p=pos.get(n.id),g=svgElement('g',{});
      g.append(svgElement('title',{},n.name),svgElement('rect',{x:p.x,y:p.y,width:p.w,height:34,rx:8,class:'graph-node '+n.kind}),svgElement('text',{x:p.x+9,y:p.y+21,class:'graph-text'},truncate(n.name)));
      svg.append(g);
    }
  }
  function mini(label,action,context) {
    const b=textElement('button',label);b.type='button';b.setAttribute('aria-label',label+'：'+context);b.addEventListener('click',action);return b;
  }
  function drawLists() {
    const nodes=$('nodes'),edges=$('edges');nodes.replaceChildren();edges.replaceChildren();
    const names=new Map(data.nodes.map(n=>[n.id,n.name]));
    for(const n of data.nodes) {
      const li=document.createElement('li'), value=document.createElement('div'), buttons=document.createElement('div');buttons.className='mini';
      value.append(textElement('strong',n.name),textElement('small',M.kinds[n.kind]+(n.note?' · '+n.note:'')));
      buttons.append(mini('編集',()=>startNode(n),n.name),mini('削除',()=>{
        const linked=data.edges.filter(e=>e.from===n.id||e.to===n.id).length;
        if(!confirm(n.name+' を削除しますか？'+(linked?' 接続 '+linked+' 本も削除されます。':'')))return;
        save(M.deleteNode(data,n.id),'カードを削除しました。');clearEditors();render();$('node-name').focus();
      },n.name));li.append(value,buttons);nodes.append(li);
    }
    for(const e of data.edges) {
      const li=document.createElement('li'),value=document.createElement('div'),buttons=document.createElement('div');buttons.className='mini';
      const label=names.get(e.from)+' → '+names.get(e.to);
      value.append(textElement('strong',label));if(e.label)value.append(textElement('small',e.label));
      buttons.append(mini('編集',()=>startEdge(e),label),mini('削除',()=>{
        if(!confirm('この接続を削除しますか？'))return;
        save({...data,edges:data.edges.filter(x=>x.id!==e.id)},'接続を削除しました。');clearEdge();render();$('edge-from').focus();
      },label));li.append(value,buttons);edges.append(li);
    }
  }
  function drawSelects() {
    const ids=['edge-from','edge-to'];
    const previous=ids.map(id=>$(id).value);
    ids.forEach((id,i)=>{
      const s=$(id);s.replaceChildren();s.append(new Option(data.nodes.length?'カードを選択':'カードを追加してください',''));
      for(const n of data.nodes) s.append(new Option(n.name,n.id));
      s.value=data.nodes.some(n=>n.id===previous[i])?previous[i]:'';
      s.disabled=data.nodes.length<2;
    });
    $('edge-submit').disabled=data.nodes.length<2;
  }
  function render() {
    $('map-title').value=data.title;
    $('counts').textContent=data.nodes.length+' カード / '+data.edges.length+' 接続';
    graph();drawLists();drawSelects();
  }
  function clearNode() {nodeEdit='';$('node-form').reset();$('node-submit').textContent='カードを追加';$('node-cancel').hidden=true;}
  function clearEdge() {edgeEdit='';$('edge-form').reset();$('edge-submit').textContent='接続を追加';$('edge-cancel').hidden=true;}
  function clearEditors(){clearNode();clearEdge();}
  function startNode(n){nodeEdit=n.id;$('node-name').value=n.name;$('node-kind').value=n.kind;$('node-note').value=n.note;$('node-submit').textContent='カードを更新';$('node-cancel').hidden=false;$('node-name').focus();}
  function startEdge(e){edgeEdit=e.id;$('edge-from').value=e.from;$('edge-to').value=e.to;$('edge-label').value=e.label;$('edge-submit').textContent='接続を更新';$('edge-cancel').hidden=false;$('edge-from').focus();}
  $('map-title').addEventListener('change',()=>{save({...data,title:$('map-title').value},'マップ名を保存しました。');$('map-title').value=data.title;});
  $('node-form').addEventListener('submit',e=>{
    e.preventDefault();
    const n={id:nodeEdit||M.id(),name:$('node-name').value,kind:$('node-kind').value,note:$('node-note').value};
    if(!n.name.trim()){say('カード名を入力してください。',true);return;}
    if(save({...data,nodes:nodeEdit?data.nodes.map(x=>x.id===nodeEdit?n:x):[...data.nodes,n]},nodeEdit?'カードを更新しました。':'カードを追加しました。')){clearNode();render();$('node-name').focus();}
  });
  $('edge-form').addEventListener('submit',e=>{
    e.preventDefault();
    const x={id:edgeEdit||M.id(),from:$('edge-from').value,to:$('edge-to').value,label:$('edge-label').value};
    if(x.from===x.to){say('異なるカードを選んでください。',true);return;}
    if(save({...data,edges:edgeEdit?data.edges.map(y=>y.id===edgeEdit?x:y):[...data.edges,x]},edgeEdit?'接続を更新しました。':'接続を追加しました。')){clearEdge();render();$('edge-from').focus();}
  });
  $('node-cancel').addEventListener('click',()=>{clearNode();$('node-name').focus();});
  $('edge-cancel').addEventListener('click',()=>{clearEdge();$('edge-from').focus();});
  function replace(state,message) {
    if(!confirm('現在のマップを置き換えますか？ 残したい場合は先にJSON保存してください。'))return;
    if(save(state,message)){clearEditors();render();$('map-title').focus();}
  }
  $('load-demo').addEventListener('click',()=>replace(M.sample(),'架空サンプルを読み込みました。'));
  $('blank').addEventListener('click',()=>replace(M.empty(),'空のマップを作成しました。'));
  function download(name,body,type) {
    const url=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  $('save-md').addEventListener('click',()=>download('eye-lite-map.md',M.markdown(data),'text/markdown;charset=utf-8'));
  $('save-json').addEventListener('click',()=>download('eye-lite-map.json',JSON.stringify(data,null,2)+'\n','application/json'));
  $('load-json').addEventListener('click',()=>$('file').click());
  $('file').addEventListener('change',async ()=>{
    const file=$('file').files[0];if(!file)return;
    try {
      if(file.size>M.limits.file)throw new Error('JSONファイルは256KiBまでです。');
      replace(M.importJSON(await file.text()),'JSONを読み込みました。');
    }catch(e){say(e.message,true);}finally{$('file').value='';}
  });
  render();if(storageWarning)say(storageWarning,true);
})();
