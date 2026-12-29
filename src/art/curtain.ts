// Velvet curtains with zari borders, drawn by a fragment shader.
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FRAG = `precision highp float;
uniform vec2 res;uniform float open,time,rest;
#define TAU 6.2831853
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float petal(vec2 q,float n,float r){float a=atan(q.y,q.x);return length(q)-r*(.62+.38*abs(cos(a*n*.5)));}
void main(){
 vec2 uv=gl_FragCoord.xy/res;float y=1.-uv.y;float asp=res.x/res.y;
 float side=uv.x<.5?0.:1.;float X=min(uv.x,1.-uv.x)*asp;float hf=.5*asp;
 float narrow=smoothstep(1.2,.6,asp);
 // Closed width, and the gathered shape with a tie-back at 58% height
 float w0=hf+.004;
 float prof=y<.58?mix(1.55,.5,smoothstep(0.,.58,y)):mix(.5,.95,smoothstep(.58,1.,y));
 float w1=rest*asp*prof;
 float o=clamp(open*1.35-.35*(1.-y),0.,1.);o=o*o*(3.-2.*o);
 float W=mix(w0,w1,o);
 float moving=open*(1.-open)*4.;
 W+=(.012*sin(y*7.+time*3.)+.008*sin(y*15.-time*4.))*moving;
 float u=X/W;
 vec4 outc=vec4(0.);
 // Shadow the curtain throws on the scene
 float sh=smoothstep(mix(.12,.035,narrow),0.,X-W)*.6*step(W,X);
 outc=vec4(0.,0.,0.,sh);
 if(u<=1.){
  float N=mix(9.,5.,narrow);
  float wob=ns(vec2(u*5.+side*9.,y*1.4))*2.2+.25*sin(time*.8+u*6.+y*2.);
  float ph=u*N*TAU+wob;
  float h=.5+.34*sin(ph)+.16*sin(ph*2.3+1.3+y);
  float dh=(.34*cos(ph)+.37*cos(ph*2.3+1.3+y))*N*TAU/W;
  float depth=mix(.0105,.0085,o);
  // Folds fan out from the tie
  float pinch=exp(-pow((y-.58)*9.,2.))*o;
  vec3 n=normalize(vec3(-dh*depth*(side<.5?1.:-1.),.12*pinch*sin(y*90.),1.));
  vec3 L=normalize(vec3(-.35,.35,.8));
  float df=max(dot(n,L),0.);
  float graze=pow(1.-n.z,1.6);
  float ao=mix(.22,1.,smoothstep(.08,.85,h));
  float nap=.92+.16*ns(vec2(u*W*340.,y*150.));
  vec3 col=vec3(.43,.022,.06)*(.16+df*.95)*ao*nap+vec3(.85,.16,.16)*graze*.42*ao;
  // Woven gold sprigs, in cloth coordinates so they ride the folds
  vec2 m=vec2(u*w0,y);float cell=mix(.105,.12,narrow);
  vec2 id=floor(m/cell);vec2 q=(m/cell-id-.5);if(mod(id.y,2.)>.5){q.x=fract(m.x/cell+.5)-.5;}
  float sprig=min(petal(q,5.,.17),max(abs(q.x)-.012,abs(q.y+.0-.2)-.12));
  float px=1.5/(res.y*cell);
  float gold=smoothstep(px,-px,sprig)*step(.1,y)*step(y,.86);
  // Zari border: leading edge and hem
  float e=(1.-u)*w0;float bw=mix(.075,.055,narrow);
  float hem=1.-y;
  float d=min(e,max(hem-.02,0.)*.8);
  float along=e<(hem-.02)*.8?y:u*w0;
  float band=smoothstep(bw,bw-.002,d);
  vec2 b=vec2(fract(along/bw)-.5,d/bw-.5);
  float mot=smoothstep(.03,-.03,petal(b,4.,.36))+smoothstep(.02,.0,abs(abs(b.y)-.42)-.022);
  col=mix(col,vec3(.2,.012,.05)*(.2+df)*ao,band);
  gold=mix(gold*smoothstep(bw+.03,bw+.034,d),clamp(mot,0.,1.),band);
  float thread=.72+.4*ns(vec2(u*W*900.,y*700.));
  float gl=pow(max(dot(n,normalize(vec3(-.2,.25,.95))),0.),14.);
  vec3 gc=vec3(.86,.56,.17)*(.2+.75*df)*thread+vec3(1.,.85,.5)*gl*.5*thread;
  col=mix(col,gc*ao,gold*.95);
  // Hem fringe
  float fr=step(hem,.02);col=mix(col,vec3(.72,.44,.12)*(.35+.65*step(.4,fract(u*w0*150.)))*(.3+df)*ao,fr);
  // Tie-back cord
  float cord=smoothstep(.013,.009,abs(y-.58-.03*sin(u*3.1)))*smoothstep(.75,1.,o);
  col=mix(col,vec3(.9,.6,.2)*(.35+.65*abs(sin((u*W+y)*230.)))*(.4+.6*sin(u*3.14159)),cord);
  col*=mix(1.,.62,smoothstep(.25,1.,y)*.5);
  col*=1.-.35*smoothstep(.03,0.,(1.-u)*W)*(1.-o);
  outc=vec4(col,1.);
 }
 // Scalloped valance with fringe
 float vn=max(3.,floor(asp*4.2+.5));float vx=fract(uv.x*vn)-.5;
 float drop=.1-.05*vx*vx*4.;float vh=mix(1.,.8,narrow);drop*=vh;
 float vd=drop-y;
 if(vd>0.){
  float fold=sin((y/drop)*16.+vx*vx*22.);
  float f2=.5+.5*fold;float vig=1.-pow(abs(vx)*2.,6.)*.7;
  vec3 c=vec3(.4,.02,.055)*(.28+.8*f2)*vig+vec3(.6,.12,.12)*pow(f2,6.)*.25;
  float trim=smoothstep(.02,.017,vd);
  c=mix(c,vec3(.88,.58,.2)*(.4+.6*step(.35,fract(vx*vn*3.+y*30.)))*vig,trim);
  outc=vec4(c,1.);
 }else{
  float vs=smoothstep(-.045,0.,vd)*.55;outc.rgb*=1.-vs;outc.a=max(outc.a,vs*.8);
 }
 gl_FragColor=vec4(outc.rgb*outc.a,outc.a);
}`

export interface Curtain { open(): Promise<void>; dispose(): void }

/** Starts the curtains closed. Returns null if WebGL is unavailable. */
export function hangCurtain(canvas: HTMLCanvasElement, startOpen: boolean): Curtain | null {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const prog = gl.createProgram()!
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null }
    gl.attachShader(prog, s)
  }
  gl.linkProgram(prog); gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  const loc = Object.fromEntries(['res', 'open', 'time', 'rest'].map((n) => [n, gl.getUniformLocation(prog, n)]))
  let amount = startOpen ? 1 : 0, raf = 0, dead = false
  const born = performance.now()

  const draw = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5)
    const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    gl.viewport(0, 0, w, h)
    gl.uniform2f(loc.res, w, h)
    gl.uniform1f(loc.open, amount)
    gl.uniform1f(loc.time, (performance.now() - born) / 1000)
    gl.uniform1f(loc.rest, innerWidth < 700 ? 0.085 : 0.15)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const onResize = () => { if (!dead) draw() }
  addEventListener('resize', onResize)
  draw()
  return {
    open: () => new Promise((done) => {
      const t0 = performance.now(), ms = 3000
      const step = () => {
        if (dead) return done()
        const t = Math.min(1, (performance.now() - t0) / ms)
        amount = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
        draw()
        if (t < 1) raf = requestAnimationFrame(step)
        else done()
      }
      step()
    }),
    dispose() { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', onResize) },
  }
}
