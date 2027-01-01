const examples = all('#demo .dialogue section');
function choosePanel(hash,scroll){
  if(!['#demo','#relay'].includes(hash))return;
  one('#demo').hidden=hash!=='#demo';one('#relay').hidden=hash!=='#relay';
  all('.demo-select a').forEach(a=>{
    if(a.hash===hash)a.setAttribute('aria-current','step');
    else a.removeAttribute('aria-current');
  });
  if(scroll)one(hash).scrollIntoView({block:'start'});
}
all('a[href="#demo"],a[href="#relay"]').forEach(a=>a.addEventListener('click',e=>{
  if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)choosePanel(a.hash,true);
}));
window.addEventListener('hashchange',()=>choosePanel(location.hash,true));
one('#trust-ai').onclick=()=>{
  one('#relay-hint').hidden=false;one('#relay-hint').scrollIntoView({block:'nearest'})
};
function resetRelay(done){
  one('#relay-hint').hidden=true;
  one('#relay-start').hidden=done;one('#relay-end').hidden=!done;
  one('#relay section:not([hidden]) h3').focus({preventScroll:true});
  one('#relay .demo-frame').scrollIntoView({block:'nearest'});
}
one('#verify-path').onclick=()=>resetRelay(true);
one('#relay-reset').onclick=()=>resetRelay(false);
function setScene(n){
  examples.forEach((s,i)=>s.hidden=i!==n);
  all('#demo .app-canvas').forEach((a,i)=>a.hidden=i!==Math.min(n,2));
  all('.hint').forEach(h=>h.hidden=true);
  one('#restart').hidden=n===0;one('#copy-example').hidden=n!==0;
  one('h3',examples[n]).focus({preventScroll:true});
  const area=one('.demo-frame');
  const top=area.getBoundingClientRect().top;
  if(top<0 || area.getBoundingClientRect().bottom>innerHeight)area.scrollIntoView({block:'start'});
}
all('[data-go]').forEach(b=>b.onclick=()=>setScene(+b.dataset.go));
all('[data-hint]').forEach(b=>b.onclick=()=>{
  const el=one('#hint-'+b.dataset.hint);el.hidden=false;
  el.setAttribute('tabindex','-1');el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});
});
one('#restart').onclick=()=>setScene(0);
one('#phenomenon').oninput=e=>{
  const line=e.target.value.trim()||e.target.placeholder;
  one('#takeaway').textContent=line+(/[。！？.!?]$/.test(line)?'':'。')+'请先问我一个看屏幕就能回答的问题，再告诉我一个不改文件的核对办法。';
};
const drafts=new Map();
const choose=one('#choose-move');
function switchDraft(i){
  const d=drafts.get(i);
  choose.value=i;
  one('#original').textContent=d.base;
  one('#variant').value=d.variant;
  one('#preference').value=d.pref;
  one('#evidence').value=d.evidence;
  one('#method-result').hidden=true;
  one('#method-text').value='';
}
for(const b of all('[data-move]')){
  const i=b.dataset.move;
  drafts.set(i,{base:one('#move'+i).textContent,variant:b.dataset.alt,pref:'unknown',evidence:''});
  choose.add(new Option(b.dataset.label,i));
  b.onclick=()=>{
    switchDraft(i);one('#adapt').open=true;one('#adapt').scrollIntoView({block:'start'});
    choose.focus({preventScroll:true});
  };
}
choose.onchange=()=>switchDraft(choose.value);
switchDraft('1');
for(const control of all('#variant,#preference,#evidence'))control.oninput=()=>{
  Object.assign(drafts.get(choose.value),{variant:one('#variant').value,pref:one('#preference').value,evidence:one('#evidence').value});
  one('#method-result').hidden=true;one('#method-text').value='';
};
function method(){
  const d=drafts.get(choose.value);
  if(d.pref==='new'&&!d.variant.trim()){
    one('#variant').focus();say('先写下改过的问法，或选择另一种做法。');return ''
  }
  const lines=['遇到这种情况　'+choose.selectedOptions[0].text,'我的选择　'+one('#preference').selectedOptions[0].text];
  if(['old','unknown'].includes(d.pref))lines.push('原问法　'+d.base);
  if(['new','unknown'].includes(d.pref)&&d.variant.trim())lines.push('改写　'+d.variant.trim());
  lines.push('核对依据或停止条件　'+(d.evidence.trim()||'待确认'));
  one('#method-text').value=lines.join('\n');one('#method-result').hidden=false;
  return lines.join('\r\n')+'\r\n'
}
one('#preview-method').onclick=()=>{if(method())one('#method-result').scrollIntoView({block:'nearest'})};
one('#save-method').onclick=()=>{
  const text=method();if(text)download('我的方法-'+choose.value+'-'+Date.now()+'.txt',text)
};
const journal=all('.journal-right>label textarea');
const labels=['目标和限制','可用版本和步骤','亲自核对和未验证','卡点或有用的话及下一步'];
function getNote(){
  return journal.map((q,i)=>(i+1)+'　'+labels[i]+'｜'+(q.value.trim().replace(/[\r\n]+/g,'　')||'待确认')).join('\n')
}
function showNote(){
  if(journal.every(q=>!q.value.trim())){journal[0].focus();say('先写下你想做的事，其他几行可以稍后再补。');return false}
  const note=getNote();
  if(note!==one('#journal-text').value){
    one('#journal-text').value=note;
    one('#handoff').value=note+'\n\n请先复述什么不能改。信息不够就问我一个看屏幕能回答的问题，等我回答。信息够了就给我一个不改文件的核对动作和判断依据。教我自己核对位置，不要索取实际路径。';
  }
  one('#journal-result').hidden=false;
  return true
}
journal.forEach(el=>el.addEventListener('input',()=>{
  one('#journal-result').hidden=true;one('#journal-text').value='';one('#handoff').value='';one('#next-chat').open=false;
}));
one('#preview').onclick=()=>{if(showNote())one('#journal-result').scrollIntoView({block:'nearest'})};
one('#save').onclick=()=>{
  if(!showNote())return;
  const now=new Date();
  const when=[now.getFullYear(),now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes(),now.getSeconds()].map(x=>String(x).padStart(2,'0')).join('');
  download('我的续做卡-'+when+'.txt',getNote().replaceAll('\n','\r\n')+'\r\n');
  say('请确认文件已保存。如果浏览器阻止下载，可以复制四行到记事本。');
};
function configure(data){
  const relay=data.mode==='relay';
  const linked=['#demo','#relay'].includes(location.hash);
  choosePanel(linked?location.hash:relay?'#relay':'#demo',linked);
  if(relay){
    one('#hero-title').innerHTML='原对话舍不得动？<br><em>换个窗口接着练。</em>';
    one('#hero-intro').textContent='旧聊天不用动。照着它给自己记四行，再开一个新对话，看看能不能接着做。';
    one('.hero-art').replaceChildren(one('#relay-art').content.cloneNode(true));
    one('#hero-button').href='#relay';one('#hero-button span').textContent='试一次换聊天';
    one('#first').textContent='练习原件要保留。记录写着“练习 › 试改02”，窗口显示“归档 › 试改02”。请先问我一个看屏幕能回答的问题，别改文件。';
    one('#first-tip').textContent='这是虚构例子。用自己的记录时，先去掉真实路径。';
  }
  const put=(sel,val)=>{if(val)one(sel).textContent=val};
  const addLink=(sel,name,where)=>{
    if(!where)return;
    let url;try{url=new URL(where)}catch{return}
    if(url.protocol!=='https:'||url.username||url.password)return;
    const a=document.createElement('a');a.href=url.href;a.textContent=name+' ↗';a.target='_blank';a.rel='noopener noreferrer';a.title=url.hostname;
    one(sel).append(a)
  };
  put('#period',data.period);put('#topic',data.topic);put('#expected',data.expected);put('#verify',data.verify);
  put('#intro',data.when);put('#env-info',data.env);put('#support',data.support);put('#materials',data.where);
  if(data.tools){one('#tools-info').hidden=false;put('#tools-info','本期可使用的工具　'+data.tools)}
  addLink('#material-link','拿本期材料',data.material);
  addLink('#example-link','查看示例',data.example);
  addLink('#archive-link','找往期练习',data.history);
  addLink('#environment','环境检查指引',data.setup);
  if(data.topic)document.title='AI Gym · '+data.topic;
}
configure(JSON.parse(one('#issue').textContent));
let beforePrint;
window.addEventListener('beforeprint',()=>{
  beforePrint=all('details').map(d=>d.open);all('details').forEach(d=>d.open=true)
});
window.addEventListener('afterprint',()=>{if(beforePrint)all('details').forEach((d,i)=>d.open=beforePrint[i])});
