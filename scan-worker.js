// Finds and reads every line of text in a photo, using PaddleOCR's small models on ONNX Runtime, on the device.
// In:  {full, W, H, small, w, h}: the photo as RGBA, and a copy with sides that are multiples of 32.
// Out: {p, t} while working, then {lines: [{t, s, x, y, w, h}]} in pixels of the full photo (x, y is the middle).
const V='https://cdn.jsdelivr.net/npm/',ORT=V+'onnxruntime-web@1.31.1/dist/',MODELS=V+'@gutenye/ocr-models@1.4.2/assets/';
let ready=null;
const say=(p,t)=>postMessage({p,t});
async function get(f,from,to){const r=await fetch(MODELS+f);if(!r.ok)throw Error('download');const n=+r.headers.get('content-length')||0,rd=r.body?.getReader();if(!rd||!n)return new Uint8Array(await r.arrayBuffer());
  const parts=[];let k=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);k+=value.length;say(from+(to-from)*Math.min(1,k/n),'Getting the reader, first time only')}const o=new Uint8Array(k);let i=0;for(const p of parts){o.set(p,i);i+=p.length}return o}
const start=()=>ready||=(async()=>{importScripts(ORT+'ort.wasm.min.js');ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=ORT;ort.env.logLevel='error';
  const o={executionProviders:['wasm'],graphOptimizationLevel:'all',enableCpuMemArena:false,enableMemPattern:false},det=await ort.InferenceSession.create(await get('ch_PP-OCRv4_det_infer.onnx',0,.12),o),rec=await ort.InferenceSession.create(await get('ch_PP-OCRv4_rec_infer.onnx',.12,.35),o);
  const keys=['',...(await(await fetch(MODELS+'ppocr_keys_v1.txt')).text()).replace(/\r/g,'').replace(/\n$/,'').split('\n'),' '];return{det,rec,keys}})().catch(e=>{ready=null;throw e});
// connected blobs of "this is text" pixels, each turned into a tilted box
function boxes(P,w,h){const seen=new Uint8Array(w*h),q=new Int32Array(w*h),out=[];for(let i=0;i<w*h;i++){if(seen[i]||P[i]<=.3)continue;let a=0,b=0;q[b++]=i;seen[i]=1;let sx=0,sy=0,xx=0,yy=0,xy=0;
    while(a<b){const j=q[a++],x=j%w,y=j/w|0;sx+=x;sy+=y;xx+=x*x;yy+=y*y;xy+=x*y;if(x&&!seen[j-1]&&P[j-1]>.3)seen[q[b++]=j-1]=1;if(x<w-1&&!seen[j+1]&&P[j+1]>.3)seen[q[b++]=j+1]=1;if(y&&!seen[j-w]&&P[j-w]>.3)seen[q[b++]=j-w]=1;if(y<h-1&&!seen[j+w]&&P[j+w]>.3)seen[q[b++]=j+w]=1}
    if(b<14)continue;const mx=sx/b,my=sy/b,A=xx/b-mx*mx,B=yy/b-my*my,C=xy/b-mx*my;let t=.5*Math.atan2(2*C,A-B);if(Math.abs(t)>Math.PI/3)continue;const c=Math.cos(t),s=Math.sin(t);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
    for(let k=0;k<b;k++){const x=q[k]%w-mx,y=(q[k]/w|0)-my,u=x*c+y*s,v=y*c-x*s;if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v}
    const L=u1-u0+1,T=v1-v0+1;if(L<T*1.1)continue;const d=L*T*1.6/(2*(L+T)),mu=(u0+u1)/2,mv=(v0+v1)/2;out.push({x:mx+mu*c-mv*s+.5,y:my+mu*s+mv*c+.5,w:L+2*d,h:T+2*d,t})}return out}
let photo=null;
onmessage=async({data:{full,W,H,small,w,h,again,tile}})=>{try{const{det,rec,keys}=await start();
  // second call: read these exact strips of the same photo
  if(again){const L=await strips(again,photo,rec,keys);return postMessage({lines:L})}
  // a closer look at one part of the same photo, when names are small
  if(!tile)photo={full,W,H};const{x:ox,y:oy,W:tw,H:th}=tile||{x:0,y:0,W,H};if(!tile)say(.36,'Finding the cards');else say(.45,'Looking closer');
  const N=w*h,x=new Float32Array(N*3),M=[.485,.456,.406],S=[.229,.224,.225];for(let i=0;i<N;i++)for(let c=0;c<3;c++)x[c*N+i]=(small[i*4+2-c]/255-M[c])/S[c];
  const D=await det.run({[det.inputNames[0]]:new ort.Tensor('float32',x,[1,3,h,w])}),B=boxes(D[det.outputNames[0]].data,w,h),kx=tw/w,ky=th/h;
  postMessage({lines:await strips(B.map(b=>({x:b.x*kx+ox,y:b.y*ky+oy,w:b.w*kx,h:b.h*ky,t:b.t})),photo,rec,keys)})}catch(e){postMessage({e:String(e&&e.message||e)})}};
async function strips(B,{full,W,H},rec,keys){const lines=[];let n=0;
  for(const b of B){const bw=b.w,bh=b.h,z=48/bh,tw=Math.min(960,Math.max(16,Math.round(bw*z))),f=new Float32Array(3*48*tw),c=Math.cos(b.t),s=Math.sin(b.t),cx=b.x,cy=b.y,m=Math.max(1,Math.min(3,Math.round(1/z)));
    // average m by m samples when shrinking, so small text stays clean
    for(let j=0;j<48;j++)for(let i=0;i<tw;i++){let r=0,g=0,l=0;for(let q=0;q<m;q++)for(let p=0;p<m;p++){const u=(i+(p+.5)/m)/z-bw/2,v=(j+(q+.5)/m)/z-bh/2;let X=cx+u*c-v*s-.5,Y=cy+u*s+v*c-.5;X=X<0?0:X>W-1.01?W-1.01:X;Y=Y<0?0:Y>H-1.01?H-1.01:Y;const x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0,o=(y0*W+x0)*4,o2=o+W*4,a0=(1-fx)*(1-fy),a1=fx*(1-fy),a2=(1-fx)*fy,a3=fx*fy;
        r+=full[o]*a0+full[o+4]*a1+full[o2]*a2+full[o2+4]*a3;g+=full[o+1]*a0+full[o+5]*a1+full[o2+1]*a2+full[o2+5]*a3;l+=full[o+2]*a0+full[o+6]*a1+full[o2+2]*a2+full[o2+6]*a3}
      const k=j*tw+i,d=127.5*m*m;f[k]=l/d-1;f[48*tw+k]=g/d-1;f[96*tw+k]=r/d-1}
    const R=await rec.run({[rec.inputNames[0]]:new ort.Tensor('float32',f,[1,3,48,tw])}),y=R[rec.outputNames[0]],[,T,K]=y.dims;let t='',sc=0,k=0,last=0;for(let j=0;j<T;j++){let bi=0,bv=-1;const o=j*K;for(let i=0;i<K;i++)if(y.data[o+i]>bv){bv=y.data[o+i];bi=i}if(bi&&bi!=last){t+=keys[bi]||'';sc+=bv;k++}last=bi}
    if(t||b.id!=null)lines.push({t,s:sc/(k||1),x:cx,y:cy,w:bw,h:bh,a:b.t,id:b.id});if(++n%4==0)say(.45+.55*n/B.length,'Reading the names')}
  return lines}
