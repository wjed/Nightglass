#version 300 es
precision highp float;
uniform vec2 center;
uniform float radius;
uniform mat3 frame;
uniform vec3 options;
uniform sampler2D night;
uniform sampler2D earth;
out vec4 result;
const float PI=3.141592654;
float rand(vec2 p) {
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
}
float stars(vec2 pixel, float cell, float density) {
    vec2 id=floor(pixel/cell);
    float k=rand(id);
    vec2 offset = vec2(rand(id+8.2),rand(id-3.9))*.8+.1;
    float d=length((fract(pixel/cell)-offset)*cell);
    return step(1.-density,k)*exp(-d*d/(.32+1.15*rand(id+71.)))*(.25+.75*rand(id+5.1));
}
void main(){
    vec2 pixel=gl_FragCoord.xy;
    vec2 q=(pixel-center)/radius;
    float r=length(q);
    float light=clamp(.60+.40*dot(normalize(q+vec2(.0001)),vec2(-.32,.95)),0.,1.);
    float noise=rand(pixel)-.5;
    vec3 color;
    if(r>1.){
        float d=r-1.;
        float sky=stars(pixel,13.,.14)*.43+stars(pixel,37.,.16)*.64;
        color=vec3(.012,.023,.046)+vec3(.016,.035,.07)*exp(-1.7*d);
        color+=vec3(.76,.87,1.)*sky;
        color+=vec3(.01,.19,.54)*exp(-d*9.)*light*.54;
        color+=vec3(.02,.35,.91)*exp(-d*54.)*light*.59;
        color+=vec3(.25,.64,1.)*exp(-d*168.)*(.23+.77*light);
        color+=.009*noise;
    } else {
        vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
        vec3 p=frame*n;
        vec2 uv=vec2(.5+atan(p.x,p.z)/(2.*PI),.5-asin(clamp(p.y,-1.,1.))/PI);
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        dx.x-=round(dx.x); dy.x-=round(dy.x);
        vec3 atlas=textureGrad(earth,uv,dx,dy).rgb;
        vec3 photo=textureGrad(night,uv,dx*.61,dy*.61).rgb;
        float land=atlas.r;
        float shade=clamp(.5+.53*dot(n,vec3(-.43,.85,.29)),.1,1.);
        float relief=clamp((photo.b-.05)*3.1,0.,.82);
        float slope=clamp((atlas.b-.808)*3.8,-.66,.7);
        float city=max(photo.r-.56*photo.b,0.);
        vec3 sea=vec3(.015,.052,.105)+vec3(.022,.049,.092)*shade;
        vec3 soil=vec3(.078,.17,.274)+vec3(.105,.187,.25)*relief;
        soil*=1.+slope;
        color=mix(sea,soil*(.58+.59*shade),land);
        color+=vec3(.02,.119,.21)*textureLod(earth,uv,5.).r*(1.-land);
        color+=vec3(.16,.35,.57)*atlas.g*options.x;
        float rim=1.-n.z;
        color+=vec3(.0,.12,.40)*pow(rim,1.65)*(.35+.8*light);
        color+=vec3(.11,.5,.95)*pow(rim,5.)*(.33+.89*light);
        color+=vec3(.77,.9,1.)*pow(rim,17.)*light;
        float glow=max(textureLod(night,uv,4.1).r-.07,0.);
        color+=(vec3(1.,.71,.30)*pow(city,.85)*1.62 + vec3(.56,.33,.09)*glow)
            *options.y*(.4+.6*smoothstep(.0,.35,n.z));
        vec2 lines=uv*vec2(24.,12.);
        vec2 g=abs(fract(lines+.5)-.5)/max(fwidth(lines),vec2(.00001));
        color+=vec3(.065,.12,.17)*options.z*(1.-smoothstep(.0,.72,min(g.x,g.y)));
        color+=noise*(.012+land*.022);
    }
    result=vec4(color,1.);
}