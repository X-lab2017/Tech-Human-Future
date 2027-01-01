(() => {
  const byId = new Map(PIE.episodes.map(e=>[e.n,e]));
  PIE.byId=byId;
  PIE.label=e=>e.n.startsWith('X')?'番外 '+e.n.slice(1):e.n.startsWith('SP')?'特别篇 '+e.n.slice(2):'第 '+e.n+' 期';
})();
