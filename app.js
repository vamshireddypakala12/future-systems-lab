'use strict';
const el=id=>document.getElementById(id);
const read=id=>Number(el(id).value);
const range=(id,label,min,max,value,unit='')=>`<label><span class="row">${label}<output id="${id}Out"></output></span><input aria-label="${label}" id="${id}" type="range" min="${min}" max="${max}" value="${value}" data-unit="${unit}"></label>`;
const blue='#74baff', red='#ff9774';
function display(stats,svg,legend,note) {
  el('stats').innerHTML=stats.map(([name,value])=>`<div><small>${name}</small><b>${value}</b></div>`).join('');
  el('chart').innerHTML=svg;
  el('key').innerHTML=legend.map(([color,name])=>`<span style="--c:${color}">${name}</span>`).join('');
  el('note').textContent=note;
}
function plot(series,labels,markers=[]) {
  const values=series.flatMap(s=>s[1]);
  const low=Math.min(0,...values),high=Math.max(1,...values);
  const x=i=>50+i*530/(series[0][1].length-1),y=v=>252-(v-low)/(high-low)*224;
  let svg='<svg viewBox="0 0 600 292" aria-hidden="true">';
  for(let i=0;i<=4;i++) {
    const v=low+(high-low)*i/4;
    svg+=`<path d="M50 ${y(v)}h530" stroke="#32424f"/><text x="43" y="${y(v)+5}" text-anchor="end" fill="#b9cad7" font-size="15">${+v.toFixed(2)}</text>`;
  }
  for(const [i,label] of labels) svg+=`<text x="${x(i)}" y="280" fill="#b9cad7" font-size="15" text-anchor="middle">${label}</text>`;
  for(const [color,data] of series) svg+=`<polyline points="${data.map((v,i)=>x(i)+','+y(v)).join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>`;
  markers.forEach((v,i)=>{if(v)svg+=`<circle cx="${x(i)}" cy="${y(series[0][1][i])}" r="5" fill="${red}"/>`;});
  return svg+'</svg>';
}
const pages={
  grid:['#70efc5','01 / SMART GRID','Solar battery optimizer','When should a battery charge to cut the evening electricity bill?',
    range('capacity','Battery capacity',0,20,10,' kWh')+range('sun','Peak solar power',0,12,8,' kW')+range('price','Evening tariff',20,90,55,' ¢/kWh'),
    'Dynamic programming minimizes one day of grid purchases with perfect forecasts. Each hourly decision moves up to 3 kWh in whole units, with 95% efficiency each way. Storage starts and ends empty. Surplus solar earns no credit. The synthetic schedule excludes battery wear and capital costs.',
    color=>{
      const {hours,base,cost}=dispatch(read('capacity'),read('sun'),read('price')/100);
      const series=[[blue,hours.map(r=>r.load)],[red,hours.map(r=>r.pv)],[color,hours.map(r=>r.soc)]];
      const money=n=>'€'+n.toFixed(2);
      display([['No battery',money(base)],['Optimized',money(cost)],['Daily saving',money(Math.max(0,base-cost))]],
        plot(series,[0,6,12,18,23].map(i=>[i,i+'h'])),[[blue,'Demand (kWh)'],[red,'Solar (kWh)'],[color,'Stored at hour end (kWh)']],
        'The battery supplies '+hours.slice(17,22).reduce((sum,r)=>sum+Math.max(0,-r.delta)*.95,0).toFixed(2)+' kWh during the five evening peak hours. Try reducing capacity to zero to compare bills.');
    }],
  sensor:['#aeb2ff','02 / CONDITION MONITORING','Machine fault detector','Separate short vibration spikes from sustained changes in a motor’s readings.',
    range('threshold','Deviation limit',2,8,4,' σ')+range('duration','Consecutive readings',1,6,3)+
    '<label>Signal<select id="signal"><option>Gradual drift</option><option>Single spike</option><option>Stable</option></select></label><label>Or paste 24–500 readings<textarea rows="3" id="samples" placeholder="Comma or space separated"></textarea></label>',
    'The first 20 samples define the median and median absolute deviation (MAD). A two-sided threshold uses 1.4826 × MAD as the scale estimate. Alerts start after the chosen number of consecutive outliers. This is a rule-based warning, not a diagnosis. Use evenly spaced samples in mm/s with a healthy baseline.',
    color=>{
      const text=el('samples').value.trim(), mode=el('signal').selectedIndex;
      const data=text?text.split(/[\s,]+/).map(x=>x?Number(x):NaN):Array.from({length:80},(_,i)=>2+.13*Math.sin(i*2)+.09*Math.cos(i*.7)+(mode===0?Math.max(0,i-45)*.045:mode===1&&i===42?1.6:0));
      if(data.length>500 || data.some(v=>Math.abs(v)>1e6)) throw Error('Use up to 500 readings within ±1,000,000 mm/s.');
      const {center,scale,flags,first}=monitor(data,read('threshold'),read('duration'));
      const limit=scale*read('threshold');
      display([['Median',center.toFixed(2)],['Flagged',flags.filter(Boolean).length],['First alert',first<0?'None':'#'+(first+1)]],
        plot([[color,data],[blue,data.map(()=>center+limit)],[blue,data.map(()=>center-limit)]],[0,19,Math.floor(data.length*.7),data.length-1].map(i=>[i,i+1]),flags),
        [[color,'Vibration (mm/s)'],[blue,'Limits'],[red,'Alert']],(text?'Pasted data':'Simulated signal')+' · Monitoring starts at sample 21. '+(first<0?'No sustained deviation detected.':'Inspect the signal near sample '+(first+1)+'.'));
    }],
  rover:['#ffbd75','03 / AUTONOMOUS NAVIGATION','Mars rover planner','Can a longer route use less energy? Compare two paths across a simulated crater field.',
    range('seed','Terrain seed',1,100,7)+'<label>Route priority<select id="mode"><option>Lowest energy</option><option>Fewest steps</option></select></label>',
    'A* searches a four-direction grid using Manhattan distance as a lower bound. Entry costs are 1 for flat ground, 2 for sand and 5 for rock. Craters block movement. The shortest route uses uniform search costs, then its actual energy is calculated. Energy units are illustrative. Start is top left and destination is bottom right.',
    color=>{
      const map=terrain(read('seed')),fast=route(map,24,335,false),eco=route(map,24,335);
      const selected=el('mode').selectedIndex?fast:eco;
      const colors=['#080e13','#334554','#866449','','','#b5724e'];
      let svg='<svg viewBox="0 0 576 336" aria-hidden="true">'+map.map((v,i)=>`<rect x="${i%24*24}" y="${Math.floor(i/24)*24}" width="23" height="23" rx="3" fill="${colors[v]}"/>`).join('');
      if(selected) svg+=`<polyline points="${selected.path.map(i=>(i%24*24+12)+','+(Math.floor(i/24)*24+12)).join(' ')}" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/>`;
      svg+='<circle cx="12" cy="12" r="8" fill="#70efc5"/><circle cx="564" cy="324" r="8" fill="#74baff"/></svg>';
      display([['Steps',selected?selected.path.length-1:'—'],['Energy',selected?.energy??'—'],['Explored',selected?.explored??'—']],svg,
        [[colors[1],'Flat · 1'],[colors[2],'Sand · 2'],[colors[5],'Rock · 5'],[colors[0],'Blocked']],
        selected?'The lowest-energy route uses '+eco.energy+' units versus '+fast.energy+' for the shortest route, with '+(eco.path.length-fast.path.length)+' extra steps.':'No accessible route. Change the terrain seed to try a different map.');
    }]
};
function draw(){
  const id=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'grid';
  const [color,tag,title,intro,controls,method,render]=pages[id];
  document.documentElement.style.setProperty('--accent',color);
  document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  for(const [key,value] of Object.entries({tag,title,intro,method})) el(key).textContent=value;
  el('controls').innerHTML=controls;
  function refresh(){
    document.querySelectorAll('input').forEach(i=>el(i.id+'Out').textContent=i.value+i.dataset.unit);
    try {render(color);} catch(e){display([], '', [], e.message);}
  }
  el('controls').oninput=refresh;
  refresh();
}
window.onhashchange=draw;
el('reset').onclick=draw;
draw();
