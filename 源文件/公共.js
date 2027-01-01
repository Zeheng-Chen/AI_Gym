'use strict';
const one=(s,root=document)=>root.querySelector(s), all=(s,root=document)=>Array.from(root.querySelectorAll(s));
let noticeTimer;
function say(msg){
  clearTimeout(noticeTimer);
  one('#toast').textContent=msg;
  noticeTimer=setTimeout(()=>one('#toast').textContent='',4500);
}
async function copyFrom(node){
  const field=node.matches('textarea,input');
  const text=(field?node.value:node.innerText).trim();
  if(!text){say('先写下一句，再复制。');return}
  try{await navigator.clipboard.writeText(text);say('已复制。粘贴前，请确认内容可以分享。')}
  catch{
    if(field){node.focus();node.select()}
    else{const range=document.createRange();range.selectNodeContents(node);const sel=getSelection();sel.removeAllRanges();sel.addRange(range)}
    say('文字已选中，请按 Ctrl + C 或长按复制。')
  }
}
function download(name,text,type='text/plain'){
  const blob=new Blob([type==='text/plain'?'\ufeff':'',text],{type:type+';charset=utf-8'});
  const a=document.createElement('a');
  const address=URL.createObjectURL(blob);
  a.href=address;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(address),30000);
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-copy]');
  if(btn)copyFrom(document.getElementById(btn.dataset.copy));
});
