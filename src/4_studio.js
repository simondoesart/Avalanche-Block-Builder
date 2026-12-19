/* =====================================================================
   Grid Blocks — STUDIO tab
   One-click video assets: block walks, HUD text, text between blocks, grid
   animations, moving cubes, symmetry and transitions. Every look is a
   seamless loop of the canvas length (or an intro / outro), with no camera.
   It has its own small scene engine. The Text HUD generator, file saving and
   the toast come from the builder (studioAPI() in 3_app.js); the MP4 / MOV
   muxer is GBMux from 0_mux.js.
   ===================================================================== */
window.__gbStudio=function(API){
'use strict';
const $=(s,e)=>(e||document).querySelector(s), $$=(s,e)=>Array.prototype.slice.call((e||document).querySelectorAll(s));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), clone=o=>JSON.parse(JSON.stringify(o)), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function rng(seed){ let a=seed>>>0; return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function hash(a,b){ let x=((a|0)*2654435761^((b|0)+0x9e3779b9))>>>0; x^=x>>>15; x=Math.imul(x,2246822519)>>>0; x^=x>>>13; return (x>>>0)/4294967296; }
const pick=(r,a)=>a[Math.floor(r()*a.length)%a.length];
const pickW=(r,a)=>{ let t=0; a.forEach(x=>t+=x[1]); let v=r()*t; for(const x of a){ v-=x[1]; if(v<=0) return x[0]; } return a[a.length-1][0]; };
const E={out:u=>1-Math.pow(1-u,3), in:u=>u*u*u, io:u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2, sine:u=>-(Math.cos(Math.PI*u)-1)/2};
const fract=v=>v-Math.floor(v), mod=(v,m)=>((v%m)+m)%m;
function merge(a,b){ for(const k in b){ const v=b[k]; if(v&&typeof v==='object'&&!Array.isArray(v)&&a[k]&&typeof a[k]==='object') merge(a[k],v); else a[k]=v; } return a; }
const getP=(o,p)=>p.split('.').reduce((x,k)=>x==null?x:x[k],o);
const setP=(o,p,v)=>{ const ks=p.split('.'), last=ks.pop(); ks.reduce((x,k)=>x[k]||(x[k]={}),o)[last]=v; };
const rgb=h=>{ h=String(h).replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join(''); const n=parseInt(h,16)||0; return [n>>16&255,n>>8&255,n&255]; };
const lum=h=>{ const c=rgb(h); return (.2126*c[0]+.7152*c[1]+.0722*c[2])/255; };
const contrast=h=>lum(h)>.55?'#121212':'#EBF0FA';
const shade=(h,k)=>{ const c=rgb(h), t=k<0?0:255, a=Math.abs(k); return 'rgb('+c.map(v=>Math.round(v+(t-v)*a)).join(',')+')'; };
const store={ get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } }, set:(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} } };

/* ------------------------------------------------------------------ options */
const SIZES=[['1920x1080','HD 16:9 · 1920 × 1080'],['3840x2160','4K 16:9 · 3840 × 2160'],['1280x720','720p 16:9 · 1280 × 720'],['1080x1920','Vertical 9:16 · 1080 × 1920'],['1080x1350','Portrait 4:5 · 1080 × 1350'],['1080x1080','Square 1:1 · 1080 × 1080'],['2560x1080','Ultrawide 21:9 · 2560 × 1080'],['custom','Custom size']];
const PALS={red:['#E6212F'],reds:['#E6212F','#B20F2A','#FF7F7B','#820419'],brand:['#E6212F','#E6212F','#E6212F','#A2AFB2','#0061E2','#EBF0FA'],blue:['#0061E2','#3176D3','#0E4DA0','#749DD3'],white:['#EBF0FA'],slate:['#A2AFB2','#3B484B','#EBF0FA'],dark:['#121212','#1F1F1F','#3B484B']};
const PAL_OPTS=[['red','Red'],['reds','Reds'],['brand','Brand mix'],['blue','Blues'],['white','White'],['slate','Slate'],['dark','Dark']];
const STYLES=[['wipe','Wipe'],['pop','Pop'],['pixels','Pixels'],['scale','Scale'],['drop','Drop'],['trace','Trace'],['flicker','Flicker'],['fade','Fade']];
const PATTERNS=[['walk','Walk'],['zigzag','Zigzag'],['stairs','Stairs'],['snake','Snake'],['dash','Dashes'],['scatter','Scatter'],['bars','Bars']];
const CYCLES=[['onoff','On → off'],['stream','Stream'],['flicker','Blink'],['onlyon','On, stay']];
const TRANS=[['wipeR','Wipe →'],['wipeL','Wipe ←'],['wipeD','Wipe ↓'],['wipeU','Wipe ↑'],['diag','Diagonal ↘'],['diag2','Diagonal ↗'],['iris','Iris out'],['edges','Edges in'],['split','Split'],['clock','Clock'],['spiral','Spiral'],['snake','Snake'],['blinds','Blinds'],['checker','Checker'],['rain','Rain'],['stairs','Stairs'],['rows','Rows'],['random','Dissolve']];
const CUBE_MODES=[['hop','Hop'],['stream','Stream'],['rain','Rain'],['blink','Blink'],['orbit','Orbit']];
const SYMS=[['none','None'],['x','Mirror ↔'],['y','Mirror ↕'],['quad','Quad'],['rot','Rotate 180°']];
const nameOf=(list,v)=>{ const o=list.find(x=>x[0]===v); return o?o[1]:String(v); };

const SDEF={v:1,seed:7,
  canvas:{size:'1920x1080',w:1920,h:1080,dur:6,fps:30,bg:'none'},
  walk:{on:true,pattern:'walk',bw:3,bh:1,mix:false,lines:1,dir:'ltr',cycle:'onoff',cycles:1,pace:36,order:'walk',appear:'wipe',exit:'wipe',exitOrder:'same',fill:'solid',color:'red'},
  hud:{on:true,density:'medium',size:9,color:'auto',live:true},
  gap:{on:false,amount:4,density:'light',color:'#E6212F'},
  cubes:{on:false,mode:'hop',count:14,size:2,style:'solid',motion:'smooth',layer:'over',color:'red'},
  grid:{on:true,style:'lines',anim:'none',rows:0,color:'#3B484B',op:100},
  sym:{mode:'none'},
  trans:{on:false,pattern:'wipeR',place:'through',len:70,cell:1,appear:'pop',color:'red'},
  lock:{}
};
const norm=s=>{ const o=clone(SDEF); if(s&&typeof s==='object') merge(o,clone(s)); return o; };

/* ------------------------------------------------------------------ geometry: rows fit the height, columns bleed off both sides */
function geo(S){
  const W=Math.max(16,Math.round(+S.canvas.w||1920)), H=Math.max(16,Math.round(+S.canvas.h||1080)), k=Math.min(W,H)/1080;
  const R=S.grid.rows>0?clamp(Math.round(S.grid.rows),2,60):Math.max(3,Math.round(H/(Math.min(W,H)/7)));
  const gut=Math.max(1,Math.round(k)), s=(H-(R-1)*gut)/R, p=s+gut;
  const C=2*Math.ceil((W+gut)/(2*p)), x0=(W-(C*p-gut))/2;
  let cA=0; while(cA<C-1&&x0+cA*p+s<=0) cA++;          // first column with any part on screen
  let cB=C-1; while(cB>0&&x0+cB*p>=W) cB--;              // last one
  let cF0=cA; while(cF0<cB&&x0+cF0*p<0) cF0++;            // first / last fully on screen
  let cF1=cB; while(cF1>cF0&&x0+cF1*p+s>W) cF1--;
  return {W,H,R,C,s,p,gut,x0,y0:0,k,cA,cB,cF0,cF1};
}
const cell=(G,c,r,w,h)=>({x:G.x0+c*G.p,y:G.y0+r*G.p,w:w*G.p-G.gut,h:h*G.p-G.gut});

/* symmetry: everything is made in one half (or quarter) and copied — positions mirror, text stays readable */
const SYMX={x:1,quad:1,rot:1}, SYMY={y:1,quad:1};
function region(S,G){ const m=S.sym.mode; return {c0:G.cA,c1:SYMX[m]?G.C/2-1:G.cB,r0:0,r1:SYMY[m]?Math.max(0,Math.floor(G.R/2)-1):G.R-1}; }
function copies(S,G,b){ const m=S.sym.mode, mc=G.C-b.c-b.w, mr=G.R-b.r-b.h, out=[{c:b.c,r:b.r,fx:1,fy:1}];
  if(m==='x') out.push({c:mc,r:b.r,fx:-1,fy:1});
  else if(m==='y') out.push({c:b.c,r:mr,fx:1,fy:-1});
  else if(m==='quad') out.push({c:mc,r:b.r,fx:-1,fy:1},{c:b.c,r:mr,fx:1,fy:-1},{c:mc,r:mr,fx:-1,fy:-1});
  else if(m==='rot') out.push({c:mc,r:mr,fx:-1,fy:-1});
  const seen={}; return out.filter(o=>{ const k=o.c+','+o.r; if(seen[k]) return false; seen[k]=1; return true; }); }
/* the same for a point-sized thing in pixels (cubes) */
function mirrorsPx(S,G,x,y,w,h){ const m=S.sym.mode, mx=G.W-x-w, my=G.H-y-h, out=[[x,y]];
  if(m==='x') out.push([mx,y]); else if(m==='y') out.push([x,my]); else if(m==='quad') out.push([mx,y],[x,my],[mx,my]); else if(m==='rot') out.push([mx,my]);
  return out; }

/* ------------------------------------------------------------------ block walks */
function genLine(S,G,r,reg,li,nl){
  const Wk=S.walk, pat=Wk.pattern, bw=clamp(Math.round(Wk.bw)||1,1,24), bh0=clamp(Math.round(Wk.bh)||1,1,G.R);
  let r0=reg.r0, r1=reg.r1;
  if(nl>1){ const b=Math.floor((r1-r0+1)/nl); if(b>=bh0){ r0=reg.r0+li*b; r1=li===nl-1?reg.r1:r0+b-1; } }
  const band=r1-r0+1, bh=Math.min(bh0,band);
  const size=()=>Wk.mix?{w:clamp(bw-2+Math.floor(r()*5),1,24),h:clamp(bh-1+Math.floor(r()*3),1,band)}:{w:bw,h:bh};
  const out=[];
  if(pat==='scatter'){
    const cols=reg.c1-reg.c0+1, occ=new Set(), want=Math.max(3,Math.round(cols*band*.2/(bw*bh)));
    for(let t=0;t<want*14&&out.length<want;t++){ const z=size(), w=Math.min(z.w,cols), h=Math.min(z.h,band);
      const c=reg.c0+Math.floor(r()*(cols-w+1)), rr=r0+Math.floor(r()*(band-h+1)); let free=true;
      for(let i=-1;i<=w&&free;i++) for(let j=0;j<h;j++) if(occ.has((c+i)+','+(rr+j))){ free=false; break; }
      if(!free) continue; for(let i=0;i<w;i++) for(let j=0;j<h;j++) occ.add((c+i)+','+(rr+j));
      out.push({c,r:rr,w,h,dx:r()<.5?1:-1,dy:0}); }
    return out.sort((a,b)=>a.c-b.c||a.r-b.r);
  }
  if(pat==='bars'){ let h=1+Math.floor(r()*band);
    for(let c=reg.c0;c<=reg.c1;c+=bw+1){ const w=Math.min(bw,reg.c1-c+1); if(w<1) break; h=clamp(h+Math.round((r()-.5)*Math.max(2,band*.6)),1,band); out.push({c,r:r1-h+1,w,h,dx:0,dy:-1}); }
    return out; }
  let c=reg.c0-Math.floor(r()*bw), prev=null, dir=r()<.5?-1:1, guard=0;
  while(c<=reg.c1&&guard++<500){
    let {w,h}=size(); if(SYMX[S.sym.mode]&&c+w-1>reg.c1) w=reg.c1-c+1;   // meet the mirror line exactly
    if(w<1) break;
    const fits=v=>v>=r0&&v+h-1<=r1; let rr;
    if(!prev) rr=pat==='stairs'?r1-h+1:r0+Math.floor(r()*(band-h+1));
    else { const up=prev.r-h, down=prev.r+prev.h;
      if(pat==='walk'){ if(r()<.3) dir=-dir; if(r()<.1) rr=prev.r; else { rr=dir<0?up:down; if(!fits(rr)){ dir=-dir; rr=dir<0?up:down; } } }
      else if(pat==='zigzag'){ rr=dir<0?up:down; if(!fits(rr)){ dir=-dir; rr=dir<0?up:down; } }
      else if(pat==='stairs'){ rr=up; if(!fits(rr)) rr=r1-h+1; }
      else if(pat==='snake') rr=r()<.68?prev.r:prev.r+(r()<.5?-1:1);
      else if(pat==='dash') rr=r()<.8?prev.r:prev.r+(r()<.5?-1:1);
      else rr=prev.r; }
    rr=clamp(rr,r0,Math.max(r0,r1-h+1));
    const b={c,r:rr,w,h,dx:1,dy:0}; out.push(b); prev=b; c+=w+(pat==='dash'?1:0);
  }
  return out;
}
/* when each block comes and goes, for the chosen loop style. Times are frames and may run past the loop end
   (stream / blink): those are drawn wrapped, so the loop is seamless */
function schedBlocks(S,G,N,reg){
  const Wk=S.walk, cyc=Wk.cycle, K=cyc==='onlyon'?1:clamp(Math.round(Wk.cycles)||1,1,8), one=Wk.pattern==='scatter'||Wk.pattern==='bars', nl=one?1:clamp(Math.round(Wk.lines)||1,1,3);
  const pal=PALS[Wk.color]||PALS.red, pace=clamp(+Wk.pace||36,10,46)/100, ev=[];
  const lays=[]; for(let k=0;k<(cyc==='flicker'?1:K);k++){ const ls=[]; for(let l=0;l<nl;l++){ let seq=genLine(S,G,rng(S.seed*31+k*977+l*131+7),reg,l,nl);
      if(Wk.dir==='rtl'){ seq=seq.reverse(); seq.forEach(b=>{ b.dx=-b.dx; b.dy=b.dy; }); } ls.push(seq); } lays.push(ls); }
  const ranks=(seq,mode,seed)=>{ const n=seq.length, d=n>1?n-1:1; if(mode==='all') return seq.map(()=>0);
    if(mode==='random'){ const r=rng(seed), p=seq.map((b,i)=>[r(),i]).sort((a,b)=>a[0]-b[0]), u=new Array(n); p.forEach((x,j)=>u[x[1]]=j/d); return u; }
    if(mode==='center'){ const m=seq.map((b,i)=>{ const q=cell(G,b.c,b.r,b.w,b.h); return [Math.hypot(q.x+q.w/2-G.W/2,(q.y+q.h/2-G.H/2)*.6),i]; }).sort((a,b)=>a[0]-b[0]), u=new Array(n); m.forEach((x,j)=>u[x[1]]=j/d); return u; }
    return seq.map((b,i)=>i/d); };
  let gid=0, lastCol=null;
  const colorOf=i=>{ if(pal.length===1) return pal[0]; let c=pal[Math.floor(hash(S.seed+11,i)*pal.length)]; if(c===lastCol) c=pal[(pal.indexOf(c)+1)%pal.length]; lastCol=c; return c; };
  const push=(b,i,tOn,dIn,tOff,dOut,col0)=>{ const col=col0||colorOf(i), fill=Wk.fill==='mix'?(hash(S.seed+5,i)<.62?'solid':'outline'):Wk.fill;
    copies(S,G,b).forEach(cp=>{ const q=cell(G,cp.c,cp.r,b.w,b.h); if(q.x+q.w<=0||q.x>=G.W) return;
      ev.push({q,c:cp.c,r:cp.r,w:b.w,h:b.h,dx:b.dx*cp.fx,dy:b.dy*cp.fy,col,fill,tOn,dIn,tOff,dOut,inS:Wk.appear,outS:Wk.exit,id:i+1}); }); };
  if(cyc==='onoff'||cyc==='onlyon'){
    const L=N/K;
    lays.forEach((ls,k)=>{ const T0=k*L, lead=Math.max(1,L*.03), on=cyc==='onlyon'?L*Math.min(.7,pace*1.7):L*pace, off=L*pace;
      ls.forEach((seq,l)=>{ const n=seq.length; if(!n) return; const lag=on*.2*l, span=on*(1-.2*(nl-1)), spanO=off*(1-.2*(nl-1));
        const uIn=ranks(seq,Wk.order,S.seed+k*7+l), eo=Wk.exitOrder, uOut=eo==='reverse'?uIn.map(u=>1-u):eo==='all'?uIn.map(()=>0):eo==='random'?ranks(seq,'random',S.seed+k*7+l+99):uIn;
        const allIn=Wk.order==='all', dIn=allIn?Math.max(4,span*.5):clamp(span/n*2.2,3,span*.5), dOut=eo==='all'?Math.max(4,spanO*.5):clamp(spanO/n*2.2,3,spanO*.5);
        seq.forEach((b,i)=>{ const tOn=T0+lead+lag+(span-dIn)*E.sine(uIn[i]);
          const tOff=cyc==='onlyon'?Infinity:T0+L-lead-off+lag+(spanO-dOut)*E.sine(uOut[i]);
          push(b,gid++,tOn,dIn,tOff,cyc==='onlyon'?0:dOut); }); }); });
  } else if(cyc==='stream'){
    const L=N/K;
    lays.forEach((ls,k)=>ls.forEach((seq,l)=>{ const n=seq.length; if(!n) return; const step=L/n, dIn=clamp(step*2.2,3,L*.3);
      let life=L*(.25+pace); if(life+dIn>=N-1) life=N-1-dIn;
      seq.forEach((b,i)=>{ const tOn=k*L+l*L/nl*.5+i*step; push(b,gid++,tOn,dIn,tOn+life,dIn); }); }));
  } else {   // blink: the layout stays put, every block blinks on and off K times a loop, each at its own moment
    const P=N/K, duty=clamp(.3+pace,.4,.8), dIn=clamp(P*.08,3,P*.2);
    lays[0].forEach((seq,l)=>seq.forEach((b,i)=>{ const id=gid++, col=colorOf(id); for(let j=0;j<K;j++){ const tOn=j*P+hash(S.seed+id*13,j*7+l)*P; push(b,id,tOn,dIn,tOn+P*duty-dIn,dIn,col); } }));
  }
  return ev;
}

/* ------------------------------------------------------------------ text between blocks: the Text HUD generator in empty grid areas */
function schedGaps(S,G,N,reg,blocks){
  const Gp=S.gap; if(!Gp.on) return [];
  const occ=new Set(); blocks.forEach(e=>{ for(let i=-1;i<=e.w;i++) for(let j=0;j<e.h;j++) occ.add((e.c+i)+','+(e.r+j)); });
  const r=rng(S.seed*7+3), want=clamp(Math.round(Gp.amount)||1,1,16), out=[], cyc=S.walk.on?S.walk.cycle:'flicker', K=cyc==='onoff'?clamp(Math.round(S.walk.cycles)||1,1,8):1;
  const cLo=Math.max(reg.c0,G.cF0), cHi=Math.min(reg.c1,G.cF1), rows=reg.r1-reg.r0+1; if(cHi<cLo) return [];
  let gi=0;
  for(let t=0;t<want*30&&gi<want;t++){ const w=Math.min(2+Math.floor(r()*4),cHi-cLo+1), h=Math.min(r()<.35?2:1,rows);
    const c=cLo+Math.floor(r()*(cHi-cLo-w+2)), rr=reg.r0+Math.floor(r()*(rows-h+1)); let free=true;
    for(let i=-1;i<=w&&free;i++) for(let j=-1;j<=h;j++) if(occ.has((c+i)+','+(rr+j))){ free=false; break; }
    if(!free) continue; for(let i=0;i<w;i++) for(let j=0;j<h;j++) occ.add((c+i)+','+(rr+j));
    const id=gi++, times=[];
    if(cyc==='onoff'||cyc==='onlyon'){ const L=N/K; for(let k=0;k<K;k++){ const T0=k*L; times.push([T0+L*(.06+r()*.3),cyc==='onlyon'?Infinity:T0+L*(.72+r()*.18)]); } }
    else { const tOn=r()*N; times.push([tOn,tOn+N*(.45+r()*.25)]); }
    copies(S,G,{c,r:rr,w,h}).forEach(cp=>{ const q=cell(G,cp.c,cp.r,w,h); times.forEach(tm=>out.push({q,c:cp.c,r:cp.r,w,h,id,tOn:tm[0],tOff:tm[1]})); });
  }
  return out;
}

/* ------------------------------------------------------------------ cubes: little squares moving on a sub-grid, every path closes on itself */
function schedCubes(S,G,N,reg){
  const Cb=S.cubes; if(!Cb.on) return null;
  const div=clamp(Math.round(Cb.size)||1,1,4), q=G.p/div, sz=div===1?G.s:q*.74, off=div===1?0:(q-sz)/2;
  const nx0=Math.floor(-G.x0/q), nx1=Math.ceil((G.W-G.x0)/q)-1, ny=G.R*div, half=SYMX[S.sym.mode]?Math.floor((G.W/2-G.x0)/q)-1:nx1, halfY=SYMY[S.sym.mode]?Math.floor(ny/2)-1:ny-1;
  const r=rng(S.seed*13+5), pal=PALS[Cb.color]||PALS.red, n=clamp(Math.round(Cb.count)||1,1,200), mode=Cb.mode, sync=r()<.5, out=[];
  const rnd=(a,b)=>a+Math.floor(r()*(b-a+1));
  const rings=[]; if(mode==='orbit'){ const cx=(nx0+(SYMX[S.sym.mode]?half:nx1))/2, cy=(SYMY[S.sym.mode]?halfY:ny-1)/2, nR=clamp(Math.ceil(n/8),1,4);
    for(let i=0;i<nR;i++){ const a=Math.max(1,Math.round((i+1)*Math.min(cx-nx0,cy)/(nR+.6))), b=Math.max(1,Math.round((i+1)*cy/(nR+.6))); rings.push({x:Math.round(cx-a),y:Math.round(cy-b),w:2*a,h:2*b,dir:i%2?-1:1}); } }
  for(let i=0;i<n;i++){ const col=pal[Math.floor(r()*pal.length)];
    if(mode==='hop'){ const M=pick(r,[4,6,8]), mv=[]; for(let j=0;j<M/2;j++){ const ax=r()<.5, len=rnd(1,3)*(r()<.5?-1:1); mv.push(ax?[len,0]:[0,len],ax?[-len,0]:[0,-len]); }
      for(let j=mv.length-1;j>0;j--){ const k=Math.floor(r()*(j+1)); const t=mv[j]; mv[j]=mv[k]; mv[k]=t; }
      const pts=[[rnd(nx0+2,Math.max(nx0+2,half-2)),rnd(1,Math.max(1,halfY-1))]]; mv.forEach(m=>{ const p=pts[pts.length-1]; pts.push([p[0]+m[0],p[1]+m[1]]); });
      out.push({mode,col,pts,M,ph:sync?0:r()}); }
    else if(mode==='stream') out.push({mode,col,lane:rnd(0,ny-1),dir:r()<.5?1:-1,laps:r()<.7?1:2,ph:r()});
    else if(mode==='rain') out.push({mode,col,lane:rnd(nx0,nx1),dir:1,laps:r()<.7?1:2,ph:r()});
    else if(mode==='blink'){ const K=rnd(2,4), w=[]; for(let j=0;j<K;j++) w.push({x:rnd(nx0,half),y:rnd(0,halfY),s:(j+r()*.7)/K}); out.push({mode,col,K,w,duty:.35+r()*.3}); }
    else { const R=rings[i%rings.length]; out.push({mode,col,ring:R,u0:Math.floor(i/rings.length)/Math.ceil(n/rings.length)+r()*.02,laps:1}); }
  }
  return {div,q,sz,off,nx0,nx1,ny,cubes:out};
}
function cubePos(C,c,t,N,steps){
  const u=t/N;
  if(c.mode==='hop'){ const v=fract(u+c.ph)*c.M, s=Math.floor(v)%c.M, f=v-Math.floor(v), mvF=.55; let k=f<mvF?E.io(f/mvF):1; const a=c.pts[s], b=c.pts[s+1], len=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);
    if(steps&&len) k=Math.round(k*len)/len; return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,1]; }
  if(c.mode==='stream'||c.mode==='rain'){ const lo=c.mode==='stream'?C.nx0-1:-1, span=(c.mode==='stream'?C.nx1-C.nx0+1:C.ny)+2; let v=mod(c.ph*span+c.dir*c.laps*span*u,span); if(steps) v=Math.floor(v);
    return c.mode==='stream'?[lo+v,c.lane,1]:[c.lane,lo+v,1]; }
  if(c.mode==='blink'){ for(let j=0;j<c.K;j++){ const w=c.w[j], e=mod(u-w.s,1), life=c.duty/c.K; if(e<life){ const fr=e*N, sc=Math.min(1,fr/3,(life*N-fr)/3); return [w.x,w.y,clamp(sc,0,1)]; } } return null; }
  const R=c.ring, per=2*(R.w+R.h); let s=mod(c.u0*per+R.dir*c.laps*per*u,per); if(steps) s=Math.floor(s);
  if(s<R.w) return [R.x+s,R.y,1]; s-=R.w; if(s<R.h) return [R.x+R.w,R.y+s,1]; s-=R.h; if(s<R.w) return [R.x+R.w-s,R.y+R.h,1]; s-=R.w; return [R.x,R.y+R.h-s,1];
}

/* ------------------------------------------------------------------ transitions: chunks of the grid fill the frame in a pattern, then clear */
function schedTrans(S,G,N){
  const T=S.trans; if(!T.on) return null;
  const mw=T.cell==='block'?clamp(Math.round(S.walk.bw)||1,1,24):clamp(Math.round(T.cell)||1,1,8), mh=T.cell==='block'?clamp(Math.round(S.walk.bh)||1,1,G.R):mw;
  const pal=PALS[T.color]||PALS.red, ch=[], m=S.sym.mode, fx=!!SYMX[m], fy=!!SYMY[m]||m==='rot';
  const c0=G.cA-mod(G.cA,mw);
  let i=0, j=0;
  for(let r=0;r<G.R;r+=mh,j++){ i=0; for(let c=c0;c<=G.cB;c+=mw,i++){ const q=cell(G,c,r,mw,Math.min(mh,G.R-r)); ch.push({q,i,j,c,r}); } }
  const nI=i, nJ=j, P=T.pattern, sp=[];
  if(P==='spiral'){ let x0=0,y0=0,x1=nI-1,y1=nJ-1; while(x0<=x1&&y0<=y1){ for(let x=x0;x<=x1;x++) sp.push(x+','+y0); for(let y=y0+1;y<=y1;y++) sp.push(x1+','+y); if(y1>y0) for(let x=x1-1;x>=x0;x--) sp.push(x+','+y1); if(x1>x0) for(let y=y1-1;y>y0;y--) sp.push(x0+','+y); x0++;y0++;x1--;y1--; } }
  const spi={}; sp.forEach((k,n)=>spi[k]=n);
  ch.forEach((o,n)=>{ let u=(o.q.x+o.q.w/2)/G.W, v=(o.q.y+o.q.h/2)/G.H; if(fx) u=1-Math.abs(2*u-1); if(fy) v=1-Math.abs(2*v-1);
    const h1=hash(S.seed*3+o.i,o.j*17+1), ar=G.H/G.W; let d;
    switch(P){ case 'wipeR': d=u; break; case 'wipeL': d=1-u; break; case 'wipeD': d=v; break; case 'wipeU': d=1-v; break;
      case 'diag': d=u+v*ar; break; case 'diag2': d=u+(1-v)*ar; break;
      case 'iris': d=Math.max(Math.abs(u-.5),Math.abs(v-.5)*ar); break; case 'edges': d=-Math.max(Math.abs(u-.5),Math.abs(v-.5)*ar); break;
      case 'split': d=Math.abs(u-.5); break; case 'clock': d=Math.atan2(v-.5,u-.5); break;
      case 'spiral': d=spi[o.i+','+o.j]||0; break; case 'snake': d=o.j*nI+(o.j%2?nI-1-o.i:o.i); break;
      case 'blinds': d=o.j%2?u:1-u; break; case 'checker': d=((o.i+o.j)%2)+h1*.9; break;
      case 'rain': d=hash(S.seed+o.i,5)*.7+v*.5; break; case 'stairs': d=Math.floor(u*7)+(1-v)*.8; break;
      case 'rows': d=o.j*.5+u*1.5; break; default: d=h1; }
    o.d=d; o.col=pal[Math.floor(hash(S.seed+o.i*7,o.j)*pal.length)]; });
  let lo=Infinity, hi=-Infinity; ch.forEach(o=>{ lo=Math.min(lo,o.d); hi=Math.max(hi,o.d); }); ch.forEach(o=>o.d=hi>lo?(o.d-lo)/(hi-lo):0);
  const len=N*clamp(+T.len||70,10,100)/100, half=len/2, hold=Math.min(len*.08,N*.04), ph=[];
  if(T.place==='through'){ const m0=N/2; ph.push(['cover',m0-half,m0-hold/2],['uncover',m0+hold/2,m0+half]); }
  else if(T.place==='reveal') ph.push(['uncover',0,half]);
  else if(T.place==='cover') ph.push(['cover',N-half,N]);
  else ph.push(['uncover',0,half],['cover',N-half,N]);
  const dirx=P==='wipeL'?-1:1, diry=P==='wipeU'?-1:P==='wipeD'||P==='rain'?1:0;
  return {ch,ph,startCovered:ph[0][0]==='uncover',dx:diry?0:dirx,dy:diry};
}

/* ------------------------------------------------------------------ the model for a look (cached) */
const MCACHE=new Map();
function model(S){ const k=JSON.stringify([S.seed,S.canvas,S.walk,S.gap,S.cubes,S.grid,S.sym,S.trans,S.hud]); let M=MCACHE.get(k); if(M) return M;
  const G=geo(S), fps=clamp(Math.round(S.canvas.fps)||30,1,120), N=Math.max(2,Math.round(clamp(+S.canvas.dur||6,.2,600)*fps)), reg=region(S,G);
  const blocks=S.walk.on?schedBlocks(S,G,N,reg):[];
  M={S:clone(S),G,N,fps,blocks,gaps:schedGaps(S,G,N,reg,blocks),cubes:schedCubes(S,G,N,reg),trans:schedTrans(S,G,N),wrap:!(S.walk.on&&S.walk.cycle==='onlyon')};
  MCACHE.set(k,M); if(MCACHE.size>40) MCACHE.delete(MCACHE.keys().next().value); return M; }

/* ------------------------------------------------------------------ drawing (g is in canvas pixels: 0..W, 0..H) */
const hudO=(M,gap,color)=>({seed:M.S.seed%9973,density:gap?M.S.gap.density:M.S.hud.density,size:Math.round(clamp(+M.S.hud.size||9,4,40)*M.G.k*10)/10,textColor:color,fps:M.fps,live:!!M.S.hud.live,gap:!!gap});
const bgOf=S=>S.canvas.bg==='none'?'#1F1F1F':S.canvas.bg;
function textCol(M,e){ const c=M.S.hud.color; if(c==='auto') return e.fill==='solid'?contrast(e.col):e.col; if(e.fill==='solid'&&Math.abs(lum(c)-lum(e.col))<.12) return contrast(e.col); return c; }
function paint(g,M,t){
  const S=M.S, G=M.G;
  if(S.canvas.bg!=='none'){ g.fillStyle=S.canvas.bg; g.fillRect(0,0,G.W,G.H); }
  drawGrid(g,M,t);
  if(M.gaps.length) drawGaps(g,M,t);
  if(M.cubes&&S.cubes.layer==='under') drawCubes(g,M,t);
  drawBlocks(g,M,t);
  if(M.cubes&&S.cubes.layer!=='under') drawCubes(g,M,t);
  if(M.trans) drawTrans(g,M,t);
}
function drawGrid(g,M,t){
  const S=M.S, Gd=S.grid, G=M.G, N=M.N, u=t/N; if(!Gd.on) return;
  let A=clamp(+Gd.op||100,0,100)/100; const an=Gd.anim, lw=Math.max(1,G.k), col=Gd.color, hl=shade(col,.45);
  if(an==='pulse') A*=.35+.65*(.5+.5*Math.cos(2*Math.PI*u*2));
  const env=an==='draw'||an==='build'?Math.min(clamp(u/.16,0,1),clamp((1-u)/.16,0,1)):1;
  const xs=[], ys=[]; for(let c=G.cA;c<=G.cB+1;c++) xs.push(G.x0+c*G.p-G.gut/2); for(let r=1;r<G.R;r++) ys.push(r*G.p-G.gut/2);
  g.save(); g.globalAlpha=A; g.strokeStyle=col; g.fillStyle=col; g.lineWidth=lw;
  const st=Gd.style;
  if(st==='lines'){ g.beginPath();
    xs.forEach((x,i)=>{ const v=an==='draw'?E.io(clamp(env*1.7-i/xs.length*.7,0,1)):an==='build'?(hash(i,91)<env?1:0):1; if(v>0){ g.moveTo(x,0); g.lineTo(x,G.H*v); } });
    ys.forEach((y,i)=>{ const v=an==='draw'?E.io(clamp(env*1.7-i/ys.length*.7,0,1)):an==='build'?(hash(i,92)<env?1:0):1; if(v>0){ g.moveTo(0,y); g.lineTo(G.W*v,y); } });
    g.stroke(); }
  else if(st==='crosses'||st==='dots'){ const a=st==='crosses'?Math.max(3,Math.min(G.s*.09,14*G.k)):Math.max(1.5,2.2*G.k);
    ys.forEach((y,j)=>xs.forEach((x,i)=>{ const v=an==='build'||an==='draw'?(hash(i*131+j,93)<env?1:0):1; if(!v) return;
      if(st==='crosses'){ g.fillRect(x-a,y-lw/2,2*a,lw); g.fillRect(x-lw/2,y-a,lw,2*a); } else g.fillRect(x-a,y-a,2*a,2*a); })); }
  else if(st==='cells'){ g.globalAlpha=A*.22; for(let r=0;r<G.R;r++) for(let c=G.cA;c<=G.cB;c++){ const v=an==='build'||an==='draw'?(hash(c*131+r,94)<env?1:0):1; if(!v) continue; const q=cell(G,c,r,1,1); g.fillRect(q.x,q.y,q.w,q.h); } }
  // animated cells over the grid
  if(an==='scan'||an==='flicker'||an==='ripple'||an==='wave'){ g.fillStyle=hl; const cx=G.W/2, cy=G.H/2, cols=G.cB-G.cA+1, sc=fract(u*2)*(cols+8)-4;
    for(let r=0;r<G.R;r++) for(let c=G.cA;c<=G.cB;c++){ let a=0; const q=cell(G,c,r,1,1);
      if(an==='scan'){ const d=Math.abs(c-G.cA-sc); a=d<3?Math.pow(1-d/3,2)*.5:0; }
      else if(an==='flicker'){ const ph=hash(c*131+r,95), on=hash(c*7+r,96)<.22; if(on){ const e=mod(t-ph*N,N/2); a=e<5?.55*(1-e/5):0; } }
      else if(an==='ripple'){ const d=Math.max(Math.abs(q.x+q.w/2-cx),Math.abs(q.y+q.h/2-cy))/G.p, f=fract(d*.14-u*2); a=f<.18?Math.pow(1-f/.18,2)*.5:0; }
      else { const f=fract((c+r)*.07-u*2); a=f<.25?Math.pow(1-f/.25,2)*.42:0; }
      if(a>.01){ g.globalAlpha=A*a; g.fillRect(q.x,q.y,q.w,q.h); } } }
  g.restore();
}
function wipeRect(q,dx,dy,k,leaving){
  if(dy){ if(dy<0) return leaving?{x:q.x,y:q.y,w:q.w,h:q.h*(1-k)}:{x:q.x,y:q.y+q.h*(1-k),w:q.w,h:q.h*k};
    return leaving?{x:q.x,y:q.y+q.h*k,w:q.w,h:q.h*(1-k)}:{x:q.x,y:q.y,w:q.w,h:q.h*k}; }
  if(dx<0) return leaving?{x:q.x,y:q.y,w:q.w*(1-k),h:q.h}:{x:q.x+q.w*(1-k),y:q.y,w:q.w*k,h:q.h};
  return leaving?{x:q.x+q.w*k,y:q.y,w:q.w*(1-k),h:q.h}:{x:q.x,y:q.y,w:q.w*k,h:q.h};
}
function pixelRects(e,frac){ const nx=e.w*3, ny=e.h*3, n=nx*ny;
  if(!e.px){ e.px=[]; for(let j=0;j<n;j++) e.px.push(j); e.px.sort((a,b)=>hash(e.id*97+a,3)-hash(e.id*97+b,3)); }
  const m=Math.round(clamp(frac,0,1)*n), q=e.q, sw=q.w/nx, sh=q.h/ny, out=[];
  for(let k=0;k<m;k++){ const j=e.px[k], i=j%nx, r=Math.floor(j/nx); out.push({x:q.x+i*sw,y:q.y+r*sh,w:sw+.6,h:sh+.6}); } return out; }
function traceRect(g,q,lw,v){ const x=q.x+lw/2, y=q.y+lw/2, w=q.w-lw, h=q.h-lw, P=2*(w+h); let L=clamp(v,0,1)*P; if(L<=0) return;
  g.beginPath(); g.moveTo(x,y); const seg=[[x+w,y],[x+w,y+h],[x,y+h],[x,y]]; let px=x, py=y;
  for(const s of seg){ const d=Math.abs(s[0]-px)+Math.abs(s[1]-py); if(L>=d){ g.lineTo(s[0],s[1]); L-=d; px=s[0]; py=s[1]; } else { const f=L/Math.max(1e-6,d); g.lineTo(px+(s[0]-px)*f,py+(s[1]-py)*f); break; } }
  g.stroke(); }
function paintBlock(g,M,e,trace){
  const q=e.q, lw=Math.max(1.5,2*M.G.k); g.fillStyle=e.col; g.strokeStyle=e.col; g.lineWidth=lw;
  /* trace: the outline draws round, then turns into the block's own fill (solid fills in, corners / none let the line go) */
  if(trace!=null){ const a0=g.globalAlpha, k=clamp((trace-.6)/.4,0,1), keep=e.fill==='outline'||e.fill==='solid';
    g.globalAlpha=a0*(keep?1:1-k); traceRect(g,q,lw,trace/.6);
    if(k>0&&e.fill!=='outline'&&e.fill!=='none'){ g.globalAlpha=a0*k; paintBlock(g,M,e,null); }
    g.globalAlpha=a0; return; }
  if(e.fill==='solid') g.fillRect(q.x,q.y,q.w,q.h);
  else if(e.fill==='outline') g.strokeRect(q.x+lw/2,q.y+lw/2,q.w-lw,q.h-lw);
  else if(e.fill==='corners'){ const a=Math.min(q.w,q.h)*.22, x0=q.x+lw/2, y0=q.y+lw/2, x1=q.x+q.w-lw/2, y1=q.y+q.h-lw/2; g.beginPath();
    g.moveTo(x0,y0+a); g.lineTo(x0,y0); g.lineTo(x0+a,y0); g.moveTo(x1-a,y0); g.lineTo(x1,y0); g.lineTo(x1,y0+a);
    g.moveTo(x1,y1-a); g.lineTo(x1,y1); g.lineTo(x1-a,y1); g.moveTo(x0+a,y1); g.lineTo(x0,y1); g.lineTo(x0,y1-a); g.stroke(); }
}
function drawBlockEv(g,M,e,tt){
  const a=e.dIn>0?clamp((tt-e.tOn)/e.dIn,0,1):1, x=isFinite(e.tOff)?(e.dOut>0?clamp((tt-e.tOff)/e.dOut,0,1):(tt>=e.tOff?1:0)):0;
  const leaving=x>0, sty=leaving?e.outS:e.inS, q=e.q;
  let alpha=1, clip=null, sc=1, oy=0, trace=null;
  switch(sty){
    case 'wipe': clip=[wipeRect(q,e.dx,e.dy,leaving?E.in(x):E.out(a),leaving)]; break;
    case 'pop': if(leaving) return; break;
    case 'scale': sc=leaving?1-E.in(x):E.out(a); if(sc<=.002) return; break;
    case 'fade': alpha=leaving?1-x:a; break;
    case 'drop': { const k=leaving?E.in(x):E.out(a), s=e.dy>0?-1:1; oy=leaving?s*k*q.h*.5:-s*(1-k)*q.h*.5; alpha=leaving?1-k:k; break; }
    case 'pixels': clip=pixelRects(e,leaving?1-x:a); if(!clip.length) return; break;
    case 'trace': trace=leaving?1-x:a; if(trace>=1) trace=null; break;
    case 'flicker': { const u=leaving?1-x:a; if(u<1&&hash(e.id*31+Math.floor(tt*.5),7)>u*.9) return; break; }
  }
  if(alpha<=.002) return;
  g.save(); g.globalAlpha*=alpha;
  if(sc!==1){ const cx=q.x+q.w/2, cy=q.y+q.h/2; g.translate(cx,cy); g.scale(sc,sc); g.translate(-cx,-cy); }
  if(oy) g.translate(0,oy);
  if(clip){ g.beginPath(); clip.forEach(r=>g.rect(r.x,r.y,Math.max(0,r.w),Math.max(0,r.h))); g.clip(); }
  paintBlock(g,M,e,trace);
  if(M.S.hud.on&&(trace==null||trace>.6)){ try{
      if(!e.items){ const tc=textCol(M,e); e.items=API.hudItems({id:e.id,c:e.c,r:e.r,w:e.w,h:e.h,color:e.fill==='solid'?e.col:bgOf(M.S),fillSeed:M.S.seed%997},q,hudO(M,false,tc)); e.tc=tc; }
      if(e.items.length) API.drawHud(g,e.items,e.tOn+e.dIn*.5,tt,g.globalAlpha,isFinite(e.tOff)?e.tOff:null,hudO(M,false,e.tc));
    }catch(err){ e.items=[]; } }
  g.restore();
}
function drawBlocks(g,M,t){ const ks=M.wrap?[0,1,-1]:[0], N=M.N;
  M.blocks.forEach(e=>{ for(const k of ks){ const tt=t+k*N; if(tt>=e.tOn&&tt<e.tOff+e.dOut){ drawBlockEv(g,M,e,tt); break; } } }); }
function drawGaps(g,M,t){ const S=M.S, N=M.N, ks=M.wrap?[0,1,-1]:[0], col=S.gap.color||'#E6212F';
  M.gaps.forEach(e=>{ for(const k of ks){ const tt=t+k*N; if(tt>=e.tOn&&tt<e.tOff){ try{
        if(!e.items) e.items=API.hudItems({id:900000+e.id*7,c:e.c,r:e.r,w:e.w,h:e.h,color:col,fillSeed:S.seed%997},e.q,hudO(M,true,col));
        if(e.items.length) API.drawHud(g,e.items,e.tOn,tt,1,isFinite(e.tOff)?e.tOff:null,hudO(M,true,col));
      }catch(err){ e.items=[]; } break; } } }); }
function drawCube(g,x,y,s,col,style,k){
  if(style==='outline'){ const lw=Math.max(1.2,1.6*k); g.strokeStyle=col; g.lineWidth=lw; g.strokeRect(x+lw/2,y+lw/2,s-lw,s-lw); return; }
  if(style==='3d'){ const d=s*.3; g.fillStyle=shade(col,.28); g.beginPath(); g.moveTo(x,y); g.lineTo(x+d,y-d); g.lineTo(x+s+d,y-d); g.lineTo(x+s,y); g.closePath(); g.fill();
    g.fillStyle=shade(col,-.4); g.beginPath(); g.moveTo(x+s,y); g.lineTo(x+s+d,y-d); g.lineTo(x+s+d,y+s-d); g.lineTo(x+s,y+s); g.closePath(); g.fill(); }
  g.fillStyle=col; g.fillRect(x,y,s,s);
}
function drawCubes(g,M,t){ const C=M.cubes, G=M.G, S=M.S, steps=S.cubes.motion==='steps';
  C.cubes.forEach(c=>{ const p=cubePos(C,c,t,M.N,steps); if(!p||p[2]<=0) return; const s=C.sz*p[2], x=G.x0+p[0]*C.q+C.off+(C.sz-s)/2, y=G.y0+p[1]*C.q+C.off+(C.sz-s)/2;
    mirrorsPx(S,G,x,y,s,s).forEach(m=>drawCube(g,m[0],m[1],s,c.col,S.cubes.style,G.k)); }); }
function drawTrans(g,M,t){ const T=M.trans, S=M.S, G=M.G, ap=S.trans.appear;
  let cov=T.startCovered?1:0, phase=null; for(const p of T.ph){ if(t>=p[1]&&t<p[2]){ phase=p; break; } if(t>=p[2]) cov=p[0]==='cover'?1:0; }
  if(!phase&&!cov) return;
  T.ch.forEach(o=>{ let v=cov, leaving=false;
    if(phase){ const span=phase[2]-phase[1], w=span*.42, st=phase[1]+o.d*(span-w), k=clamp((t-st)/w,0,1); if(phase[0]==='cover') v=k; else { v=1-k; leaving=k>0; } }
    if(v<=0) return; const q={x:o.q.x,y:o.q.y,w:o.q.w+G.gut,h:o.q.h+G.gut}; g.fillStyle=o.col;
    if(v>=1||ap==='pop'){ if(ap==='pop'&&phase&&phase[0]==='uncover'&&v<1) return; g.fillRect(q.x,q.y,q.w,q.h); return; }
    if(ap==='scale'){ const s=E.out(v); g.fillRect(q.x+q.w*(1-s)/2,q.y+q.h*(1-s)/2,q.w*s,q.h*s); return; }
    if(ap==='fade'){ g.globalAlpha=v; g.fillRect(q.x,q.y,q.w,q.h); g.globalAlpha=1; return; }
    const r=wipeRect(q,T.dx,T.dy,leaving?E.in(1-v):E.out(v),leaving); g.fillRect(r.x,r.y,r.w,r.h); }); }

/* ------------------------------------------------------------------ randomizer */
const RAND={
  walk(s,r){ const W=s.walk; W.on=r()<.88; W.pattern=pickW(r,[['walk',5],['zigzag',2],['stairs',2],['snake',2],['dash',1],['scatter',2],['bars',1.2]]);
    const z=pick(r,[[3,1],[3,1],[3,1],[2,1],[4,1],[2,2],[1,1],[4,2],[6,2],[3,2]]); W.bw=z[0]; W.bh=z[1]; if(W.pattern==='bars'){ W.bw=pick(r,[1,1,2]); W.bh=1; }
    W.mix=r()<.22; W.lines=W.pattern==='scatter'||W.pattern==='bars'?1:pickW(r,[[1,6],[2,3],[3,1]]); W.dir=r()<.75?'ltr':'rtl';
    W.cycle=pickW(r,[['onoff',5],['stream',3],['flicker',2]]); W.cycles=W.cycle==='flicker'?pick(r,[1,2,3]):pickW(r,[[1,6],[2,3],[3,1]]);
    W.pace=Math.round(28+r()*16); W.order=W.pattern==='scatter'?pickW(r,[['random',3],['center',2],['walk',1]]):pickW(r,[['walk',7],['center',1],['random',1]]);
    W.appear=pickW(r,[['wipe',6],['pop',2],['pixels',2],['scale',1.5],['drop',1],['trace',1.5],['flicker',1],['fade',.8]]);
    W.exit=r()<.55?W.appear:pickW(r,[['wipe',5],['pop',2],['pixels',2],['scale',1.5],['drop',1],['flicker',1],['fade',1.5]]); if(W.exit==='trace') W.exit='fade';
    W.exitOrder=pickW(r,[['same',6],['reverse',2],['all',1],['random',1]]);
    W.fill=pickW(r,[['solid',7],['outline',2],['corners',1.4],['mix',2],['none',.8]]); W.color=pickW(r,[['red',6],['reds',2],['brand',2],['blue',.6],['white',1],['slate',.8]]); },
  hud(s,r){ const H=s.hud; H.on=r()<.75; H.density=pickW(r,[['light',2],['medium',3],['busy',1.5]]); H.size=pick(r,[8,9,9,10,11]); H.color='auto'; H.live=r()<.7; },
  gap(s,r){ const G=s.gap; G.on=r()<.42; G.amount=2+Math.floor(r()*6); G.density=pick(r,['light','medium']); G.color=pickW(r,[['#E6212F',4],['#A2AFB2',2],['#EBF0FA',1]]); },
  cubes(s,r){ const C=s.cubes; C.on=r()<.38; C.mode=pickW(r,[['hop',3],['stream',2.5],['rain',1],['blink',2],['orbit',1.4]]); C.count=C.mode==='orbit'?pick(r,[8,12,16]):Math.round(6+r()*26);
    C.size=pickW(r,[[1,1],[2,3],[3,2],[4,1]]); C.style=pickW(r,[['solid',5],['outline',1.5],['3d',2]]); C.motion=r()<.35?'steps':'smooth'; C.layer=r()<.8?'over':'under'; C.color=pickW(r,[['red',4],['white',2],['brand',2],['slate',1]]); },
  grid(s,r){ const G=s.grid; G.on=r()<.85; G.style=pickW(r,[['lines',5],['crosses',2.5],['dots',1.5],['cells',1]]); const loopy=!s.walk.on||s.walk.cycle==='onoff'||s.walk.cycle==='onlyon';
    G.anim=pickW(r,[['none',5],['draw',loopy?2:0],['build',loopy?1:0],['scan',1.5],['pulse',1],['flicker',1.2],['ripple',1.2],['wave',1]]);
    G.color=pickW(r,[['#3B484B',6],['#2A2F31',2],['#A2AFB2',1],['#E6212F',.5]]); G.op=G.color==='#3B484B'||G.color==='#2A2F31'?100:Math.round(30+r()*40); },
  sym(s,r){ s.sym.mode=pickW(r,[['none',7],['x',2.5],['y',1],['quad',1],['rot',1]]); },
  trans(s,r){ const T=s.trans; T.on=r()<.18; T.pattern=pick(r,TRANS)[0]; T.place=pickW(r,[['through',3],['both',1.5],['reveal',1],['cover',1]]); T.len=Math.round(40+r()*50);
    T.cell=pickW(r,[[1,4],[2,2],['block',1]]); T.appear=pickW(r,[['pop',3],['scale',2],['wipe',2],['fade',1]]); T.color=pickW(r,[['red',5],['reds',2],['brand',1.5],['dark',1],['white',1]]); }
};
const SECS=['walk','hud','gap','cubes','grid','sym','trans'];
function randomize(S0,only){ const s=clone(S0), r=rng((Date.now()^Math.floor(Math.random()*1e9))>>>0); s.seed=1+Math.floor(r()*99999);
  (only?[only]:SECS).forEach(k=>{ if(only||!s.lock[k]) RAND[k](s,r); });
  if(only&&s[only]&&'on' in s[only]) s[only].on=true;
  if(!only){ if(s.walk.on&&s.walk.fill==='none'&&!s.hud.on) s.walk.fill='solid';
    if(!s.walk.on&&!s.cubes.on&&!s.trans.on&&!s.lock.walk) s.walk.on=true;
    if(s.trans.on&&s.trans.place==='through'&&!s.lock.walk&&r()<.4) s.walk.on=false; }
  return s; }

/* ------------------------------------------------------------------ presets */
const OFF={walk:{on:false},hud:{on:false},gap:{on:false},cubes:{on:false},sym:{mode:'none'},trans:{on:false}};
const PRESETS=[
  ['Walk on / off',{walk:{on:true,pattern:'walk',cycle:'onoff',cycles:1,order:'walk',appear:'wipe',exit:'wipe',exitOrder:'same',fill:'solid',lines:1,mix:false},hud:{on:true},grid:{on:true,style:'lines',anim:'none'}}],
  ['HUD overlay',{walk:{on:true,pattern:'scatter',cycle:'flicker',cycles:2,fill:'corners',appear:'trace',exit:'fade',order:'random'},hud:{on:true,density:'busy'},gap:{on:true,amount:6},grid:{on:true,style:'crosses',anim:'none'}}],
  ['Stream',{walk:{on:true,pattern:'walk',cycle:'stream',cycles:2,appear:'wipe',exit:'wipe',fill:'solid',lines:1},hud:{on:true},grid:{on:true,style:'lines',anim:'none'}}],
  ['Grid loop',{gap:{on:true,amount:5},cubes:{on:true,mode:'blink',count:24,size:1,style:'solid',color:'red'},grid:{on:true,style:'cells',anim:'ripple'}}],
  ['Cubes',{cubes:{on:true,mode:'hop',count:22,size:2,style:'3d',motion:'smooth',color:'red'},grid:{on:true,style:'dots',anim:'none'}}],
  ['Mirror',{walk:{on:true,pattern:'zigzag',cycle:'onoff',fill:'solid',appear:'wipe',exit:'wipe'},hud:{on:true},cubes:{on:true,mode:'orbit',count:12,size:3,style:'solid'},grid:{on:true,style:'lines',anim:'none'},sym:{mode:'x'}}],
  ['Bars',{walk:{on:true,pattern:'bars',cycle:'onoff',order:'walk',appear:'wipe',exit:'wipe',exitOrder:'reverse',fill:'solid',bw:1,bh:1,mix:false},hud:{on:true,density:'light'},grid:{on:true,style:'lines',anim:'none'}}],
  ['Transition',{grid:{on:false},trans:{on:true,place:'through',len:85,cell:1,appear:'pop'}}]
];

/* ------------------------------------------------------------------ state, history, saving */
let ST=norm(store.get('gb.studio',null));
const HIST={a:[],i:-1}; let saveT=0, histT=0;
function pushHist(){ const s=JSON.stringify(ST); if(HIST.a[HIST.i]===s) return; HIST.a=HIST.a.slice(0,HIST.i+1); HIST.a.push(s); if(HIST.a.length>80) HIST.a.shift(); HIST.i=HIST.a.length-1; updHist(); }
function goHist(d){ const j=HIST.i+d; if(j<0||j>=HIST.a.length) return; HIST.i=j; ST=norm(JSON.parse(HIST.a[j])); changed({hist:false}); updHist(); }
function updHist(){ $('#stBack').disabled=HIST.i<=0; $('#stFwd').disabled=HIST.i>=HIST.a.length-1; }
function setLook(s){ ST=norm(s); changed({hist:'now'}); }
function changed(o){ o=o||{}; clearTimeout(saveT); saveT=setTimeout(()=>store.set('gb.studio',ST),300);
  if(o.hist==='now') pushHist(); else if(o.hist!==false){ clearTimeout(histT); histT=setTimeout(pushHist,450); }
  const M=model(ST); if(T.t>=M.N) T.t=T.t%M.N; fit(); syncSide(); updRecipe(); }

/* ------------------------------------------------------------------ preview */
const cv=$('#stCv'), stage=$('#stStage'), ctx=cv.getContext('2d'), VW={sc:1,ox:0,oy:0,dpr:1,cw:0,ch:0};
const T={t:0,playing:false,last:0,raf:0};
let checkerPat=null;
function checker(g){ if(checkerPat) return checkerPat; const c=document.createElement('canvas'); c.width=c.height=16; const x=c.getContext('2d'); x.fillStyle='#2a2a2e'; x.fillRect(0,0,16,16); x.fillStyle='#202023'; x.fillRect(0,0,8,8); x.fillRect(8,8,8,8); checkerPat=g.createPattern(c,'repeat'); return checkerPat; }
function fit(){ const r=stage.getBoundingClientRect(); if(!r.width||!r.height) return; VW.dpr=window.devicePixelRatio||1; VW.cw=r.width; VW.ch=r.height;
  const w=Math.max(1,Math.round(r.width*VW.dpr)), h=Math.max(1,Math.round(r.height*VW.dpr)); if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; }
  const G=geo(ST), pad=Math.max(14,Math.min(36,r.width*.035)); VW.sc=Math.max(.01,Math.min((r.width-2*pad)/G.W,(r.height-2*pad)/G.H)); VW.ox=(r.width-G.W*VW.sc)/2; VW.oy=(r.height-G.H*VW.sc)/2; draw(); }
function draw(){ const M=model(ST), G=M.G, d=VW.dpr;
  ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle='#0c0c0e'; ctx.fillRect(0,0,cv.width,cv.height);
  const fx=VW.ox*d, fy=VW.oy*d, fw=G.W*VW.sc*d, fh=G.H*VW.sc*d;
  if(ST.canvas.bg==='none'){ ctx.fillStyle=$('#stChecker').checked?checker(ctx):'#000'; ctx.fillRect(fx,fy,fw,fh); }
  ctx.save(); ctx.beginPath(); ctx.rect(fx,fy,fw,fh); ctx.clip(); ctx.setTransform(VW.sc*d,0,0,VW.sc*d,fx,fy);
  try{ paint(ctx,M,T.t); }catch(e){ console.error(e); }
  ctx.restore(); ctx.setTransform(1,0,0,1,0,0); ctx.strokeStyle='rgba(255,255,255,.22)'; ctx.lineWidth=1; ctx.strokeRect(fx-.5,fy-.5,fw+1,fh+1);
  const f=Math.floor(T.t); $('#stTc').textContent=(T.t/M.fps).toFixed(2)+'s · f'+f+' / '+M.N; const sb=$('#stScrub'); if(+sb.max!==M.N-1) sb.max=M.N-1; if(!T.scrubbing) sb.value=f;
  $('#stSizeTag').textContent=G.W+' × '+G.H+' · '+M.fps+' fps · '+(M.N/M.fps).toFixed(1)+'s loop'; }
function tick(ts){ if(!T.playing) return; const M=model(ST); if(T.last) T.t=(T.t+(ts-T.last)/1000*M.fps)%M.N; T.last=ts; draw(); T.raf=requestAnimationFrame(tick); }
function play(on){ if(on==null) on=!T.playing; T.playing=!!on&&isOn(); cancelAnimationFrame(T.raf); T.last=0; if(T.playing) T.raf=requestAnimationFrame(tick);
  $('#stIcoPlay').innerHTML=T.playing?'<path d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/>':'<path d="M4 2.5v11l9-5.5z"/>'; }

/* ------------------------------------------------------------------ variations strip */
let VARS=[], hoverV=null;
function thumbT(M){ const S=M.S; if(S.trans.on&&S.trans.place==='through'&&!S.walk.on) return M.N*.3; if(S.walk.on&&(S.walk.cycle==='onoff'||S.walk.cycle==='onlyon')){ const K=S.walk.cycle==='onlyon'?1:Math.max(1,S.walk.cycles|0); return M.N/K*.5; } return M.N*.4; }
function drawThumb(v,t){ const M=model(v.S), G=M.G, c=v.cv, g=c.getContext('2d'), k=c.width/G.W;
  g.setTransform(1,0,0,1,0,0); g.fillStyle=v.S.canvas.bg==='none'?'#141416':v.S.canvas.bg; g.fillRect(0,0,c.width,c.height); g.setTransform(k,0,0,k,0,0);
  try{ paint(g,M,t==null?thumbT(M):t); }catch(e){} }
function makeVars(){ const box=$('#stVars'); const G=geo(ST), th=64, tw=Math.round(clamp(th*G.W/G.H,40,150)), d=window.devicePixelRatio||1;
  VARS=[]; for(let i=0;i<6;i++){ const S=randomize(ST); VARS.push({S}); }
  box.innerHTML='<span class="lab">Try</span>'+VARS.map((v,i)=>`<button class="st-var" data-var="${i}" title="Use this look (hover to play it)"><canvas width="${tw*d}" height="${th*d}" style="width:${tw}px;height:${th}px"></canvas><span>${esc(recipe(v.S,true))}</span></button>`).join('')+
    '<button class="btn ghost" id="stMoreVars" title="Six more random looks (V)">More ↻</button>';
  $$('.st-var',box).forEach((b,i)=>{ VARS[i].cv=$('canvas',b); drawThumb(VARS[i]); }); }
function hoverLoop(){ if(!hoverV) return; const M=model(hoverV.S); hoverV.t=((hoverV.t||0)+M.fps/60)%M.N; drawThumb(hoverV,hoverV.t); requestAnimationFrame(hoverLoop); }

/* ------------------------------------------------------------------ recipe line */
function recipe(S,short){ const p=[];
  if(S.walk.on){ const W=S.walk; p.push(nameOf(PATTERNS,W.pattern)+(W.pattern==='bars'?'':' '+W.bw+'×'+W.bh)+(W.mix?' mixed':''));
    if(!short){ p.push(nameOf(CYCLES,W.cycle)+(W.cycle!=='onlyon'&&W.cycles>1?' ×'+W.cycles:'')); p.push(nameOf(STYLES,W.appear)+' in, '+nameOf(STYLES,W.exit).toLowerCase()+' out'); }
    if(W.fill!=='solid') p.push({outline:'outline',corners:'corners',mix:'mixed fill',none:'no fill'}[W.fill]); }
  if(S.hud.on&&S.walk.on) p.push('HUD'); if(S.gap.on) p.push(short?'Text':'Text between');
  if(S.cubes.on) p.push('Cubes'+(short?'':' · '+nameOf(CUBE_MODES,S.cubes.mode).toLowerCase()));
  if(S.grid.on&&S.grid.anim!=='none') p.push('Grid '+S.grid.anim);
  if(S.sym.mode!=='none') p.push(nameOf(SYMS,S.sym.mode));
  if(S.trans.on) p.push(nameOf(TRANS,S.trans.pattern));
  return p.join(' · ')||'Empty'; }
function updRecipe(){ $('#stRecipe').textContent=recipe(ST)+'  ·  seed '+ST.seed; }

/* ------------------------------------------------------------------ side panel (built from this list) */
const UI=[
  {k:'canvas',t:'Canvas',f:[
    {p:'canvas.size',t:'Size',type:'select',opts:SIZES},
    {p:'canvas.w',t:'Width',type:'num',min:16,max:8192,step:2,unit:'px',show:s=>s.canvas.size==='custom'},
    {p:'canvas.h',t:'Height',type:'num',min:16,max:8192,step:2,unit:'px',show:s=>s.canvas.size==='custom'},
    {p:'canvas.dur',t:'Loop length',type:'num',min:.5,max:120,step:.5,unit:'s',tip:'Everything loops seamlessly over this length'},
    {p:'canvas.fps',t:'Frame rate',type:'seg',opts:[[24,'24'],[25,'25'],[30,'30'],[60,'60']]},
    {p:'canvas.bg',t:'Background',type:'seg',opts:[['none','Clear'],['#1F1F1F','Dark'],['#121212','Black'],['#EBF0FA','Light'],['#E6212F','Red']],tip:'Clear = transparent in MOV and PNG'}]},
  {k:'walk',t:'Block walk',on:'walk.on',f:[
    {p:'walk.pattern',t:'Pattern',type:'grid',opts:PATTERNS},
    {p:'walk.bw',t:'Block width',type:'num',min:1,max:12,step:1,unit:'cells'},
    {p:'walk.bh',t:'Block height',type:'num',min:1,max:8,step:1,unit:'cells'},
    {p:'walk.mix',t:'',type:'check',label:'Mix block sizes'},
    {p:'walk.lines',t:'Lines',type:'seg',opts:[[1,'1'],[2,'2'],[3,'3']],show:s=>s.walk.pattern!=='scatter'&&s.walk.pattern!=='bars'},
    {p:'walk.dir',t:'Direction',type:'seg',opts:[['ltr','Left → right'],['rtl','Right → left']]},
    {p:'walk.cycle',t:'Loop',type:'seg',opts:CYCLES,tip:'On → off: starts and ends empty. Stream: a line that never stops walking. Blink: blocks pop on and off. On, stay: walks on and holds (an intro, not a loop)'},
    {p:'walk.cycles',t:'Times a loop',type:'seg',opts:[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×']],show:s=>s.walk.cycle!=='onlyon'},
    {p:'walk.pace',t:'Walk time',type:'range',min:10,max:46,step:1,unit:'%',tip:'How much of the loop the walk on (and off) takes'},
    {p:'walk.order',t:'Order on',type:'seg',opts:[['walk','Walk'],['random','Random'],['center','Centre out'],['all','All']]},
    {p:'walk.appear',t:'Appear',type:'grid',opts:STYLES},
    {p:'walk.exit',t:'Leave',type:'grid',opts:STYLES.filter(x=>x[0]!=='trace').concat([['trace','Trace']]),show:s=>s.walk.cycle!=='onlyon'},
    {p:'walk.exitOrder',t:'Order off',type:'seg',opts:[['same','Walk off'],['reverse','Reverse'],['all','Together'],['random','Random']],show:s=>s.walk.cycle==='onoff'},
    {p:'walk.fill',t:'Fill',type:'seg',opts:[['solid','Solid'],['outline','Outline'],['corners','Corners'],['mix','Mix'],['none','None']]},
    {p:'walk.color',t:'Colour',type:'pal',opts:PAL_OPTS}]},
  {k:'hud',t:'HUD text in blocks',on:'hud.on',f:[
    {p:'hud.density',t:'Amount',type:'seg',opts:[['light','Light'],['medium','Medium'],['busy','Busy']]},
    {p:'hud.size',t:'Text size',type:'range',min:6,max:24,step:1,unit:'px',tip:'At 1080 — scales with the canvas'},
    {p:'hud.color',t:'Text colour',type:'seg',opts:[['auto','Auto'],['#EBF0FA','White'],['#121212','Black'],['#E6212F','Red'],['#A2AFB2','Slate']]},
    {p:'hud.live',t:'',type:'check',label:'Live: numbers tick, hashes scramble'},
    {note:'The HUD look (modules, graphs, font) comes from the Builder’s Content › Text HUD tab.'}]},
  {k:'gap',t:'Text between blocks',on:'gap.on',f:[
    {p:'gap.amount',t:'Areas',type:'range',min:1,max:14,step:1,unit:''},
    {p:'gap.density',t:'Amount',type:'seg',opts:[['light','Light'],['medium','Medium'],['busy','Busy']]},
    {p:'gap.color',t:'Colour',type:'swatch',opts:[['#E6212F','Red'],['#A2AFB2','Slate'],['#EBF0FA','White'],['#3B484B','Steel'],['#121212','Black']]}]},
  {k:'cubes',t:'Cubes',on:'cubes.on',f:[
    {p:'cubes.mode',t:'Motion',type:'seg',opts:CUBE_MODES},
    {p:'cubes.count',t:'How many',type:'range',min:1,max:80,step:1,unit:''},
    {p:'cubes.size',t:'Size',type:'seg',opts:[[1,'1 cell'],[2,'½'],[3,'⅓'],[4,'¼']]},
    {p:'cubes.style',t:'Style',type:'seg',opts:[['solid','Solid'],['outline','Outline'],['3d','3D cube']]},
    {p:'cubes.motion',t:'Moves',type:'seg',opts:[['smooth','Smooth'],['steps','Cell by cell']]},
    {p:'cubes.layer',t:'Layer',type:'seg',opts:[['over','Over blocks'],['under','Under blocks']]},
    {p:'cubes.color',t:'Colour',type:'pal',opts:PAL_OPTS}]},
  {k:'grid',t:'Grid',on:'grid.on',f:[
    {p:'grid.style',t:'Style',type:'seg',opts:[['lines','Lines'],['crosses','Crosses'],['dots','Dots'],['cells','Cells']]},
    {p:'grid.anim',t:'Animation',type:'grid',opts:[['none','None'],['draw','Draw on'],['build','Build'],['scan','Scan'],['pulse','Pulse'],['flicker','Flicker'],['ripple','Ripple'],['wave','Wave']]},
    {p:'grid.rows',t:'Rows',type:'seg',opts:[[0,'Auto'],[5,'5'],[7,'7'],[9,'9'],[12,'12'],[16,'16']]},
    {p:'grid.color',t:'Colour',type:'swatch',opts:[['#3B484B','Steel'],['#2A2F31','Dim'],['#A2AFB2','Slate'],['#E6212F','Red'],['#EBF0FA','White']]},
    {p:'grid.op',t:'Opacity',type:'range',min:5,max:100,step:1,unit:'%'}]},
  {k:'sym',t:'Symmetry',f:[
    {p:'sym.mode',t:'Mirror',type:'grid',opts:SYMS,cols:3},
    {note:'Made in one half (or quarter) and mirrored. Text stays readable.'}]},
  {k:'trans',t:'Transition',on:'trans.on',f:[
    {p:'trans.pattern',t:'Pattern',type:'grid',opts:TRANS,cols:3},
    {p:'trans.place',t:'When',type:'seg',opts:[['through','Pass-through'],['reveal','Reveal'],['cover','Cover'],['both','Both ends']],tip:'Pass-through: covers then clears mid-loop (a cut transition). Reveal: starts covered. Cover: ends covered. Both ends: a seamless loop that hides at the seam'},
    {p:'trans.len',t:'Length',type:'range',min:10,max:100,step:1,unit:'%'},
    {p:'trans.cell',t:'Chunk',type:'seg',opts:[[1,'1 cell'],[2,'2 × 2'],[3,'3 × 3'],['block','Block size']]},
    {p:'trans.appear',t:'Each chunk',type:'seg',opts:[['pop','Pop'],['scale','Scale'],['wipe','Wipe'],['fade','Fade']]},
    {p:'trans.color',t:'Colour',type:'pal',opts:PAL_OPTS}]}
];
const FIELDS={}; UI.forEach(s=>s.f.forEach(f=>{ if(f.p) FIELDS[f.p]=f; }));
const ICO={lock:'<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>',
  dice:'<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2" y="2" width="12" height="12" rx="2.5"/><circle cx="5.5" cy="5.5" r=".9" fill="currentColor"/><circle cx="10.5" cy="10.5" r=".9" fill="currentColor"/><circle cx="8" cy="8" r=".9" fill="currentColor"/></svg>'};
function fieldHTML(f){
  if(f.note) return `<div class="note">${esc(f.note)}</div>`;
  const tip=f.tip?` title="${esc(f.tip)}"`:'', lab=`<span class="lbl"${tip}>${esc(f.t)}</span>`;
  let c='';
  if(f.type==='seg') c=`<div class="seg" data-p="${f.p}">${f.opts.map(o=>`<button data-v="${esc(o[0])}">${esc(o[1])}</button>`).join('')}</div>`;
  else if(f.type==='grid') c=`<div class="st-pgrid" data-p="${f.p}" style="grid-template-columns:repeat(${f.cols||4},1fr)">${f.opts.map(o=>`<button data-v="${esc(o[0])}" title="${esc(o[1])}">${esc(o[1])}</button>`).join('')}</div>`;
  else if(f.type==='pal') c=`<div class="st-pal" data-p="${f.p}">${f.opts.map(o=>`<button data-v="${o[0]}" title="${esc(o[1])}">${PALS[o[0]].slice(0,4).map(h=>`<i style="background:${h}"></i>`).join('')}</button>`).join('')}</div>`;
  else if(f.type==='swatch') c=`<div class="st-pal" data-p="${f.p}">${f.opts.map(o=>`<button data-v="${o[0]}" title="${esc(o[1])}"><i style="background:${o[0]}"></i></button>`).join('')}</div>`;
  else if(f.type==='num') c=`<div class="num"><button data-d="-1">−</button><input type="number" data-p="${f.p}" min="${f.min}" max="${f.max}" step="${f.step}"><span class="unit">${esc(f.unit||'')}</span><button data-d="1">+</button></div>`;
  else if(f.type==='range') c=`<div class="rv"><input type="range" data-p="${f.p}" min="${f.min}" max="${f.max}" step="${f.step}"><span data-rv="${f.p}"></span></div>`;
  else if(f.type==='select') c=`<select class="msel" data-p="${f.p}">${f.opts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`;
  else if(f.type==='check') return `<label class="check" data-row="${f.p}"><input type="checkbox" data-p="${f.p}"> ${esc(f.label)}</label>`;
  return `<div class="st-f" data-row="${f.p}">${lab}${c}</div>`;
}
let CLOSED=store.get('gb.studio.closed',{hud:false,gap:true,cubes:true,sym:true,trans:true});
function buildSide(){ $('#stSide').innerHTML=UI.map(s=>`<div class="st-sec${CLOSED[s.k]?' closed':''}" data-k="${s.k}"><div class="st-sec-h" data-tog="${s.k}"><span class="car">▼</span><span class="tt">${esc(s.t)}</span>${s.on?`<button class="st-sw" data-on="${s.on}" title="On / off"></button>`:''}${s.k!=='canvas'?`<button class="st-ib" data-lock="${s.k}" title="Lock: Randomize leaves this section alone">${ICO.lock}</button><button class="st-ib" data-dice="${s.k}" title="Randomize just this section">${ICO.dice}</button>`:''}</div><div class="st-sec-b">${s.f.map(fieldHTML).join('')}</div></div>`).join(''); }
function syncSide(){ const side=$('#stSide');
  UI.forEach(s=>{ const el=$(`.st-sec[data-k="${s.k}"]`,side); if(!el) return; const on=s.on?!!getP(ST,s.on):true; el.classList.toggle('off',!on);
    const sw=$('.st-sw',el); if(sw) sw.classList.toggle('on',on); const lk=$('[data-lock]',el); if(lk) lk.classList.toggle('on',!!ST.lock[s.k]);
    s.f.forEach(f=>{ if(!f.p) return; const v=getP(ST,f.p), row=$(`[data-row="${f.p}"]`,el); if(row&&f.show) row.hidden=!f.show(ST);
      if(f.type==='seg'||f.type==='grid'||f.type==='pal'||f.type==='swatch') $$(`[data-p="${f.p}"] [data-v]`,el).forEach(b=>b.classList.toggle('on',b.dataset.v===String(v)));
      else { const inp=$(`[data-p="${f.p}"]`,el); if(!inp||document.activeElement===inp) return; if(f.type==='check') inp.checked=!!v; else inp.value=v; if(f.type==='range'){ const sp=$(`[data-rv="${f.p}"]`,el); if(sp) sp.textContent=v+(f.unit||''); } } }); }); }
function typed(p,raw){ const f=FIELDS[p]; if(!f) return raw; if(f.opts){ const o=f.opts.find(x=>String(x[0])===String(raw)); return o?o[0]:raw; } if(f.type==='num'||f.type==='range'){ const n=+raw; return isFinite(n)?clamp(n,f.min,f.max):getP(ST,p); } return raw; }
function setVal(p,v){ setP(ST,p,v);
  if(p==='canvas.size'&&v!=='custom'){ const m=String(v).split('x'); ST.canvas.w=+m[0]; ST.canvas.h=+m[1]; }
  if(p==='walk.fill'&&v==='none'&&!ST.hud.on) API.toast('No fill: turn on HUD text so the blocks show something','ok');
  changed(); }
function sideEvents(){ const side=$('#stSide');
  side.addEventListener('click',e=>{ const t=e.target;
    const sw=t.closest('.st-sw'); if(sw){ setVal(sw.dataset.on,!getP(ST,sw.dataset.on)); return; }
    const lk=t.closest('[data-lock]'); if(lk){ ST.lock[lk.dataset.lock]=!ST.lock[lk.dataset.lock]; changed({hist:false}); return; }
    const dc=t.closest('[data-dice]'); if(dc){ const s=randomize(ST,dc.dataset.dice); s.seed=ST.seed; if(dc.dataset.dice==='walk') s.seed=1+Math.floor(Math.random()*99999); setLook(s); return; }
    const hd=t.closest('[data-tog]'); if(hd&&!t.closest('button')){ const k=hd.dataset.tog; CLOSED[k]=!CLOSED[k]; hd.parentElement.classList.toggle('closed',CLOSED[k]); store.set('gb.studio.closed',CLOSED); return; }
    const sb=t.closest('[data-p] [data-v]'); if(sb){ const p=sb.parentElement.dataset.p; setVal(p,typed(p,sb.dataset.v)); return; }
    const nb=t.closest('.num [data-d]'); if(nb){ const inp=$('input',nb.parentElement), f=FIELDS[inp.dataset.p]; setVal(inp.dataset.p,typed(inp.dataset.p,(+inp.value||0)+(+nb.dataset.d)*(f.step||1))); return; } });
  side.addEventListener('input',e=>{ const t=e.target; if(!t.dataset.p) return; const f=FIELDS[t.dataset.p]; if(f&&f.type==='range') setVal(t.dataset.p,typed(t.dataset.p,t.value)); });
  side.addEventListener('change',e=>{ const t=e.target; if(!t.dataset.p) return; const f=FIELDS[t.dataset.p]; if(!f||f.type==='range') return; setVal(t.dataset.p,f.type==='check'?t.checked:typed(t.dataset.p,t.value)); }); }

/* ------------------------------------------------------------------ presets and saved looks */
let LOOKS=store.get('gb.studio.looks',[]);
function renderChips(){ $('#stPresets').innerHTML=PRESETS.map((p,i)=>`<button class="st-chip" data-pre="${i}" title="Start from this — then Shuffle or Randomize">${esc(p[0])}</button>`).join('')+
  LOOKS.map((l,i)=>`<button class="st-chip mine" data-look="${i}" title="${esc(recipe(l.S))}">★ ${esc(l.name)}<span class="x" data-del="${i}" title="Remove">✕</span></button>`).join(''); }
function applyPreset(i){ const s=clone(ST); merge(s,clone(OFF)); merge(s,clone(PRESETS[i][1])); s.seed=1+Math.floor(Math.random()*99999); setLook(s); makeVars(); }

/* ------------------------------------------------------------------ export */
const XP=Object.assign({fmt:'mov',size:'1',loops:'1'},store.get('gb.studio.exp',{}));
function xSeg(id,v){ $$('#'+id+' [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===String(v))); }
function xInfo(){ const M=model(ST), k=+XP.size, mp4=XP.fmt==='mp4', W=mp4?Math.max(2,Math.round(M.G.W*k/2)*2):Math.round(M.G.W*k), H=mp4?Math.max(2,Math.round(M.G.H*k/2)*2):Math.round(M.G.H*k);
  $('#stxLoopsF').hidden=XP.fmt==='png';
  const fr=M.N*(+XP.loops||1), clear=ST.canvas.bg==='none';
  let t=`<b>${W} × ${H}</b> px`+(XP.fmt==='png'?` · frame ${Math.floor(T.t)}`:` · ${fr} frames · ${(fr/M.fps).toFixed(1)}s at ${M.fps} fps`);
  if(XP.fmt==='mp4'&&clear) t+='<br>The background is clear — MP4 has no transparency, so it comes out black. Use MOV with alpha to overlay it.';
  if(XP.fmt==='mov'&&clear) t+='<br>Transparent background: drop it over footage in After Effects or Premiere.';
  if(ST.walk.on&&ST.walk.cycle==='onlyon'&&XP.fmt!=='png') t+='<br><span style="color:#F5A524">“On, stay” walks on and holds — it isn’t a loop.</span>';
  if(XP.fmt==='mp4'&&typeof VideoEncoder==='undefined') t+='<br><span style="color:#F5A524">This browser / After Effects version can’t encode MP4 — use MOV with alpha, or the web app in Chrome.</span>';
  $('#stxInfo').innerHTML=t; $('#stxGo').disabled=XP.fmt==='mp4'&&typeof VideoEncoder==='undefined'; }
function xOpen(){ play(false); xSeg('stxFmt',XP.fmt); xSeg('stxSize',XP.size); xSeg('stxLoops',XP.loops); $('#stxBar').hidden=true; $('#stxGo').hidden=false; $('#stxCancel').textContent='Cancel'; xInfo(); $('#stExpModal').hidden=false; }
const XS={busy:false,cancel:false};
const xBytes=d=>d instanceof ArrayBuffer?new Uint8Array(d.slice(0)):new Uint8Array(d.buffer,d.byteOffset||0,d.byteLength).slice();
async function xRun(){
  const M=model(ST), G=M.G, fps=M.fps, k=+XP.size||1, fmt=XP.fmt, mp4=fmt==='mp4';
  const W=mp4?Math.max(2,Math.round(G.W*k/2)*2):Math.max(1,Math.round(G.W*k)), H=mp4?Math.max(2,Math.round(G.H*k/2)*2):Math.max(1,Math.round(G.H*k));
  const slug='studio-'+(ST.walk.on?ST.walk.pattern:ST.cubes.on?'cubes':ST.trans.on?'transition':'grid')+'-s'+ST.seed+'-'+W+'x'+H, name=API.projFile(slug,fmt);
  const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
  const frame=f=>{ g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,W,H); g.setTransform(W/G.W,0,0,H/G.H,0,0); paint(g,M,f%M.N);
    if(mp4&&ST.canvas.bg==='none'){ g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='destination-over'; g.fillStyle='#000'; g.fillRect(0,0,W,H); g.globalCompositeOperation='source-over'; } };
  if(fmt==='png'){ frame(Math.floor(T.t)); const bytes=new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer());
    const sink=await API.expSink(name); if(!sink) return; sink.write(bytes); await sink.close(); $('#stExpModal').hidden=true; API.toast(`${API.inAE?'Saved':'Exported'} ${name}`,'ok'); return; }
  const N=M.N*clamp(+XP.loops||1,1,8), sink=await API.expSink(name); if(!sink) return;
  const bar=$('#stxBar'), info=$('#stxInfo'), prog=(i,txt)=>{ bar.firstElementChild.style.width=Math.round(100*i/N)+'%'; info.textContent=txt||`Frame ${i} of ${N}`; };
  XS.busy=true; XS.cancel=false; bar.hidden=false; $('#stxGo').hidden=true; $('#stxCancel').textContent='Stop';
  let enc=null, err=null;
  try{ let mux;
    if(!mp4){ mux=GBMux.create({qt:true,width:W,height:H,fps,video:{codec:'png ',depth:32},sink:b=>sink.write(b),patch:(a,b)=>sink.patch(a,b)});
      for(let i=0;i<N;i++){ if(XS.cancel) throw new Error('stopped'); frame(i); const blob=await new Promise(r=>c.toBlob(r,'image/png')); mux.addVideo(new Uint8Array(await blob.arrayBuffer()),true); if(i%3===0){ prog(i); await new Promise(r=>setTimeout(r,0)); } } }
    else { const cands=W*H>1920*1088?['avc1.640033','avc1.4d0033','avc1.42e033']:['avc1.640028','avc1.4d0028','avc1.42e028']; let cfg=null;
      for(const cd of cands){ const t={codec:cd,width:W,height:H,bitrate:Math.round(W*H*fps*.25),framerate:fps,avc:{format:'avc'},latencyMode:'realtime'}; try{ const r=await VideoEncoder.isConfigSupported(t); if(r&&r.supported){ cfg=t; break; } }catch(e){} }
      if(!cfg) throw new Error('H.264 encoding isn’t available here — try MOV with alpha');
      const vq=[]; let vDesc=null; enc=new VideoEncoder({output:(ch,meta)=>{ if(meta&&meta.decoderConfig&&meta.decoderConfig.description&&!vDesc) vDesc=xBytes(meta.decoderConfig.description); const b=new Uint8Array(ch.byteLength); ch.copyTo(b); vq.push([b,ch.type==='key']); },error:e=>{ err=e; }});
      enc.configure(cfg); const vid={codec:'avc1',description:null}; mux=GBMux.create({qt:false,width:W,height:H,fps,video:vid,audio:null,sink:b=>sink.write(b),patch:(a,b)=>sink.patch(a,b)});
      const flushQ=()=>{ while(vq.length){ const x=vq.shift(); mux.addVideo(x[0],x[1]); } };
      for(let i=0;i<N;i++){ if(XS.cancel) throw new Error('stopped'); if(err) throw err; frame(i);
        const vf=new VideoFrame(c,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)}); enc.encode(vf,{keyFrame:i%Math.max(1,Math.round(fps*2))===0}); vf.close();
        while(enc.encodeQueueSize>4) await new Promise(r=>setTimeout(r,1)); vid.description=vDesc; flushQ(); if(i%3===0){ prog(i); await new Promise(r=>setTimeout(r,0)); } }
      await enc.flush(); vid.description=vDesc; flushQ(); if(!vDesc) throw new Error('the encoder gave no H.264 header'); }
    prog(N,'Finishing…'); mux.finish(); await sink.close(); API.toast(API.inAE?`Saved ${sink.path}`:`Exported ${name}`,'ok'); $('#stExpModal').hidden=true;
  }catch(e){ if(String(e&&e.message)==='stopped') API.toast('Export stopped'); else API.toast('Export failed: '+(e&&e.message||e),'err'); try{ if(API.inAE&&sink&&sink.close) await sink.close(); }catch(x){} }
  finally{ try{ enc&&enc.state!=='closed'&&enc.close(); }catch(x){} XS.busy=false; $('#stxBar').hidden=true; $('#stxGo').hidden=false; $('#stxCancel').textContent='Cancel'; }
}
$('#stExpModal').addEventListener('click',e=>{ const M=$('#stExpModal'), sb=e.target.closest('.seg [data-v]');
  if(sb&&!XS.busy){ const id=sb.parentElement.id, key={stxFmt:'fmt',stxSize:'size',stxLoops:'loops'}[id]; if(key){ XP[key]=sb.dataset.v; store.set('gb.studio.exp',XP); xSeg(id,sb.dataset.v); xInfo(); } return; }
  const b=e.target.closest('[data-sx]'); if(e.target===M&&!XS.busy){ M.hidden=true; return; } if(!b) return;
  if(b.dataset.sx==='cancel'){ if(XS.busy){ XS.cancel=true; return; } M.hidden=true; return; }
  if(b.dataset.sx==='go'&&!XS.busy) xRun(); });

/* ------------------------------------------------------------------ mode tabs, buttons, keys */
const isOn=()=>document.body.classList.contains('studio');
function setMode(m){ const st=m==='studio'; document.body.classList.toggle('studio',st); $$('#modeTabs [data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===m)); store.set('gb.mode',m);
  if(st){ API.builderPause(); API.hudReset(); MCACHE.clear(); requestAnimationFrame(()=>{ fit(); if(!VARS.length) makeVars(); else VARS.forEach(v=>drawThumb(v)); play(true); }); }
  else { play(false); API.builderShow(); } }
$('#modeTabs').addEventListener('click',e=>{ const b=e.target.closest('[data-mode]'); if(b) setMode(b.dataset.mode); });
const doRand=()=>{ setLook(randomize(ST)); makeVars(); };
const doShuffle=()=>{ const s=clone(ST); s.seed=1+Math.floor(Math.random()*99999); setLook(s); };
$('#stRand').onclick=doRand; $('#stShuffle').onclick=doShuffle; $('#stBack').onclick=()=>goHist(-1); $('#stFwd').onclick=()=>goHist(1);
$('#stExport').onclick=xOpen; $('#stPlay').onclick=()=>play();
$('#stChecker').onchange=()=>draw();
const sb=$('#stScrub'); sb.addEventListener('input',()=>{ T.scrubbing=true; play(false); T.t=+sb.value; draw(); }); sb.addEventListener('change',()=>{ T.scrubbing=false; });
$('#stSaveLook').onclick=()=>{ const n='Look '+(LOOKS.length+1); LOOKS.push({name:n,S:clone(ST)}); store.set('gb.studio.looks',LOOKS); renderChips(); API.toast(`Saved “${n}” — it’s in the chips at the top`,'ok'); };
$('#stPresets').addEventListener('click',e=>{ const d=e.target.closest('[data-del]'); if(d){ e.stopPropagation(); LOOKS.splice(+d.dataset.del,1); store.set('gb.studio.looks',LOOKS); renderChips(); return; }
  const p=e.target.closest('[data-pre]'); if(p){ applyPreset(+p.dataset.pre); return; } const l=e.target.closest('[data-look]'); if(l){ const L=LOOKS[+l.dataset.look]; if(L) setLook(L.S); } });
$('#stVars').addEventListener('click',e=>{ if(e.target.closest('#stMoreVars')){ makeVars(); return; } const b=e.target.closest('[data-var]'); if(!b) return; const v=VARS[+b.dataset.var]; if(v){ const cur=clone(ST); setLook(v.S); v.S=cur; drawThumb(v); $('span',b).textContent=recipe(cur,true); } });
$('#stVars').addEventListener('mouseover',e=>{ const b=e.target.closest('[data-var]'); const v=b?VARS[+b.dataset.var]:null; if(v===hoverV) return; if(hoverV) drawThumb(hoverV); hoverV=v; if(v){ v.t=thumbT(model(v.S)); requestAnimationFrame(hoverLoop); } });
$('#stVars').addEventListener('mouseleave',()=>{ if(hoverV) drawThumb(hoverV); hoverV=null; });
document.addEventListener('keydown',e=>{ if(!isOn()) return; const t=e.target, mod=e.metaKey||e.ctrlKey, k=e.key, kl=k.length===1?k.toLowerCase():k;
  if(!$('#stExpModal').hidden){ if(k==='Escape'&&!XS.busy){ $('#stExpModal').hidden=true; e.preventDefault(); } return; }
  const typing=t&&t.matches&&t.matches('input:not([type=checkbox]):not([type=range]),textarea,select'); if(typing) return;
  if(mod&&kl==='z'){ e.preventDefault(); goHist(e.shiftKey?1:-1); return; } if(mod&&kl==='y'){ e.preventDefault(); goHist(1); return; } if(mod||e.altKey) return;
  if(k===' '){ e.preventDefault(); if(t&&t.tagName==='BUTTON') t.blur(); play(); } else if(kl==='r') doRand(); else if(kl==='s') doShuffle(); else if(kl==='e') xOpen(); else if(kl==='v') makeVars();
  else if(k==='ArrowLeft'||k==='ArrowRight'){ e.preventDefault(); play(false); const M=model(ST); T.t=mod2(Math.floor(T.t)+(k==='ArrowLeft'?-1:1)*(e.shiftKey?10:1),M.N); draw(); }
  else if(k==='Home'){ play(false); T.t=0; draw(); } });
const mod2=(v,m)=>((v%m)+m)%m;

/* ------------------------------------------------------------------ start */
buildSide(); sideEvents(); renderChips(); syncSide(); updRecipe(); pushHist();
if(window.ResizeObserver) new ResizeObserver(()=>{ if(isOn()) fit(); }).observe(stage); else window.addEventListener('resize',()=>{ if(isOn()) fit(); });
const fontsIn=()=>{ API.hudReset(); MCACHE.clear(); if(isOn()){ draw(); VARS.forEach(v=>drawThumb(v)); } };   /* text is measured with the real font once it arrives */
try{ if(document.fonts){ if(document.fonts.ready) document.fonts.ready.then(fontsIn); if(document.fonts.addEventListener) document.fonts.addEventListener('loadingdone',fontsIn); } }catch(e){}
if(store.get('gb.mode','builder')==='studio') setMode('studio');
window.__gbStudioT={model,paint,geo,randomize,get S(){ return ST; },setLook,RAND,PRESETS,recipe};   /* for tests */
};
