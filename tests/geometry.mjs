import assert from 'node:assert/strict';
import {cities,events,end,types} from '../web/scenario.js';
import {basis,inspectionCamera} from '../web/globe.js';

assert.equal(events.length,42);
assert.equal(new Set(events.map(e=>e.id)).size,events.length);
for(const event of events){
  assert.ok(event.simulated&&event.from&&event.to&&event.from!==event.to&&types[event.type]);
  assert.ok(Number.isInteger(event.time)&&event.time>=0&&event.time<=end);
}
let count=0;
const rad=Math.PI/180;
for(const from of Object.values(cities))for(const to of Object.values(cities)){
  if(from===to)continue;
  count++;
  const [lat,lon,zoom]=inspectionCamera({from,to});
  const b=basis(lat,lon);
  for(const p of [from,to]){
    const a=p.lat*rad,d=p.lon*rad;
    const projection=j=>b[j]*Math.cos(a)*Math.sin(d)+b[j+1]*Math.sin(a)+b[j+2]*Math.cos(a)*Math.cos(d);
    assert.ok(projection(6)>0,from.name+' to '+to.name+' behind globe');
    assert.ok(zoom*Math.hypot(projection(0),projection(3))<.94,from.name+' to '+to.name+' out of frame');
  }
}
console.log('Scenario integrity and endpoint framing passed for '+count+' directed city pairs.');