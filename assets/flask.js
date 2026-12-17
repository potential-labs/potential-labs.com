// The logo as a real flask. The black strokes are the logo's own outline, given depth; clear glass closes the side the logo leaves
// open. The logo's blue dot floats on the liquid. All measurements are on the logo's 700px grid.
window.__flask = function (cv) {
  var VS = 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }', FS = `
precision highp float;
uniform vec2 uRes, uTurn, uSlosh; uniform float uPx, uT, uLevel, uDot, uWave;
const vec3 BG=vec3(.9647,.9725,.9804);
const vec3 L=normalize(vec3(-.5,.8,.7));
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*h*k/6.; }
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
vec2 grid(vec3 p){ return vec2(350.+p.x*280.,350.-p.y*280.); }
float ext(float d,float z,float h,float r){ vec2 w=vec2(d+r,abs(z)-h+r); return min(max(w.x,w.y),0.)+length(max(w,0.))-r; }
float mark(vec2 g){ // P, the slope, the turn, the foot
  vec2 q=g-vec2(367.5,168.); float d=max(box(q,vec2(116.5,98.),q.x>0.?36.:3.),-box(g-vec2(371.,167.5),vec2(47.,28.5),8.));
  float s=min(min(seg(g,vec2(287.5,110.),vec2(287.5,323.)),seg(g,vec2(287.5,323.),vec2(139.,515.))),seg(g,vec2(178.,594.),vec2(571.,594.)));
  vec2 v=g-vec2(178.,545.); if(v.x<0.&&dot(v,vec2(-.611,.791))>0.) s=min(s,abs(length(v)-49.));
  return min(d,s-36.)/280.;
}
float room(vec2 g){ // inside of the flask, the slope mirrored
  float x=abs(g.x-367.5), d=min(x-43.5,dot(vec2(x-43.5,g.y-330.),vec2(.798,-.603)));
  return -smin(-max(d,250.-g.y),-(g.y-558.),46.)/280.;
}
float solid(vec3 p){ return ext(mark(grid(p)),p.z,.17,.055); }
float glass(vec3 p){ return ext(room(grid(p))+.006,p.z,.31,.2); }
float water(vec3 p){
  float top=uLevel+uSlosh.x*p.x+uSlosh.y*p.z+uWave*(sin(p.x*9.-uT*9.)*.5+sin(length(p.xz-vec2(.06,0.))*15.-uT*13.)*.5)+.006*sin(p.x*5.+uT*1.3);
  float b=ext(room(grid(p))+.04,p.z,.275,.18), d=-smin(-b,-(p.y-top),.05);
  return smin(d,length(p-vec3(.0625,uDot,0.))-.128,.14);
}
vec3 nS(vec3 p){ vec2 e=vec2(.003,0.); return normalize(vec3(solid(p+e.xyy)-solid(p-e.xyy),solid(p+e.yxy)-solid(p-e.yxy),solid(p+e.yyx)-solid(p-e.yyx))); }
vec3 nG(vec3 p){ vec2 e=vec2(.003,0.); return normalize(vec3(glass(p+e.xyy)-glass(p-e.xyy),glass(p+e.yxy)-glass(p-e.yxy),glass(p+e.yyx)-glass(p-e.yyx))); }
vec3 nW(vec3 p){ vec2 e=vec2(.004,0.); return normalize(vec3(water(p+e.xyy)-water(p-e.xyy),water(p+e.yxy)-water(p-e.yxy),water(p+e.yyx)-water(p-e.yyx))); }
vec3 pigment(vec3 p){
  vec3 q=p*1.5; q+=.6*sin(q.yzx*1.6+vec3(uT*.25,-uT*.2,uT*.16));
  return mix(vec3(2.9,1.05,.06),vec3(1.7,.35,.12),smoothstep(-.2,1.1,sin(q.x*1.6+q.y*1.2)));
}
vec3 env(vec3 r){ float up=smoothstep(-.9,1.,r.y*.8+r.z*.25), sky=smoothstep(.55,.98,dot(r,normalize(vec3(-.45,.85,.35)))); return mix(vec3(.70,.75,.82),vec3(1.),up)+sky*sky*1.1; }
mat3 M;
void main(){
  vec2 q=(gl_FragCoord.xy-uRes*.5)*uPx; float cy=cos(uTurn.x), sy=sin(uTurn.x), cx=cos(uTurn.y), sx=sin(uTurn.y);
  M=mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy)*mat3(1.,0.,0., 0.,cx,-sx, 0.,sx,cx); // view to flask
  vec3 ro=M*vec3(q,3.), rd=M*vec3(0.,0.,-1.), l=M*L;
  vec3 col=BG;
  vec3 sh=vec3(q-vec2(.13,-.16),0.); float ds=mark(grid(sh));
  col*=1.-.13*smoothstep(.22,-.12,ds);
  float dw=max(room(grid(sh)),sh.y-uLevel); col=mix(col,col*vec3(.62,.83,1.03),.55*smoothstep(.16,-.14,dw));
  float t=1.4, ms=9., ts=0.; bool hs=false;
  for(int i=0;i<70;i++){ float d=solid(ro+rd*t); if(d<ms){ms=d;ts=t;} if(d<.001){hs=true;break;} t+=d*.9; if(t>4.6)break; }
  float cs=hs?1.:1.-smoothstep(0.,uPx*1.6,ms); if(hs)ts=t;
  if(cs>0.){ vec3 p=ro+rd*ts, n=nS(p), r=reflect(rd,n); vec3 rv=r*M; // back to the view for the light
    float F=.04+.96*pow(1.-max(dot(n,-rd),0.),5.);
    vec3 c=vec3(.016,.019,.026)+vec3(.035,.042,.06)*max(dot(n,l),0.)+env(rv)*min(F,.55)*.8+smoothstep(.86,1.,dot(r,l))*.34;
    col=mix(col,c,cs); }
  float back=cs>0.?ts:9.;
  // liquid
  float tw=1.4, mw=9., tm=1.4; bool hw=false;
  for(int i=0;i<64;i++){ float d=water(ro+rd*tw); if(d<mw){mw=d;tm=tw;} if(d<.0015){hw=true;break;} tw+=d*.75; if(tw>4.6)break; }
  float cw=hw?1.:1.-smoothstep(0.,uPx*1.6,mw); if(!hw)tw=tm;
  if(cw>0.&&tw<back){ vec3 p=ro+rd*tw, n=nW(p), r1=refract(rd,n,.75); float th=.03;
    for(int i=0;i<24;i++){ float d=-water(p+r1*th); if(d<.003&&i>1)break; th+=max(d,.014); }
    vec3 od=vec3(0.); for(int i=0;i<5;i++) od+=pigment(p+r1*th*(float(i)+.5)/5.); od*=th/5.*1.15;
    vec3 c=mix(BG,col,.75)*exp(-od); vec3 e=p+r1*th, n2=nW(e);
    float far=max(dot(n2,-l),0.); c+=exp(-pigment(e)*.45)*far*far*.30*smoothstep(0.,.5,th);
    vec3 rf=reflect(rd,n); float F=.022+.978*pow(1.-max(dot(n,-rd),0.),5.);
    c=mix(c,min(env(rf*M),vec3(1.2)),min(F,.7)); c+=smoothstep(.2,.9,n.y)*vec3(.10,.17,.22); c+=pow(max(dot(rf,l),0.),90.)*.5;
    col=mix(col,c,cw); }
  // glass in front of all of it: only its edges and glints show
  float tg=1.4, mg=9., tn=1.4; bool hg=false;
  for(int i=0;i<56;i++){ float d=glass(ro+rd*tg); if(d<mg){mg=d;tn=tg;} if(d<.001){hg=true;break;} tg+=d*.9; if(tg>4.6)break; }
  float cg=hg?1.:1.-smoothstep(0.,uPx*1.6,mg); if(!hg)tg=tn;
  if(cg>0.&&tg<back){ vec3 n=nG(ro+rd*tg), r=reflect(rd,n); float e=1.-max(dot(n,-rd),0.);
    vec3 c=mix(col,col*vec3(.66,.76,.88),.75*smoothstep(.55,1.,e)+.04); c+=smoothstep(.88,.99,dot(r,l))*.38+.10*smoothstep(.25,.75,e)*(1.-smoothstep(.75,.95,e));
    col=mix(col,c,cg); }
  col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;
  var gl = cv.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return null;
  var pr = gl.createProgram(), U = {}, ok = true;
  [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { ok = false; console.error(gl.getShaderInfoLog(o)); } gl.attachShader(pr, o); });
  gl.linkProgram(pr); if (!ok || !gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  return {
    size: function (w, h, q) { cv.width = Math.round(w * q); cv.height = Math.round(h * q); gl.viewport(0, 0, cv.width, cv.height); this.draw({ uRes: [cv.width, cv.height] }, true); },
    draw: function (u, only) { for (var n in u) { if (!(n in U)) U[n] = gl.getUniformLocation(pr, n); if (u[n].length) gl.uniform2fv(U[n], u[n]); else gl.uniform1f(U[n], u[n]); } if (!only) gl.drawArrays(gl.TRIANGLES, 0, 3); }
  };
};
