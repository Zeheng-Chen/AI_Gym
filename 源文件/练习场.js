const examples = all('.dialogue section');
function setScene(n){
  examples.forEach((s,i)=>s.hidden=i!==n);
  all('.app-canvas').forEach((a,i)=>a.hidden=i!==Math.min(n,2));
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
const journal=all('.journal-right label textarea:not([readonly])');
const labels=['目标和限制','可用版本和步骤','亲自核对和未验证','卡点或有用的话及下一步'];
function getNote(){
  return journal.map((q,i)=>(i+1)+'　'+labels[i]+'｜'+(q.value.trim().replace(/[\r\n]+/g,'　')||'待确认')).join('\n')
}
function showNote(){
  if(journal.every(q=>!q.value.trim())){journal[0].focus();say('先写下你想做的事，其他几行可以稍后再补。');return false}
  one('#journal-text').value=getNote();
  one('#journal-result').hidden=false;
  return true
}
journal.forEach(el=>el.addEventListener('input',()=>{one('#journal-result').hidden=true;one('#journal-text').value=''}));
one('#preview').onclick=()=>{if(showNote())one('#journal-result').scrollIntoView({block:'nearest'})};
one('#save').onclick=()=>{
  if(!showNote())return;
  const now=new Date();
  const when=[now.getFullYear(),now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes(),now.getSeconds()].map(x=>String(x).padStart(2,'0')).join('');
  download('我的续做卡-'+when+'.txt',getNote().replaceAll('\n','\r\n')+'\r\n');
  say('请确认文件已保存。如果浏览器阻止下载，可以复制四行到记事本。');
};
function configure(data){
  const put=(sel,val)=>{if(val)one(sel).textContent=val};
  const addLink=(sel,name,where)=>{
    if(!where)return;
    let url;try{url=new URL(where)}catch{return}
    if(url.protocol!=='https:'||url.username||url.password)return;
    const a=document.createElement('a');a.href=url.href;a.textContent=name+' ↗';a.target='_blank';a.rel='noopener noreferrer';a.title=url.hostname;
    one(sel).append(a)
  };
  put('#period',data.period);put('#topic',data.topic);put('#expected',data.expected);put('#verify',data.verify);
  put('#intro',data.when);put('#env-info',data.env);put('#support',data.support);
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
