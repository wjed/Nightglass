// Equirectangular view locator. Only camera state drives the highlight and
// crosshair. Reuse the red land mask of the bundled Natural Earth texture.
export function locator(source){
  const widget=document.getElementById('locator'),canvas=document.getElementById('worldMap');
  const readout=document.getElementById('viewCenter');
  const w=canvas.width,h=canvas.height;
  const surface=canvas.getContext('2d');
  surface.imageSmoothingQuality='high';
  surface.drawImage(source,0,0,w,h);
  const pixels=surface.getImageData(0,0,w,h).data;
  const land=new Uint8ClampedArray(w*h);
  for(let i=0;i<land.length;i++)land[i]=pixels[4*i];
  // Precompute the sphere position of every sample on a lower-resolution grid.
  // A point is lit only when inside the main camera's visible rectangle.
  const W=w/2,H=h/2;
  const plate=document.createElement('canvas');
  plate.width=W;plate.height=H;
  const ctx=plate.getContext('2d'),image=ctx.createImageData(W,H),out=image.data;
  const unit=new Float32Array(W*H*3);
  const amount=new Float32Array(W*H);
  for(let i=0;i<W*H;i++){
    const x=i%W,y=Math.floor(i/W),lon=2*Math.PI*((x+.5)/W-.5),lat=Math.PI*(.5-(y+.5)/H);
    unit[3*i]=Math.sin(lon)*Math.cos(lat);unit[3*i+1]=Math.sin(lat);unit[3*i+2]=Math.cos(lon)*Math.cos(lat);
    const a=2*x+2*y*w;
    amount[i]=(land[a]+land[a+w]+land[a+1]+land[a+w+1])/1020;
  }
  function draw(cam,m,bounds,r){
    if(!widget.offsetWidth)return;
    const a=bounds.width/(2*r),b=bounds.height/(2*r);
    for(let i=0;i<W*H;i++){
      const x=unit[3*i],y=unit[3*i+1],z=unit[3*i+2];
      const lit=x*m[6]+y*m[7]+z*m[8]>0 &&
        Math.abs(x*m[0]+y*m[1]+z*m[2])<a && Math.abs(x*m[3]+y*m[4]+z*m[5])<b;
      const f=amount[i];
      const tone=lit?35+f*122:12+f*53;
      out[4*i]=tone;
      out[4*i+1]=tone+2;
      out[4*i+2]=tone+4;
      out[4*i+3]=255;
    }
    ctx.putImageData(image,0,0);
    surface.drawImage(plate,0,0,w,h);
    const lon=((cam.lon+180)%360+360)%360-180;
    const x=w*(.5+lon/360),y=h*(.5-cam.lat/180);
    surface.strokeStyle='#edf0f27f';surface.lineWidth=1.3;
    surface.beginPath();surface.moveTo(x,0);surface.lineTo(x,h);surface.moveTo(0,y);surface.lineTo(w,y);surface.stroke();
    surface.beginPath();surface.arc(x,y,8,0,Math.PI*2);
    surface.strokeStyle='#f2f3f4';surface.lineWidth=2;surface.fillStyle='#0b0d0e';surface.fill();surface.stroke();
    surface.beginPath();surface.arc(x,y,3.4,0,Math.PI*2);surface.fillStyle='#f0f1f2';surface.fill();
    const pos=(v,s,t)=>Math.round(Math.abs(v))+'°'+(v<0?s:t);
    readout.textContent=pos(cam.lat,'S','N')+'  '+pos(lon,'W','E');
  }
  return draw;
}
