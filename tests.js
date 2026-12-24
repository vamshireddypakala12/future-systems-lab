const assert=require('node:assert/strict');
const {test}=require('node:test');
const {dispatch,monitor,terrain,route}=require('./models');
test('No battery gives the baseline bill',()=>{
  const r=dispatch(0,8,.5);
  assert.ok(Math.abs(r.cost-r.base)<1e-8);
});
test('Battery schedules respect capacity, power, energy balance and end state',()=>{
  for(const cap of [1,6,12,20]) for(const sun of [0,6,12]) {
    const r=dispatch(cap,sun,.55);
    let s=0,bill=0;
    for(const h of r.hours) {
      assert.ok(h.soc>=0 && h.soc<=cap && Math.abs(h.delta)<=3);
      assert.equal(s+h.delta,h.soc);
      s=h.soc;
      assert.equal(h.grid,Math.max(0,h.load-h.pv+(h.delta>0?h.delta/.95:h.delta*.95)));
      bill+=h.price*h.grid;
    }
    assert.equal(s,0);
    assert.ok(Math.abs(bill-r.cost)<1e-8 && bill<=r.base+1e-8);
  }
});
const baseline=Array.from({length:20},(_,i)=>i%2);
test('Isolated spikes do not trigger sustained alarms',()=>{
  assert.equal(monitor([...baseline,20,0,1,1],3,2).first,-1);
});
test('Fault flagged at confirmation, without hindsight',()=>{
  assert.equal(monitor([...baseline,0,8,9,10],3,3).first,23);
});
test('Reject flat or invalid sensor samples',()=>{
  assert.throws(()=>monitor(Array(24).fill(2),3,2));
  assert.throws(()=>monitor([...baseline,1,2,3,NaN],3,2));
});
test('Energy savings can justify a longer path',()=>{
  const map=[1,5,1,1,1,1];
  assert.equal(route(map,3,2).energy,4);
  assert.equal(route(map,3,2,false).energy,6);
});
test('No wraparound and no path through walls',()=>{
  assert.equal(route([1,1,1,0,0,1],2,5),null);
});
test('Seeded maps are reproducible and energy is no worse than shortest path',()=>{
  for(let seed=1;seed<=50;seed++){
    const map=terrain(seed);
    assert.deepEqual(map,terrain(seed));
    const a=route(map,24,335),b=route(map,24,335,false);
    if(b) assert.ok(a && a.energy<=b.energy);
    else assert.equal(a,null);
  }
});
