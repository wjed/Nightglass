import {buildPlanet} from './planet.js';
import {regions,types,timestamp} from './scenario.js';

const rad=Math.PI/180, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const {sin,cos,acos,hypot}=Math;
const vector=({lat,lon})=>[cos(lat*rad)*sin(lon*rad),sin(lat*rad),cos(lat*rad)*cos(lon*rad)];
export function basis(lat,lon){
  const a=lat*rad,b=lon*rad;
  return [cos(b),0,-sin(b), -sin(a)*sin(b),cos(a),-sin(a)*cos(b), cos(a)*sin(b),sin(a),cos(a)*cos(b)];
}
const curves=new WeakMap();
function route(e){
  if(curves.has(e)) return curves.get(e);
  const a=vector(e.from), b=vector(e.to);
  const angle=acos(clamp(a.reduce((s,n,i)=>s+n*b[i],0),-1,1));
  // Keep high-latitude trans-Pacific routes close to the limb on the world view.
  const lift=Math.abs(e.from.lon-e.to.lon)>180 ? .048 : Math.min(.215,.045+.122*angle);
  const arc=Array.from({length:121},(_,i)=>{
    const t=i/120, height=1+Math.sin(Math.PI*t)*lift;
    return a.map((n,j)=>height*(n*sin(angle*(1-t))+b[j]*sin(angle*t))/sin(angle));
  });
  curves.set(e,arc);
  return arc;
}
function disc(c,x,y,r,fill,stroke,width=1){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function glow(c,x,y,r,color){
  const gradient=c.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color+'b8');gradient.addColorStop(.28,color+'4b');gradient.addColorStop(1,color+'00');
  disc(c,x,y,r,gradient);
}
function paintPath(c,points,color,width) {
  c.lineWidth=width;c.strokeStyle=color;
  c.beginPath();
  let move=true;
  for(const p of points){
    if(!p.visible) {move=true;continue}
    if(move) c.moveTo(p.x,p.y); else c.lineTo(p.x,p.y);
    move=false;
  }
  c.stroke();
}
const important=['Washington','London','São Paulo','New York','Tokyo','Lagos','Sydney','Singapore','Dubai','Los Angeles','Lima','Mexico City','Cairo','Chicago','Mumbai','Madrid','Nairobi','Paris','Cape Town','Seattle','Stockholm'];

export function inspectionCamera(e){
  if(e.code) return [e.lat,e.lon,2.2];
  const u=vector(e.from), v=vector(e.to);
  const midpoint=u.map((val,i)=>val+v[i]);
  const angle=acos(clamp(u.reduce((s,n,i)=>s+n*v[i],0),-1,1));
  const zoom=clamp(.72/sin(angle/2),.85,3.1);
  // Tilt perpendicular to the route plane. Both endpoints stay equidistant
  // from the camera even for north-south routes and date-line crossings.
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const offset=clamp((Math.PI-angle)*.3,0,.32)/zoom;
  const scale=cos(offset)/hypot(...midpoint);
  const tilt=(normal[1]*midpoint[1]>0 ? -1 : 1)*sin(offset)/hypot(...normal);
  const [a,b,d]=midpoint.map((val,i)=>val*scale+normal[i]*tilt);
  return [Math.asin(clamp(b,-1,1))/rad,Math.atan2(a,d)/rad,zoom];
}

export async function createGlobe(onPick,loaded){
  const planet=document.querySelector('#planet'), overlay=document.querySelector('#overlay');
  const c=overlay.getContext('2d'),tip=document.querySelector('#tooltip');
  const drawPlanet=await buildPlanet(planet,loaded);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const options={style:'orbit',clouds:true,borders:true,lights:true,grid:false,labels:true,motion:!reduced};
  const cam={lat:26,lon:-34,zoom:1,oblique:0};
  let view=basis(cam.lat,cam.lon);
  let data=[],selected=null,hover=null,flight=null,dirty=true,frameDirty=true;
  let width,height,dpr,x,y,r,base,bounds,previous=performance.now(),clock=0,hits=[];
  let moving=false,spin=false,countryIndex=new Map(),painted=null,focused=null;
  const touches=new Map();
  let saved=null;
  function resize(){
    width=overlay.clientWidth;height=overlay.clientHeight;
    dpr=clamp(devicePixelRatio,1,2);
    for(const el of [planet,overlay]){
      el.width=Math.round(width*dpr);el.height=Math.round(height*dpr);
    }
    c.setTransform(dpr,0,0,dpr,0,0);
    const area=document.querySelector('#viewport').getBoundingClientRect();
    x=area.x+area.width/2;y=area.y+area.height/2;
    base=Math.min(area.width*(width<=880 ? .453 : .49),area.height*.478);
    bounds=area;
    dirty=true;
  }
  new ResizeObserver(resize).observe(document.querySelector('#viewport'));
  window.addEventListener('resize',resize);
  resize();
  function setCamera(lat,lon,zoom,oblique=cam.oblique){
    cam.lat=clamp(lat,-89.85,89.85);cam.lon=lon;cam.zoom=clamp(zoom,.65,5);
    cam.oblique=oblique;
    dirty=true;
  }
  function fly(lat,lon,zoom,ms=820){
    stopSpin();dropHover();
    const delta=lon-cam.lon;
    const tilt=((data.length===1&&data[0].oblique)||(selected?.ronin&&selected.oblique))?1:0;
    if(reduced){flight=null;setCamera(lat,lon,zoom,tilt);return}
    flight={...cam,t:performance.now(),a:lat,b:cam.lon+delta-360*Math.round(delta/360),z:zoom,tilt,ms};
  }
  function focus(e){
    focused=countryIndex.get(e.code);
    fly(...inspectionCamera(e));
  }
  const minimap=document.getElementById('worldMap');
  minimap.onclick=e=>{
    const box=minimap.getBoundingClientRect();
    fly(90-180*(e.clientY-box.top)/box.height,360*(e.clientX-box.left)/box.width-180,cam.zoom);
  };
  function dropHover(){
    hover=null;tip.hidden=true;overlay.style.cursor='';frameDirty=true;
  }
  function stopSpin(){
    spin=false;document.querySelector('#spin').setAttribute('aria-pressed','false');
  }
  function project([a,b,d],m){
    const u=a*m[0]+b*m[1]+d*m[2],v=a*m[3]+b*m[4]+d*m[5],z=a*m[6]+b*m[7]+d*m[8];
    return {x:x+u*r,y:y-v*r,z,visible:z>0 || u*u+v*v>1.00001};
  }
  function unproject(px,py){
    const u=(px-x)/r,v=(y-py)/r,sq=1-u*u-v*v;
    if(sq<.002)return;
    const z=Math.sqrt(sq),m=view;
    const component=i=>u*m[i]+v*m[i+3]+z*m[i+6];
    return {lat:Math.asin(clamp(component(1),-1,1))/rad,lon:Math.atan2(component(0),component(2))/rad};
  }
  function drawRoute(e,m,bright,dimmed,labels,index){
    const pts=route(e).map(p=>project(p,m));
    if(!pts.some(p=>p.visible))return;
    const color=types[e.type].color;
    const a=pts[0],b=pts.at(-1);
    if(!a.visible&&!b.visible) return;
    const opacity=dimmed ? .105 : (!bright && (a.z<0||b.z<0)) ? .57 : 1;
    c.globalAlpha=opacity;
    c.lineCap='round';c.lineJoin='round';
    const glowWidth=bright?12:7;
    if(!dimmed)paintPath(c,pts,'#020305aa',bright?5.5:2.7);
    paintPath(c,pts,color+'13',glowWidth);
    paintPath(c,pts,color+'38',bright?6:3.6);
    c.setLineDash(types[e.type].dash);
    paintPath(c,pts,color+(bright?'ff':'e7'),bright?2.6:1.32);
    c.setLineDash([]);
    let tail=(clock*.00024+e.time*.00082+index*.37)%1;
    const head=Math.floor(tail*120),p=pts[head],last=pts[Math.max(0,head-22)];
    if(p.visible&&!dimmed){
      const gradient=c.createLinearGradient(last.x,last.y,p.x,p.y);
      gradient.addColorStop(0,color+'00');gradient.addColorStop(.55,color);gradient.addColorStop(1,'#fff');
      paintPath(c,pts.slice(Math.max(0,head-22),head+1),gradient,bright?3.4:2);
      glow(c,p.x,p.y,bright?13:8,color);disc(c,p.x,p.y,bright?2.6:1.65,'white');
    }
    for(const [j,pt,city] of [[0,a,e.from],[1,b,e.to]]){
      if(pt.z<=0)continue;
      const {x:lx,y:ly}=pt;
      const active=bright?1.45:1;
      if(!dimmed){
        glow(c,lx,ly,active*17,color);
        disc(c,lx,ly,active*(j?7:4.2),'#08090be6');
      }
      disc(c,lx,ly,active*(j?4.4:3.1),color,'#11121588',.9);
      disc(c,lx,ly,active*(j?2.5:1.5),'#fff');
      if(j||bright){
        disc(c,lx,ly,active*7.6,null,color+'c9',1.1);
        const phase=(clock*.00045+index*.063)%1;
        c.globalAlpha*=(1-phase)*.8;
        disc(c,lx,ly,active*(8+9*phase),null,color,1.1);
        c.globalAlpha=opacity;
      }
      if(!dimmed && (bright || pt.z>.24)) labels.push({...pt,name:city.name,bright,color,rank:important.indexOf(city.name)});
    }
    c.globalAlpha=1;
    for(const pt of pts) if(pt.visible) hits.push({x:pt.x,y:pt.y,e,radius:pt===a||pt===b?11:6});
  }
  function drawCountry(e,m,bright,dimmed,labels){
    const p=project(vector(e),m);
    if(p.z<=0)return;
    if(e.exhibit){
      if(e.ronin&&!bright){
        glow(c,p.x,p.y,12,'#aedfff');
        disc(c,p.x,p.y,3.6,'#c3e7fa','#071521',1.3);
        hits.push({...p,e,radius:6});
        return;
      }
      // Uniform markers for case exhibits. Neither size nor color encodes severity.
      const color='#fffaf0',s=bright?14:11;
      glow(c,p.x,p.y,bright?39:27,'#fcb96b');
      disc(c,p.x,p.y,s,'#090a0bbf',color,1.3);
      disc(c,p.x,p.y,4.6,color);
      c.beginPath();
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
        c.moveTo(p.x+dx*(s-2),p.y+dy*(s-2));c.lineTo(p.x+dx*(s+4),p.y+dy*(s+4));
      }
      c.strokeStyle=color;c.lineWidth=1;c.stroke();
      hits.push({...p,e,radius:16});
      if(options.labels&&bounds.height>=150)exhibitLabel(e,p,bright,color);
      return;
    }
    // Circle area is proportional to the count. Hit targets remain usable.
    const s=e.archive ? 2.8+14*Math.sqrt(e.count/734) : 18*Math.sqrt(e.count/7479);
    const color=e.archive?'#f0f2f4':'#dbe2e9';
    c.globalAlpha=dimmed ? .42 : 1;
    if(s>5||bright)glow(c,p.x,p.y,bright?30:s*1.85,color);
    disc(c,p.x,p.y,s+1,'#050607aa','#040506cb',1.2);
    disc(c,p.x,p.y,s,color+'38',bright?'white':color,bright?2:1.3);
    disc(c,p.x,p.y,Math.min(3,s*.54),bright?'white':color);
    if(bright){
      disc(c,p.x,p.y,s+6,null,color,1.35);
      disc(c,p.x,p.y,s+10,null,color+'75',1);
    }
    if(!dimmed)labels.push({...p,name:e.name,bright,rank:e.archive?734-e.count:0,color,offset:s+5});
    hits.push({x:p.x,y:p.y,e,radius:s+4});
    c.globalAlpha=1;
  }
  function exhibitLabel(e,p,bright,color){
    if(p.x<bounds.left||p.x>bounds.right||p.y<bounds.top||p.y>bounds.bottom)return;
    const small=bounds.width<530||bounds.height<345;
    const label=small?e.shortName:e.exhibit;
    c.font='600 '+(small?11:14)+'px "Segoe UI",Arial,sans-serif';
    const w=Math.max(Math.ceil(c.measureText(label).width),small?0:e.role.length*6.3)+22,h=small?24:44;
    const lift=small?20:Math.min(62,r*.17);
    const top=p.y-h-lift>bounds.top&&(!e.below||p.y+h+lift>bounds.bottom);
    const yy=p.y+(top?-h-lift:lift);
    const xx=clamp(p.x-w/2,bounds.left+2,bounds.right-w-2);
    const side=top?-1:1;
    c.beginPath();c.moveTo(p.x,p.y+side*(bright?14:11));
    c.lineTo(clamp(p.x,xx+7,xx+w-7),p.y+side*lift);
    c.strokeStyle='#060709bf';c.lineWidth=3;c.stroke();
    c.strokeStyle=color;c.lineWidth=1.15;c.stroke();
    c.beginPath();c.roundRect(xx,yy,w,h,2);
    c.fillStyle='#0b0d0ff5';c.fill();
    c.strokeStyle=bright?color:'#e6e9ec80';c.lineWidth=1;c.stroke();
    c.textBaseline='middle';c.fillStyle='#fff';c.fillText(label,xx+11,yy+(small?12:29));
    if(!small){
      c.fillStyle='#bfc5cb';c.font='500 11px Consolas,monospace';
      c.fillText(e.role,xx+11,yy+12);
    }
    hits.push({box:[xx,yy,w,h],e});
  }
  function drawNames(labels){
    const used=[],seen=new Set(),compact=width<760;
    labels.sort((a,b)=>b.bright-a.bright||((a.rank<0?60:a.rank)-(b.rank<0?60:b.rank)));
    const limit=(compact?5:10)*Math.max(1,cam.zoom);
    c.textBaseline='middle';
    for(const p of labels){
      if(seen.has(p.name)|| (!p.bright && (used.length>=limit || p.rank<0 && cam.zoom<1.25)))continue;
      if(p.x<bounds.left-12||p.x>bounds.right+12||p.y<bounds.top||p.y>bounds.bottom)continue;
      const name=p.name;
      c.font=(p.bright?'600 14px':compact?'500 11px':'500 12px')+' "Segoe UI",Arial,sans-serif';
      const w=c.measureText(name).width+12,h=21,offset=(p.offset||12)+(p.bright?11:0);
      const place=[[offset,-h/2],[-w-offset,-h/2],[-w/2,-h-offset],[-w/2,offset]];
      if(p.x<x) [place[0],place[1]]=[place[1],place[0]];
      for(const [dx,dy] of place){
        const xx=p.x+dx,yy=p.y+dy;
        if(xx<4||xx+w>width-4||yy<bounds.top-4||yy+h>bounds.bottom+4)continue;
        if(xx+w>bounds.right+4 && width>880)continue;
        if(xx<bounds.left-1 && width>880)continue;
        if(used.some(b=>xx<b.x+b.w+5 && xx+w>b.x-5 && yy<b.y+h+4 && yy+h>b.y-4))continue;
        if(!p.bright && labels.some(b=>b.x>xx-5 && b.x<xx+w+5 && b.y>yy-5 && b.y<yy+h+5))continue;
        c.beginPath();c.roundRect(xx,yy,w,h,2);c.fillStyle=p.bright?'#08090af5':'#08090adc';c.fill();
        if(p.bright){c.strokeStyle=p.color+'99';c.lineWidth=1;c.stroke()}
        c.fillStyle=p.bright?'white':'#e5e8ea';c.fillText(name,xx+6,yy+h/2);
        used.push({x:xx,y:yy,w});seen.add(p.name);break;
      }
    }
  }
  function tick(now){
    const delta=Math.min(60,now-previous);previous=now;
    if(flight){
      const f=flight,t=clamp((now-f.t)/f.ms,0,1);
      const k=f.ms<400?1-(1-t)**3:t*t*t*(10+t*(6*t-15));
      const travel=f.ms<400?0:Math.min(1,hypot(f.a-f.lat,f.b-f.lon)/105);
      const scale=Math.exp(Math.log(f.zoom)*(1-k)+Math.log(f.z)*k);
      setCamera(f.lat+(f.a-f.lat)*k,f.lon+(f.b-f.lon)*k,scale/(1+travel*.47*sin(k*Math.PI)),f.oblique+(f.tilt-f.oblique)*k);
      if(t>=1)flight=null;
    }
    if(spin)setCamera(cam.lat,cam.lon+delta*.004,cam.zoom);
    const animate=options.motion&&!data[0]?.code && data.length;
    if(animate)clock+=delta;
    if(dirty||frameDirty||animate){
      r=base*cam.zoom;
      // Lower the visible horizon into the frame on individual exhibits.
      // Rotate the sphere by the matching angle to hold the geographic focus
      // in place. Rendering, marker projection and picking share this basis.
      const shift=cam.oblique*clamp(1-.83/cam.zoom,0,.70);
      const tilt=Math.min(Math.asin(shift),(cam.lat+89.85)*rad);
      y=bounds.y+bounds.height/2+r*sin(tilt);
      view=basis(cam.lat-tilt/rad,cam.lon);
      const m=view;
      const area=(hover||selected)?.code?(hover||selected):focused||(data.length===1&&data[0].code?data[0]:null);
      if(dirty||painted!==area)drawPlanet({x,y,r,basis:m,dpr},options,area);
      if(dirty)drawPlanet.locator(cam,m,bounds,r);
      painted=area;
      c.clearRect(0,0,width,height);hits=[];
      let highlight=hover||selected;
      if(hover){
        const anchors=hover.code?[hover]:[hover.from,hover.to];
        if(!anchors.some(city=>{
          const point=project(vector(city),m);
          return point.z>0 && point.x>bounds.left && point.x<bounds.right && point.y>bounds.top && point.y<bounds.bottom;
        }))highlight=selected;
      }
      const labels=[];
      const sorted=highlight?[...data.filter(e=>e!==highlight),highlight]:data;
      sorted.forEach((e,i)=>(e.code?drawCountry:drawRoute)(e,m,e===highlight,!!highlight&&e!==highlight,labels,i));
      if(options.labels)drawNames(labels);
      dirty=frameDirty=false;
    }
    requestAnimationFrame(tick);
  }
  tick(performance.now());
  function hit(x,y,touch=false){
    let best=null,score=Infinity;
    for(const p of hits){
      if(p.box){
        const [left,top,w,h]=p.box;
        if(x>=left&&x<=left+w&&y>=top&&y<=top+h)return p.e;
        continue;
      }
      const d=(x-p.x)**2+(y-p.y)**2;
      if(d<score&&d<(p.radius+(touch?6:0))**2){best=p.e;score=d}
    }
    // A visible point has priority. Polygon picks are strictly restricted to
    // countries in the active query and never create new receiver associations.
    if(best||!countryIndex.size||spin||flight)return best;
    const geo=unproject(x,y);
    return geo?countryIndex.get(drawPlanet.countryAt(geo.lon,geo.lat)):null;
  }
  function touchState(){
    const [p,q=p]=[...touches.values()];
    return {x:(p.x+q.x)*.5,y:(p.y+q.y)*.5,span:hypot(p.x-q.x,p.y-q.y)};
  }
  overlay.onpointerdown=e=>{
    if(e.button!==0)return;
    flight=null;stopSpin();dropHover();
    overlay.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);
    saved={...touchState(),...cam};moving=touches.size>1;
  };
  overlay.onpointermove=e=>{
    if(touches.has(e.pointerId)){
      touches.set(e.pointerId,e);
      const pos=touchState(),dx=pos.x-saved.x,dy=pos.y-saved.y;
      if(hypot(dx,dy)>3)moving=true;
      const scale=1/(base*saved.zoom*rad);
      if(moving)setCamera(saved.lat+dy*scale,saved.lon-dx*scale/Math.max(.35,cos(saved.lat*rad)),saved.span?saved.zoom*pos.span/saved.span:saved.zoom);
      return;
    }
    const item=hit(e.clientX,e.clientY);
    if(!item)return dropHover();
    if(hover!==item){hover=item;frameDirty=true}
    overlay.style.cursor='pointer';
    tip.textContent=item.exhibit?item.name+' · '+item.role+'\n'+item.exhibit+(item.ronin?' · Ronin Bridge':' · Case #'+item.id):
      item.archive?item.name+' · '+item.count.toLocaleString('en-US')+' historical incident'+(item.count===1?'':'s')+'\nReported receiver location':
      item.code?item.name+' · '+item.count.toLocaleString('en-US')+' complaints in 2025':
      'Simulated '+types[item.type].label+' · '+timestamp(item.time)+' UTC\n'+item.from.name+' → '+item.to.name;
    tip.hidden=false;
    tip.style.left=clamp(e.clientX+16,6,width-tip.offsetWidth-8)+'px';
    tip.style.top=clamp(e.clientY+12,6,height-tip.offsetHeight-6)+'px';
  };
  overlay.onpointerleave=dropHover;
  overlay.onpointercancel=()=>{touches.clear();moving=false};
  overlay.onpointerup=e=>{
    if(!touches.delete(e.pointerId))return;
    if(touches.size){saved={...touchState(),...cam};return}
    if(!moving){
      const item=hit(e.clientX,e.clientY,e.pointerType==='touch');
      if(item){dropHover();onPick(item)}
    }
    moving=false;
  };
  function zoom(factor,anchor){
    // Accumulate wheel and trackpad deltas while the previous move settles.
    // Ease toward the pointer on zoom in, retaining the center on zoom out.
    const target=clamp((flight?.ms===210?flight.z:cam.zoom)*factor,.65,5);
    const amount=anchor&&factor>1?Math.max(0,1-cam.zoom/target):0;
    const lon=amount?anchor.lon-cam.lon:0;
    fly(cam.lat+amount*((anchor?.lat??cam.lat)-cam.lat),
      cam.lon+amount*(lon-360*Math.round(lon/360)),target,210);
  }
  overlay.onwheel=e=>{
    e.preventDefault();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
    zoom(Math.exp(-clamp(delta,-160,160)*.00165),unproject(e.clientX,e.clientY));
  };
  overlay.onkeydown=e=>{
    const delta=9/cam.zoom;
    const dir={ArrowUp:[delta,0],ArrowDown:[-delta,0],ArrowLeft:[0,-delta],ArrowRight:[0,delta]}[e.key];
    if(dir){e.preventDefault();fly(cam.lat+dir[0],cam.lon+dir[1],cam.zoom)}
    if(['+','=','-'].includes(e.key))zoom(e.key==='-' ? .8 : 1.25);
  };
  minimap.onkeydown=overlay.onkeydown;
  return {
    show(items,active){
      data=items;selected=active;focused=null;dropHover();
      countryIndex=new Map(items.filter(p=>p.code).map(p=>[p.code,p]));
    },
    focus,zoom,options,resize,fly,
    framePlace(place){fly(clamp(place.lat-5,-80,80),place.lon+12,1)},
    preserve(){
      const items=data,active=selected,area=focused;
      const dest=flight?[flight.a,flight.b,flight.z]:[cam.lat,cam.lon,cam.zoom];
      return ()=>{this.show(items,active);focused=area;fly(...dest)};
    },
    region(name){fly(...regions[name])},
    change(key,value){options[key]=value;dirty=true},
    spin(){flight=null;spin=!spin;dropHover();return spin},
    preview(item){hover=item;frameDirty=true}
  };
}
