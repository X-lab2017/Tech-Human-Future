/* Test-only reader. Match SRT cues to the archived paragraphs independently of
 * the web build. Never attach the source text or a loader to the player. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

function read(folder,year,file){
  return fs.readFileSync(path.join(__dirname,'..','data',folder,year,file),'utf8')
    .replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
}
const seconds=stamp=>stamp.split(':').reduce((v,t)=>v*60+Number(t),0);
function millis(t){
  const [stamp,fraction]=t.split(/[,.]/);
  return seconds(stamp)*1000+Number(fraction.padEnd(3,'0'));
}

module.exports=function archive({n,date}){
  const year=date.slice(0,4);
  const srt=read('subtitles',year,n+'.srt');
  const cues=srt.trim().split(/\n[ \t]*\n/).map((block,i)=>{
    const [index,timing,...lines]=block.split('\n');
    const time=/^(\d+:\d\d:\d\d[,.]\d{1,3})\s+-->\s+(\d+:\d\d:\d\d[,.]\d{1,3})$/.exec(timing?.trim());
    assert.ok(/^\d+$/.test(index.trim())&&time&&lines.length,n+' 字幕格式错误 '+(i+1));
    return [millis(time[1]),millis(time[2]),lines.map(s=>s.trim()).join(' ').trim()];
  });
  const transcript=read('transcripts',year,n+'.txt');
  const offsets=[];
  let i=0;
  for(const [,stamp,body] of transcript.matchAll(/^\[(\d+:\d\d:\d\d)\]  (.+)$/gm)){
    assert.ok(i<cues.length,n+' 缺少字幕 '+stamp);
    assert.equal(Math.floor(cues[i][0]/1000),seconds(stamp),n+' 段首时间不符 '+stamp);
    offsets.push(i);
    // The text edition inserts spaces at English word boundaries between cues.
    const target=body.replaceAll(' ','');
    let text='';
    while(i<cues.length && text.length<target.length)text+=cues[i++][2].replaceAll(' ','');
    assert.equal(text,target,n+' 文字稿和字幕不符 '+stamp);
  }
  assert.equal(i,cues.length,n+' 段落未覆盖所有字幕');
  return {cues,offsets};
};
