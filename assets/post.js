/* Both exhibit letters and listener cards use the same local review step.
 * GitHub owns authentication, publishing and the resulting issue number. */
(()=>{
'use strict';
const base='https://github.com/X-lab2017/Tech-Human-Future/issues/new?';
const templates=new Map([['quote.md','乱弹金句'],['correction.md','乱弹勘误'],['letter.md','十年之约'],['feedback.md','听友来信']]);
const literal=text=>String(text).trim().replace(/\r\n?/g,'\n').split('\n').map(line=>'    '+line).join('\n');
// Catch common accidental disclosures. This is a local aid, not a privacy guarantee.
function contact(text){
 const t=text.normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g,'');
 return /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(t)
    || /(?:^|\D)1[3-9]\d[- ]?\d{4}[- ]?\d{4}(?!\d)/.test(t)
    || /(?:^|\D)\d{6}(?:19|20)\d{9}[\dXx](?!\d)/.test(t)
    || /(?:微信号|微\s*信\s*ID|QQ号?|手机号?|电话号码?|家庭住址|家庭地址|我的地址|身份证号?|收件地址|住址|详细地址|邮箱)\s*(?:是|为|[:：=])\s*\S{2,}/i.test(t)
    || /(?:微信号?|QQ号?|Q群|加我|vx|wxid)\s*[:：=]?\s*[a-z\d_-]{5,}/i.test(t);
}
function compose({title,body,template}){
 if(!templates.has(template)||!title.startsWith('['+templates.get(template)+'] ')||/[\n\r]/.test(title)||!body.trim())throw Error('Invalid contribution');
 if(contact(title+'\n'+body))return {blocked:true};
 // Quote the listener's paragraphs as wrapping prose on GitHub. User markup
 // stays literal. Do not turn mentions, HTML or images into active content.
 const readable=body.split('\n').map(line=>{
    if(!line.startsWith('    '))return line;
    return '> '+line.slice(4).trim().replace(/[\\\x60*_\[\]<>!~#@|&]/g,'\\$&');
 }).join('\n');
 const full=readable+'\n\n---\n[听友共建 · 来信与回音](https://www.x-lab.info/Tech-Human-Future/community.html#board)';
 const short=base+new URLSearchParams({template,title});
 const href=short+'&'+new URLSearchParams({body:full});
 // Leave headroom for redirects through sign-in. Never truncate a letter.
 const paste=href.length>3400;
 return {title,body:full,paste,url:paste?short:href};
}
function preview(data){
 const draft=compose(data);
 const modal=document.createElement('dialog');
 modal.id='postReview';
 modal.setAttribute('aria-labelledby','postTitle');
 // Fixed markup only. All contributions are written as plain text below.
 modal.innerHTML='<div class="post-top"><span>后互联网时代的乱弹　 /　 公开共建</span><button type="button" aria-label="关闭预览" id="postClose">×</button></div>'+
 '<h2 id="postTitle"></h2><p id="postNote"></p>'+
 '<div id="postForm"><div id="postText" tabindex="0" aria-label="来信预览"></div>'+
 '<details id="postSource"><summary>核对提交原文及链接</summary><textarea id="postBody" aria-label="将提交到 GitHub 的正文" readonly rows="8" spellcheck="false"></textarea></details>'+
 '<label class="post-check"><input id="postOK" type="checkbox" autocomplete="off">我确认内容适合公开，没有本人或他人的私人信息。</label>'+
 '<div class="post-actions"><button id="postSend" disabled></button><button id="postCopy" disabled>复制正文</button></div>'+
 '<p id="postHint" role="status"></p></div>'+
 '<div class="post-end"><button id="postEdit">← 返回修改</button><a href="community.html#board" target="_blank" rel="noopener noreferrer">回访公开讨论 ↗</a></div>';
 const el=id=>modal.querySelector('#'+id);
 el('postTitle').textContent=draft.blocked?'请先去掉私人信息':draft.title;
 el('postForm').hidden=!!draft.blocked;
 const leave=()=>{if(modal.open)modal.close();else modal.remove()};
 el('postClose').onclick=el('postEdit').onclick=leave;
 modal.onclose=()=>modal.remove();
 if(draft.blocked){
  el('postNote').textContent='文字中可能包含联系方式、证件号码或住址。这里只接收公开投稿，请删除这些内容再预览。本页没有发出任何投稿。';
 }else{
  const send=el('postSend'),copy=el('postCopy'),ok=el('postOK'),hint=el('postHint'),field=el('postBody');
  field.value=draft.body;
  el('postText').textContent=data.body.split('\n').map(line=>line.startsWith('    ')?line.slice(4):
    line.replace(/\*\*/g,'').replace(/\[([^\]]+)\]\(https:\/\/[^)]+\)/g,'$1 ↗')).join('\n').trim();
  const instructions=draft.paste?'这封来信较长。请先复制完整正文，再到 GitHub 替换模板内容，标题会自动填好。':'点击下方按钮后，标题和正文将通过链接传给 GitHub 预填，链接可能留在浏览记录中。';
  el('postNote').textContent='仅在本页预览，尚未投稿。'+instructions+'登录后确认创建 Issue，账号和内容随即公开。';
  send.textContent=draft.paste?'打开 GitHub，粘贴正文 ↗':'去 GitHub 确认发布 ↗';
  let copied=false;
  function enable(){
    send.disabled=!ok.checked||(draft.paste&&!copied);
    copy.disabled=!ok.checked;
  }
  ok.checked=false;ok.onchange=enable;enable();
  if(draft.paste)hint.textContent='完整正文会保留所有段落，请勿只提交空模板。';
  copy.onclick=async()=>{
   if(copy.disabled)return;
   try{
    await navigator.clipboard.writeText(draft.body);
    copied=true;
    hint.textContent='已复制，尚未投稿。请到 GitHub 核对并提交，正文为空或只有模板时，请粘贴替换。';
   }catch{
    el('postSource').open=true;field.focus();field.select();
    hint.textContent='请长按选中的正文或按 Ctrl / ⌘ + C 复制，再到 GitHub 粘贴。复制后仍须提交。';
    // Native copy is available on browsers without Clipboard API support.
    field.oncopy=()=>{copied=true;enable()};
    if(draft.paste){
      const manual=document.createElement('button');
      manual.type='button';manual.textContent='已手动复制全文';
      manual.onclick=()=>{copied=true;enable();manual.remove()};
      hint.append(manual);
    }
   }
   enable();
  };
  send.onclick=()=>{
   if(send.disabled||!ok.checked)return;
   window.open(draft.url,'_blank','noopener,noreferrer');
   hint.textContent='请在 GitHub 核对标题与正文，点「Create issue」后才算发布。'+(draft.paste?'请用刚复制的全文替换模板。':'未填入正文时请复制粘贴。')+'看到 #编号后，可在「来信与回音」查回复。如未打开，请在系统浏览器里重试。';
  };
 }
 document.body.append(modal);
 if(typeof modal.showModal==='function')modal.showModal();
 else modal.setAttribute('open','');
}
window.THFPost=Object.freeze({preview,literal,compose});
})();
