const firstArt=one('#art svg').cloneNode(true);
const other=one('#other').content.firstElementChild;
function slides(relay){
  const agenda=[
    ['等候',0,'双周练习　/　现在就能加入',
      relay?'原对话舍不得动？\n换个窗口接着练。':'说不清哪里错了？\n让 AI 来问你。',
      relay?'把旧对话收起来。让我们试试，只看四行能不能接着做。':'没写过代码也能来。打开本期练习场，或拿一张纸上示范。','',''],
    ['示范',180,'先试一小步　/　虚构示范',
      relay?'文件夹同名，\n就能保存吗？':'文件已保存，\n可我找不到。',
      relay?'卡片和窗口末尾都叫“试改02”。先别点保存，找找哪里不一样。':'你不知道这叫什么。可以让 AI 先问你一个看屏幕就能回答的问题。',
      relay?'哪一个才是你的副本？':'最后一行，写了什么？',
      relay?'昨天的卡　练习 › 试改02\n今天窗口　归档 › 试改02':'已处理 3 行\n已保留原文件\n已保存到「结果」文件夹'],
    ['自己练',0,'本期题目　/　按自己的节奏',
      '先想好结果，\n再试一小步。',
      '根据本期练习材料，选一个能亲自核对的小例子。先保留原件，只用副本。',
      '你来判断',
      '哪里必须保持原样？\n第一步做对了，会看到什么？\n不确定会改哪里，先停下来。'],
    ['保留',60,'续做演练　/　第一步',
      '保留好用的\n那一份。',
      '有结果就保留结果。还没跑通，就记下刚才做到哪儿。原聊天先留着。',
      '文件和聊天要分别保护',
      '试改前复制练习文件夹，核对完整位置。不能确认只影响副本，就先找人。'],
    ['写四行',120,'续做演练　/　第二步',
      '给明天的自己\n留四行。',
      '写进自己的续做卡。不清楚的写“待确认”。不用交给别人。',
      '想不起就写最重要的一句',
      '① 目标和限制\n② 哪份能用，怎么再做\n③ 核对过什么，什么没试\n④ 哪一句有用，下一步做什么'],
    ['换聊天',180,'续做演练　/　第三步',
      '收起旧聊天，\n接着做一步。',
      '只用允许提供的练习内容，去掉身份和路径。也可以自己照着卡做。',
      '任选一条路',
      '卡住了　请 AI 先问你一个看屏幕能回答的问题。\n做完了　找到上次的结果，亲自复核一处。'],
    ['核对',120,'续做演练　/　第四步',
      '这一次，\n由你来判断。',
      '不用展示屏幕。问自己一遍，刚才哪一步能证明结果是对的？还得翻聊天，就在卡里补那一句。',
      '带走一句',
      '下次看到……\n我会先……\n用……判断做对了没有。'],
    ['回工位',0,'下次遇到重复操作时',
      '把这招换个地方\n再试一次。',
      '先用模拟材料。把核对和维护的时间算进去，原方法更方便也值得留下。',
      '随时可以找人帮忙',
      '权限、安全提示、安装、正式记录或客户系统，先停下找相应负责人。无需先问过 AI。']
  ];
  return agenda;
}
let agenda,index=0,remaining=0,deadline=null;
function renderTime(){
  const sec=Math.ceil(remaining/1000);
  one('#clock').textContent=[Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':');
  one('#bar span').style.width=(100*remaining/(agenda[index][1]*1000||1))+'%';
  one('#clock').classList.toggle('expired',sec===0);
  one('#start').textContent=deadline!==null?'暂停':!sec?'再来一次':remaining===agenda[index][1]*1000?'开始计时':'继续';
  one('#clock-msg').textContent=sec===0?'时间到，按需继续。':'';
}
function step(to){
  if(to<0||to>=agenda.length)return;
  index=to;deadline=null;
  const [name,duration,phase,title,explain,cue,spoken]=agenda[index];
  remaining=duration*1000;
  one('#phase').textContent=phase;
  one('#title').textContent=title;
  one('#explain').textContent=explain;
  one('#cue').textContent=cue;
  one('#spoken').textContent=spoken;
  one('#board').hidden=index===0;
  one('#art').hidden=index!==0;
  one('#timebox').hidden=duration===0;
  one('#position').textContent=(index+1)+' / '+agenda.length+'　'+name+(duration?'　·　'+duration/60+' 分钟':'');
  one('#back').disabled=index===0;
  one('#next span').textContent=['看示范','开始练习','开始续做演练','写四行','换个聊天','自己核对','回到工位','回到开头'][index];
  all('nav button').forEach((b,i)=>{if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  renderTime()
}
function tick(){
  if(deadline===null)return;
  const prev=Math.ceil(remaining/1000);
  remaining=Math.max(0,deadline-performance.now());
  if(!remaining)deadline=null;
  if(prev!==Math.ceil(remaining/1000))renderTime()
}
function play(){
  if(!agenda[index][1])return;
  if(deadline!==null){
    tick();deadline=null;
  }else{
    if(!remaining)remaining=agenda[index][1]*1000;
    deadline=performance.now()+remaining;
  }
  renderTime()
}
function loadMode(){
  const relay=one('#mode').value==='relay';
  agenda=slides(relay);one('#art').replaceChildren((relay?other:firstArt).cloneNode(true));
  one('#chapters').replaceChildren(...agenda.map((item,i)=>{
    const btn=document.createElement('button');btn.textContent=item[0];
    btn.onclick=()=>step(i);return btn;
  }));
  step(0)
}
one('#mode').onchange=loadMode;
one('#next').onclick=()=>step((index+1)%agenda.length);
one('#back').onclick=()=>step(index-1);
one('#start').onclick=play;
one('#reset').onclick=()=>step(index);
one('#full').hidden=!document.fullscreenEnabled;
one('#full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen()
  }catch{say('此窗口不支持全屏，可直接继续。')}
};
document.addEventListener('fullscreenchange',()=>one('#full').textContent=document.fullscreenElement?'退出全屏':'全屏');
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.matches('select,option,input,textarea'))return;
  if(e.key==='ArrowRight'){e.preventDefault();step(index+1)}
  if(e.key==='ArrowLeft'){e.preventDefault();step(index-1)}
  if(e.code==='KeyT'){e.preventDefault();if(!e.repeat)play()}
});
loadMode();setInterval(tick,150);
