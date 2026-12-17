(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && !/motion=1/.test(location.search)) return;
  var $ = function (s) { return document.querySelector(s); };
  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = `
precision highp float;
uniform vec2 uRes; uniform float uPx, uT, uK, uTint, uDeep, uShade, uVeil, uTop, uClear; uniform vec3 uLogo;
uniform vec4 uS[4];      // x, y, radius, wobble, in units of the seed radius
uniform vec2 uM[3];       // squash of each drop
uniform sampler2D uAtlas;
const vec3 BG = vec3(.9647,.9725,.9804);
const vec3 L = normalize(vec3(-.5,.8,.7));
// what each liquid absorbs: the less of a channel it takes, the more of that colour you see
const vec3 BLUE=vec3(1.75,.62,.05), VIOLET=vec3(.62,.60,.02), MINT=vec3(.85,.03,.42), LIME=vec3(3.3,1.15,2.05), CLEAR=vec3(.17,.14,.105);
float wob(vec3 p, float s){ return sin(p.x*1.9+p.y*.9+uT*.8+s)*.55+sin(p.y*2.3-p.z*1.4-uT*.62+s*2.)*.45+sin(p.x*3.4-p.y*2.1+uT*1.1)*.18; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*h*k/6.; }
vec2 sq(vec2 r, vec2 m){ return r-vec2(m.x*r.x+m.y*r.y,m.y*r.x-m.x*r.y); }
// f shrinks the shape, w turns the surface wobble on
float shape(vec3 p, float f, float w){
  float d=9e3;
  for(int i=0;i<3;i++){ vec4 s=uS[i]; vec3 r=p-vec3(s.xy,0.); r.xy=sq(r.xy,uM[i]);
    d=smin(d,length(r)-s.z*f+(w>0.?wob(p-vec3(s.xy,0.)*uTint,float(i)*uTint*2.)*s.w:0.),uK); }
  if(uS[3].z>.01) d=smin(d,length(p-vec3(uS[3].xy,0.))-uS[3].z*f,1.15);
  return d;
}
float map(vec3 p){ return shape(p,1.,1.); }
vec3 nrm(vec3 p){ vec2 e=vec2(.004,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
vec3 weights(vec3 p){ vec3 w; for(int i=0;i<3;i++) w[i]=length(p-vec3(uS[i].xy,0.))/uS[i].z;
  w=exp(-(w-min(w.x,min(w.y,w.z)))*4.5); return w/(w.x+w.y+w.z); }
vec3 own(vec3 p, vec3 w){ float z=uS[0].z, g=smoothstep(-.55,.55,(p.x-uS[0].x)/z+.25*(p.y-uS[0].y)/z); return mix(VIOLET,MINT,g)*w.x+LIME*w.y+CLEAR*w.z; }
vec3 pigment(vec3 p){ // before it divides, all three liquids are already suspended in the one
  vec3 q=p*1.25; q+=.65*sin(q.yzx*1.5+vec3(uT*.23,-uT*.19,uT*.15)); q+=.35*sin(q.zxy*2.4-vec3(uT*.17,uT*.21,0.));
  float v=smoothstep(.15,1.2,sin(q.x*1.3+q.y)+.35), m=smoothstep(.45,1.3,sin(q.y*1.5-q.z*1.1+2.)+.25);
  vec3 one=mix(BLUE,vec3(1.0,1.15,.02),v*.8); one=mix(one,vec3(1.9,.12,.26),m*.5);
  return mix(one,own(p,weights(p)),uTint);
}
vec3 env(vec3 r){ // an overcast skylight: one broad soft source, no window frame
  float up=smoothstep(-.9,1.,r.y*.8+r.z*.25);
  float sky=smoothstep(.55,.98,dot(r,normalize(vec3(-.45,.85,.35))));
  return mix(vec3(.70,.75,.82),vec3(1.),up)+sky*sky*1.1;
}
void main(){
  vec2 q=(gl_FragCoord.xy-uRes*.5)*uPx;
  vec3 col=BG;
  float near=shape(vec3(q,0.),1.,0.);
  // light that has passed through the liquid and landed on the page
  vec2 sh=q-vec2(.17,-.30); vec3 ab=pigment(vec3(sh,0.));
  float sd=shape(vec3(sh,0.),.92,0.);
  float shade=smoothstep(.5,-.5,sd), core=smoothstep(.05,-.8,sd);
  col*=mix(vec3(1.),exp(-ab*.30)*.93,shade*.8*uShade);
  col=mix(col,min(exp(-ab*.22)*1.12,vec3(1.05)),core*.7*uShade);
  if(near<.8){
    vec3 ro=vec3(q,3.2), rd=vec3(0.,0.,-1.); float t=1.2, m=9., tm=t; bool hit=false;
    for(int i=0;i<64;i++){ float d=map(ro+rd*t); if(d<m){m=d;tm=t;} if(d<.001){hit=true;break;} t+=d*.8; if(t>5.2)break; }
    float cov=hit?1.:1.-smoothstep(0.,uPx*1.8,m);
    if(cov>0.){
      vec3 p=ro+rd*(hit?t:tm), n=nrm(p), r1=refract(rd,n,.75);
      float th=.03; for(int i=0;i<30;i++){ float d=-map(p+r1*th); if(d<.003&&i>1)break; th+=max(d,.012); }
      vec3 e=p+r1*th, n2=nrm(e), r2=refract(r1,-n2,1.333); if(dot(r2,r2)<.01) r2=reflect(r1,-n2);
      // walk the ray through the liquid, adding up pigment, so the colour has depth
      vec3 od=vec3(0.); for(int i=0;i<7;i++) od+=pigment(p+r1*th*(float(i)+.5)/7.); od*=th/7.*(.56+.52*uDeep);
      float clear=uClear*smoothstep(.42,.97,length(n.xy*vec2(.66,1.))); od*=1.-.68*clear; // clearer toward the edge, dense behind the words
      vec3 A=pigment(e);
      vec3 body=BG*exp(-od)*mix(1.,.74+.16*uDeep,smoothstep(.25,.95,length(r2.xy)));
      float g=pow(max(dot(normalize(e-p+vec3(0.,0.,1e-3)),normalize(vec3(.45,-.75,-.5))),0.),4.);
      float far=max(dot(n2,-L),0.); body+=exp(-A*.42)*far*far*(.30-.22*weights(p).z*uTint)*smoothstep(0.,1.2,th)*(1.-.75*uDeep*(1.-clear))+exp(-A*.3)*g*.06;
      // each logo floats in its own drop and is seen through the surface
      vec3 w=weights(p); int k=w.x>w.y&&w.x>w.z?0:(w.y>w.z?1:2); vec4 s=k==0?uS[0]:(k==1?uS[1]:uS[2]); float la=k==0?uLogo.x:(k==1?uLogo.y:uLogo.z);
      if(la>0.){ vec3 h=p+r1*((p.z-.12)/max(-r1.z,.2)); vec2 m=k==0?uM[0]:(k==1?uM[1]:uM[2]); vec2 u=sq(h.xy-s.xy,m)/s.z/1.34+.5; if(k==0) body=mix(body,vec3(.985,.99,1.),smoothstep(1.,.2,length((h.xy-s.xy)/s.z))*.74*la);
        if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec4 lg=texture2D(uAtlas,vec2((u.x*.96+.02+float(k))*.25,1.-u.y)); 
          body=mix(body,lg.rgb,lg.a*la); } }
      float F=.022+.978*pow(1.-max(n.z,0.),5.); vec3 rd2=reflect(rd,n), rf=env(rd2);
      float gl=1.-.85*uDeep*(1.-.8*uClear); vec3 c=mix(body,min(rf,1.25),min(F,.8)*gl)+max(rf-1.,0.)*.11*gl;
      c+=pow(max(dot(rd2,L),0.),120.)*.36*max(1.-uDeep,.5*uClear);
      c*=1.-uVeil*smoothstep(uTop*6.,uTop*.3,uRes.y-gl_FragCoord.y); // a little deeper behind the header
      col=mix(col,c,cov);
    }
  }
  col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;

  // One liquid, one canvas. Every scene that shows liquid has a canvas of its own in place, all running this shader.
  function Liquid(cv, logos) {
    var gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var pr = gl.createProgram(), U = {}, set = { 1: 'uniform1f', 3: 'uniform3fv', 4: 'uniform4fv' }, lists = { uS: 'uniform4fv', uM: 'uniform2fv' };
    try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); }
    catch (e) { console.error(e); return null; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['uRes', 'uPx', 'uT', 'uK', 'uTint', 'uDeep', 'uShade', 'uVeil', 'uTop', 'uClear', 'uS', 'uM', 'uLogo', 'uAtlas'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.uniform1i(U.uAtlas, 1);
    // logos, side by side; the Respec file has a white tile behind the mark, which is dropped here
    if (logos) (function () {
      var c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), im = [].slice.call(document.querySelectorAll('.slot img')), k = [1.02, .66, .62]; c.width = 2048; c.height = 512;
      Promise.all(im.map(function (i) { return i.decode().catch(function () {}); })).then(function () {
        im.forEach(function (i, n) { var f = 512 * k[n] / Math.max(i.naturalWidth, i.naturalHeight), w = i.naturalWidth * f, h = i.naturalHeight * f; g.save(); g.beginPath(); g.rect(n * 512 + 4, 4, 504, 504); g.clip(); g.drawImage(i, n * 512 + 256 - w / 2, 256 - h / 2, w, h); g.restore(); });
        var d = g.getImageData(0, 0, 512, 512), a = d.data; for (var i = 0; i < a.length; i += 4) a[i + 3] = Math.min(a[i + 3], Math.max(0, (245 - Math.min(a[i], a[i + 1], a[i + 2])) * 3)); g.putImageData(d, 0, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.activeTexture(gl.TEXTURE0); wake();
      });
    })();
    return {
      size: function (w, h) { cv.width = Math.round(w * quality); cv.height = Math.round(h * quality); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.uRes, cv.width, cv.height); },
      draw: function (u) { for (var n in u) gl[lists[n] || set[u[n].length || 1]](U[n], u[n]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    };
  }

  var quality = Math.min(Math.max(devicePixelRatio || 1, 1.5), 1.75);
  var cv = $('#gl'), main = Liquid(cv, true);
  if (!main) return;
  window.__liquid = Liquid; // the last two scenes (flow.js) pour from the same bottle
  document.documentElement.classList.add('live');
  var head = $('.pl-header'), over2 = head.cloneNode(true); over2.classList.add('over'); over2.inert = true; over2.setAttribute('aria-hidden', 'true'); head.after(over2);
  var track = $('#track'), stage = $('#stage'), hero = $('#hero'), foot = $('#foot'), mark = $('#mark'), vision = $('#vision'), mission = $('#mission'), prods = $('.products'), wc = $('#word'), wg = wc.getContext('2d');
  var wheel = $('.wheel'), core = $('#core'), coreText = $('.pl-wheel > p'), steps = [].slice.call(document.querySelectorAll('.pl-wheel li'));
  var slots = [].slice.call(document.querySelectorAll('.slot')), labels = [].slice.call(document.querySelectorAll('.label'));
  var W, H, unit, word, seedR, ends, hub, ring, small, SC, dpr;
  var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, seg = function (p, a, b) { return cl((p - a) / (b - a)); }, ss = function (t) { return t * t * (3 - 2 * t); }, mix = function (a, b, t) { return a + (b - a) * t; }, lmix = function (a, b, t) { return Math.exp(mix(Math.log(a), Math.log(b), t)); };

  // The timeline, in screens of scrolling. Small screens scroll 20% less.
  var IN = .9, VISION = [.84, 1.00, 1.50, 1.62], MISSION = [1.66, 1.82, 2.26, 2.40], OUT = [2.40, 3.00], SPLIT = 2.90, PRODUCTS = 4.45, GATHER = [4.75, 5.40], TURN = [5.45, 7.55], END = 7.70;
  var OPEN = 1.25;
  // Anchors the menu points at, placed where each scene has settled. The ids move here from the sections.
  var anchors = [['company', OPEN], ['portfolio', PRODUCTS]].map(function (a) { var n = document.createElement('span'), old = document.getElementById(a[0]); if (old) old.removeAttribute('id'); n.id = a[0]; n.className = 'anchor'; track.append(n); return [n, a[1]]; });

  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; small = W <= 860; dpr = Math.min(devicePixelRatio || 1, 2);
    SC = small ? .8 : 1;
    track.style.height = (END * SC + 1) * 100 + 'svh'; anchors.forEach(function (a) { a[0].style.top = a[1] * SC * H + 'px'; });
    var o = stage.getBoundingClientRect(), box = function (e) { var r = e.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2 - W / 2, y: -(r.top - o.top + r.height / 2 - H / 2), r: r.width / 2 }; };
    seedR = small ? Math.min(W * .37, H * .2) : Math.min(W * .165, H * .29); ends = slots.map(box); hub = box(core);
    // The wheel: the rim, where the front is (right, or below on tall screens), and each step's size as type.
    var tall = small && H > W, b = parseFloat(getComputedStyle(steps[0].firstElementChild).fontSize), R = hub.r / .66;
    ring = { r: R, front: tall ? Math.PI / 2 : 0, out: tall ? 0 : 1, gap: tall ? 12 : Math.max(18, R * .1), min: Math.max(14, Math.min(30, b * .27)) / b, size: steps.map(function (l) { var n = l.firstElementChild; return [n.offsetWidth, n.offsetHeight]; }) };
    drawRim(tall ? .34 : .07);
    wc.width = Math.round(W * dpr); wc.height = Math.round(H * dpr);
    // The wordmark: Pretendard, with a gap where the first o goes. The drop is the o.
    var st = getComputedStyle(mark), r = mark.getBoundingClientRect(), fs = parseFloat(st.fontSize), ls, font, stack = small && H > W, first = stack ? 'ten' : 'tential';
    function face(v) { fs = v; ls = -.045 * fs; font = st.fontWeight + ' ' + fs + 'px ' + st.fontFamily; wg.font = font; if ('letterSpacing' in wg) wg.letterSpacing = ls + 'px'; }
    wg.setTransform(1, 0, 0, 1, 0, 0); face(fs);
    // The drawn ring is wider than the font's o, so measure the whole line and size it to the column.
    var pb = wg.measureText('P').actualBoundingBoxLeft, line = wg.measureText('P').width + fs * .04 + wg.measureText('x').actualBoundingBoxAscent + fs * .024 + wg.measureText(first).actualBoundingBoxRight + pb;
    face(Math.min(fs * r.width / line, H * (stack ? .25 : small ? .34 : .42)));
    var m = wg.measureText('x'), xh = m.actualBoundingBoxAscent, R = xh / 2 + fs * .012, left = r.left - o.left + wg.measureText('P').actualBoundingBoxLeft, lh = fs * (stack ? .98 : 1.1);
    var P = wg.measureText('P').width + fs * .012, top = r.top - o.top + r.height / 2;
    var base = top + (stack ? -lh * .5 : 0) + wg.measureText('P').actualBoundingBoxAscent / 2 , ox = left + P + R;
    word = { font: font, ls: ls, r: R, ox: ox, oy: base - xh / 2, runs: [['P', left, base, -1, 0], [first, ox + R + fs * .028, base, 1, 0]].concat(stack ? [['tial', r.left - o.left + wg.measureText('tial').actualBoundingBoxLeft, base + lh, 0, 1]] : []) };
    size(); wake();
  }
  function size() { main.size(W, H); }
  function drawWord(s, tx, ty, a, push) {
    wg.setTransform(1, 0, 0, 1, 0, 0); wg.clearRect(0, 0, wc.width, wc.height); if (a <= 0) return;
    wg.setTransform(dpr * s, 0, 0, dpr * s, dpr * (tx - word.ox * s), dpr * (ty - word.oy * s));
    wg.fillStyle = '#14171c'; wg.font = word.font; if ('letterSpacing' in wg) wg.letterSpacing = word.ls + 'px';
    word.runs.forEach(function (t) { wg.fillText(t[0], t[1] + t[3] * push, t[2] + t[4] * push); });
  }

  var p = 0, vel = 0, last = 0, raf = 0, seen = true, slow = 0, T = 0, mouse = { x: 0, y: 0, on: 0 }, cur = { x: 0, y: 0, r: 0 }, hov = [0, 0, 0], hovT = [0, 0, 0], swell = 0, drag = null, glide = 0, at = 0, atV = 0, step = null, beat = 0, beatV = 0;
  function target() { return Math.max(0, Math.min(END, -track.getBoundingClientRect().top / H / SC)); }
  function over(e) { var o = stage.getBoundingClientRect(); return p < .45 && Math.hypot(e.clientX - o.left - word.ox, e.clientY - o.top - word.oy) < word.r * 1.25 * Math.max(1, zoom(p)); }
  addEventListener('pointermove', function (e) {
    var o = stage.getBoundingClientRect(); mouse.x = e.clientX - o.left - W / 2; mouse.y = -(e.clientY - o.top - H / 2); mouse.on = 1;
    if (drag) { scrollTo(0, drag.top + Math.hypot(e.clientX - drag.x, e.clientY - drag.y) * IN * SC * H / (Math.min(W, H) * .55)); }
    else stage.classList.toggle('grab', e.pointerType === 'mouse' && over(e));
    wake();
  }, { passive: true });
  stage.addEventListener('pointerdown', function (e) { glide = 0; if (e.pointerType !== 'mouse' || e.button || !over(e)) return; e.preventDefault(); drag = { x: e.clientX, y: e.clientY, top: scrollY }; stage.classList.add('grabbing'); });
  addEventListener('pointerup', function (e) {
    if (e.pointerType !== 'mouse') mouse.on = 0;
    if (!drag) return; var moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y); drag = null; stage.classList.remove('grabbing', 'grab');
    go(moved < 6 || target() > .24 ? OPEN : 0, 1100); // a click opens it too
  });
  stage.addEventListener('click', function (e) { if (e.pointerType !== 'mouse' && e.detail && !e.target.closest('a, button') && over(e)) go(OPEN, 1100); }); // a tap opens it; a swipe just scrolls
  ['wheel', 'touchstart', 'keydown'].forEach(function (n) { addEventListener(n, function () { glide = 0; }, { passive: true }); });
  document.addEventListener('pointerleave', function () { mouse.on = 0; });
  function go(v, ms) { var id = glide = {}, a = scrollY, b = track.offsetTop + v * SC * H, t0 = performance.now(); (function f(n) { if (glide !== id) return; var t = cl((n - t0) / ms); scrollTo(0, mix(a, b, 1 - Math.pow(1 - t, 3))); if (t < 1) requestAnimationFrame(f); })(t0); }
  slots.forEach(function (s, i) { var a = s.parentElement; a.addEventListener('pointerenter', function () { hovT[i] = 1; jelly[i].va += 1.6; jelly[i].vb += .8; wake(); }); a.addEventListener('pointerdown', function () { jelly[i].va += 4; }); a.addEventListener('pointerleave', function () { hovT[i] = 0; }); a.addEventListener('focus', function () { hovT[i] = 1; wake(); }); a.addEventListener('blur', function () { hovT[i] = 0; }); });
  foot.addEventListener('focusin', function () { if (target() > .1 && !drag) go(0, 900); });
  prods.addEventListener('focusin', function (e) { if (Math.abs(target() - PRODUCTS) > .2 && e.target.matches(':focus-visible')) go(PRODUCTS, 1600); });
  $('#go').addEventListener('click', function (e) { e.preventDefault(); go(PRODUCTS, 3200); });

  function frame(now) {
    raf = 0; var dt = Math.min(.05, (now - last) / 1000 || .016); last = now; T += dt;
    if (dt > .03) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 20 && quality > .7) { quality *= .8; slow = 0; size(); }
    var t = target(), p0 = p; p += (t - p) * (1 - Math.exp(-dt * 7)); if (Math.abs(t - p) < .001) p = t;
    vel += ((p - p0) / dt - vel) * .12;
    render(p, dt); if (seen && !document.hidden) wake();
  }
  // how many times larger the o is than at rest; ends once the drop inside it covers the screen
  function zoom(p) { var k = seg(p, 0, IN), full = Math.hypot(W, H) / 2 * 1.6 / word.r; return Math.pow(full, k * .62 + ss(k) * .38); }
  // Outline of the liquid on screen: the shader's distance field, sampled on a ring of rays from its centre.
  function smin(a, b, k) { var h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k / 6; }
  function field(x, y, S, K, tint) {
    for (var d = 9, i = 0; i < 3; i++) {
      var sx = S[i * 4], sy = S[i * 4 + 1], a = x - sx * tint, b = y - sy * tint, s = i * tint * 2;
      d = smin(d, Math.hypot(x - sx, y - sy) - S[i * 4 + 2] + (Math.sin(a * 1.9 + b * .9 + T * .8 + s) * .55 + Math.sin(b * 2.3 - T * .62 + s * 2) * .45 + Math.sin(a * 3.4 - b * 2.1 + T * 1.1) * .18) * S[i * 4 + 3], K);
    }
    return d;
  }
  function outline(cx, cy, S, K, tint) {
    for (var d = '', n = 0; n < 72; n++) {
      var a = n * Math.PI / 36, c = Math.cos(a), q = Math.sin(a), lo = 0, hi = 2;
      for (var j = 0; j < 11; j++) { var mid = (lo + hi) / 2; if (field(cx / unit + c * mid, cy / unit + q * mid, S, K, tint) < 0) lo = mid; else hi = mid; }
      d += (n ? 'L' : 'M') + (W / 2 + cx + c * lo * unit).toFixed(1) + ' ' + (H / 2 - cy - q * lo * unit).toFixed(1);
    }
    return d + 'Z';
  }
  // White header inside the dark shape, ink header outside it, so a letter on the edge reads on both sides.
  var covered = null;
  function cover(d) {
    if (d === covered) return; covered = d;
    over2.style.clipPath = d ? 'path("' + d + '")' : 'inset(100%)';
    head.style.clipPath = d ? 'path(evenodd,"M-99 -99H' + (W + 99) + 'V' + (H + 99) + 'H-99Z' + d + '")' : '';
  }

  // The flywheel. Five steps hang on the rim of a wheel round the drop. The wheel turns and the step that reaches the front is
  // the big one. The rim fills in blue behind it, so step five leads back to step one and closes the circle.
  var rim = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), arcs = [];
  rim.setAttribute('class', 'rim'); rim.setAttribute('aria-hidden', 'true'); core.appendChild(rim);
  function drawRim(gap) { // five arcs, broken where the steps sit
    var R = ring.r, o = R + 6, seg5 = 2 * Math.PI / 5, html = '';
    function pt(a) { return (Math.cos(a) * R).toFixed(2) + ' ' + (Math.sin(a) * R).toFixed(2); }
    rim.setAttribute('viewBox', [-o, -o, 2 * o, 2 * o].join(' ')); rim.style.width = rim.style.height = 2 * o + 'px';
    for (var i = 0; i < 5; i++) { var d = 'M' + pt(i * seg5 + gap) + 'A' + R + ' ' + R + ' 0 0 1 ' + pt((i + 1) * seg5 - gap); html += '<path d="' + d + '"/><path class="on" pathLength="1" d="' + d + '"/>'; }
    if (ring.out) for (i = 0; i < 5; i++) html += '<circle r="4" cx="' + (Math.cos(i * seg5) * R).toFixed(2) + '" cy="' + (Math.sin(i * seg5) * R).toFixed(2) + '"/>';
    rim.innerHTML = html; arcs = [].slice.call(rim.querySelectorAll('.on'));
  }
  function dwell(v) { var f = Math.floor(v); return f + ss(seg(v - f, .55, 1)); } // rest on a step, then turn
  function turn(p, dt) {
    var want = dwell(seg(p, TURN[0], TURN[1]) * 5), now = Math.round(want);
    for (var h = dt / 2, n = 0; n < 2; n++) { atV += (170 * (want - at) - 19 * atV) * h; at += atV * h; } // a light spring, so each turn settles softly
    if (Math.abs(want - at) > 2.6) { at = want; atV = 0; }
    if (now !== step) { if (step !== null) beatV += now > step ? 2.2 : -1.6; step = now; steps.forEach(function (l, i) { l.classList.toggle('now', i === now % 5); }); }
    beatV += (-150 * beat - 6 * beatV) * dt; beat += beatV * dt;
    rim.style.transform = 'rotate(' + (ring.front - at * 2 * Math.PI / 5).toFixed(4) + 'rad)';
    arcs.forEach(function (a, i) { var f = cl(at - i); a.style.strokeDasharray = f.toFixed(4) + ' 2'; a.style.opacity = f > .002 ? 1 : 0; });
    steps.forEach(function (l, i) {
      var d = ((i - at + 2.5) % 5 + 5) % 5 - 2.5, f = 1 - ss(cl(Math.abs(d) * 1.35)), a = ring.front + d * 2 * Math.PI / 5, c = Math.cos(a), q = Math.sin(a);
      var o = mix(ring.out, 1, f), s = mix(ring.min, 1, f), r = ring.r + ring.gap * o, w = ring.size[i][0] * s, t = ring.size[i][1] * s;
      l.style.transform = 'translate(' + (c * r - w * mix(.5, (1 - c) / 2, o)).toFixed(1) + 'px,' + (q * r - t * mix(.5, (1 - q) / 2, o)).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
      l.lastElementChild.style.opacity = ss(seg(f, .7, 1));
    });
  }
  function grow() { return cl(at / 5); } // the drop gains with every step

  function render(p, dt) {
    var k = seg(p, 0, IN), s = zoom(p), m = ss(cl(k * 1.2)), tx = mix(word.ox, W / 2, m), ty = mix(word.oy, H / 2, m);
    var shrink = ss(seg(p, OUT[0], OUT[1])), S = [], M = [], lg = [], order = [0, .2, .08];
    var gone = ss(seg(p, GATHER[0] - .05, GATHER[0] + .12)), g = ss(seg(p, GATHER[0], GATHER[1])), part = 1 - g; // the three come back together as the hub
    var tint = ss(seg(p, SPLIT - .13, SPLIT + 1)) * part, deep = Math.max(ss(seg(k, .30, .62)) * (1 - ss(seg(shrink, .1, .8))), 1.15 * ss(seg(g, .4, 1)));
    turn(p, dt);
    swell += ((stage.classList.contains('grab') || drag ? 1 : 0) - swell) * .1;
    var big = word.r * s * (1 + .06 * swell * (1 - k)), grown = hub.r * .94 * mix(.68, 1, grow()); // it grows with every step
    // The stage lets go and scrolls off. The drop stays at reading height (60% down), shrinking to the bead that runs down the history (flow.js).
    var past = Math.max(0, stage.offsetHeight - stage.getBoundingClientRect().bottom), leave = seg(past / H, 0, .36);
    unit = lmix(lmix(lmix(big, seedR, shrink), grown, g), W <= 560 ? 10 : 13, ss(leave));
    var cx = mix(tx - W / 2, hub.x, g), cy = mix(mix(H / 2 - ty, hub.y, g), H * -.1, ss(cl(leave * 1.6))) - past, calm = (1 - .55 * (1 - ss(k))) * mix(1, .6, g), i;
    for (i = 0; i < 3; i++) {
      var e = ss(seg(p, SPLIT + order[i], SPLIT + 1.1 + order[i])) * part, a = i * 2.094 + T * .22 + 1.2, off = .16 * (1 - e) * calm;
      var pull = ss(seg(p, SPLIT - .23, SPLIT + .28)) * (1 - e) * .22 * part, ex = ends[i].x / unit, ey = ends[i].y / unit, dl = Math.hypot(ex, ey) || 1;
      var x = mix(cx / unit + Math.cos(a) * off + ex / dl * pull, ex, e), y = mix(cy / unit + Math.sin(a) * off + ey / dl * pull, ey, e);
      hov[i] += (hovT[i] * (1 - gone) - hov[i]) * .08;
      var rr = mix(.86, ends[i].r / unit, e), J = wobble(i, x * unit, y * unit, rr * unit, e, dt);
      M.push(J.a + beat * g, J.b);
      S.push(J.x / unit, J.y / unit, rr * (1 + hov[i] * .035), .075 * (1 - e) * calm * (1 - deep * .6) + mix(.006, .022, e) + Math.min(Math.abs(vel) * .02, .05) * calm * (1 - g) + hov[i] * .035);
      lg.push(ss(seg(p, SPLIT + 1.02 + order[i], SPLIT + 1.36 + order[i])) * (1 - gone));
      var b = ss(seg(p, SPLIT + 1.1 + order[i], SPLIT + 1.5)) * (1 - gone); labels[i].style.opacity = b; labels[i].style.transform = 'translateY(' + ((1 - b) * 16 * (gone ? -1 : 1)).toFixed(1) + 'px)';
    }
    cover(p < SPLIT && ty - unit * 1.4 < 72 ? outline(cx, cy, S, .62, tint) : '');
    var away = Math.hypot(mouse.x - cx, mouse.y - cy) / unit, want = mouse.on * Math.max(1 - seg(k, 0, .4), shrink * (1 - ss(seg(p, SPLIT - .1, SPLIT + .37)))) * (1 - seg(away, 1.3, 2.2)), reach = Math.min(1, .86 / (away || 1));
    cur.x += ((mouse.x - cx) / unit * reach - cur.x) * .09; cur.y += ((mouse.y - cy) / unit * reach - cur.y) * .09; cur.r += (want * .36 - cur.r) * .07;
    S.push(cx / unit + cur.x, cy / unit + cur.y, cur.r, 0);
    main.draw({
      uPx: 1 / (quality * unit), uS: S, uM: M, uLogo: lg, uT: T, uTint: tint, uDeep: deep, uClear: ss(seg(g, .5, 1)), uTop: 72 * quality, uK: mix(.62, .10, ss(seg(p, SPLIT + .83, SPLIT + 1.75)) * (1 - ss(seg(g, .25, .9)))),
      uShade: Math.max(.55 * (1 - ss(seg(k, .3, .7))), shrink), uVeil: .25 * ss(seg(k, .38, .56)) * (1 - ss(seg(p, OUT[0] + .40, OUT[1])))
    });
    if (k < 1 || drawn) { drawWord(s, tx, ty, k < 1 ? 1 : 0, word.r * 1.6 * ss(seg(k, .05, .6))); drawn = k < 1; }
    var f = 1 - ss(seg(k, .02, .28)); foot.style.opacity = f; hero.style.pointerEvents = f > .5 ? '' : 'none';
    say(vision, VISION, p); say(mission, MISSION, p);
    prods.classList.toggle('on', p > SPLIT + 1.3 && gone < .5);
    wheel.style.opacity = ss(seg(p, GATHER[0] + .46, GATHER[1] + .02)) * (1 - ss(seg(leave, .1, .75))); coreText.style.opacity = ss(seg(p, GATHER[1] - .14, GATHER[1])) * (1 - seg(leave, 0, .22)); coreText.style.transform = 'scale(' + mix(1, 1.32, grow()).toFixed(4) + ')';
  }
  function say(el, t, p) { el.style.opacity = ss(seg(p, t[0], t[1])) * (1 - ss(seg(p, t[2], t[3]))); el.firstElementChild.style.transform = 'scale(' + mix(.95, 1, ss(seg(p, t[0], t[1] + .1))).toFixed(4) + ')'; }

  var drawn = true;
  // Each finished drop is a little jelly: it lags behind its place, overshoots, and its shape rings like a spring.
  var jelly = [0, 1, 2].map(function () { return { tx: null, ty: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, b: 0, va: 0, vb: 0, e: 0 }; });
  function wobble(i, tx, ty, r, e, dt) { // px in, px out
    var j = jelly[i], w = ss(seg(e, .15, .6)), dx = j.tx === null ? 0 : tx - j.tx, dy = j.tx === null ? 0 : ty - j.ty;
    if (Math.hypot(dx, dy) > r * .6) dx = dy = 0;
    j.tx = tx; j.ty = ty; j.x -= dx * w * .55; j.y -= dy * w * .55;
    // the neck snaps: the drop springs back from the stretch
    if ((j.e < .80) !== (e < .80)) { var q = Math.abs(ends[1].x - ends[0].x) > Math.abs(ends[1].y - ends[0].y) ? 1 : -1; j.va += q * (e > j.e ? -3.4 : 2.4); }
    j.e = e;
    var mx = mouse.x - tx - j.x, my = mouse.y - ty - j.y, d = Math.hypot(mx, my) || 1, near = mouse.on * w * (1 - ss(seg(d / r, .5, 1.6))), pull = near * Math.min(d / r, 1);
    j.vx += (-120 * (j.x - mx / d * r * .10 * pull) - 8 * j.vx) * dt; j.vy += (-120 * (j.y - my / d * r * .10 * pull) - 8 * j.vy) * dt; j.x += j.vx * dt; j.y += j.vy * dt;
    var v = Math.hypot(j.vx, j.vy) || 1, g = Math.min(v / r * .10, .22), c = .13 * pull, T1 = T * 1.5 + i * 2.1;
    var ga = g * (j.vx * j.vx - j.vy * j.vy) / v / v + c * (mx * mx - my * my) / d / d + .030 * Math.sin(T1), gb = g * 2 * j.vx * j.vy / v / v + c * 2 * mx * my / d / d + .022 * Math.sin(T1 * .83 + 1);
    j.va += (-170 * (j.a - ga) - 5.5 * j.va) * dt; j.vb += (-170 * (j.b - gb) - 5.5 * j.vb) * dt; j.a += j.va * dt; j.b += j.vb * dt;
    var lim = function (n, m) { return Math.max(-m, Math.min(m, n)); };
    return { x: tx + lim(j.x, r * .5) + w * 2 * Math.sin(T1 * .7), y: ty + lim(j.y, r * .5) + w * 4 * Math.sin(T1 * .55 + 2), a: lim(j.a, .3) * w, b: lim(j.b, .3) * w };
  }
  function wake() { if (!raf && word) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }).observe(track);
  document.addEventListener('visibilitychange', wake); addEventListener('resize', layout);
  function start() { layout(); var a = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (a) a.scrollIntoView(); }
  document.fonts.load('600 100px "Pretendard PL"').then(start, start);
})();
