/* Static monthly files allow the archive to work from file:// as well as GitHub Pages. */
(() => {
  const byId = new Map(PIE.episodes.map(e=>[e.n,e]));
  const loaded = new Map();
  PIE.register = data => {
    for (const [id,[v,par]] of Object.entries(data)) {
      const e = byId.get(id);
      if (e) Object.assign(e,{v,par});
    }
  };
  PIE.load = async items => {
    const months = [...new Set(items.filter(e=>!e.v).map(e=>e.date.slice(0,7)))];
    const next = async () => {
      while(months.length) {
        const key=months.shift();
        if(!loaded.has(key)) {
          loaded.set(key,new Promise((resolve,reject)=>{
            const el=document.createElement('script');
            el.src='assets/text/'+key+'.js';
            el.onload=resolve;
            el.onerror=()=>{loaded.delete(key);el.remove();reject(new Error(key+' 的文字暂时无法读取，请检查网络或解压完整资料包。'))};
            document.head.appendChild(el);
          }));
        }
        await loaded.get(key);
      }
    };
    await Promise.all(Array.from({length:Math.min(5,months.length)},next));
    if(items.some(e=>!e.v))throw new Error("文字与目录版本不一致，请刷新后再试。");
  };
  PIE.byId=byId;
  PIE.label=e=>e.n.startsWith('X')?'番外 '+e.n.slice(1):e.n.startsWith('SP')?'特别篇 '+e.n.slice(2):'第 '+e.n+' 期';
})();
