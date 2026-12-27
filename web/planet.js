import {locator} from './locator.js';
// A ray / sphere intersection for each pixel. East, north and forward form
// the same orthonormal frame used to project the elevated paths in globe.js.
const vertex = `#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
uniform vec2 center;
uniform float radius;
uniform mat3 frame;
uniform vec3 options;
uniform int style;
uniform float cloudAmount;
uniform float selected;
uniform vec3 tint;
uniform sampler2D night;
uniform sampler2D earth;
uniform sampler2D regions;
uniform sampler2D clouds;
out vec4 result;
const float PI=3.141592654;
float rand(vec2 p) {
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
}
float stars(vec2 pixel,float cell,float density) {
    vec2 id=floor(pixel/cell);
    float k=rand(id);
    vec2 offset=vec2(rand(id+8.2),rand(id-3.9))*.8+.1;
    float d=length((fract(pixel/cell)-offset)*cell);
    return step(1.-density,k)*exp(-d*d/(.32+1.15*rand(id+71.)))*(.23+.77*rand(id+5.1));
}
vec2 geo(vec3 p){
    return vec2(.5+atan(p.x,p.z)/(2.*PI),.5-asin(clamp(p.y,-1.,1.))/PI);
}
void main(){
    vec2 pixel=gl_FragCoord.xy;
    vec2 q=(pixel-center)/radius;
    float r=length(q);
    float grain=rand(pixel)-.5;
    // A fixed, camera-relative studio light. It never represents the time of an incident.
    vec3 sun=normalize(vec3(.73,.69,.035));
    float axis=dot(q/max(r,.0001),normalize(sun.xy));
    float day=style==0?1.:0.;
    float atlasMode=style==2?1.:0.;
    float light=.18+.82*smoothstep(-.6,1.,axis);
    float dawn=day*exp(36.*(axis-1.));
    float edge=max(r-1.,0.);
    vec3 air=mix(vec3(.04,.15,.37),vec3(.27,.63,1.),light);
    air=mix(air,vec3(.95,.96,1.),dawn*.66);
    vec3 color;
    if(r>1.){
        float sky=stars(pixel,12.,.07)*.25+stars(pixel,30.,.13)*.50;
        color=vec3(.017,.019,.022)+vec3(.028,.031,.035)*exp(-3.*edge);
        color+=vec3(.92,.97,1.)*sky;
        color+=vec3(.047,.11,.25)*exp(-edge*10.)*light*.76;
        color+=vec3(.105,.305,.54)*exp(-edge*62.)*light*.78;
        color+=air*exp(-edge*263.)*(.36+.60*light);
        color+=dawn*(.4*exp(-edge*28.)+.166*exp(-edge*6.));
        color+=.011*grain;
    } else {
        vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
        vec3 p=frame*n;
        vec2 uv=geo(p);
        // Wrap the longitude derivatives explicitly to avoid a date-line mip seam.
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        dx.x-=round(dx.x); dy.x-=round(dy.x);
        vec3 atlas=textureGrad(earth,uv,dx*.76,dy*.76).rgb;
        vec3 photo=textureGrad(night,uv,dx*.64,dy*.64).rgb;
        float land=atlas.r;
        float solar=dot(n,sun);
        float lit=smoothstep(-.18,.64,solar)*day;
        float twilight=smoothstep(-.35,.36,solar);
        float slope=clamp((atlas.b-.808)*4.1,-.60,.68);
        float terrain=clamp((photo.b-.05)*3.2,0.,.84);
        float city=max(photo.r-.60*photo.b,0.);
        float shelf=textureLod(earth,uv,5.).r*(1.-land);
        float coast=textureLod(earth,uv,3.).r*(1.-land);
        float shade=clamp(.66+.35*dot(n,vec3(-.45,.75,.35)),.18,1.);
        vec3 sea=vec3(.009,.021,.056)+vec3(.012,.036,.086)*shade;
        vec3 ground=(vec3(.047,.085,.143)+vec3(.22,.24,.27)*terrain)*(.43+.66*shade);
        // Art-directed dry and temperate tones on the bundled relief. This
        // is illustrative shading, not a vegetation or weather measurement.
        float band=abs(p.y)+.045*sin(17.*p.x+3.*p.z)+.07*(terrain-.32);
        float dry=smoothstep(.19,.41,band)*(1.-smoothstep(.47,.7,band));
        dry*=1.-smoothstep(.56,.88,p.x)*.73;
        vec3 soil=mix(vec3(.145,.30,.215),vec3(.645,.47,.302),dry);
        vec3 dayGround=mix(soil,vec3(.74,.68,.58),terrain*.58);
        dayGround=mix(dayGround,vec3(.85,.91,.96),smoothstep(.91,.996,abs(p.y))*.92);
        vec3 dayOcean=vec3(.012,.103,.246)+vec3(.012,.15,.224)*max(solar,0.);
        float spec=max(0.,dot(n,normalize(sun+vec3(0.,0.,1.))));
        dayOcean+=vec3(.91,.95,1.)*(.25*pow(spec,19.)+.52*pow(spec,148.));
        sea=mix(sea,dayOcean,lit);
        ground=mix(ground,dayGround*(.69+.55*max(solar,0.)),lit);
        sea=mix(sea,vec3(.056,.063,.069),atlasMode);
        ground=mix(ground,vec3(.222,.239,.255)+vec3(.08,.085,.09)*terrain,atlasMode);
        ground*=1.+slope*(1.06+lit*.16-atlasMode*.68);
        color=mix(sea,ground,land);
        color+=(vec3(.008,.13,.145)*shelf+vec3(.06,.19,.21)*coast)*(.35+.72*lit);
        // A broad, low-intensity city halo with the high resolution light cores on top.
        float bloom=max(textureLod(night,uv,3.9).r-.075,0.);
        float bloom2=max(textureLod(night,uv,5.8).r-.096,0.);
        vec3 lamps=vec3(1.,.72,.335)*pow(city,.95)*1.55+vec3(.61,.314,.088)*bloom+vec3(.28,.121,.018)*bloom2;
        color+=lamps*options.y*(.4+.6*smoothstep(.0,.26,n.z))*(1.-.83*lit)*(1.-.81*atlasMode);
        // Intersect a second, higher shell. Project a displaced, soft shadow on the surface.
        if(cloudAmount>.0 && style!=2){
            const float shell=1.0035;
            vec3 cn=vec3(q,sqrt(max(0.,shell*shell-r*r)))/shell;
            vec2 cuv=geo(frame*cn);
            float cloud=textureGrad(clouds,cuv,dx*.71,dy*.71).r;
            vec3 shadowPos=normalize(n+sun*(.0035/max(.24,solar)));
            float shadow=textureGrad(clouds,geo(frame*shadowPos),dx*1.25,dy*1.25).r;
            color*=1.-.36*shadow*lit;
            vec3 white=mix(vec3(.28,.30,.32),vec3(.92,.955,1.),twilight*day);
            // Sample the sunward flank of the cloud deck for high-altitude relief.
            vec3 flank=normalize(cn+sun*.0021);
            float ridge=cloud-textureGrad(clouds,geo(frame*flank),dx*.86,dy*.86).r;
            white*=.83+.22*cloud+clamp(ridge*1.3,-.32,.29)*twilight;
            float alpha=cloudAmount*cloud*(.29+.48*day*twilight);
            color=mix(color,white,alpha);
        }
        color+=vec3(.38,.42,.47)*atlas.g*options.x*(.38+.64*atlasMode);
        if(selected>.0){
            float id=floor(textureLod(regions,uv,0.).r*255.+.5);
            if(abs(id-selected)<.25){
                vec2 d=1.15*max(abs(dx),abs(dy));
                float nearEdge=step(.5,max(
                    max(abs(textureLod(regions,uv+vec2(d.x,0.),0.).r*255.-selected),abs(textureLod(regions,uv-vec2(d.x,0.),0.).r*255.-selected)),
                    max(abs(textureLod(regions,uv+vec2(0.,d.y),0.).r*255.-selected),abs(textureLod(regions,uv-vec2(0.,d.y),0.).r*255.-selected))));
                // Silver fill and a bright keyline make the active receiver distinct.
                color=mix(color,tint,.175)+tint*(.042+.2*atlas.g);
                color=mix(color,vec3(.995),nearEdge*.94);
            }
        }
        vec2 lines=uv*vec2(24.,12.);
        vec2 g=abs(fract(lines+.5)-.5)/max(fwidth(lines),vec2(.00001));
        color+=vec3(.11,.115,.12)*options.z*(1.-smoothstep(.0,.72,min(g.x,g.y)));
        // Tangent haze and the high-altitude forward scattering lobe.
        float rim=1.-n.z;
        color+=vec3(.028,.11,.25)*pow(rim,1.9)*(.38+light);
        color+=vec3(.106,.24,.41)*pow(rim,5.8)*(.32+light);
        color+=air*pow(rim,18.)*(.28+.74*light);
        color+=dawn*vec3(.84,.87,.92)*pow(rim,4.)*.78;
        color+=grain*(.01+land*.016);
    }
    result=vec4(color,1.);
}`;

export async function buildPlanet(canvas,loaded=()=>{}) {
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:"high-performance"});
  if(!gl) throw Error("Nightglass needs WebGL 2. Enable graphics acceleration in Chrome or Edge and reopen the demo.");
  const program=gl.createProgram();
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform=name=>gl.getUniformLocation(program,name);
  const fields=await (await fetch('./data/fields.json')).json();
  const handheld=matchMedia('(pointer: coarse) and (max-width: 900px)').matches;
  const width=Math.min(handheld?4096:8192,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  async function fieldBytes(name){
    const response=await fetch('./assets/'+name+'.bin.gz');
    if(!response.ok)throw Error('Missing globe field '+name);
    // A host can send the file verbatim or label it as an encoded response.
    // In the latter case fetch has already decoded the stream.
    const size=fields[name].width*fields[name].height;
    const source=await response.blob();
    const raw=source.size===size?source:new Response(source.stream().pipeThrough(new DecompressionStream('gzip')));
    const bytes=new Uint8Array(await raw.arrayBuffer());
    if(bytes.length!==size)throw Error('Invalid globe field '+name);
    loaded();
    return bytes;
  }
  async function texture(file){
    const response=await fetch('./assets/'+file);
    if(!response.ok) throw Error('Missing local basemap asset '+file);
    const blob=await response.blob();
    loaded();
    return blob;
  }
  // Transfer in parallel but decode one large RGBA surface at a time.
  const [regions,clouds,...textures]=await Promise.all([
    fieldBytes('regions'),fieldBytes('clouds'),texture('earth.png'),texture('night.jpg')
  ]);
  for(const [i,blob] of textures.entries()) {
    const source=await createImageBitmap(blob,{resizeWidth:width,resizeHeight:width/2,resizeQuality:'high'});
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    if(i===0)draw.locator=locator(source);
    source.close();
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(uniform(i?'night':'earth'),i);
  }
  for(const [i,name] of ['regions','clouds'].entries()){
    const source=fields[name];
    let field=i?clouds:regions,w=source.width;
    if(w>width){
      const small=new Uint8Array(width*width/2);
      const stride=w/width;
      for(let y=0;y<width/2;y++)for(let x=0;x<width;x++)small[y*width+x]=field[(y*w+x)*stride];
      field=small;w=width;
    }
    gl.activeTexture(gl.TEXTURE2+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,w/2,0,gl.RED,gl.UNSIGNED_BYTE,field);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,i?gl.LINEAR:gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(i)gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(uniform(name),2+i);
  }
  const {width:w,height:h,codes}=fields.regions;
  const frame=uniform('frame'), radius=uniform('radius'),center=uniform('center'),settings=uniform('options');
  const style=uniform('style'),cloudAmount=uniform('cloudAmount'),selected=uniform('selected'),tint=uniform('tint');
  function draw({x,y,r,basis,dpr},options,highlight) {
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniformMatrix3fv(frame,false,basis);
    gl.uniform2f(center,x*dpr,canvas.height-y*dpr);
    gl.uniform1f(radius,r*dpr);
    gl.uniform3f(settings,+options.borders,+options.lights,+options.grid);
    gl.uniform1i(style,['orbit','night','atlas'].indexOf(options.style));
    gl.uniform1f(cloudAmount,options.clouds?1:0);
    gl.uniform1f(selected,codes.indexOf(highlight?.code));
    gl.uniform3fv(tint,[.90,.925,.95]);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  draw.countryAt=(lon,lat)=>{
    const col=Math.floor((lon+180)*w/360)%w,row=Math.min(h-1,Math.floor((90-lat)*h/180));
    return codes[regions[row*w+col]];
  };
  return draw;
}
