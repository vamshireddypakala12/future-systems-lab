'use strict';
// Discrete dynamic programming. End with the same energy as at the start.
function dispatch(capacity, solar, peak) {
  const hours = Array.from({length:24}, (_, h) => ({
    load: 2 + (h >= 7 && h <= 9 ? 2 : 0) + (h >= 17 && h <= 21 ? 4 : 0),
    pv: solar * Math.max(0, Math.sin(Math.PI * (h - 6) / 12)),
    price: h >= 17 && h <= 21 ? peak : h < 6 ? 0.14 : 0.26
  }));
  let costs = Array.from({length:capacity+1}, (_, s) => s ? Infinity : 0);
  const policy = [];
  for (let h=23; h>=0; h--) {
    const {load,pv,price} = hours[h];
    policy[h] = [];
    costs = costs.map((_, s) => {
      let best = Infinity;
      for(let next=Math.max(0,s-3); next<=Math.min(capacity,s+3); next++) {
        const d = next-s;
        const net = load-pv+(d>0 ? d/.95 : d*.95);
        if(d<0 && net < -1e-8) continue; // no battery export
        const value = Math.max(0,net)*price + costs[next];
        if(value < best) {
          policy[h][s] = {delta:d,grid:Math.max(0,net),soc:next};
          best = value;
        }
      }
      return best;
    });
  }
  let soc=0;
  hours.forEach((row,h) => {
    Object.assign(row,policy[h][soc]);
    soc=row.soc;
  });
  const base=hours.reduce((sum,r)=>sum+Math.max(0,r.load-r.pv)*r.price,0);
  return {hours,base,cost:costs[0]};
}

function median(xs) {
  const a = [...xs].sort((a,b)=>a-b);
  const mid = Math.floor(a.length/2);
  return (a[mid]+a[a.length-1-mid])/2;
}

// Fit a robust baseline once, without looking at the monitoring period.
function monitor(values, threshold, persistence) {
  if(values.length < 24 || !values.every(Number.isFinite)) throw Error('Provide at least 24 finite readings.');
  const training = values.slice(0,20);
  const center = median(training);
  const scale = 1.4826 * median(training.map(v=>Math.abs(v-center)));
  if(!scale) throw Error('The first 20 readings need more variation to estimate noise.');
  let count=0;
  const flags=values.map((v,i)=>{
    count = i>=20 && Math.abs(v-center)>threshold*scale ? count+1 : 0;
    return count>=persistence;
  });
  return {center,scale,flags,first:flags.indexOf(true)};
}

function terrain(seed) {
  let state=seed;
  return Array.from({length:24*14},(_,i)=>{
    state=(1664525*state+1013904223)>>>0;
    const u=state/4294967296;
    return i===0 || i===335 ? 1 : u<.16 ? 0 : u<.35 ? 5 : u<.6 ? 2 : 1;
  });
}

// A* on a four-neighbour grid. Zero means blocked, positive values are entry costs.
function route(cells, width, goal, weighted=true) {
  const distance=Array(cells.length).fill(Infinity), parent=[], open=new Set([0]);
  const estimate=i=>Math.abs(i%width-goal%width)+Math.abs(Math.floor(i/width)-Math.floor(goal/width));
  distance[0]=0;
  let explored=0;
  while(open.size) {
    let i=-1, best=Infinity;
    for(const n of open) {
      const f=distance[n]+estimate(n);
      if(f<best) { best=f; i=n; }
    }
    open.delete(i);
    explored++;
    if(i===goal) {
      const path=[];
      for(let n=i;n!==undefined;n=parent[n]) path.push(n);
      path.reverse();
      return {path,energy:path.slice(1).reduce((sum,n)=>sum+cells[n],0),explored};
    }
    for(const n of [i-width,i+width,i-1,i+1]) {
      if(!cells[n] || Math.abs(n%width-i%width)>1) continue;
      const d=distance[i]+(weighted?cells[n]:1);
      if(d<distance[n]) { distance[n]=d; parent[n]=i; open.add(n); }
    }
  }
  return null;
}
if(typeof module!=='undefined') module.exports={dispatch,monitor,terrain,route};
