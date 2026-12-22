/* Fondo batimétrico: curvas de nivel generadas en vivo (no hay ninguna imagen).
   - Se mueven siempre, despacio, como una corriente.
   - Al bajar, el relieve cambia y las curvas se juntan un poco más.
   - Se apagan alrededor de cualquier texto.
   Ajustes: todo lo que se puede tocar está en AJ. */
(()=>{
const AJ={
 fina:.14,      // opacidad de las curvas normales (0 a 1)
 maestra:.23,   // opacidad de la curva gruesa, una de cada 5
 tam:560,       // tamaño del relieve en px: más alto = formas más grandes
 curvas:8.5,    // cuántas curvas hay: más alto = más juntas
 ritmo:.034,    // velocidad del movimiento continuo
 cambio:.00042, // cuánto cambia el relieve por cada px de scroll
 arrastre:.45,  // cuánto acompañan a la página al bajar (0 = quietas, 1 = pegadas)
 hueco:12,      // px totalmente limpios alrededor del texto
 difuso:92      // px en los que la curva vuelve a aparecer
};
const cv=document.createElement('canvas');cv.id='bati';cv.setAttribute('aria-hidden','true');
const st=document.createElement('style');
st.textContent='#bati{position:fixed;left:0;top:0;width:100%;height:100vh;height:100lvh;z-index:-1;pointer-events:none}@media print{#bati{display:none}}';
document.head.appendChild(st);document.body.prepend(cv);
const cx=cv.getContext('2d');if(!cx)return;
const quieto=matchMedia('(prefers-reduced-motion:reduce)');

/* ruido de Perlin 3D */
const p=new Uint8Array(512);{let s=39;const r=()=>(s=(s*16807)%2147483647)/2147483647,a=[...Array(256).keys()];
 for(let i=255;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)p[i]=a[i&255]}
const gr=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:h==12||h==14?x:z;return(h&1?-u:u)+(h&2?-v:v)};
const fd=t=>t*t*t*(t*(t*6-15)+10);
function ruido(x,y,z){
 const fx=Math.floor(x),fy=Math.floor(y),fz=Math.floor(z),X=fx&255,Y=fy&255,Z=fz&255;x-=fx;y-=fy;z-=fz;
 const u=fd(x),v=fd(y),w=fd(z),A=p[X]+Y,B=p[X+1]+Y,a=p[A]+Z,b=p[A+1]+Z,c=p[B]+Z,d=p[B+1]+Z;
 const m=(t,i,j)=>i+t*(j-i);
 return m(w,m(v,m(u,gr(p[a],x,y,z),gr(p[c],x-1,y,z)),m(u,gr(p[b],x,y-1,z),gr(p[d],x-1,y-1,z))),
  m(v,m(u,gr(p[a+1],x,y,z-1),gr(p[c+1],x-1,y,z-1)),m(u,gr(p[b+1],x,y-1,z-1),gr(p[d+1],x-1,y-1,z-1))))}

/* malla */
let W=0,H=0,D=1,C=12,nx=0,ny=0,gx=0,gy=0,G,U,F,M,color='#9AA4AA',lento=0;
function medir(){
 W=cv.clientWidth;H=cv.clientHeight;D=Math.min(devicePixelRatio||1,2);
 const cw=Math.round(W*D),ch=Math.round(H*D);if(cv.width!=cw||cv.height!=ch){cv.width=cw;cv.height=ch}
 C=Math.max(5.5,Math.sqrt(W*H/32000))*(1+lento*.35);nx=Math.ceil(W/C)+2;ny=Math.ceil(H/C)+2;
 gx=(nx>>1)+4;gy=(ny>>1)+4;G=new Float32Array(gx*gy);U=new Float32Array(nx*gy);
 F=new Float32Array(nx*ny);M=new Float32Array(nx*ny)}
const tinta=()=>{color=getComputedStyle(document.documentElement).getPropertyValue('--mu').trim()||color};

/* textos visibles: solo se miden los que están en pantalla */
const vis=new Set(),rg=document.createRange();
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?vis.add(e.target):vis.delete(e.target)),{rootMargin:'120px'});
const SEL='p,h1,h2,h3,h4,li,span,strong,b,a,button,figcaption,div,svg.olg';
const vistos=new WeakSet();
function buscar(){document.querySelectorAll('main,footer').forEach(r=>r.querySelectorAll(SEL).forEach(e=>{
 if(vistos.has(e)||e.closest('.tk,.hero,.bk,.mbk'))return;
 const txt=e.matches('svg')||(e.matches('p,h1,h2,h3,h4,a,button')?e.textContent.trim():[...e.childNodes].some(n=>n.nodeType==3&&n.data.trim()));
 if(!txt||e.parentElement.closest('p,h1,h2,h3,h4,button,a'))return;
 vistos.add(e);io.observe(e)}))}
function mascara(){
 M.fill(1);const g=AJ.hueco,f=W<700?AJ.difuso*.6:AJ.difuso,t=g+f;
 vis.forEach(e=>{
  if(!e.isConnected){vis.delete(e);return}
  let rs;if(e.matches('svg,button'))rs=[e.getBoundingClientRect()];else{rg.selectNodeContents(e);rs=rg.getClientRects()}
  for(const r of rs){
   if(r.width<2||r.bottom<-t||r.top>H+t||r.right<-t||r.left>W+t)continue;
   const i0=Math.max(0,Math.floor((r.left-t)/C)),i1=Math.min(nx-1,Math.ceil((r.right+t)/C)),
    j0=Math.max(0,Math.floor((r.top-t)/C)),j1=Math.min(ny-1,Math.ceil((r.bottom+t)/C));
   for(let j=j0;j<=j1;j++){const y=j*C,dy=y<r.top?r.top-y:y>r.bottom?y-r.bottom:0;
    for(let i=i0;i<=i1;i++){const x=i*C,dx=x<r.left?r.left-x:x>r.right?x-r.right:0;
     let k=(Math.sqrt(dx*dx+dy*dy)-g)/f;k=k<0?0:k>1?1:k*k*k*(k*(k*6-15)+10);const n=j*nx+i;if(k<M[n])M[n]=k}}}})}

const NB=14,cubo=[];for(let i=0;i<NB*2;i++)cubo.push([]);
function pintar(seg,sy){
 const fijo=quieto.matches,z=(fijo?0:seg*AJ.ritmo)+(fijo?0:sy*AJ.cambio),oy=sy*(fijo?1:AJ.arrastre),
  T=W<700?AJ.tam*.62:AJ.tam,ox=fijo?0:seg*5,
  alto=Math.max(1,document.documentElement.scrollHeight-innerHeight),K=AJ.curvas*(1+.4*Math.min(1,sy/alto));
 /* el relieve se calcula en una malla gruesa y se afina al doble con interpolación cúbica: curvas suaves con poco cálculo */
 for(let j=0;j<gy;j++){const y=((j-1)*2*C+oy)/T;
  for(let i=0;i<gx;i++){const x=((i-1)*2*C+ox)/T;
   G[j*gx+i]=(ruido(x,y*.86,z)+.36*ruido(x*2.1+7.3,y*1.9+3.1,z*1.5+11))*K}}
 for(let j=0;j<gy;j++)for(let i=0;i<nx;i++){const n=j*gx+(i>>1)+1;
  U[j*nx+i]=i&1?(9*(G[n]+G[n+1])-G[n-1]-G[n+2])/16:G[n]}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const n=((j>>1)+1)*nx+i;
  F[j*nx+i]=j&1?(9*(U[n]+U[n+nx])-U[n-nx]-U[n+2*nx])/16:U[n]}
 mascara();
 for(const b of cubo)b.length=0;
 const pt=[0,0,0,0];
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
  const n=j*nx+i,m=(M[n]+M[n+1]+M[n+nx]+M[n+nx+1])/4;if(m<.02)continue;
  const a=F[n],b=F[n+1],c=F[n+nx+1],d=F[n+nx],lo=Math.min(a,b,c,d),hi=Math.max(a,b,c,d);
  for(let L=Math.ceil(lo);L<=hi;L++){
   const q=(a>L?1:0)|(b>L?2:0)|(c>L?4:0)|(d>L?8:0);if(q==0||q==15)continue;
   const x=i*C,y=j*C,ar=x+C*(L-a)/(b-a),de=y+C*(L-b)/(c-b),ab=x+C*(L-d)/(c-d),iz=y+C*(L-a)/(d-a);
   const s=cubo[Math.min(NB-1,m*NB|0)+(L%5==0?NB:0)];
   switch(q){
    case 1:case 14:s.push(x,iz,ar,y);break;
    case 2:case 13:s.push(ar,y,x+C,de);break;
    case 3:case 12:s.push(x,iz,x+C,de);break;
    case 4:case 11:s.push(x+C,de,ab,y+C);break;
    case 6:case 9:s.push(ar,y,ab,y+C);break;
    case 7:case 8:s.push(x,iz,ab,y+C);break;
    default:{const alta=(a+b+c+d)/4>L;
     if((q==5)==alta)s.push(x,iz,ab,y+C,ar,y,x+C,de);else s.push(x,iz,ar,y,x+C,de,ab,y+C)}}}}
 cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,H);cx.strokeStyle=color;cx.lineCap='butt';
 cubo.forEach((s,k)=>{if(!s.length)return;const gorda=k>=NB;
  cx.globalAlpha=((k%NB)+1)/NB*(gorda?AJ.maestra:AJ.fina);cx.lineWidth=gorda?1.4:1;cx.beginPath();
  for(let i=0;i<s.length;i+=4){cx.moveTo(s[i],s[i+1]);cx.lineTo(s[i+2],s[i+3])}cx.stroke()})}

/* bucle: a cada fotograma mientras se hace scroll, a unos 30 por segundo en reposo */
const portada=()=>{for(const q of['#scrub','.hero']){const e=document.querySelector(q);if(e&&e.offsetHeight&&e.getBoundingClientRect().bottom>=H)return true}return false};
let ult=0,uy=-1,sucio=true,caros=0,tm=0,ant=0;
function paso(t){
 requestAnimationFrame(paso);
 tm+=Math.min(100,t-ant)/1000;ant=t;
 const sy=scrollY,mov=sy!=uy;
 if(quieto.matches&&!mov&&!sucio)return;
 if(!mov&&!sucio&&t-ult<32)return;
 if(portada()){uy=sy;return}
 ult=t;uy=sy;sucio=false;
 const t0=performance.now();pintar(tm,sy);
 /* equipo lento: malla más abierta */
 caros=performance.now()-t0>11?caros+1:Math.max(0,caros-1);
 if(caros>25&&lento<3){lento++;caros=0;medir();sucio=true}}
medir();tinta();buscar();
new ResizeObserver(()=>{medir();sucio=true}).observe(cv);
new MutationObserver(()=>{tinta();sucio=true}).observe(document.documentElement,{attributes:true,attributeFilter:['data-pal']});
let bt=0;new MutationObserver(()=>{clearTimeout(bt);bt=setTimeout(()=>{buscar();sucio=true},300)}).observe(document.querySelector('main'),{childList:true,subtree:true});
(document.fonts&&document.fonts.ready||Promise.resolve()).then(()=>sucio=true);
/* en modo quieto las animaciones de entrada pueden mover textos: un repaso al terminar */
addEventListener('load',()=>setTimeout(()=>sucio=true,1200));
requestAnimationFrame(paso);
})();
