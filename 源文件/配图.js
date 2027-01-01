// 只把可见的本期短标题画入图片。底稿和其他字段不会写进图片。
const artwork={
  header:{size:[1600,520],name:'通知头图',pic:[1004,20,558],brand:[78,56,48],title:[78,165,94],topic:[78,408,850,35,2]},
  screen:{size:[1920,1080],name:'等候屏',pic:[968,220,890],brand:[106,78,63],title:[106,277,114],topic:[106,606,825,49,3]},
  invite:{size:[1080,1440],name:'竖版邀请',pic:[166,460,794],brand:[74,62,54],title:[74,189,110],topic:[108,1214,864,44,2]}
};
const raster=new Map();
function graphic(type,svg){
  if(!raster.has(type)){
    const clone=svg.cloneNode(true);
    clone.setAttribute('width',type==='mark'?'248':'1520');
    clone.setAttribute('height',type==='mark'?'192':'1292');
    clone.setAttribute('color','#082f30');
    const image=new Image();
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(clone));
    raster.set(type,image.decode().then(()=>image));
  }
  return raster.get(type)
}
let imageVersion=0,available=false;
const canvas=one('#custom'),drawer=one('#art-tools'),imgButton=one('#png');
function readyImage(){imgButton.disabled=!available||!valid||!one('#ok').checked}
function warnImage(msg){available=false;readyImage();canvas.hidden=true;one('#image-warning').textContent=msg}
function typeset(ctx,words,width,preferred,maxLines,face){
  for(let px=preferred;px>=Math.round(preferred*.72);px--){
    ctx.font='800 '+px+'px '+face;
    const lines=[''];
    for(const ch of words){
      const last=lines.length-1;
      if(ctx.measureText(lines[last]+ch).width<=width)lines[last]+=ch;
      else lines.push(ch);
    }
    if(lines.length<=maxLines&&!lines.some(line=>/^[，。？、！）》」]/.test(line)))return {lines,px}
  }
  return null;
}
async function drawIssue(){
  const version=++imageVersion;
  available=false;readyImage();canvas.hidden=true;
  if(!drawer.open)return;
  const d=readIssue(),topic=one('#short').value.trim()||d.topic,kind=one('#shape').value;
  if(!topic||/【[^】]*】/.test(topic)){warnImage('请补上用于配图的标题。');return}
  const relay=d.mode==='relay',plan=artwork[kind];
  const [w,h]=plan.size,[ax,ay,aw]=plan.pic,[bx,by,bh]=plan.brand,[tx,ty,ts]=plan.title;
  const [x,y,tw,tsize,lines]=plan.topic;
  const ink='#082f30',lime='#d7f669',face='"Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif';
  try{
    const [mark,pic]=await Promise.all([graphic('mark',one('header .brand svg')),graphic(d.mode,relay?otherArt:startArt),document.fonts.ready]);
    if(version!==imageVersion)return;
    canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');
    c.textBaseline='top';c.fillStyle=relay?'#def1e4':'#f8f7ef';c.fillRect(0,0,w,h);
    c.drawImage(mark,bx,by,bh*62/48,bh);
    c.save();c.font='900 '+bh+'px "Arial Black",Arial,sans-serif';c.fillStyle=ink;
    c.translate(bx+bh*1.69,by+bh*.02);c.transform(1,0,-.17,1,0,0);
    c.letterSpacing=(-bh*.05)+'px';c.fillText('AI Gym',0,0);c.restore();c.fillStyle=ink;
    const period='双周练习'+(d.period?'　/　'+d.period:'');
    c.font='750 '+Math.round(bh*.52)+'px '+face;
    const labelX=kind==='header'?bx+bh*6.75:w-bx-c.measureText(period).width;
    if(labelX<bx+bh*6.32||labelX+c.measureText(period).width>(kind==='header'?ax-15:w-bx+1)){warnImage('期次太长，请换成短编号。');return}
    c.fillText(period,labelX,by+bh*.26);
    if(kind!=='header'){c.fillStyle=ink;c.fillRect(bx,by+bh*1.65,w-bx*2,2)}
    c.drawImage(pic,ax,ay,aw,aw*646/760);
    c.font='900 '+ts+'px '+face;
    c.fillStyle=ink;c.fillText(relay?'原对话舍不得动？':'说不清哪里错了？',tx,ty);
    c.fillStyle='#006858';c.fillText(relay?'换个窗口接着练。':'让 AI 来问你。',tx,ty+ts*1.19);
    if(kind==='invite'){c.fillStyle=ink;c.fillRect(74,1178,932,206)}
    const result=typeset(c,topic,tw,tsize,lines,face);
    if(!result){warnImage('标题在这个尺寸里放不下，请另填短标题。');return}
    c.fillStyle=kind==='invite'?'#fffef7':ink;
    result.lines.forEach((s,i)=>c.fillText(s.trim(),x,y+i*result.px*1.28));
    if(kind!=='header'){
      const vertical=kind==='invite';
      c.font='700 '+(vertical?27:36)+'px '+face;
      c.fillStyle=vertical?lime:'#006858';
      c.fillText(relay?'打开练习场，试着只用四行记录接手。':'打开练习场，先试一个三分钟示范。',vertical?108:tx,vertical?1331:930);
    }
    one('#image-warning').textContent='';canvas.hidden=false;available=true;readyImage();
  }catch{
    if(version===imageVersion)warnImage('当前浏览器无法生成图片。请直接用屏幕文件夹中的同款图片。')
  }
}
drawer.ontoggle=drawIssue;
form.addEventListener('input',e=>{
  if(['topic','period'].includes(e.target.id))one('#short').value='';
  drawIssue();
});
one('#ok').addEventListener('change',readyImage);
one('#shape').onchange=drawIssue;
one('#short').oninput=()=>{one('#ok').checked=false;lock();drawIssue()};
one('#restore').addEventListener('close',()=>{one('#short').value='';drawIssue()});
imgButton.onclick=()=>{
  if(!available||!reviewed())return;
  const kind=one('#shape').value,version=imageVersion;
  canvas.toBlob(blob=>{
    if(!blob||version!==imageVersion)return;
    const href=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=href;link.download='AI-Gym-本期'+artwork[kind].name+'.png';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
    say('配图已生成。请和文字通知一起使用。');
  },'image/png');
};
