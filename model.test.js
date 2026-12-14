'use strict';
const test=require('node:test'), a=require('node:assert/strict'), M=require('./model.js');
test('fictional map round trips as JSON',()=>a.deepEqual(M.importJSON(JSON.stringify(M.sample())),M.sample()));
test('blank state round trips',()=>a.deepEqual(M.normalize(M.empty()),M.empty()));
test('delete a node removes only incident links',()=>{
  const state=M.deleteNode(M.sample(),'sample-ui');
  a.deepEqual(state.nodes.map(n=>n.id),['sample-api','sample-db']);
  a.deepEqual(state.edges.map(e=>e.id),['sample-edge-b']);
});
test('normalize rejects dangling, loop and duplicate directed links',()=>{
  for(const update of [{to:'missing'},{to:'sample-ui'}]){
    const s=M.sample();Object.assign(s.edges[0],update);a.throws(()=>M.normalize(s));
  }
  const s=M.sample();s.edges.push({...s.edges[0],id:'dupe'});a.throws(()=>M.normalize(s));
});
test('data shape, unknown fields and size constrained',()=>{
  a.throws(()=>M.importJSON('invalid'));
  a.throws(()=>M.importJSON(' '.repeat(300000)));
  a.throws(()=>M.normalize({...M.sample(),version:2}));
  const s=M.sample();
  s.nodes[0]={...s.nodes[0],kind:'constructor',token:'not retained',note:'x'.repeat(1100)};
  const n=M.normalize(s).nodes[0];
  a.equal(n.kind,'other');a.equal(n.note.length,1000);a.equal(n.token,undefined);
});
test('markdown renders graph and disables user HTML and image syntax',()=>{
  const s=M.sample();s.nodes[0].note='<img src=x> ![pic](https://test.invalid/a)\n# fake';
  const out=M.markdown(s);
  a.match(out,/本の一覧 → 蔵書API/);
  a.ok(out.includes('&lt;img src=x&gt;'));
  a.ok(!out.includes('<img')&&!out.includes('![pic]')&&!out.includes('\n# fake'));
});
