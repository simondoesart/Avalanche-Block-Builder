/* =====================================================================
   Grid Blocks — STUDIO tab
   One-click video assets, built as a stack of layers: block walks with HUD
   text, text between blocks, grids, moving cubes and transitions, each with
   its own settings, mirror, square size, opacity, blend and time offset. Every look is a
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
const CUBE_MODES=[['hop','Hop'],['stream','Stream'],['rain','Rain'],['blink','Blink'],['orbit','Orbit'],['bounce','Bounce'],['drift','Drift'],['swirl','Swirl'],['burst','Burst'],['wave','Wave'],['snake','Snake'],['grow','Grow']];
const CUBE_SIZES=[['x3','3 × 3'],['x2','2 × 2'],[1,'1'],[2,'½'],[3,'⅓'],[4,'¼']];
const FX=[['none','Steady'],['flicker','Flicker'],['blink','Blink'],['pulse','Pulse'],['fade','Fade'],['wave','Wave'],['bursts','Bursts']];
const SPINS=[['none','None'],['spin','Spin'],['tick','Tick 90°'],['wobble','Wobble']];
const GSTYLES=[['lines','Lines'],['crosses','Crosses'],['dots','Dots'],['cells','Cells']];
const HLG={scan:1,ripple:1,wave:1,sparkle:1};      // grid animations that light up squares
const SYMS=[['none','None'],['x','Mirror ↔'],['y','Mirror ↕'],['quad','Quad'],['rot','Rotate 180°']];
const nameOf=(list,v)=>{ const o=list.find(x=>x[0]===v); return o?o[1]:String(v); };

/* ------------------------------------------------------------------ the look: canvas, squares and mirror for the scene, then a stack of layers (first = bottom) */
const FILLS=[['solid','Solid'],['outline','Outline'],['corners','Corners'],['mix','Mix'],['none','None']];
const REFRESH=[[0,'Off'],[1,'1s'],[1.5,'1.5s'],[2,'2s'],[3,'3s'],[5,'5s']];
const GRID_ANIMS=[['none','None'],['draw','Draw on'],['build','Build'],['scan','Scan'],['ripple','Ripple'],['wave','Wave'],['sparkle','Sparkle'],['pulse','Pulse'],['flicker','Flicker'],['blink','Blink'],['fade','Fade'],['twinkle','Twinkle']];
const PERG={pulse:1,flicker:1,blink:1,fade:1,twinkle:1};          // grid animations that act on each line / cross / dot / cell
const LT={            // layer types and what each one holds (opacity, blend, time offset, mirror and squares are common)
  blocks:{name:'Blocks',c:'#E6212F',d:{walk:{pattern:'walk',bw:3,bh:1,mix:false,wMin:1,wMax:5,hMin:1,hMax:2,square:false,lines:1,dir:'ltr',cycle:'onoff',cycles:1,pace:36,order:'walk',appear:'wipe',exit:'wipe',exitOrder:'same',fill:'solid',color:'red',fx:'none',fxAmt:60,fxRate:3,fxSync:false},
    hud:{on:true,density:'medium',size:9,color:'auto',live:true,seed:0,refresh:0,op:100,follow:true,fx:'none',fxAmt:60,fxRate:3,fxSync:false}}},
  cubes:{name:'Cubes',c:'#FF7F7B',d:{cubes:{mode:'hop',count:14,size:2,scale:100,mix:false,style:'solid',motion:'smooth',speed:1,trail:0,tgap:1.5,spin:'none',depth:30,color:'red',fx:'none',fxAmt:60,fxRate:3,fxSync:false}}},
  grid:{name:'Grid',c:'#A2AFB2',d:{grid:{style:'lines',color:'#3B484B',lw:1,mark:18,dot:4,round:false,cell:22,every:1,anim:'none',speed:1,amt:100,str:70,sync:false,hl:'auto'}}},
  text:{name:'Text',c:'#ffb44d',d:{gap:{amount:4,density:'light',size:'m',color:'#E6212F',timing:'follow'},hud:{size:9,live:true,seed:0,refresh:0,op:100,fx:'none',fxAmt:60,fxRate:3,fxSync:false}}},
  trans:{name:'Transition',c:'#3176D3',d:{trans:{pattern:'wipeR',place:'through',len:70,cell:1,appear:'pop',color:'red'}}}
};
const LCOM={on:true,lock:false,op:100,blend:'normal',offset:0,mirror:'scene',sqm:'scene',sq:{rows:14,gap:1,edge:'bleed'}};
const SDEF={v:2,seed:7,
  canvas:{size:'1920x1080',w:1920,h:1080,dur:6,fps:30,bg:'none'},
  sq:{by:'auto',rows:7,px:150,gap:1,edge:'bleed'},
  sym:{mode:'none'},
  lock:{sq:true,sym:false},      // scene parts Randomize leaves alone (square size: locked until you unlock it)
  layers:null
};
let LIDN=0;
const newId=()=>'L'+Date.now().toString(36).slice(-4)+(LIDN++).toString(36)+Math.floor(Math.random()*1296).toString(36);
function mkLayer(type,o,seed){ const L=merge(merge(clone(LCOM),clone(LT[type].d)),o?clone(o):{}); L.type=type; if(!L.id) L.id=newId(); if(seed!=null) L.seed=seed; if(!(L.seed>0)) L.seed=1+Math.floor(Math.random()*99999); return L; }
function uniqueName(Ls,type,base){ const stem=String(base||LT[type].name).replace(/ \d+$/,''), used={}; Ls.forEach(L=>used[L.name]=1);
  for(let k=used[stem]?2:1;k<999;k++){ if(!used[stem+' '+k]) return stem+' '+k; } return stem; }
function nameLayers(Ls){ Ls.forEach(L=>{ if(!L.name) L.name=uniqueName(Ls,L.type); }); }
const mixFrom=W=>{ W.wMin=Math.max(1,W.bw-2); W.wMax=W.bw+2; W.hMin=Math.max(1,W.bh-1); W.hMax=W.bh+1; };   // size ranges around the block size
const pk=(o,ks)=>{ const r={}; ks.forEach(k=>{ if(o&&o[k]!==undefined) r[k]=o[k]; }); return r; };
/* looks saved before layers (one of each thing) become a stack in the same draw order, with the same seed, so they look the same */
function fromV1(s){ const sd=s.seed||7, lk=s.lock||{}, W=s.walk||{}, H=s.hud||{}, Gp=s.gap||{}, C=s.cubes||{}, Gd=s.grid||{}, T=s.trans||{}, Ls=[];
  const o={v:2,seed:sd,canvas:s.canvas,sq:s.sq||(Gd.rows>0?{by:'rows',rows:Gd.rows}:undefined),sym:s.sym||{mode:'none'},lock:{sq:true,sym:!!lk.sym}};
  const cube=()=>mkLayer('cubes',{cubes:pk(C,['mode','count','size','style','motion','color']),lock:!!lk.cubes},sd);
  if(Gd.on!==false) Ls.push(mkLayer('grid',{grid:Object.assign(pk(Gd,['style','color']),{anim:Gd.anim==='flicker'?'sparkle':Gd.anim||'none'},Gd.anim==='flicker'?{amt:73}:{},Gd.anim==='pulse'?{sync:true,speed:2,str:65}:{}),op:Gd.op==null?100:Gd.op,lock:!!lk.grid},sd));
  if(Gp.on) Ls.push(mkLayer('text',{gap:pk(Gp,['amount','density','size','color']),hud:pk(H,['size','live']),lock:!!lk.gap},sd));
  if(C.on&&C.layer==='under') Ls.push(cube());
  if(W.on!==false&&s.walk){ const L=mkLayer('blocks',{walk:pk(W,['pattern','bw','bh','mix','wMin','wMax','hMin','hMax','square','lines','dir','cycle','cycles','pace','order','appear','exit','exitOrder','fill','color']),hud:pk(H,['on','density','size','color','live']),lock:!!lk.walk},sd);
    if(W.mix&&W.wMin==null) mixFrom(L.walk); Ls.push(L); }
  if(C.on&&C.layer!=='under') Ls.push(cube());
  if(T.on) Ls.push(mkLayer('trans',{trans:pk(T,['pattern','place','len','cell','appear','color']),lock:!!lk.trans},sd));
  o.layers=Ls; return o; }
function norm(s){
  if(s&&typeof s==='object'&&!Array.isArray(s.layers)&&(s.walk||s.grid||s.v===1)) s=fromV1(s);
  const o=clone(SDEF);
  if(s&&typeof s==='object'){ const ls=s.layers; merge(o,clone(Object.assign({},s,{layers:null}))); o.layers=Array.isArray(ls)?ls.filter(L=>L&&LT[L.type]).map(L=>mkLayer(L.type,L)):null; }
  if(!o.layers) o.layers=[mkLayer('grid',{},o.seed),mkLayer('blocks',{},o.seed)];
  if(!o.lock) o.lock={sq:true,sym:false};
  nameLayers(o.layers); return o; }
/* what the engine sees for one layer: the scene's canvas, the scene's squares (or the layer's own), a mirror, and the layer's settings */
function layerS(S,L,firstB){
  const sm=L.sqm||'scene'; let sq=S.sq;
  if(sm!=='scene'){ const R0=geo(S).R; sq=sm==='custom'?{by:'rows',rows:L.sq.rows,gap:L.sq.gap,edge:L.sq.edge}:Object.assign({},S.sq,{by:'rows',rows:clamp(sm==='x2'?R0*2:sm==='x3'?R0*3:Math.round(R0/2),2,60)}); }
  return {seed:L.seed,canvas:S.canvas,sq,sym:{mode:L.mirror&&L.mirror!=='scene'?L.mirror:S.sym.mode},
    walk:Object.assign({},L.walk||(firstB&&firstB.walk)||LT.blocks.d.walk,{on:L.type==='blocks'}),
    hud:Object.assign({},LT.blocks.d.hud,L.hud||{},{on:L.type==='blocks'&&!!(L.hud&&L.hud.on)}),
    gap:Object.assign({},L.gap||LT.text.d.gap,{on:L.type==='text'}),
    cubes:Object.assign({},L.cubes||LT.cubes.d.cubes,{on:L.type==='cubes'}),
    grid:Object.assign({},L.grid||LT.grid.d.grid,{on:L.type==='grid'}),
    trans:Object.assign({},L.trans||LT.trans.d.trans,{on:L.type==='trans'})}; }


/* ------------------------------------------------------------------ geometry: rows fit the height; columns bleed off both sides, or only whole squares show */
function geo(S){
  const W=Math.max(16,Math.round(+S.canvas.w||1920)), H=Math.max(16,Math.round(+S.canvas.h||1080)), k=Math.min(W,H)/1080, Q=S.sq||{};
  const gp=clamp(+Q.gap||0,0,200); let gut=gp>0?Math.max(1,Math.round(gp*k)):0;
  let R=Q.by==='rows'?Math.round(+Q.rows||7):Q.by==='px'?Math.round((H+gut)/(Math.max(4,+Q.px||150)+gut)):Math.round(H/(Math.min(W,H)/7));
  R=clamp(R,Q.by==='rows'||Q.by==='px'?2:3,60);
  if(R>1) gut=Math.max(0,Math.min(gut,Math.floor((H-2*R)/(R-1))));       // a big gap never squeezes squares to nothing
  const s=(H-(R-1)*gut)/R, p=s+gut, fit=Q.edge==='fit';
  let C=fit?Math.max(2,Math.floor((W+gut)/p)):2*Math.ceil((W+gut)/(2*p)); if(fit&&C%2) C--;   // even, so mirrors meet on a line
  const x0=(W-(C*p-gut))/2;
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
/* the same for a point-sized thing in pixels (cubes): [x, y, flip x, flip y] for each copy */
function mirrorsPx(m,G,x,y,w,h){ const mx=G.W-x-w, my=G.H-y-h, out=[[x,y,1,1]];
  if(m==='x') out.push([mx,y,-1,1]); else if(m==='y') out.push([x,my,1,-1]); else if(m==='quad') out.push([mx,y,-1,1],[x,my,1,-1],[mx,my,-1,-1]); else if(m==='rot') out.push([mx,my,-1,-1]);
  return out; }

/* ------------------------------------------------------------------ block walks */
function genLine(S,G,r,reg,li,nl){
  const Wk=S.walk, pat=Wk.pattern, mix=!!Wk.mix&&pat!=='bars', sqB=!!Wk.square&&pat!=='bars', bw=clamp(Math.round(Wk.bw)||1,1,24);
  const rg=(a,b,hi)=>[clamp(Math.round(Math.min(+a||1,+b||1)),1,hi),clamp(Math.round(Math.max(+a||1,+b||1)),1,hi)];
  const [wLo,wHi]=mix?rg(Wk.wMin,Wk.wMax,24):[bw,bw], [hLo,hHi]=sqB?[Math.min(wLo,G.R),Math.min(wHi,G.R)]:mix?rg(Wk.hMin,Wk.hMax,G.R):rg(Wk.bh,Wk.bh,G.R);
  const bh0=hLo;
  let r0=reg.r0, r1=reg.r1;
  if(nl>1){ const b=Math.floor((r1-r0+1)/nl); if(b>=bh0){ r0=reg.r0+li*b; r1=li===nl-1?reg.r1:r0+b-1; } }
  const band=r1-r0+1;
  const size=()=>{ if(!mix) return {w:bw,h:Math.min(sqB?bw:hLo,band)};
    const w=wLo+Math.floor(r()*(wHi-wLo+1)); return {w,h:sqB?Math.min(w,band):clamp(hLo+Math.floor(r()*(hHi-hLo+1)),1,band)}; };
  const out=[];
  if(pat==='scatter'){
    const cols=reg.c1-reg.c0+1, occ=new Set(), want=Math.max(3,Math.round(cols*band*.2/((wLo+wHi)/2*Math.min(band,(hLo+hHi)/2))));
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

/* ------------------------------------------------------------------ text between blocks: the Text HUD generator in empty grid areas.
   bR: every block rect (px) of the visible block layers — areas keep two squares clear of them sideways, one up and down.
   cyc / K: timing — the walk's loop style ('follow'), 'flicker' (blink) or 'on' (always there) */
function schedGaps(S,G,N,reg,bR,cyc,K){
  const Gp=S.gap; if(!Gp.on) return [];
  const r=rng(S.seed*7+3), want=clamp(Math.round(Gp.amount)||1,1,16), out=[], occ=new Set();
  const cLo=Math.max(reg.c0,G.cF0), cHi=Math.min(reg.c1,G.cF1), rows=reg.r1-reg.r0+1; if(cHi<cLo) return [];
  const hitB=(c,rr,w,h)=>{ const q=cell(G,c-2,rr-1,w+4,h+2); return bR.some(b=>q.x<b.x+b.w-.01&&b.x<q.x+q.w-.01&&q.y<b.y+b.h-.01&&b.y<q.y+q.h-.01); };
  let gi=0; const zs=Gp.size||'m';
  for(let t=0;t<want*30&&gi<want;t++){ let w, h;     // area size in squares (the same number of draws for each, so a look keeps its places)
    if(zs==='s'){ w=1+Math.floor(r()*3); r(); h=1; } else if(zs==='l'){ w=3+Math.floor(r()*6); h=r()<.5?2:3; } else { w=2+Math.floor(r()*4); h=r()<.35?2:1; }
    w=Math.min(w,cHi-cLo+1); h=Math.min(h,rows);
    const c=cLo+Math.floor(r()*(cHi-cLo-w+2)), rr=reg.r0+Math.floor(r()*(rows-h+1));
    if(hitB(c,rr,w,h)) continue; let free=true;
    for(let i=-1;i<=w&&free;i++) for(let j=-1;j<=h;j++) if(occ.has((c+i)+','+(rr+j))){ free=false; break; }
    if(!free) continue; for(let i=0;i<w;i++) for(let j=0;j<h;j++) occ.add((c+i)+','+(rr+j));
    const id=gi++, times=[];
    if(cyc==='on') times.push([-1e9,Infinity]);
    else if(cyc==='onoff'||cyc==='onlyon'){ const L=N/K; for(let k=0;k<K;k++){ const T0=k*L; times.push([T0+L*(.06+r()*.3),cyc==='onlyon'?Infinity:T0+L*(.72+r()*.18)]); } }
    else { const tOn=r()*N; times.push([tOn,tOn+N*(.45+r()*.25)]); }
    copies(S,G,{c,r:rr,w,h}).forEach(cp=>{ const q=cell(G,cp.c,cp.r,w,h); times.forEach(tm=>out.push({q,c:cp.c,r:cp.r,w,h,id,tOn:tm[0],tOff:tm[1]})); });
  }
  return out;
}

/* ------------------------------------------------------------------ cubes: little squares moving on a sub-grid (or bigger: 2 × 2, 3 × 3). Every path closes on
   itself and every speed is a whole number of cycles a loop, so they always loop seamlessly */
function schedCubes(S,G,N,reg){
  const Cb=S.cubes; if(!Cb.on) return null;
  const m=S.sym.mode, f=Cb.size==='x3'?3:Cb.size==='x2'?2:1/clamp(Math.round(+Cb.size)||1,1,4), q=G.p*f;
  const base=f>=1?f*G.p-G.gut:q*.74, sz=base*clamp(Cb.scale==null?100:+Cb.scale,20,300)/100, off=f>=1?(base-sz)/2:(q-sz)/2;
  const nx0=Math.floor(-G.x0/q), nx1=Math.ceil((G.W-G.x0)/q)-1, ny=Math.max(1,Math.floor(G.R/f+1e-6)), half=SYMX[m]?Math.floor((G.W/2-G.x0)/q)-1:nx1, halfY=SYMY[m]?Math.floor(ny/2)-1:ny-1;
  const r=rng(S.seed*13+5), pal=PALS[Cb.color]||PALS.red, n=clamp(Math.round(Cb.count)||1,1,200), mode=Cb.mode, sync=r()<.5, out=[];
  const rnd=(a,b)=>a+Math.floor(r()*(b-a+1)), hY=Math.max(0,halfY), cx=(nx0+half)/2, cy=hY/2, Rm=Math.max(1,Math.min(half-nx0+1,hY+1)/2);
  const rings=[]; if(mode==='orbit'){ const ocx=(nx0+(SYMX[m]?half:nx1))/2, ocy=(SYMY[m]?halfY:ny-1)/2, nR=clamp(Math.ceil(n/8),1,4);
    for(let i=0;i<nR;i++){ const a=Math.max(1,Math.round((i+1)*Math.min(ocx-nx0,ocy)/(nR+.6))), b=Math.max(1,Math.round((i+1)*ocy/(nR+.6))); rings.push({x:Math.round(ocx-a),y:Math.round(ocy-b),w:2*a,h:2*b,dir:i%2?-1:1}); } }
  const wk=mode==='wave'?pick(r,[1,1,2]):1, span=Math.max(1,half-nx0+1), WL=mode==='wave'?Math.max(1,Math.ceil(n/span)):1;
  const segLen=mode==='snake'?Math.max(3,Math.ceil(n/Math.max(1,Math.round(n/10)))):1; let snk=null;
  for(let i=0;i<n;i++){ const col=pal[Math.floor(r()*pal.length)];
    if(mode==='hop'){ const M=pick(r,[4,6,8]), mv=[]; for(let j=0;j<M/2;j++){ const ax=r()<.5, len=rnd(1,f>1?1:3)*(r()<.5?-1:1); mv.push(ax?[len,0]:[0,len],ax?[-len,0]:[0,-len]); }
      for(let j=mv.length-1;j>0;j--){ const k=Math.floor(r()*(j+1)); const t=mv[j]; mv[j]=mv[k]; mv[k]=t; }
      const pts=[[rnd(nx0+2,Math.max(nx0+2,half-2)),rnd(1,Math.max(1,halfY-1))]]; mv.forEach(d=>{ const p=pts[pts.length-1]; pts.push([p[0]+d[0],p[1]+d[1]]); });
      out.push({mode,col,pts,M,ph:sync?0:r()}); }
    else if(mode==='stream') out.push({mode,col,lane:rnd(0,ny-1),dir:r()<.5?1:-1,laps:r()<.7?1:2,ph:r()});
    else if(mode==='rain') out.push({mode,col,lane:rnd(nx0,nx1),dir:1,laps:r()<.7?1:2,ph:r()});
    else if(mode==='blink'){ const K=rnd(2,4), w=[]; for(let j=0;j<K;j++) w.push({x:rnd(nx0,half),y:rnd(0,halfY),s:(j+r()*.7)/K}); out.push({mode,col,K,w,duty:.35+r()*.3}); }
    else if(mode==='orbit'){ const R=rings[i%rings.length]; out.push({mode,col,ring:R,u0:Math.floor(i/rings.length)/Math.ceil(n/rings.length)+r()*.02,laps:1}); }
    else if(mode==='bounce') out.push({mode,col,x0:nx0,y0:0,sx:Math.max(1,half-nx0),sy:hY,fx:pick(r,[1,1,2,3]),fy:pick(r,[1,2,2,3]),px:r(),py:r()});
    else if(mode==='drift') out.push({mode,col,bx:rnd(nx0+1,Math.max(nx0+1,half-1)),by:rnd(0,hY),ax:.6+r()*2.4,ay:.6+r()*2,f1:pick(r,[1,1,2]),f2:pick(r,[1,2,2,3]),p1:r(),p2:r()});
    else if(mode==='swirl') out.push({mode,col,cx,cy,rad:Rm*(.18+.82*r()),a0:r(),dir:sync?1:(r()<.5?1:-1)});
    else if(mode==='burst') out.push({mode,col,cx,cy,ang:2*Math.PI*(i/n+r()*.08),dmax:Rm*(.45+.55*r()),ph:sync?0:r()*.25});
    else if(mode==='wave'){ const l=i%WL, per=Math.ceil(n/WL), j=Math.floor(i/WL); out.push({mode,col,x:nx0+(j+.5)*span/per-.5,cy:(l+.5)*(hY+1)/WL-.5,amp:Math.min(2.5,Math.max(.5,(hY+1)/(2*WL))),span,kx:wk}); }
    else if(mode==='snake'){
      if(!snk||i%segLen===0){ const a=rnd(3,7), b=rnd(2,4), pts=[[0,0]];       // a closed loop: a rectangle with a notch on top and / or bottom
        if(r()<.6){ const x1=rnd(1,Math.max(1,a-2)), wd=rnd(1,Math.max(1,a-x1-1)), h=rnd(1,2); pts.push([x1,0],[x1,-h],[x1+wd,-h],[x1+wd,0]); }
        pts.push([a,0],[a,b]);
        if(r()<.6){ const x2=rnd(1,Math.max(1,a-2)), wd=rnd(1,Math.max(1,a-x2-1)), h=rnd(1,2); pts.push([x2+wd,b],[x2+wd,b+h],[x2,b+h],[x2,b]); }
        pts.push([0,b],[0,0]);
        const ox=rnd(nx0+1,Math.max(nx0+1,half-a-1)), oy=rnd(2,Math.max(2,hY-b-2)); pts.forEach(p=>{ p[0]+=ox; p[1]+=oy; });
        const cum=[0]; for(let j=1;j<pts.length;j++) cum.push(cum[j-1]+Math.abs(pts[j][0]-pts[j-1][0])+Math.abs(pts[j][1]-pts[j-1][1]));
        const per=cum[cum.length-1]; snk={pts,cum,per,s0:r()*per,col,gap:Math.min(1,per*.75/segLen)}; }
      out.push({mode,col:snk.col,pts:snk.pts,cum:snk.cum,per:snk.per,s0:snk.s0-(i%segLen)*snk.gap}); }
    else out.push({mode:'grow',col,x:rnd(nx0,half),y:rnd(0,hY),ph:sync?0:r()});
  }
  out.forEach((c,i)=>{ c.k=Cb.mix?[1,.72,.5,.34][Math.floor(hash(S.seed+i*7,61)*4)]:1; c.sd=hash(S.seed+i*3,71)<.5?1:-1; });
  return {q,sz,off,nx0,nx1,ny,sp:clamp(Math.round(+Cb.speed)||1,1,6),cubes:out};
}
function cubePos(C,c,t,N,steps){
  const u=t/N*(C.sp||1), TAU=2*Math.PI;
  if(c.mode==='hop'){ const v=fract(u+c.ph)*c.M, s=Math.floor(v)%c.M, f=v-Math.floor(v), mvF=.55; let k=f<mvF?E.io(f/mvF):1; const a=c.pts[s], b=c.pts[s+1], len=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);
    if(steps&&len) k=Math.round(k*len)/len; return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,1]; }
  if(c.mode==='stream'||c.mode==='rain'){ const lo=c.mode==='stream'?C.nx0-1:-1, span=(c.mode==='stream'?C.nx1-C.nx0+1:C.ny)+2; let v=mod(c.ph*span+c.dir*c.laps*span*u,span); if(steps) v=Math.floor(v);
    return c.mode==='stream'?[lo+v,c.lane,1]:[c.lane,lo+v,1]; }
  if(c.mode==='blink'){ for(let j=0;j<c.K;j++){ const w=c.w[j], e=mod(u-w.s,1), life=c.duty/c.K; if(e<life){ const fr=e*N, sc=Math.min(1,fr/3,(life*N-fr)/3); return [w.x,w.y,clamp(sc,0,1)]; } } return null; }
  if(c.mode==='orbit'){ const R=c.ring, per=2*(R.w+R.h); let s=mod(c.u0*per+R.dir*c.laps*per*u,per); if(steps) s=Math.floor(s);
    if(s<R.w) return [R.x+s,R.y,1]; s-=R.w; if(s<R.h) return [R.x+R.w,R.y+s,1]; s-=R.h; if(s<R.w) return [R.x+R.w-s,R.y+R.h,1]; s-=R.w; return [R.x,R.y+R.h-s,1]; }
  let x, y, k=1;
  if(c.mode==='bounce'){ const tri=v=>1-Math.abs(2*fract(v)-1); x=c.x0+tri(c.fx*u+c.px)*c.sx; y=c.y0+tri(c.fy*u+c.py)*c.sy; }
  else if(c.mode==='drift'){ x=c.bx+c.ax*Math.sin(TAU*(c.f1*u+c.p1)); y=c.by+c.ay*Math.sin(TAU*(c.f2*u+c.p2)); }
  else if(c.mode==='swirl'){ const a=TAU*(c.dir*u+c.a0); x=c.cx+c.rad*Math.cos(a); y=c.cy+c.rad*Math.sin(a); }
  else if(c.mode==='burst'){ const d=c.dmax*(.5-.5*Math.cos(TAU*(u+c.ph))); x=c.cx+d*Math.cos(c.ang); y=c.cy+d*Math.sin(c.ang); k=.35+.65*clamp(d/c.dmax*1.4,0,1); }
  else if(c.mode==='wave'){ x=c.x; y=c.cy+c.amp*Math.sin(TAU*(c.kx*c.x/c.span-u)); }
  else if(c.mode==='snake'){ const s=mod(c.s0+c.per*u,c.per); let i=0; while(i<c.cum.length-2&&s>=c.cum[i+1]) i++;
    const a=c.pts[i], b=c.pts[i+1], L=c.cum[i+1]-c.cum[i], f=L?(s-c.cum[i])/L:0; x=a[0]+(b[0]-a[0])*f; y=a[1]+(b[1]-a[1])*f; }
  else { x=c.x; y=c.y; k=.5-.5*Math.cos(TAU*(u+c.ph)); }
  if(steps){ x=Math.round(x); y=Math.round(y); }
  return [x,y,k];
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

/* ------------------------------------------------------------------ the model for a look (cached): one sub-model per layer */
const MCACHE=new Map();
const BLENDS={normal:'source-over',add:'lighter',screen:'screen',multiply:'multiply'};
function model(S0){
  const k=JSON.stringify([S0.canvas,S0.sq,S0.sym,S0.layers.map(L=>[L.type,L.on,L.seed,L.op,L.blend,L.offset,L.mirror,L.sqm,L.sq,L.walk,L.hud,L.gap,L.cubes,L.grid,L.trans])]);
  let M=MCACHE.get(k); if(M) return M;
  const S=clone(S0), G=geo(S), fps=clamp(Math.round(S.canvas.fps)||30,1,120), N=Math.max(2,Math.round(clamp(+S.canvas.dur||6,.2,600)*fps));
  const firstB=S.layers.find(L=>L.type==='blocks'&&L.on), layers=S.layers.map(L=>({L,LS:layerS(S,L,firstB)})), bR=[];
  layers.forEach(o=>{ if(o.L.type!=='blocks') return; const LS=o.LS, LG=geo(LS), blocks=schedBlocks(LS,LG,N,region(LS,LG));
    o.M={S:LS,G:LG,N,fps,blocks,gaps:[],cubes:null,trans:null,wrap:LS.walk.cycle!=='onlyon'};
    if(o.L.on){ const seen={}; blocks.forEach(e=>{ const kk=Math.round(e.q.x)+','+Math.round(e.q.y)+','+Math.round(e.q.w)+','+Math.round(e.q.h); if(!seen[kk]){ seen[kk]=1; bR.push(e.q); } }); } });
  layers.forEach(o=>{ if(o.M) return; const L=o.L, LS=o.LS, LG=geo(LS), reg=region(LS,LG); let gaps=[], cubes=null, trans=null, wrap=true;
    if(L.type==='text'){ const tm=LS.gap.timing||'follow', fw=tm==='follow'&&firstB?firstB.walk:null, cyc=tm==='on'?'on':fw?fw.cycle:'flicker';
      gaps=schedGaps(LS,LG,N,reg,bR,cyc,cyc==='onoff'?clamp(Math.round(fw.cycles)||1,1,8):1); wrap=cyc!=='onlyon'; }
    else if(L.type==='cubes') cubes=schedCubes(LS,LG,N,reg);
    else if(L.type==='trans') trans=schedTrans(LS,LG,N);
    o.M={S:LS,G:LG,N,fps,blocks:[],gaps,cubes,trans,wrap}; });
  M={S,G,N,fps,layers};
  MCACHE.set(k,M); if(MCACHE.size>40) MCACHE.delete(MCACHE.keys().next().value); return M; }

/* ------------------------------------------------------------------ drawing (g is in canvas pixels: 0..W, 0..H) */
const hudO=(M,gap,color)=>({seed:M.S.seed%9973,density:gap?M.S.gap.density:M.S.hud.density,size:Math.round(clamp(+M.S.hud.size||9,4,40)*M.G.k*10)/10,textColor:color,fps:M.fps,live:!!M.S.hud.live,gap:!!gap});
const bgOf=S=>S.canvas.bg==='none'?'#1F1F1F':S.canvas.bg;
function textCol(M,e){ const c=M.S.hud.color; if(c==='auto') return e.fill==='solid'?contrast(e.col):e.col; if(e.fill==='solid'&&Math.abs(lum(c)-lum(e.col))<.12) return contrast(e.col); return c; }
/* where a thing sits across the frame (0..1), folded at the centre when the layer mirrors left / right — so a wave runs symmetrically */
const pxOf=(M,x)=>{ let u=x/M.G.W; if(SYMX[M.S.sym.mode]) u=1-Math.abs(2*u-1); return u; };
/* activity: an opacity (0..1) over time for one thing — a block, its text, a cube, a grid mark. Time wraps on the loop, so it is seamless.
   flicker: random dips · blink: hard on / off · pulse: breathes · fade: slow, uneven fades · wave: a pulse sweeping across · bursts: short bursts of flicker */
function act(fx,amt,rate,id,t,N,px,sync){
  if(!fx||fx==='none') return 1; const A=clamp(+amt||0,0,100)/100; if(A<=0) return 1;
  const K=clamp(Math.round(+rate)||1,1,16), tt=mod(t,N), u=tt/N, sid=sync?0:id, ph=sync?0:hash(id,41), TAU=2*Math.PI;
  switch(fx){
    case 'pulse': return 1-A*(.5-.5*Math.cos(TAU*(u*K+ph)));
    case 'fade': { const f=sync?K:1+Math.floor(hash(id,48)*K); return 1-A*(.5-.5*Math.cos(TAU*(u*f+ph))); }
    case 'wave': return 1-A*(.5-.5*Math.cos(TAU*(u*K-(px||0))));
    case 'blink': return fract(u*K+ph)<.5?1:1-A;
    case 'flicker': { const st=Math.max(1,Math.round(8/K)), fi=Math.floor(tt/st); return hash(sid*7919+fi,43)<.08+A*.37?1-A*(.92-.45*hash(sid+fi*31,44)):1; }
    default: { const P=N/K, k=Math.floor(tt/P), c=(k+.15+.7*hash(sid,45+k))*P, w=P*.22; if(Math.abs(tt-c)>w/2) return 1;   // bursts
      const fi=Math.floor(tt/2); return hash(sid*131+fi,46)<.55?1-A*(.6+.4*hash(sid+fi,47)):1; }
  } }
function paint(g,M,t){
  const S=M.S, G=M.G, a0=g.globalAlpha;
  if(S.canvas.bg!=='none'){ g.fillStyle=S.canvas.bg; g.fillRect(0,0,G.W,G.H); }
  M.layers.forEach(o=>{ const L=o.L, m=o.M; if(!L.on||!m) return;
    const off=(+L.offset||0)/100*m.N, tl=m.wrap?mod(t-off,m.N):t-off, a=clamp(L.op==null?100:+L.op,0,100)/100; if(a<=.002) return;
    g.globalAlpha=a0*a; g.globalCompositeOperation=BLENDS[L.blend]||'source-over';
    try{ if(L.type==='grid') drawGrid(g,m,tl); else if(L.type==='text'){ if(m.gaps.length) drawGaps(g,m,tl); }
      else if(L.type==='cubes'){ if(m.cubes) drawCubes(g,m,tl); } else if(L.type==='blocks') drawBlocks(g,m,tl); else if(m.trans) drawTrans(g,m,tl); }catch(e){ console.error(e); } });
  g.globalAlpha=a0; g.globalCompositeOperation='source-over'; }
function drawGrid(g,M,t){
  const S=M.S, Gd=S.grid, G=M.G, N=M.N, u=t/N, sp=clamp(Math.round(+Gd.speed)||1,1,8), us=u*sp, a0=g.globalAlpha;
  const an=Gd.anim||'none', st=Gd.style||'lines', lw=Math.max(1,(+Gd.lw||1)*G.k), col=Gd.color||'#3B484B', hl=Gd.hl&&Gd.hl!=='auto'?Gd.hl:shade(col,.45), ev=clamp(Math.round(+Gd.every)||1,1,8);
  const env=an==='draw'||an==='build'?Math.min(clamp(u/.16,0,1),clamp((1-u)/.16,0,1)):1;
  const amt=clamp(Gd.amt==null?100:+Gd.amt,0,100)/100, str=clamp(Gd.str==null?70:+Gd.str,0,100), sync=!!Gd.sync, per=!!PERG[an];
  const ea=(id,px)=>!per||an==='twinkle'||hash(id,97)>=amt?1:act(an,str,sp,id,t,N,px,sync);                         // each mark's opacity
  const es=id=>an!=='twinkle'||hash(id,97)>=amt?1:1-str/100*(.5-.5*Math.cos(2*Math.PI*(us+(sync?0:hash(id,41)))));  // and size (twinkle)
  const cMid=G.C/2, rMid=Math.round(G.R/2), xs=[], ys=[];       // 'every' thins lines out from the centre, so mirrors stay even
  for(let c=G.cA;c<=G.cB+1;c++) if(mod(c-cMid,ev)===0) xs.push([G.x0+c*G.p-G.gut/2,c]);
  for(let r=1;r<G.R;r++) if(mod(r-rMid,ev)===0) ys.push([r*G.p-G.gut/2,r]);
  const xL=Math.max(0,G.x0+G.cA*G.p-G.gut/2), xR=Math.min(G.W,G.x0+(G.cB+1)*G.p-G.gut/2);
  g.save(); g.strokeStyle=col; g.fillStyle=col; g.lineWidth=lw;
  if(st==='lines'){
    xs.forEach(([x,c],i)=>{ const v=an==='draw'?E.io(clamp(env*1.7-i/xs.length*.7,0,1)):an==='build'?(hash(i,91)<env?1:0):1; if(v<=0) return; const id=1000+c, a=ea(id,x/G.W); if(a<=.003) return;
      g.globalAlpha=a0*a; g.lineWidth=lw*Math.max(.15,es(id)); g.beginPath(); g.moveTo(x,0); g.lineTo(x,G.H*v); g.stroke(); });
    ys.forEach(([y,r],i)=>{ const v=an==='draw'?E.io(clamp(env*1.7-i/ys.length*.7,0,1)):an==='build'?(hash(i,92)<env?1:0):1; if(v<=0) return; const id=5000+r, a=ea(id,.5); if(a<=.003) return;
      g.globalAlpha=a0*a; g.lineWidth=lw*Math.max(.15,es(id)); g.beginPath(); g.moveTo(xL,y); g.lineTo(xL+(xR-xL)*v,y); g.stroke(); }); }
  else if(st==='crosses'||st==='dots'){ const arm=Math.max(2*G.k,G.s*clamp(+Gd.mark||18,2,100)/200), dr=Math.max(.75,clamp(+Gd.dot||4,1,60)*G.k/2), rnd=!!Gd.round;
    ys.forEach(([y,r],j)=>xs.forEach(([x,c],i)=>{ const v=an==='build'||an==='draw'?(hash(i*131+j,93)<env?1:0):1; if(!v) return; const id=c*1009+r*7+3, a=ea(id,x/G.W); if(a<=.003) return;
      const k=es(id); g.globalAlpha=a0*a;
      if(st==='crosses'){ const aa=arm*k; g.fillRect(x-aa,y-lw/2,2*aa,lw); g.fillRect(x-lw/2,y-aa,lw,2*aa); }
      else { const d=dr*k; if(rnd){ g.beginPath(); g.arc(x,y,d,0,2*Math.PI); g.fill(); } else g.fillRect(x-d,y-d,2*d,2*d); } })); }
  else if(st==='cells'){ const cf=clamp(Gd.cell==null?22:+Gd.cell,1,100)/100;
    for(let r=0;r<G.R;r++) for(let c=G.cA;c<=G.cB;c++){ if(ev>1&&(mod(c-cMid,ev)||mod(r-rMid,ev))) continue;
      const v=an==='build'||an==='draw'?(hash(c*131+r,94)<env?1:0):1; if(!v) continue; const id=c*1013+r*17+5, q=cell(G,c,r,1,1), a=ea(id,(q.x+q.w/2)/G.W); if(a<=.003) continue;
      const k=es(id); g.globalAlpha=a0*cf*a; g.fillRect(q.x+q.w*(1-k)/2,q.y+q.h*(1-k)/2,q.w*k,q.h*k); } }
  // highlights running over the cells
  if(an==='scan'||an==='sparkle'||an==='ripple'||an==='wave'){ g.fillStyle=hl; const cx=G.W/2, cy=G.H/2, cols=G.cB-G.cA+1, sc=fract(us*2)*(cols+8)-4, hs=str/70;
    for(let r=0;r<G.R;r++) for(let c=G.cA;c<=G.cB;c++){ let a=0; const q=cell(G,c,r,1,1);
      if(an==='scan'){ const d=Math.abs(c-G.cA-sc); a=d<3?Math.pow(1-d/3,2)*.5:0; }
      else if(an==='sparkle'){ const ph=hash(c*131+r,95), on=hash(c*7+r,96)<amt*.3; if(on){ const e=mod(t*sp-ph*N,N/2); a=e<5?.55*(1-e/5):0; } }
      else if(an==='ripple'){ const d=Math.max(Math.abs(q.x+q.w/2-cx),Math.abs(q.y+q.h/2-cy))/G.p, f=fract(d*.14-us*2); a=f<.18?Math.pow(1-f/.18,2)*.5:0; }
      else { const f=fract((c+r)*.07-us*2); a=f<.25?Math.pow(1-f/.25,2)*.42:0; }
      a*=hs; if(a>.01){ g.globalAlpha=a0*Math.min(1,a); g.fillRect(q.x,q.y,q.w,q.h); } } }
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
/* HUD text for a block or a text area. Refresh swaps in new text every few seconds: the loop is cut into whole segments,
   each with its own text (the same segments every loop, so it stays seamless) */
function hudDraw(g,M,e,tt,alpha,gap,col){ const S=M.S, H=S.hud, o=hudO(M,gap,col); let j=0, base=gap?e.tOn:e.tOn+e.dIn*.5, end=isFinite(e.tOff)?e.tOff:null;
  const rf=+H.refresh||0;
  if(rf>0){ const n=Math.max(1,Math.round(M.N/(rf*M.fps))), P=M.N/n, lt=mod(tt,M.N); j=Math.min(n-1,Math.floor(lt/P)); const s0=tt-(lt-j*P), s1=s0+P;
    if(n>1){ if(s0>base) base=s0; if(end==null||s1<end) end=s1; } }
  if(!e.it) e.it={}; let it=e.it[j];
  if(!it){ try{ it=API.hudItems({id:gap?900000+e.id*7:e.id,c:e.c,r:e.r,w:e.w,h:e.h,color:gap?col:(e.fill==='solid'?e.col:bgOf(S)),fillSeed:(S.seed%997)+(+H.seed||0)*1009+j*37},e.q,o); }catch(err){ it=[]; } e.it[j]=it; }
  if(it.length){ try{ API.drawHud(g,it,base,tt,alpha,end,o); }catch(err){ e.it[j]=[]; } } }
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
  const W=M.S.walk, H=M.S.hud, px=pxOf(M,q.x+q.w/2), bA=act(W.fx,W.fxAmt,W.fxRate,e.id,tt,M.N,px,W.fxSync);       // activity: the block's own flicker / pulse
  const hA=clamp(H.op==null?100:+H.op,0,100)/100*act(H.fx,H.fxAmt,H.fxRate,e.id+7919,tt,M.N,px,H.fxSync)*(H.follow===false?1:bA);   // its text's
  if(bA<=.003&&(!H.on||hA<=.003)) return;
  g.save(); g.globalAlpha*=alpha; const a0=g.globalAlpha;
  if(sc!==1){ const cx=q.x+q.w/2, cy=q.y+q.h/2; g.translate(cx,cy); g.scale(sc,sc); g.translate(-cx,-cy); }
  if(oy) g.translate(0,oy);
  if(clip){ g.beginPath(); clip.forEach(r=>g.rect(r.x,r.y,Math.max(0,r.w),Math.max(0,r.h))); g.clip(); }
  if(bA>.003){ g.globalAlpha=a0*bA; paintBlock(g,M,e,trace); }
  if(H.on&&hA>.003&&(trace==null||trace>.6)){ if(!e.tc) e.tc=textCol(M,e); g.globalAlpha=a0*hA; hudDraw(g,M,e,tt,a0*hA,false,e.tc); }
  g.restore();
}
function drawBlocks(g,M,t){ const ks=M.wrap?[0,1,-1]:[0], N=M.N;
  M.blocks.forEach(e=>{ for(const k of ks){ const tt=t+k*N; if(tt>=e.tOn&&tt<e.tOff+e.dOut){ drawBlockEv(g,M,e,tt); break; } } }); }
function drawGaps(g,M,t){ const S=M.S, H=S.hud, N=M.N, ks=M.wrap?[0,1,-1]:[0], col=S.gap.color||'#E6212F', op=clamp(H.op==null?100:+H.op,0,100)/100, a0=g.globalAlpha;
  M.gaps.forEach(e=>{ for(const k of ks){ const tt=t+k*N; if(tt>=e.tOn&&tt<e.tOff){
        const a=op*act(H.fx,H.fxAmt,H.fxRate,e.id+501,tt,N,pxOf(M,e.q.x+e.q.w/2),H.fxSync); if(a>.003) hudDraw(g,M,e,tt,a0*a,true,col); break; } } });
  g.globalAlpha=a0; }
/* one cube. ang turns it about its centre; fx / fy flip its 3D sides on mirrored copies; dp is the 3D depth (% of its size) */
function drawCube(g,x,y,s,col,style,k,ang,fx,fy,dp){
  const rot=ang&&Math.abs(ang)>1e-4; if(rot){ const cx=x+s/2, cy=y+s/2; g.save(); g.translate(cx,cy); g.rotate(ang); g.translate(-cx,-cy); }
  if(style==='outline'){ const lw=Math.max(1.2,1.6*k); g.strokeStyle=col; g.lineWidth=lw; g.strokeRect(x+lw/2,y+lw/2,s-lw,s-lw); }
  else if(style==='corners'){ const lw=Math.max(1.2,1.6*k), a=s*.3, x0=x+lw/2, y0=y+lw/2, x1=x+s-lw/2, y1=y+s-lw/2; g.strokeStyle=col; g.lineWidth=lw; g.beginPath();
    g.moveTo(x0,y0+a); g.lineTo(x0,y0); g.lineTo(x0+a,y0); g.moveTo(x1-a,y0); g.lineTo(x1,y0); g.lineTo(x1,y0+a);
    g.moveTo(x1,y1-a); g.lineTo(x1,y1); g.lineTo(x1-a,y1); g.moveTo(x0+a,y1); g.lineTo(x0,y1); g.lineTo(x0,y1-a); g.stroke(); }
  else { if(style==='3d'){ const d=s*clamp(dp==null?30:+dp,5,80)/100, sx=fx||1, sy=fy||1, dx=d*sx, dy=-d*sy, yt=sy<0?y+s:y, xr=sx<0?x:x+s;
      g.fillStyle=shade(col,.28); g.beginPath(); g.moveTo(x,yt); g.lineTo(x+dx,yt+dy); g.lineTo(x+s+dx,yt+dy); g.lineTo(x+s,yt); g.closePath(); g.fill();
      g.fillStyle=shade(col,-.4); g.beginPath(); g.moveTo(xr,y); g.lineTo(xr+dx,y+dy); g.lineTo(xr+dx,y+s+dy); g.lineTo(xr,y+s); g.closePath(); g.fill(); }
    g.fillStyle=col; g.fillRect(x,y,s,s); }
  if(rot) g.restore(); }
/* spin: whole turns (or quarter-turn ticks) a loop, so it still loops */
function cubeAng(Cb,c,t,N,sp){ const u=t/N, sd=c.sd||1, TAU=2*Math.PI;
  if(Cb.spin==='spin') return TAU*sp*u*sd;
  if(Cb.spin==='tick'){ const v=u*4*sp; return Math.PI/2*(Math.floor(v)+E.io(clamp(fract(v)/.35,0,1)))*sd; }
  if(Cb.spin==='wobble') return .4*Math.sin(TAU*(u*2*sp+(c.k||1)*3.7+sd*.25));
  return 0; }
function drawCubes(g,M,t){ const C=M.cubes, G=M.G, S=M.S, Cb=S.cubes, N=M.N, steps=Cb.motion==='steps', m=S.sym.mode, a0=g.globalAlpha;
  const tr=clamp(Math.round(+Cb.trail)||0,0,12), tg=clamp(+Cb.tgap||1.5,.25,20);
  C.cubes.forEach((c,i)=>{ const p0=cubePos(C,c,t,N,steps); let fa=1;
    if(Cb.fx&&Cb.fx!=='none'){ const px=p0?pxOf(M,G.x0+p0[0]*C.q+C.off+C.sz/2):.5; fa=act(Cb.fx,Cb.fxAmt,Cb.fxRate,i+1,t,N,px,Cb.fxSync); if(fa<=.003) return; }
    for(let j=tr;j>=0;j--){ const tj=j?mod(t-j*tg,N):t, p=j?cubePos(C,c,tj,N,steps):p0; if(!p||p[2]<=0) continue;
      const a=(j?.6*Math.pow(1-j/(tr+1),1.4):1)*fa; if(a<=.003) continue;
      const s=C.sz*(c.k||1)*p[2], x=G.x0+p[0]*C.q+C.off+(C.sz-s)/2, y=G.y0+p[1]*C.q+C.off+(C.sz-s)/2, ang=cubeAng(Cb,c,tj,N,C.sp);
      g.globalAlpha=a0*a; mirrorsPx(m,G,x,y,s,s).forEach(q=>drawCube(g,q[0],q[1],s,c.col,Cb.style,G.k,ang*q[2]*q[3],q[2],q[3],Cb.depth)); } });
  g.globalAlpha=a0; }
function drawTrans(g,M,t){ const T=M.trans, S=M.S, G=M.G, ap=S.trans.appear, a0=g.globalAlpha;
  let cov=T.startCovered?1:0, phase=null; for(const p of T.ph){ if(t>=p[1]&&t<p[2]){ phase=p; break; } if(t>=p[2]) cov=p[0]==='cover'?1:0; }
  if(!phase&&!cov) return;
  T.ch.forEach(o=>{ let v=cov, leaving=false;
    if(phase){ const span=phase[2]-phase[1], w=span*.42, st=phase[1]+o.d*(span-w), k=clamp((t-st)/w,0,1); if(phase[0]==='cover') v=k; else { v=1-k; leaving=k>0; } }
    if(v<=0) return; const q={x:o.q.x,y:o.q.y,w:o.q.w+G.gut,h:o.q.h+G.gut}; g.fillStyle=o.col;
    if(v>=1||ap==='pop'){ if(ap==='pop'&&phase&&phase[0]==='uncover'&&v<1) return; g.fillRect(q.x,q.y,q.w,q.h); return; }
    if(ap==='scale'){ const s=E.out(v); g.fillRect(q.x+q.w*(1-s)/2,q.y+q.h*(1-s)/2,q.w*s,q.h*s); return; }
    if(ap==='fade'){ g.globalAlpha=a0*v; g.fillRect(q.x,q.y,q.w,q.h); g.globalAlpha=a0; return; }
    const r=wipeRect(q,T.dx,T.dy,leaving?E.in(1-v):E.out(v),leaving); g.fillRect(r.x,r.y,r.w,r.h); }); }

/* ------------------------------------------------------------------ randomizer: one per layer type, plus the scene's squares and mirror */
const RSEED=()=>((Date.now()^Math.floor(Math.random()*1e9))>>>0);
function rfx(o,r,w){ o.fx=pickW(r,w); o.fxAmt=Math.round(35+r()*45); o.fxRate=pick(r,[1,2,3,3,4,6]); o.fxSync=r()<.25; }
const RL={
  blocks(L,r){ const W=L.walk, H=L.hud;
    W.pattern=pickW(r,[['walk',5],['zigzag',2],['stairs',2],['snake',2],['dash',1],['scatter',2],['bars',1.2]]);
    const z=pick(r,[[3,1],[3,1],[3,1],[2,1],[4,1],[2,2],[1,1],[4,2],[6,2],[3,2]]); W.bw=z[0]; W.bh=z[1]; if(W.pattern==='bars'){ W.bw=pick(r,[1,1,2]); W.bh=1; }
    W.mix=W.pattern!=='bars'&&r()<.22; if(W.mix) mixFrom(W); W.square=W.pattern!=='bars'&&r()<.06;
    W.lines=W.pattern==='scatter'||W.pattern==='bars'?1:pickW(r,[[1,6],[2,3],[3,1]]); W.dir=r()<.75?'ltr':'rtl';
    W.cycle=pickW(r,[['onoff',5],['stream',3],['flicker',2]]); W.cycles=W.cycle==='flicker'?pick(r,[1,2,3]):pickW(r,[[1,6],[2,3],[3,1]]);
    W.pace=Math.round(28+r()*16); W.order=W.pattern==='scatter'?pickW(r,[['random',3],['center',2],['walk',1]]):pickW(r,[['walk',7],['center',1],['random',1]]);
    W.appear=pickW(r,[['wipe',6],['pop',2],['pixels',2],['scale',1.5],['drop',1],['trace',1.5],['flicker',1],['fade',.8]]);
    W.exit=r()<.55?W.appear:pickW(r,[['wipe',5],['pop',2],['pixels',2],['scale',1.5],['drop',1],['flicker',1],['fade',1.5]]); if(W.exit==='trace') W.exit='fade';
    W.exitOrder=pickW(r,[['same',6],['reverse',2],['all',1],['random',1]]);
    W.fill=pickW(r,[['solid',7],['outline',2],['corners',1.4],['mix',2],['none',.8]]); W.color=pickW(r,[['red',6],['reds',2],['brand',2],['blue',.6],['white',1],['slate',.8]]);
    rfx(W,r,[['none',8],['flicker',1],['pulse',.7],['wave',.6],['bursts',.7],['fade',.4],['blink',.3]]);
    H.on=r()<.75; H.density=pickW(r,[['light',2],['medium',3],['busy',1.5]]); H.size=pick(r,[8,9,9,10,11]); H.color='auto'; H.live=r()<.7; H.op=100; H.follow=true;
    H.refresh=pickW(r,[[0,6],[1.5,.8],[2,1.2],[3,1]]); rfx(H,r,[['none',6],['flicker',1.5],['bursts',1.2],['pulse',.5],['blink',.4]]);
    if(W.fill==='none'&&!H.on) W.fill='solid'; },
  cubes(L,r){ const C=L.cubes;
    C.mode=pickW(r,[['hop',3],['stream',2.2],['rain',1],['blink',2],['orbit',1.3],['bounce',1.2],['drift',1.2],['swirl',1],['burst',1],['wave',1],['snake',1.2],['grow',1]]);
    C.count=C.mode==='orbit'?pick(r,[8,12,16]):C.mode==='snake'?pick(r,[12,20,30]):C.mode==='wave'?pick(r,[16,24,32]):Math.round(6+r()*26);
    C.size=pickW(r,[['x2',.5],[1,1.2],[2,3],[3,2],[4,1]]); C.scale=100; C.mix=r()<.18;
    C.style=pickW(r,[['solid',5],['outline',1.5],['3d',2],['corners',1]]); C.depth=30;
    C.motion=r()<.3&&/^(hop|stream|rain|orbit|snake)$/.test(C.mode)?'steps':'smooth'; C.speed=pickW(r,[[1,6],[2,2],[3,.5]]);
    C.trail=r()<.25?pick(r,[2,3,4,6]):0; C.tgap=pick(r,[1,1.5,2,3]); C.spin=pickW(r,[['none',6],['spin',1],['tick',1],['wobble',.6]]);
    C.color=pickW(r,[['red',4],['white',2],['brand',2],['slate',1],['reds',1]]); rfx(C,r,[['none',7],['flicker',1],['pulse',.8],['wave',.7],['blink',.5],['bursts',.5]]); },
  grid(L,r,s){ const G=L.grid, fb=s&&s.layers.find(x=>x.type==='blocks'&&x.on), loopy=!fb||fb.walk.cycle==='onoff'||fb.walk.cycle==='onlyon';
    G.style=pickW(r,[['lines',5],['crosses',2.5],['dots',1.5],['cells',1]]);
    G.anim=pickW(r,[['none',5],['draw',loopy?2:0],['build',loopy?1:0],['scan',1.3],['pulse',.8],['sparkle',1.2],['ripple',1.2],['wave',1],['flicker',.7],['blink',.3],['fade',.6],['twinkle',G.style==='lines'?.2:.9]]);
    G.color=pickW(r,[['#3B484B',6],['#2A2F31',2],['#A2AFB2',1],['#E6212F',.5]]); L.op=G.color==='#3B484B'||G.color==='#2A2F31'?100:Math.round(30+r()*40);
    G.mark=pick(r,[10,14,18,18,24,32]); G.dot=pick(r,[3,4,4,5,6]); G.round=r()<.3; G.lw=r()<.85?1:2; G.every=r()<.88?1:2; G.cell=22;
    G.speed=pickW(r,[[1,5],[2,2],[3,.5]]); G.amt=pick(r,[30,50,70,100]); G.str=Math.round(45+r()*45); G.sync=G.anim==='pulse'?r()<.6:r()<.2; G.hl='auto'; },
  text(L,r){ const Gp=L.gap, H=L.hud; Gp.amount=2+Math.floor(r()*6); Gp.density=pick(r,['light','medium']); Gp.size=pickW(r,[['s',1],['m',3],['l',1]]);
    Gp.color=pickW(r,[['#E6212F',4],['#A2AFB2',2],['#EBF0FA',1]]); Gp.timing=pickW(r,[['follow',5],['blink',2],['on',1.2]]);
    H.size=pick(r,[8,9,9,10]); H.live=r()<.7; H.refresh=Gp.timing==='on'?pick(r,[1.5,2,3]):pickW(r,[[0,5],[2,1],[3,1]]); rfx(H,r,[['none',5],['flicker',1.5],['bursts',1.5],['pulse',.6],['blink',.5]]); },
  trans(L,r){ const T=L.trans; T.pattern=pick(r,TRANS)[0]; T.place=pickW(r,[['through',3],['both',1.5],['reveal',1],['cover',1]]); T.len=Math.round(40+r()*50);
    T.cell=pickW(r,[[1,4],[2,2],['block',1]]); T.appear=pickW(r,[['pop',3],['scale',2],['wipe',2],['fade',1]]); T.color=pickW(r,[['red',5],['reds',2],['brand',1.5],['dark',1],['white',1]]); }
};
function randSq(s,r){ s.sq.by='rows'; s.sq.rows=pickW(r,[[5,1],[6,1.5],[7,3],[8,2],[9,1.5],[10,1],[12,.8],[14,.5]]); s.sq.gap=pickW(r,[[0,1.2],[1,5],[2,1],[4,.5]]); }
function randSym(s,r){ s.sym.mode=pickW(r,[['none',7],['x',2.5],['y',1],['quad',1],['rot',1]]); }
/* Randomize: same layers, new settings and layouts (locked layers stay). New mix: a new stack of layers (locked layers stay put).
   {layer:id}: just that layer. {only:'sq'|'sym'}: just the scene's squares or mirror */
function randomize(S0,o){ o=o||{}; const s=clone(S0), r=rng(RSEED()), nsd=()=>1+Math.floor(r()*99999);
  if(o.only==='sq'){ randSq(s,r); return s; } if(o.only==='sym'){ randSym(s,r); return s; }
  if(o.layer){ const L=s.layers.find(x=>x.id===o.layer); if(L){ RL[L.type](L,r,s); L.seed=nsd(); } return s; }
  if(o.mix||!s.layers.length) return mixStack(s,r);
  s.seed=nsd(); if(!s.lock.sq) randSq(s,r); if(!s.lock.sym) randSym(s,r);
  s.layers.forEach(L=>{ if(L.lock) return; RL[L.type](L,r,s); L.seed=nsd(); });
  return s; }
function mixStack(s,r){ const nsd=()=>1+Math.floor(r()*99999), keep=s.layers.map((L,i)=>[L,i]).filter(x=>x[0].lock), has=t=>keep.some(x=>x[0].type===t), Ls=[], mover=/^(blocks|cubes|trans)$/;
  s.seed=nsd(); if(!s.lock.sq) randSq(s,r); if(!s.lock.sym) randSym(s,r);
  const add=(type,again)=>{ if(has(type)&&!again) return null; const L=mkLayer(type,null,nsd()); Ls.push(L); return L; };
  if(r()<.85) add('grid');
  if(r()<.42) add('text');
  const under=r()<.08; if(under) add('cubes');
  if(r()<.86){ const B=add('blocks'); if(B&&r()<.16){ const B2=add('blocks',1); B2.sqm=pick(r,['x2','x2','h2']); B2.offset=pick(r,[25,50]); B2.op=pick(r,[60,75,100]); } }
  if(!under&&r()<.38) add('cubes');
  if(r()<.18) add('trans');
  if(!Ls.some(L=>mover.test(L.type))&&!keep.some(x=>mover.test(x[0].type))) add(r()<.75?'blocks':'cubes');
  keep.forEach(x=>Ls.splice(Math.min(x[1],Ls.length),0,x[0]));
  s.layers=Ls; Ls.forEach(L=>{ if(!L.lock) RL[L.type](L,r,s); });     // after the stack is made, so the grid knows how the blocks loop
  nameLayers(Ls); return s; }

/* ------------------------------------------------------------------ presets: whole stacks */
const PRESETS=[
  ['Walk on / off',{},[['grid',{grid:{style:'lines',anim:'none'}}],['blocks',{walk:{pattern:'walk',cycle:'onoff',cycles:1,order:'walk',appear:'wipe',exit:'wipe',exitOrder:'same',fill:'solid',lines:1,mix:false},hud:{on:true}}]]],
  ['HUD overlay',{},[['grid',{grid:{style:'crosses',mark:14}}],['text',{gap:{amount:6,timing:'follow'}}],['blocks',{walk:{pattern:'scatter',cycle:'flicker',cycles:2,fill:'corners',appear:'trace',exit:'fade',order:'random'},hud:{on:true,density:'busy',refresh:2}}]]],
  ['Stream',{},[['grid',{grid:{style:'lines'}}],['blocks',{walk:{pattern:'walk',cycle:'stream',cycles:2,appear:'wipe',exit:'wipe',fill:'solid',lines:1}}]]],
  ['Activity',{},[['grid',{grid:{style:'crosses',anim:'sparkle',amt:60}}],['text',{gap:{amount:7,timing:'on'},hud:{refresh:1.5,fx:'bursts',fxAmt:70,fxRate:3}}],['blocks',{walk:{pattern:'scatter',cycle:'flicker',cycles:2,fill:'mix',fx:'flicker',fxAmt:55,fxRate:3},hud:{on:true,density:'busy',refresh:2,fx:'bursts',fxAmt:70}}]]],
  ['Two walks',{},[['grid',{}],['blocks',{name:'Big walk',walk:{pattern:'walk',cycle:'onoff',fill:'solid'}}],['blocks',{name:'Small walk',sqm:'x2',offset:50,op:70,walk:{pattern:'snake',cycle:'stream',cycles:2,fill:'outline',color:'white'},hud:{on:false}}]]],
  ['Grid loop',{},[['grid',{grid:{style:'cells',anim:'ripple'}}],['text',{gap:{amount:5,timing:'blink'}}],['cubes',{cubes:{mode:'blink',count:24,size:1,style:'solid',color:'red'}}]]],
  ['Cubes',{},[['grid',{grid:{style:'dots',anim:'none'}}],['cubes',{cubes:{mode:'hop',count:22,size:2,style:'3d',motion:'smooth',color:'red'}}]]],
  ['Cube trails',{sym:{mode:'quad'}},[['grid',{grid:{style:'dots',dot:3}}],['cubes',{cubes:{mode:'swirl',count:10,size:2,trail:5,tgap:2,style:'solid',spin:'tick',color:'reds'}}]]],
  ['Snake',{},[['grid',{grid:{style:'lines'}}],['cubes',{cubes:{mode:'snake',count:24,size:2,style:'solid',color:'red'}}]]],
  ['Mirror',{sym:{mode:'x'}},[['grid',{}],['blocks',{walk:{pattern:'zigzag',cycle:'onoff',fill:'solid',appear:'wipe',exit:'wipe'}}],['cubes',{cubes:{mode:'orbit',count:12,size:3,style:'solid'}}]]],
  ['Bars',{},[['grid',{}],['blocks',{walk:{pattern:'bars',cycle:'onoff',order:'walk',appear:'wipe',exit:'wipe',exitOrder:'reverse',fill:'solid',bw:1,bh:1,mix:false},hud:{density:'light'}}]]],
  ['Transition',{},[['trans',{trans:{place:'through',len:85,cell:1,appear:'pop'}}]]]
];
function applyPreset(i){ const P=PRESETS[i], s=clone(ST), sd=1+Math.floor(Math.random()*99999);
  s.sym={mode:'none'}; merge(s,clone(P[1])); s.seed=sd;
  s.layers=P[2].map((x,j)=>mkLayer(x[0],x[1],sd+j*101)); nameLayers(s.layers); LOPEN={}; setLook(s); makeVars(); }

/* ------------------------------------------------------------------ state, history, saving */
let LOPEN={};      // which layer cards are open
let ST=norm(store.get('gb.studio',null));
const HIST={a:[],i:-1}; let saveT=0, histT=0;
function pushHist(){ const s=JSON.stringify(ST); if(HIST.a[HIST.i]===s) return; HIST.a=HIST.a.slice(0,HIST.i+1); HIST.a.push(s); if(HIST.a.length>80) HIST.a.shift(); HIST.i=HIST.a.length-1; updHist(); }
function goHist(d){ const j=HIST.i+d; if(j<0||j>=HIST.a.length) return; HIST.i=j; ST=norm(JSON.parse(HIST.a[j])); changed({hist:false,build:true}); updHist(); }
function updHist(){ $('#stBack').disabled=HIST.i<=0; $('#stFwd').disabled=HIST.i>=HIST.a.length-1; }
function setLook(s){ ST=norm(s); changed({hist:'now',build:true}); }
function changed(o){ o=o||{}; clearTimeout(saveT); saveT=setTimeout(()=>store.set('gb.studio',ST),300);
  if(o.hist==='now') pushHist(); else if(o.hist!==false){ clearTimeout(histT); histT=setTimeout(pushHist,450); }
  const M=model(ST); if(T.t>=M.N) T.t=T.t%M.N; fit(); if(o.build) buildSide(); else syncSide(); updRecipe(); }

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
  $('#stSizeTag').textContent=G.W+' × '+G.H+' · '+M.fps+' fps · '+(M.N/M.fps).toFixed(1)+'s loop · '+Math.round(G.s)+' px squares'; }
function tick(ts){ if(!T.playing) return; const M=model(ST); if(T.last) T.t=(T.t+(ts-T.last)/1000*M.fps)%M.N; T.last=ts; draw(); T.raf=requestAnimationFrame(tick); }
function play(on){ if(on==null) on=!T.playing; T.playing=!!on&&isOn(); cancelAnimationFrame(T.raf); T.last=0; if(T.playing) T.raf=requestAnimationFrame(tick);
  $('#stIcoPlay').innerHTML=T.playing?'<path d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/>':'<path d="M4 2.5v11l9-5.5z"/>'; }

/* ------------------------------------------------------------------ variations strip: three with the same layers, three new mixes */
let VARS=[], hoverV=null;
function thumbT(M){ const b=M.layers.find(o=>o.L.on&&o.L.type==='blocks'), tr=M.layers.find(o=>o.L.on&&o.L.type==='trans');
  if(tr&&!b&&tr.L.trans.place==='through') return M.N*.3;
  if(b){ const W=b.L.walk; if(W.cycle==='onoff'||W.cycle==='onlyon'){ const K=W.cycle==='onlyon'?1:Math.max(1,W.cycles|0); return mod(M.N/K*.5+(+b.L.offset||0)/100*M.N,M.N); } }
  return M.N*.4; }
function drawThumb(v,t){ const M=model(v.S), G=M.G, c=v.cv, g=c.getContext('2d'), k=c.width/G.W;
  g.setTransform(1,0,0,1,0,0); g.fillStyle=v.S.canvas.bg==='none'?'#141416':v.S.canvas.bg; g.fillRect(0,0,c.width,c.height); g.setTransform(k,0,0,k,0,0);
  try{ paint(g,M,t==null?thumbT(M):t); }catch(e){} }
function makeVars(){ const box=$('#stVars'); const G=geo(ST), th=64, tw=Math.round(clamp(th*G.W/G.H,40,150)), d=window.devicePixelRatio||1;
  VARS=[]; for(let i=0;i<6;i++){ const mix=i%2===1; VARS.push({S:randomize(ST,{mix}),mix}); }
  box.innerHTML='<span class="lab">Try</span>'+VARS.map((v,i)=>`<button class="st-var${v.mix?' mix':''}" data-var="${i}" title="${v.mix?'A new mix of layers':'Your layers, new settings'} — click to use it, hover to play it"><canvas width="${tw*d}" height="${th*d}" style="width:${tw}px;height:${th}px"></canvas><span>${esc(recipe(v.S,true))}</span></button>`).join('')+
    '<button class="btn ghost" id="stMoreVars" title="Six more (V)">More ↻</button>';
  $$('.st-var',box).forEach((b,i)=>{ VARS[i].cv=$('canvas',b); drawThumb(VARS[i]); }); }
function hoverLoop(){ if(!hoverV) return; const M=model(hoverV.S); hoverV.t=((hoverV.t||0)+M.fps/60)%M.N; drawThumb(hoverV,hoverV.t); requestAnimationFrame(hoverLoop); }

/* ------------------------------------------------------------------ recipe line and layer summaries */
const fxSum=o=>!o||!o.fx||o.fx==='none'?'':nameOf(FX,o.fx)+' '+o.fxAmt+'%';
const SQM=[['scene','Same'],['h2','2×'],['x2','½'],['x3','⅓'],['custom','Custom']];
function layerSum(L){ switch(L.type){
  case 'blocks': { const W=L.walk, z=W.pattern==='bars'?'':' '+(W.mix?W.wMin+'–'+W.wMax+'×'+(W.square?'□':W.hMin+'–'+W.hMax):W.bw+'×'+(W.square?W.bw:W.bh));
    return [nameOf(PATTERNS,W.pattern)+z,nameOf(CYCLES,W.cycle).toLowerCase(),L.hud.on?'HUD'+(L.hud.refresh>0?' ↻'+L.hud.refresh+'s':''):'',fxSum(W).toLowerCase()].filter(Boolean).join(' · '); }
  case 'cubes': { const C=L.cubes; return [nameOf(CUBE_MODES,C.mode)+' ×'+C.count,nameOf(CUBE_SIZES,C.size),C.trail>0?'trails':'',C.spin!=='none'?nameOf(SPINS,C.spin).toLowerCase():'',fxSum(C).toLowerCase()].filter(Boolean).join(' · '); }
  case 'grid': { const G=L.grid; return [nameOf(GSTYLES,G.style),G.anim!=='none'?nameOf(GRID_ANIMS,G.anim).toLowerCase():'',L.op<100?L.op+'%':''].filter(Boolean).join(' · '); }
  case 'text': return [L.gap.amount+' areas',{follow:'with blocks',blink:'blink',on:'always on'}[L.gap.timing||'follow'],L.hud.refresh>0?'↻'+L.hud.refresh+'s':'',fxSum(L.hud).toLowerCase()].filter(Boolean).join(' · ');
  default: return nameOf(TRANS,L.trans.pattern)+' · '+{through:'pass-through',reveal:'reveal',cover:'cover',both:'both ends'}[L.trans.place]; } }
function shortSum(L){ switch(L.type){ case 'blocks': return nameOf(PATTERNS,L.walk.pattern)+(L.hud.on?'+HUD':''); case 'cubes': return 'Cubes '+nameOf(CUBE_MODES,L.cubes.mode).toLowerCase();
  case 'grid': return L.grid.anim!=='none'?'Grid '+nameOf(GRID_ANIMS,L.grid.anim).toLowerCase():''; case 'text': return 'Text'; default: return nameOf(TRANS,L.trans.pattern); } }
function recipe(S,short){ if(!Array.isArray(S.layers)) S=norm(S); const vis=S.layers.filter(L=>L.on).slice().reverse();
  const p=vis.map(L=>short?shortSum(L):L.name+': '+layerSum(L)).filter(Boolean); if(S.sym.mode!=='none') p.push(nameOf(SYMS,S.sym.mode));
  return p.join(short?' · ':'   ·   ')||(short?'Grid':'Empty'); }
function updRecipe(){ $('#stRecipe').textContent=recipe(ST); }

/* ------------------------------------------------------------------ side panel: scene groups, then the layer stack. Each layer is a card of
   twirldown groups; the main settings show, the finer ones wait under “More options” */
const FXR=[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[6,'6'],[8,'8']];
const FXF=(o,allMore,name)=>{ const on=L=>getP(L,o+'.fx')!=='none';
  return [{p:o+'.fx',t:name||'',type:'grid',opts:FX,cols:4,more:allMore,tip:'Flicker: random dips · Blink: hard on / off · Pulse: breathes · Fade: slow uneven fades · Wave: a pulse sweeping across · Bursts: short bursts of activity'},
    {p:o+'.fxAmt',t:'Strength',type:'range',min:5,max:100,step:1,unit:'%',show:on,more:allMore},
    {p:o+'.fxRate',t:'Beats a loop',type:'seg',opts:FXR,show:on,more:allMore,tip:'How many times a loop it happens (whole numbers, so it still loops)'},
    {p:o+'.fxSync',t:'',type:'check',label:'All together (not each on its own)',show:on,more:true}]; };
const COLS_TXT=[['#E6212F','Red'],['#A2AFB2','Slate'],['#EBF0FA','White'],['#3B484B','Steel'],['#121212','Black']];
const LAYERG={t:'Layer',sum:L=>[L.op<100?L.op+'%':'',L.blend!=='normal'?nameOf(BLENDS_O,L.blend):'',L.mirror!=='scene'?nameOf(SYMS,L.mirror):'',L.sqm!=='scene'?'squares '+nameOf(SQM,L.sqm):'',+L.offset?'+'+L.offset+'%':''].filter(Boolean).join(' · '),f:[
  {p:'op',t:'Opacity',type:'range',min:0,max:100,step:1,unit:'%'},
  {p:'blend',t:'Blend',type:'seg',opts:[['normal','Normal'],['add','Add'],['screen','Screen'],['multiply','Multiply']]},
  {p:'mirror',t:'Mirror',type:'select',opts:[['scene','Like the scene']].concat(SYMS),tip:'Mirror this layer its own way'},
  {p:'sqm',t:'Squares',type:'seg',opts:SQM,tip:'This layer’s own square size: 2× bigger, ½ or ⅓ the size, or set your own'},
  {p:'sq.rows',t:'Rows',type:'num',min:2,max:60,step:1,unit:'rows',show:L=>L.sqm==='custom'},
  {p:'sq.gap',t:'Gap',type:'num',min:0,max:200,step:1,unit:'px',show:L=>L.sqm==='custom'},
  {p:'sq.edge',t:'Sides',type:'seg',opts:[['bleed','Bleed off'],['fit','Whole squares']],show:L=>L.sqm==='custom'},
  {info:'lsq',fn:L=>{ const G=geo(layerS(ST,L)); return G.R+' rows · '+Math.round(G.s)+' px squares'; },show:L=>L.sqm!=='scene'},
  {p:'offset',t:'Time offset',type:'range',min:0,max:99,step:1,unit:'%',more:true,tip:'Starts this layer later in the loop (it still loops)'},
  {p:'name',t:'Name',type:'text',more:true}]};
const BLENDS_O=[['normal','Normal'],['add','Add'],['screen','Screen'],['multiply','Multiply']];
const SG=[
  {k:'canvas',t:'Canvas',sum:S=>S.canvas.w+' × '+S.canvas.h+' · '+S.canvas.dur+'s'+(S.canvas.bg==='none'?' · clear':''),f:[
    {p:'canvas.size',t:'Size',type:'select',opts:SIZES},
    {p:'canvas.w',t:'Width',type:'num',min:16,max:8192,step:2,unit:'px',show:S=>S.canvas.size==='custom'},
    {p:'canvas.h',t:'Height',type:'num',min:16,max:8192,step:2,unit:'px',show:S=>S.canvas.size==='custom'},
    {p:'canvas.dur',t:'Loop length',type:'num',min:.5,max:120,step:.5,unit:'s',tip:'Everything loops seamlessly over this length'},
    {p:'canvas.bg',t:'Background',type:'seg',opts:[['none','Clear'],['#1F1F1F','Dark'],['#121212','Black'],['#EBF0FA','Light'],['#E6212F','Red']],tip:'Clear = transparent in MOV and PNG'},
    {p:'canvas.fps',t:'Frame rate',type:'seg',opts:[[24,'24'],[25,'25'],[30,'30'],[60,'60']],more:true}]},
  {k:'sq',t:'Squares',lock:'sq',dice:'sq',sum:S=>{ const G=geo(S); return G.R+' rows · '+Math.round(G.s)+' px'; },f:[
    {p:'sq.by',t:'Set by',type:'seg',opts:[['auto','Auto'],['rows','Rows'],['px','Size']],tip:'Auto: about 7 rows. Rows: how many fit the height. Size: the square size in pixels'},
    {p:'sq.rows',t:'Rows',type:'num',min:2,max:60,step:1,unit:'rows',show:S=>S.sq.by==='rows'},
    {p:'sq.px',t:'Size',type:'num',min:4,max:2000,step:2,unit:'px',show:S=>S.sq.by==='px',tip:'Rounded so whole rows fit the height'},
    {p:'sq.gap',t:'Gap',type:'num',min:0,max:200,step:1,unit:'px',tip:'Space between squares, at 1080 (scales with the canvas)'},
    {info:'sq',fn:S=>{ const G=geo(S); return G.R+' rows × '+(G.cF1-G.cF0+1)+' columns · '+(Math.round(G.s*10)/10)+' px squares'+(G.gut?' · '+G.gut+' px gaps':''); }},
    {p:'sq.edge',t:'Sides',type:'seg',opts:[['bleed','Bleed off'],['fit','Whole squares']],more:true,tip:'Bleed off: columns run off both sides. Whole squares: only whole squares show, centred'},
    {note:'Locked: Randomize leaves the square size alone. Each layer can also have its own (Layer › Squares).',more:true}]},
  {k:'sym',t:'Mirror',lock:'sym',dice:'sym',sum:S=>nameOf(SYMS,S.sym.mode),f:[
    {p:'sym.mode',t:'',type:'grid',opts:SYMS,cols:3},
    {note:'Made in one half (or quarter) and mirrored; text stays readable. Each layer can mirror its own way (Layer › Mirror).'}]}
];
const LG={
  blocks:[
    {t:'Blocks',sum:L=>nameOf(PATTERNS,L.walk.pattern),f:[
      {p:'walk.pattern',t:'',type:'grid',opts:PATTERNS},
      {p:'walk.bw',t:'Width',type:'num',min:1,max:24,step:1,unit:'sq',show:L=>!L.walk.mix,tip:'In squares'},
      {p:'walk.bh',t:'Height',type:'num',min:1,max:12,step:1,unit:'sq',show:L=>!L.walk.mix&&!(L.walk.square&&L.walk.pattern!=='bars')},
      {p:'walk.mix',t:'',type:'check',label:'Mixed sizes',show:L=>L.walk.pattern!=='bars'},
      {pair:['walk.wMin','walk.wMax'],t:'Widths',type:'pair',min:1,max:24,step:1,show:L=>L.walk.mix&&L.walk.pattern!=='bars'},
      {pair:['walk.hMin','walk.hMax'],t:'Heights',type:'pair',min:1,max:12,step:1,show:L=>L.walk.mix&&!L.walk.square&&L.walk.pattern!=='bars'},
      {p:'walk.fill',t:'Fill',type:'seg',opts:FILLS},
      {p:'walk.color',t:'Colour',type:'pal',opts:PAL_OPTS},
      {p:'walk.square',t:'',type:'check',label:'Square blocks (height = width)',show:L=>L.walk.pattern!=='bars',more:true},
      {p:'walk.lines',t:'Lines',type:'seg',opts:[[1,'1'],[2,'2'],[3,'3']],show:L=>L.walk.pattern!=='scatter'&&L.walk.pattern!=='bars',more:true},
      {p:'walk.dir',t:'Direction',type:'seg',opts:[['ltr','Left → right'],['rtl','Right → left']],more:true}]},
    {t:'Motion',sum:L=>nameOf(CYCLES,L.walk.cycle)+(L.walk.cycle!=='onlyon'&&L.walk.cycles>1?' ×'+L.walk.cycles:''),f:[
      {p:'walk.cycle',t:'Loop',type:'seg',opts:CYCLES,tip:'On → off: starts and ends empty. Stream: a line that never stops walking. Blink: blocks pop on and off. On, stay: walks on and holds (an intro, not a loop)'},
      {p:'walk.cycles',t:'Times a loop',type:'seg',opts:[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×']],show:L=>L.walk.cycle!=='onlyon'},
      {p:'walk.appear',t:'Appear',type:'grid',opts:STYLES},
      {p:'walk.exit',t:'Leave',type:'grid',opts:STYLES,show:L=>L.walk.cycle!=='onlyon'},
      {p:'walk.pace',t:'Walk time',type:'range',min:10,max:46,step:1,unit:'%',more:true,tip:'How much of the loop the walk on (and off) takes'},
      {p:'walk.order',t:'Order on',type:'seg',opts:[['walk','Walk'],['random','Random'],['center','Centre out'],['all','All']],more:true},
      {p:'walk.exitOrder',t:'Order off',type:'seg',opts:[['same','Walk off'],['reverse','Reverse'],['all','Together'],['random','Random']],show:L=>L.walk.cycle==='onoff',more:true}]},
    {t:'Flicker & pulse',sum:L=>fxSum(L.walk)||'Steady',f:FXF('walk',false,'')},
    {t:'HUD text',on:'hud.on',sum:L=>[L.hud.refresh>0?'↻ '+L.hud.refresh+'s':'',fxSum(L.hud)].filter(Boolean).join(' · '),f:[
      {p:'hud.density',t:'Amount',type:'seg',opts:[['light','Light'],['medium','Medium'],['busy','Busy']]},
      {p:'hud.refresh',t:'Refresh',type:'seg',opts:REFRESH,tip:'Swap in new text every few seconds (it still loops)'},
      {btn:'newtext',t:'New text ↻',tip:'Same blocks, new words and numbers (T)'},
      {p:'hud.size',t:'Text size',type:'range',min:6,max:24,step:1,unit:'px',more:true,tip:'At 1080 — scales with the canvas'},
      {p:'hud.color',t:'Colour',type:'seg',opts:[['auto','Auto'],['#EBF0FA','White'],['#121212','Black'],['#E6212F','Red'],['#A2AFB2','Slate']],more:true},
      {p:'hud.op',t:'Opacity',type:'range',min:5,max:100,step:1,unit:'%',more:true},
      {p:'hud.live',t:'',type:'check',label:'Live: numbers tick, hashes scramble',more:true},
      {p:'hud.follow',t:'',type:'check',label:'Flickers with its block',more:true},
      ...FXF('hud',true,'Text flicker'),
      {note:'The HUD look (modules, graphs, font) comes from the Builder’s Content › Text HUD tab.',more:true}]},
    LAYERG],
  cubes:[
    {t:'Cubes',sum:L=>nameOf(CUBE_MODES,L.cubes.mode)+' ×'+L.cubes.count,f:[
      {p:'cubes.mode',t:'',type:'grid',opts:CUBE_MODES,cols:4},
      {p:'cubes.count',t:'How many',type:'range',min:1,max:120,step:1,unit:''},
      {p:'cubes.size',t:'Size',type:'seg',opts:CUBE_SIZES,tip:'In squares of the grid'},
      {p:'cubes.color',t:'Colour',type:'pal',opts:PAL_OPTS},
      {p:'cubes.speed',t:'Speed',type:'seg',opts:[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×'],[6,'6×']],more:true,tip:'Whole laps a loop, so it still loops'},
      {p:'cubes.motion',t:'Moves',type:'seg',opts:[['smooth','Smooth'],['steps','Square by square']],more:true},
      {p:'cubes.scale',t:'Scale',type:'range',min:20,max:300,step:5,unit:'%',more:true},
      {p:'cubes.mix',t:'',type:'check',label:'Mixed sizes',more:true}]},
    {t:'Style & trails',sum:L=>[nameOf([['solid','Solid'],['outline','Outline'],['corners','Corners'],['3d','3D']],L.cubes.style),L.cubes.trail>0?'trail '+L.cubes.trail:'',L.cubes.spin!=='none'?nameOf(SPINS,L.cubes.spin).toLowerCase():''].filter(Boolean).join(' · '),f:[
      {p:'cubes.style',t:'Style',type:'seg',opts:[['solid','Solid'],['outline','Outline'],['corners','Corners'],['3d','3D']]},
      {p:'cubes.depth',t:'Depth',type:'range',min:5,max:80,step:1,unit:'%',show:L=>L.cubes.style==='3d'},
      {p:'cubes.spin',t:'Spin',type:'seg',opts:SPINS},
      {p:'cubes.trail',t:'Trail',type:'range',min:0,max:12,step:1,unit:'',tip:'Fading copies behind each cube'},
      {p:'cubes.tgap',t:'Trail gap',type:'range',min:.5,max:8,step:.5,unit:' fr',show:L=>L.cubes.trail>0,more:true,tip:'Frames between the copies'}]},
    {t:'Flicker & pulse',sum:L=>fxSum(L.cubes)||'Steady',f:FXF('cubes',false,'')},
    LAYERG],
  grid:[
    {t:'Grid',sum:L=>nameOf(GSTYLES,L.grid.style),f:[
      {p:'grid.style',t:'Style',type:'seg',opts:GSTYLES},
      {p:'grid.color',t:'Colour',type:'swatch',opts:[['#3B484B','Steel'],['#2A2F31','Dim'],['#A2AFB2','Slate'],['#E6212F','Red'],['#EBF0FA','White']]},
      {p:'grid.mark',t:'Cross size',type:'range',min:2,max:100,step:1,unit:'%',show:L=>L.grid.style==='crosses',tip:'How far the arms reach, as a share of a square'},
      {p:'grid.dot',t:'Dot size',type:'range',min:1,max:40,step:1,unit:'px',show:L=>L.grid.style==='dots',tip:'At 1080 — scales with the canvas'},
      {p:'grid.round',t:'',type:'check',label:'Round dots',show:L=>L.grid.style==='dots'},
      {p:'grid.cell',t:'Strength',type:'range',min:2,max:100,step:1,unit:'%',show:L=>L.grid.style==='cells'},
      {p:'grid.lw',t:'Line width',type:'range',min:1,max:8,step:.5,unit:'px',show:L=>L.grid.style==='lines'||L.grid.style==='crosses',more:true},
      {p:'grid.every',t:'Every',type:'seg',opts:[[1,'All'],[2,'2nd'],[3,'3rd'],[4,'4th']],more:true,tip:'Only every 2nd, 3rd… line or mark, counted from the centre'}]},
    {t:'Animation',sum:L=>L.grid.anim==='none'?'None':nameOf(GRID_ANIMS,L.grid.anim)+(PERG[L.grid.anim]?' '+L.grid.str+'%':''),f:[
      {p:'grid.anim',t:'',type:'grid',opts:GRID_ANIMS,cols:4,tip:'Draw on / Build: the grid comes and goes. Scan, Ripple, Wave, Sparkle: light runs over the squares. Pulse, Flicker, Blink, Fade, Twinkle: each line or mark on its own'},
      {p:'grid.str',t:'Strength',type:'range',min:5,max:100,step:1,unit:'%',show:L=>!!(PERG[L.grid.anim]||HLG[L.grid.anim])},
      {p:'grid.amt',t:'How many',type:'range',min:5,max:100,step:1,unit:'%',show:L=>!!PERG[L.grid.anim]||L.grid.anim==='sparkle',tip:'Share of the lines / marks that animate'},
      {p:'grid.speed',t:'Speed',type:'seg',opts:[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×'],[6,'6×']],show:L=>!/^(none|draw|build)$/.test(L.grid.anim)},
      {p:'grid.sync',t:'',type:'check',label:'All together (not each on its own)',show:L=>!!PERG[L.grid.anim],more:true},
      {p:'grid.hl',t:'Light',type:'swatch',opts:[['auto','Auto (lighter grid colour)'],['#E6212F','Red'],['#EBF0FA','White'],['#A2AFB2','Slate'],['#0061E2','Blue']],show:L=>!!HLG[L.grid.anim],more:true}]},
    LAYERG],
  text:[
    {t:'Text between blocks',sum:L=>L.gap.amount+' areas',f:[
      {p:'gap.amount',t:'Areas',type:'range',min:1,max:16,step:1,unit:''},
      {p:'gap.timing',t:'Timing',type:'seg',opts:[['follow','With blocks'],['blink','Blink'],['on','Always on']],tip:'With blocks: comes and goes like the first block layer. Blink: each area on and off. Always on: stays (try Refresh)'},
      {p:'hud.refresh',t:'Refresh',type:'seg',opts:REFRESH,tip:'Swap in new text every few seconds (it still loops)'},
      {btn:'newtext',t:'New text ↻',tip:'Same places, new words and numbers (T)'},
      {p:'gap.color',t:'Colour',type:'swatch',opts:COLS_TXT},
      {p:'gap.density',t:'Amount',type:'seg',opts:[['light','Light'],['medium','Medium'],['busy','Busy']],more:true},
      {p:'gap.size',t:'Area size',type:'seg',opts:[['s','Small'],['m','Medium'],['l','Large']],more:true},
      {p:'hud.size',t:'Text size',type:'range',min:6,max:24,step:1,unit:'px',more:true},
      {p:'hud.live',t:'',type:'check',label:'Live: numbers tick, hashes scramble',more:true}]},
    {t:'Flicker & pulse',sum:L=>fxSum(L.hud)||'Steady',f:FXF('hud',false,'')},
    LAYERG],
  trans:[
    {t:'Transition',sum:L=>nameOf(TRANS,L.trans.pattern),f:[
      {p:'trans.pattern',t:'',type:'grid',opts:TRANS,cols:3},
      {p:'trans.place',t:'When',type:'seg',opts:[['through','Pass-through'],['reveal','Reveal'],['cover','Cover'],['both','Both ends']],tip:'Pass-through: covers then clears mid-loop (a cut transition). Reveal: starts covered. Cover: ends covered. Both ends: a seamless loop that hides at the seam'},
      {p:'trans.len',t:'Length',type:'range',min:10,max:100,step:1,unit:'%'},
      {p:'trans.color',t:'Colour',type:'pal',opts:PAL_OPTS},
      {p:'trans.cell',t:'Chunk',type:'seg',opts:[[1,'1 square'],[2,'2 × 2'],[3,'3 × 3'],['block','Block size']],more:true},
      {p:'trans.appear',t:'Each chunk',type:'seg',opts:[['pop','Pop'],['scale','Scale'],['wipe','Wipe'],['fade','Fade']],more:true}]},
    LAYERG]
};
const fmap=gs=>{ const m={}; gs.forEach(g=>g.f.forEach(f=>{ if(f.p) m[f.p]=f; if(f.pair) f.pair.forEach(p=>m[p]=f); })); return m; };
const FS=fmap(SG), FL={}; Object.keys(LG).forEach(k=>FL[k]=fmap(LG[k]));
const ICO={lock:'<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>',
  dice:'<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2" y="2" width="12" height="12" rx="2.5"/><circle cx="5.5" cy="5.5" r=".9" fill="currentColor"/><circle cx="10.5" cy="10.5" r=".9" fill="currentColor"/><circle cx="8" cy="8" r=".9" fill="currentColor"/></svg>',
  eye:'<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8s-2.4 4.5-6.5 4.5S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/></svg>',
  eyeOff:'<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 8s2.4-4 6-4 6 4 6 4M2 8s2.4 4 6 4 6-4 6-4" opacity=".35"/><path d="M3 13 13 3"/></svg>',
  more:'<svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><circle cx="3.5" cy="8" r="1.3"/><circle cx="8" cy="8" r="1.3"/><circle cx="12.5" cy="8" r="1.3"/></svg>'};
const CAR='<svg width="9" height="9" viewBox="0 0 8 8"><path d="M1.5 2.75 4 5.25l2.5-2.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const fmtV=(v,f)=>(Math.round(+v*10)/10)+(f.unit||'');
function fieldHTML(f){
  if(f.note) return `<div class="st-info note">${esc(f.note)}</div>`;
  if(f.info) return `<div class="st-info" data-row="info:${f.info}" data-info="${f.info}"></div>`;
  if(f.btn) return `<div class="st-f" data-row="btn:${f.btn}"><span class="lbl"></span><button class="btn st-fbtn" data-act="${f.btn}" title="${esc(f.tip||'')}">${esc(f.t)}</button></div>`;
  const key=f.p||f.pair.join('|'), tip=f.tip?` title="${esc(f.tip)}"`:'';
  if(f.type==='check') return `<label class="check st-ck" data-row="${key}"${tip}><input type="checkbox" data-p="${f.p}"> ${esc(f.label)}</label>`;
  let c='';
  if(f.type==='seg') c=`<div class="seg" data-p="${f.p}">${f.opts.map(o=>`<button data-v="${esc(o[0])}">${esc(o[1])}</button>`).join('')}</div>`;
  else if(f.type==='grid') c=`<div class="st-pgrid" data-p="${f.p}" style="grid-template-columns:repeat(${f.cols||4},minmax(0,1fr))">${f.opts.map(o=>`<button data-v="${esc(o[0])}" title="${esc(o[1])}">${esc(o[1])}</button>`).join('')}</div>`;
  else if(f.type==='pal') c=`<div class="st-pal" data-p="${f.p}">${f.opts.map(o=>`<button data-v="${o[0]}" title="${esc(o[1])}">${PALS[o[0]].slice(0,4).map(h=>`<i style="background:${h}"></i>`).join('')}</button>`).join('')}</div>`;
  else if(f.type==='swatch') c=`<div class="st-pal" data-p="${f.p}">${f.opts.map(o=>`<button data-v="${o[0]}" title="${esc(o[1])}"${o[0]==='auto'?' class="auto"':''}><i${o[0]==='auto'?'':` style="background:${o[0]}"`}></i></button>`).join('')}</div>`;
  else if(f.type==='num') c=`<div class="num"><button data-d="-1">−</button><input type="number" data-p="${f.p}" min="${f.min}" max="${f.max}" step="${f.step}"><span class="unit">${esc(f.unit||'')}</span><button data-d="1">+</button></div>`;
  else if(f.type==='pair') c=`<div class="st-pair">${f.pair.map(p=>`<div class="num"><button data-d="-1">−</button><input type="number" data-p="${p}" min="${f.min}" max="${f.max}" step="${f.step}"><button data-d="1">+</button></div>`).join('<span>to</span>')}</div>`;
  else if(f.type==='range') c=`<div class="rv"><input type="range" data-p="${f.p}" min="${f.min}" max="${f.max}" step="${f.step}"><span class="rvv"></span></div>`;
  else if(f.type==='select') c=`<select class="msel" data-p="${f.p}">${f.opts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`;
  else if(f.type==='text') c=`<input class="st-txt" type="text" data-p="${f.p}" maxlength="40" spellcheck="false">`;
  const stk=!f.t||f.type==='grid'||(f.type==='seg'&&(f.opts.length>4||f.opts.reduce((n,o)=>n+String(o[1]).length,0)>22));
  return `<div class="st-f${stk?' stk':''}" data-row="${key}">${f.t?`<span class="lbl"${tip}>${esc(f.t)}</span>`:''}${c}</div>`;
}
let GOPEN=store.get('gb.studio.g',{}), MORE=store.get('gb.studio.more',{});
const GDEF={'blocks:0':1,'cubes:0':1,'grid:0':1,'text:0':1,'trans:0':1,'grid:1':1};      // groups open until you close them
function groupHTML(g,key){ const open=key in GOPEN?!!GOPEN[key]:!!GDEF[key], mo=!!MORE[key], main=g.f.filter(f=>!f.more), more=g.f.filter(f=>f.more);
  return `<div class="st-g${open?'':' closed'}" data-g="${key}"><div class="st-gh" data-gt="${key}"><span class="car">${CAR}</span><span class="tt">${esc(g.t)}</span><span class="gs" data-gs></span>`+
    (g.on?`<button class="st-sw" data-on="${g.on}" title="On / off"></button>`:'')+
    (g.lock?`<button class="st-ib" data-lock="${g.lock}" title="Lock: Randomize and New mix leave this alone">${ICO.lock}</button>`:'')+
    (g.dice?`<button class="st-ib" data-dice="${g.dice}" title="Randomize just this">${ICO.dice}</button>`:'')+
    `</div><div class="st-gb">${main.map(fieldHTML).join('')}`+
    (more.length?`<button class="st-more${mo?' on':''}" data-more="${key}"><span>${mo?'Fewer options':'More options'}</span><b>${CAR}</b></button><div class="st-mb"${mo?'':' hidden'}>${more.map(fieldHTML).join('')}</div>`:'')+
    `</div></div>`; }
const cardBody=L=>LG[L.type].map((g,gi)=>groupHTML(g,L.type+':'+gi)).join('');
function layerHTML(L){ const open=!!LOPEN[L.id];
  return `<div class="st-layer${open?' open':''}${L.on?'':' off'}" data-lid="${L.id}"><div class="st-lh" draggable="true" data-lopen title="Click to open or close · drag to reorder">`+
    `<button class="st-eye" data-eye title="Show / hide · Alt-click: show only this">${L.on?ICO.eye:ICO.eyeOff}</button>`+
    `<span class="st-dot" style="background:${LT[L.type].c}"></span><span class="car">${CAR}</span>`+
    `<span class="st-lname"><b title="Double-click to rename">${esc(L.name)}</b><i>${esc(layerSum(L))}</i></span>`+
    `<button class="st-ib" data-ldice title="Randomize this layer’s settings">${ICO.dice}</button>`+
    `<button class="st-ib${L.lock?' on':''}" data-llock title="Lock: Randomize and New mix leave this layer alone">${ICO.lock}</button>`+
    `<button class="st-ib" data-lmenu title="Duplicate, move, delete…">${ICO.more}</button></div>`+
    `<div class="st-lb">${open?cardBody(L):''}</div></div>`; }
function buildSide(){ const side=$('#stSide'), sc=side.scrollTop;
  if(ST.layers.length&&!ST.layers.some(L=>L.id in LOPEN)) LOPEN[ST.layers[ST.layers.length-1].id]=true;     // a fresh stack opens its top layer
  side.innerHTML=`<div class="st-scene">${SG.map(g=>groupHTML(g,'S:'+g.k)).join('')}</div>`+
    `<div class="st-lhead"><span class="tt">Layers</span><span class="st-lcount">${ST.layers.length}</span><span class="spacer"></span><button class="btn ghost st-add" data-add title="Add a layer: blocks, cubes, grid, text or a transition">+ Add layer</button></div>`+
    `<div class="st-layers">${ST.layers.length?ST.layers.slice().reverse().map(layerHTML).join(''):'<div class="st-empty">No layers yet — add one, or press New mix (M).</div>'}</div>`+
    `<div class="st-hint">The top of the list draws on top. Drag a layer to reorder, double-click its name to rename.</div>`;
  side.scrollTop=sc; syncSide(); }
function rebuildCard(L){ const card=$(`.st-layer[data-lid="${L.id}"]`); if(!card) return; const open=!!LOPEN[L.id]; card.classList.toggle('open',open); $('.st-lb',card).innerHTML=open?cardBody(L):''; syncCard(card,L); }
function syncSide(){ const side=$('#stSide'); if(!side.firstChild) return;
  SG.forEach(g=>{ const el=$(`[data-g="S:${g.k}"]`,side); if(el) syncGroup(el,g,ST); });
  $$('.st-layer',side).forEach(card=>{ const L=ST.layers.find(x=>x.id===card.dataset.lid); if(L) syncCard(card,L); }); }
function syncCard(card,L){ card.classList.toggle('off',!L.on); const eye=$('[data-eye]',card); if(eye.dataset.s!==String(L.on)){ eye.innerHTML=L.on?ICO.eye:ICO.eyeOff; eye.dataset.s=String(L.on); }
  $('[data-llock]',card).classList.toggle('on',!!L.lock);
  const nm=$('.st-lname b',card); if(nm&&nm.contentEditable!=='true') nm.textContent=L.name; $('.st-lname i',card).textContent=layerSum(L);
  if(card.classList.contains('open')) LG[L.type].forEach((g,gi)=>{ const el=$(`[data-g="${L.type}:${gi}"]`,card); if(el) syncGroup(el,g,L); }); }
function syncGroup(el,g,o){
  if(g.on){ const on=!!getP(o,g.on); el.classList.toggle('off',!on); const sw=$('.st-gh .st-sw',el); if(sw) sw.classList.toggle('on',on); }
  if(g.lock){ const lk=$('[data-lock]',el); if(lk) lk.classList.toggle('on',!!ST.lock[g.lock]); }
  const gs=$('[data-gs]',el); if(gs) gs.textContent=g.sum?g.sum(o):'';
  g.f.forEach(f=>syncField(el,f,o)); }
function syncField(el,f,o){
  const key=f.p||(f.pair&&f.pair.join('|'))||(f.btn&&'btn:'+f.btn)||(f.info&&'info:'+f.info); if(!key) return;
  if(f.show){ const row=el.querySelector(`[data-row="${key}"]`); if(row) row.hidden=!f.show(o,ST); }
  if(f.info){ const n=el.querySelector(`[data-info="${f.info}"]`); if(n&&!n.hidden) n.textContent=f.fn(o); return; }
  if(f.btn) return;
  if(f.pair){ f.pair.forEach(p=>{ const inp=el.querySelector(`[data-p="${p}"]`); if(inp&&document.activeElement!==inp) inp.value=getP(o,p); }); return; }
  const v=getP(o,f.p);
  if(f.type==='seg'||f.type==='grid'||f.type==='pal'||f.type==='swatch') $$(`[data-p="${f.p}"] [data-v]`,el).forEach(b=>b.classList.toggle('on',b.dataset.v===String(v)));
  else { const inp=el.querySelector(`[data-p="${f.p}"]`); if(!inp||document.activeElement===inp) return; if(f.type==='check') inp.checked=!!v; else inp.value=v==null?'':v;
    if(f.type==='range'){ const sp=inp.parentElement.querySelector('.rvv'); if(sp) sp.textContent=fmtV(v,f); } } }
function typed(f,raw,cur){ if(!f) return raw; if(f.opts){ const o=f.opts.find(x=>String(x[0])===String(raw)); return o?o[0]:raw; }
  if(f.type==='num'||f.type==='range'||f.type==='pair'){ const n=+raw; return isFinite(n)&&String(raw).trim()!==''?clamp(n,f.min,f.max):cur; } return raw; }
function setVal(o,p,v){ const sc=o===ST;
  if(sc&&p==='sq.by'&&v!==ST.sq.by){ const G=geo(ST); ST.sq.rows=G.R; ST.sq.px=Math.round(G.s); }          // start from what shows now
  if(!sc&&p==='sqm'&&v==='custom'&&o.sqm!=='custom'){ const G=geo(layerS(ST,o)); o.sq={rows:G.R,gap:ST.sq.gap,edge:ST.sq.edge}; }
  if(!sc&&p==='walk.mix'&&v&&!o.walk.mix) mixFrom(o.walk);
  if(!sc&&p==='name'){ v=String(v).trim().slice(0,40); if(!v) v=o.name; }
  setP(o,p,v);
  if(sc&&p==='canvas.size'&&v!=='custom'){ const m=String(v).split('x'); ST.canvas.w=+m[0]; ST.canvas.h=+m[1]; }
  if(!sc&&p==='walk.fill'&&v==='none'&&!o.hud.on) API.toast('No fill: turn on HUD text so the blocks show something','ok');
  changed(); }
function ctxOf(el){ const card=el.closest('[data-lid]'); if(card){ const L=ST.layers.find(x=>x.id===card.dataset.lid); return L?{o:L,F:FL[L.type],card}:null; } return {o:ST,F:FS,card:null}; }
let DRAG=null;
function sideEvents(){ const side=$('#stSide');
  side.addEventListener('click',e=>{ const t=e.target; if(t.closest('[contenteditable="true"]')) return;
    const add=t.closest('[data-add]'); if(add){ popAdd(add); return; }
    const c=ctxOf(t); if(!c) return; const o=c.o;
    if(c.card){ const L=o;
      if(t.closest('[data-eye]')){ if(e.altKey){ const solo=ST.layers.every(x=>x===L?x.on:!x.on); ST.layers.forEach(x=>x.on=solo?true:x===L); } else L.on=!L.on; changed(); return; }
      if(t.closest('[data-ldice]')){ setLook(randomize(ST,{layer:L.id})); return; }
      if(t.closest('[data-llock]')){ L.lock=!L.lock; changed({hist:false}); return; }
      const mb=t.closest('[data-lmenu]'); if(mb){ popLayer(mb,L); return; }
      if(t.closest('[data-lopen]')&&!t.closest('button')){ LOPEN[L.id]=!LOPEN[L.id]; rebuildCard(L); return; } }
    const sw=t.closest('.st-sw'); if(sw){ setVal(o,sw.dataset.on,!getP(o,sw.dataset.on)); return; }
    const lk=t.closest('[data-lock]'); if(lk){ ST.lock[lk.dataset.lock]=!ST.lock[lk.dataset.lock]; changed({hist:false}); return; }
    const dc=t.closest('[data-dice]'); if(dc){ setLook(randomize(ST,{only:dc.dataset.dice})); return; }
    const mo=t.closest('[data-more]'); if(mo){ const k=mo.dataset.more; MORE[k]=!MORE[k]; store.set('gb.studio.more',MORE); mo.classList.toggle('on',MORE[k]); mo.firstElementChild.textContent=MORE[k]?'Fewer options':'More options'; mo.nextElementSibling.hidden=!MORE[k]; return; }
    const ac=t.closest('[data-act]'); if(ac){ if(ac.dataset.act==='newtext') newText(c.card?o:null); return; }
    const gh=t.closest('[data-gt]'); if(gh&&!t.closest('button')){ const k=gh.dataset.gt, g=gh.parentElement, cl=!g.classList.contains('closed'); g.classList.toggle('closed',cl); GOPEN[k]=!cl; store.set('gb.studio.g',GOPEN); return; }
    const sb=t.closest('[data-p] [data-v]'); if(sb){ const p=sb.parentElement.dataset.p; setVal(o,p,typed(c.F[p],sb.dataset.v,getP(o,p))); return; }
    const nb=t.closest('.num [data-d]'); if(nb){ const inp=$('input',nb.parentElement), p=inp.dataset.p, f=c.F[p]; setVal(o,p,typed(f,(+inp.value||0)+(+nb.dataset.d)*(f.step||1),getP(o,p))); return; } });
  side.addEventListener('input',e=>{ const t=e.target; if(!t.dataset||!t.dataset.p) return; const c=ctxOf(t); if(!c) return; const p=t.dataset.p, f=c.F[p];
    if(f&&f.type==='range'){ setVal(c.o,p,typed(f,t.value,getP(c.o,p))); const sp=t.parentElement.querySelector('.rvv'); if(sp) sp.textContent=fmtV(getP(c.o,p),f); } });
  side.addEventListener('change',e=>{ const t=e.target; if(!t.dataset||!t.dataset.p) return; const c=ctxOf(t); if(!c) return; const p=t.dataset.p, f=c.F[p]; if(!f||f.type==='range') return;
    setVal(c.o,p,f.type==='check'?t.checked:typed(f,t.value,getP(c.o,p))); if(f.type==='num'||f.type==='pair') t.value=getP(c.o,p); });
  side.addEventListener('dblclick',e=>{ const b=e.target.closest('.st-lname b'); if(!b) return; const c=ctxOf(b); if(!c||!c.card) return; e.preventDefault();
    b.contentEditable='true'; b.focus(); try{ document.getSelection().selectAllChildren(b); }catch(x){}
    const fin=ok=>{ b.removeEventListener('blur',onBlur); b.removeEventListener('keydown',onKey); b.contentEditable='false';
      const v=b.textContent.trim().slice(0,40); if(ok&&v&&v!==c.o.name){ c.o.name=v; changed(); } else b.textContent=c.o.name; };
    const onBlur=()=>fin(true), onKey=ev=>{ ev.stopPropagation(); if(ev.key==='Enter'){ ev.preventDefault(); b.removeEventListener('blur',onBlur); fin(true); } else if(ev.key==='Escape'){ ev.preventDefault(); b.removeEventListener('blur',onBlur); fin(false); } };
    b.addEventListener('blur',onBlur); b.addEventListener('keydown',onKey); });
  /* drag a layer's header to reorder */
  const clr=()=>$$('.st-layer',side).forEach(c=>c.classList.remove('drop-above','drop-below'));
  side.addEventListener('dragstart',e=>{ const h=e.target.closest&&e.target.closest('.st-lh'); if(!h) return; const card=h.parentElement; DRAG=card.dataset.lid; card.classList.add('dragging');
    e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain',DRAG); }catch(x){} });
  side.addEventListener('dragend',()=>{ DRAG=null; clr(); $$('.st-layer.dragging',side).forEach(c=>c.classList.remove('dragging')); });
  side.addEventListener('dragover',e=>{ if(!DRAG) return; const card=e.target.closest('.st-layer'); if(!card) return; e.preventDefault(); e.dataTransfer.dropEffect='move';
    const h=$('.st-lh',card).getBoundingClientRect(), above=e.clientY<h.top+h.height/2; clr(); if(card.dataset.lid!==DRAG) card.classList.add(above?'drop-above':'drop-below'); });
  side.addEventListener('drop',e=>{ if(!DRAG) return; e.preventDefault(); const card=e.target.closest('.st-layer'), id=DRAG; DRAG=null; if(!card||card.dataset.lid===id){ clr(); return; }
    const above=card.classList.contains('drop-above'), s=clone(ST), Ls=s.layers, L=Ls.splice(Ls.findIndex(x=>x.id===id),1)[0]; let to=Ls.findIndex(x=>x.id===card.dataset.lid); if(above) to++;
    Ls.splice(to,0,L); setLook(s); });
}

/* ------------------------------------------------------------------ small pop-up menus: add a layer, a layer's ⋯ menu */
let POP=null;
function closePop(){ if(POP){ POP.remove(); POP=null; } }
function openPop(anchor,html,onPick){ closePop(); const p=document.createElement('div'); p.className='st-pop'; p.innerHTML=html; document.body.appendChild(p);
  const r=anchor.getBoundingClientRect(), w=p.offsetWidth, h=p.offsetHeight; let x=Math.min(r.right-w,innerWidth-w-8), y=r.bottom+4; if(y+h>innerHeight-8) y=Math.max(8,r.top-h-4);
  p.style.left=Math.max(8,x)+'px'; p.style.top=y+'px'; POP=p;
  p.addEventListener('click',e=>{ const b=e.target.closest('[data-pk]'); if(!b||b.disabled) return; closePop(); onPick(b.dataset.pk); }); }
document.addEventListener('mousedown',e=>{ if(POP&&!POP.contains(e.target)) closePop(); },true);
const ADD_INFO={blocks:'A block walk, with HUD text inside',cubes:'Small squares moving about',grid:'Lines, crosses, dots or cells',text:'HUD text in the empty squares',trans:'Fills the frame, then clears'};
function popAdd(btn){ openPop(btn,`<div class="st-pop-h">Add a layer</div>`+Object.keys(LT).map(k=>`<button data-pk="${k}"><span class="st-dot" style="background:${LT[k].c}"></span><b>${LT[k].name}</b><i>${ADD_INFO[k]}</i></button>`).join(''),addLayer); }
function addLayer(type){ const s=clone(ST), L=mkLayer(type,null,null); if(type!=='grid') RL[type](L,rng(RSEED()),s); L.name=uniqueName(s.layers,type);
  if(type==='grid') s.layers.unshift(L); else s.layers.push(L); LOPEN[L.id]=true; setLook(s); API.toast(`Added ${L.name}`+(type==='grid'?' (at the bottom)':''),'ok'); }
function popLayer(btn,L){ const i=ST.layers.indexOf(L), n=ST.layers.length, solo=ST.layers.every(x=>x===L?x.on:!x.on);
  openPop(btn,[['dup','Duplicate','Same settings, new layout'],['seed','New layout','Same settings, new seed'],['rand','Randomize settings','Like its dice button'],['up','Move up','Draws over the one above',i>=n-1],['down','Move down','',i<=0],['solo',solo?'Show all layers':'Show only this',''],['del','Delete','⌘Z brings it back']]
    .map(x=>`<button data-pk="${x[0]}"${x[3]?' disabled':''}${x[0]==='del'?' class="danger"':''}><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</button>`).join(''),k=>layerAct(L.id,k)); }
function layerAct(id,k){ const s=clone(ST), Ls=s.layers, i=Ls.findIndex(x=>x.id===id); if(i<0) return; const L=Ls[i];
  if(k==='rand'){ setLook(randomize(ST,{layer:id})); return; }
  if(k==='dup'){ const D=clone(L); D.id=newId(); D.seed=1+Math.floor(Math.random()*99999); D.name=uniqueName(Ls,D.type,L.name); D.lock=false; Ls.splice(i+1,0,D); LOPEN[D.id]=true; LOPEN[id]=false; }
  else if(k==='seed') L.seed=1+Math.floor(Math.random()*99999);
  else if(k==='up'&&i<Ls.length-1){ Ls.splice(i,1); Ls.splice(i+1,0,L); }
  else if(k==='down'&&i>0){ Ls.splice(i,1); Ls.splice(i-1,0,L); }
  else if(k==='solo'){ const solo=Ls.every(x=>x===L?x.on:!x.on); Ls.forEach(x=>x.on=solo?true:x===L); }
  else if(k==='del'){ Ls.splice(i,1); delete LOPEN[id]; API.toast(`Deleted ${L.name} — ⌘Z brings it back`); }
  setLook(s); }

/* ------------------------------------------------------------------ presets and saved looks */
let LOOKS=store.get('gb.studio.looks',[]);
function renderChips(){ $('#stPresets').innerHTML=PRESETS.map((p,i)=>`<button class="st-chip" data-pre="${i}" title="Start from this stack of layers — then Shuffle, Randomize or change any layer">${esc(p[0])}</button>`).join('')+
  LOOKS.map((l,i)=>{ let t=''; try{ t=recipe(norm(l.S)); }catch(e){} return `<button class="st-chip mine" data-look="${i}" title="${esc(t)}">★ ${esc(l.name)}<span class="x" data-del="${i}" title="Remove">✕</span></button>`; }).join(''); }

/* ------------------------------------------------------------------ export */
const XP=Object.assign({fmt:'mov',size:'1',loops:'1'},store.get('gb.studio.exp',{}));
function xSeg(id,v){ $$('#'+id+' [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===String(v))); }
function xInfo(){ const M=model(ST), k=+XP.size, mp4=XP.fmt==='mp4', W=mp4?Math.max(2,Math.round(M.G.W*k/2)*2):Math.round(M.G.W*k), H=mp4?Math.max(2,Math.round(M.G.H*k/2)*2):Math.round(M.G.H*k);
  $('#stxLoopsF').hidden=XP.fmt==='png';
  const fr=M.N*(+XP.loops||1), clear=ST.canvas.bg==='none';
  let t=`<b>${W} × ${H}</b> px`+(XP.fmt==='png'?` · frame ${Math.floor(T.t)}`:` · ${fr} frames · ${(fr/M.fps).toFixed(1)}s at ${M.fps} fps`);
  if(XP.fmt==='mp4'&&clear) t+='<br>The background is clear — MP4 has no transparency, so it comes out black. Use MOV with alpha to overlay it.';
  if(XP.fmt==='mov'&&clear) t+='<br>Transparent background: drop it over footage in After Effects or Premiere.';
  if(ST.layers.some(L=>L.on&&L.type==='blocks'&&L.walk.cycle==='onlyon')&&XP.fmt!=='png') t+='<br><span style="color:#F5A524">“On, stay” walks on and holds — it isn’t a loop.</span>';
  if(XP.fmt==='mp4'&&typeof VideoEncoder==='undefined') t+='<br><span style="color:#F5A524">This browser / After Effects version can’t encode MP4 — use MOV with alpha, or the web app in Chrome.</span>';
  $('#stxInfo').innerHTML=t; $('#stxGo').disabled=XP.fmt==='mp4'&&typeof VideoEncoder==='undefined'; }
function xOpen(){ play(false); xSeg('stxFmt',XP.fmt); xSeg('stxSize',XP.size); xSeg('stxLoops',XP.loops); $('#stxBar').hidden=true; $('#stxGo').hidden=false; $('#stxCancel').textContent='Cancel'; xInfo(); $('#stExpModal').hidden=false; }
const XS={busy:false,cancel:false};
const xBytes=d=>d instanceof ArrayBuffer?new Uint8Array(d.slice(0)):new Uint8Array(d.buffer,d.byteOffset||0,d.byteLength).slice();
async function xRun(){
  const M=model(ST), G=M.G, fps=M.fps, k=+XP.size||1, fmt=XP.fmt, mp4=fmt==='mp4';
  const W=mp4?Math.max(2,Math.round(G.W*k/2)*2):Math.max(1,Math.round(G.W*k)), H=mp4?Math.max(2,Math.round(G.H*k/2)*2):Math.max(1,Math.round(G.H*k));
  const vis=ST.layers.filter(L=>L.on), fb=vis.find(L=>L.type==='blocks'), slug='studio-'+(fb?fb.walk.pattern:vis.some(L=>L.type==='cubes')?'cubes':vis.some(L=>L.type==='trans')?'transition':'grid')+'-s'+ST.seed+'-'+W+'x'+H, name=API.projFile(slug,fmt);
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
  else { play(false); closePop(); API.builderShow(); } }
$('#modeTabs').addEventListener('click',e=>{ const b=e.target.closest('[data-mode]'); if(b) setMode(b.dataset.mode); });
const doRand=()=>{ setLook(randomize(ST)); makeVars(); };
const doMix=()=>{ setLook(randomize(ST,{mix:true})); makeVars(); };
const doShuffle=()=>{ const s=clone(ST); s.seed=1+Math.floor(Math.random()*99999); s.layers.forEach(L=>{ if(!L.lock) L.seed=1+Math.floor(Math.random()*99999); }); setLook(s); };
/* new HUD words and numbers, same layout: one layer, or every visible layer with text (T) */
function newText(L){ const ls=L?[L]:ST.layers.filter(x=>x.on&&((x.type==='blocks'&&x.hud.on)||x.type==='text'));
  if(!ls.length){ API.toast('No HUD text showing — turn on HUD text in a Blocks layer, or add a Text layer'); return; }
  ls.forEach(x=>x.hud.seed=((+x.hud.seed||0)+1)%9973); changed({hist:'now'}); }
$('#stRand').onclick=doRand; $('#stMix').onclick=doMix; $('#stShuffle').onclick=doShuffle; $('#stBack').onclick=()=>goHist(-1); $('#stFwd').onclick=()=>goHist(1);
$('#stExport').onclick=xOpen; $('#stPlay').onclick=()=>play();
$('#stChecker').onchange=()=>draw();
const sb=$('#stScrub'); sb.addEventListener('input',()=>{ T.scrubbing=true; play(false); T.t=+sb.value; draw(); }); sb.addEventListener('change',()=>{ T.scrubbing=false; });
$('#stSaveLook').onclick=()=>{ const n='Look '+(LOOKS.length+1); LOOKS.push({name:n,S:clone(ST)}); store.set('gb.studio.looks',LOOKS); renderChips(); API.toast(`Saved “${n}” — it’s in the chips at the top`,'ok'); };
$('#stPresets').addEventListener('click',e=>{ const d=e.target.closest('[data-del]'); if(d){ e.stopPropagation(); LOOKS.splice(+d.dataset.del,1); store.set('gb.studio.looks',LOOKS); renderChips(); return; }
  const p=e.target.closest('[data-pre]'); if(p){ applyPreset(+p.dataset.pre); return; } const l=e.target.closest('[data-look]'); if(l){ const L=LOOKS[+l.dataset.look]; if(L){ LOPEN={}; setLook(L.S); } } });
$('#stVars').addEventListener('click',e=>{ if(e.target.closest('#stMoreVars')){ makeVars(); return; } const b=e.target.closest('[data-var]'); if(!b) return; const v=VARS[+b.dataset.var]; if(v){ const cur=clone(ST); if(v.mix) LOPEN={}; setLook(v.S); v.S=cur; drawThumb(v); $('span',b).textContent=recipe(cur,true); } });
$('#stVars').addEventListener('mouseover',e=>{ const b=e.target.closest('[data-var]'); const v=b?VARS[+b.dataset.var]:null; if(v===hoverV) return; if(hoverV) drawThumb(hoverV); hoverV=v; if(v){ v.t=thumbT(model(v.S)); requestAnimationFrame(hoverLoop); } });
$('#stVars').addEventListener('mouseleave',()=>{ if(hoverV) drawThumb(hoverV); hoverV=null; });
document.addEventListener('keydown',e=>{ if(!isOn()) return; const t=e.target, mod=e.metaKey||e.ctrlKey, k=e.key, kl=k.length===1?k.toLowerCase():k;
  if(!$('#stExpModal').hidden){ if(k==='Escape'&&!XS.busy){ $('#stExpModal').hidden=true; e.preventDefault(); } return; }
  if(POP&&k==='Escape'){ closePop(); e.preventDefault(); return; }
  const typing=t&&t.matches&&(t.matches('input:not([type=checkbox]):not([type=range]),textarea,select')||t.isContentEditable); if(typing) return;
  if(mod&&kl==='z'){ e.preventDefault(); goHist(e.shiftKey?1:-1); return; } if(mod&&kl==='y'){ e.preventDefault(); goHist(1); return; } if(mod||e.altKey) return;
  if(k===' '){ e.preventDefault(); if(t&&t.tagName==='BUTTON') t.blur(); play(); } else if(kl==='r') doRand(); else if(kl==='m') doMix(); else if(kl==='s') doShuffle(); else if(kl==='t') newText(null);
  else if(kl==='e') xOpen(); else if(kl==='v') makeVars();
  else if(k==='ArrowLeft'||k==='ArrowRight'){ e.preventDefault(); play(false); const M=model(ST); T.t=mod2(Math.floor(T.t)+(k==='ArrowLeft'?-1:1)*(e.shiftKey?10:1),M.N); draw(); }
  else if(k==='Home'){ play(false); T.t=0; draw(); } });
const mod2=(v,m)=>((v%m)+m)%m;

/* ------------------------------------------------------------------ start */
buildSide(); sideEvents(); renderChips(); updRecipe(); pushHist();
if(window.ResizeObserver) new ResizeObserver(()=>{ if(isOn()) fit(); }).observe(stage); else window.addEventListener('resize',()=>{ if(isOn()) fit(); });
const fontsIn=()=>{ API.hudReset(); MCACHE.clear(); if(isOn()){ draw(); VARS.forEach(v=>drawThumb(v)); } };   /* text is measured with the real font once it arrives */
try{ if(document.fonts){ if(document.fonts.ready) document.fonts.ready.then(fontsIn); if(document.fonts.addEventListener) document.fonts.addEventListener('loadingdone',fontsIn); } }catch(e){}
if(store.get('gb.mode','builder')==='studio') setMode('studio');
window.__gbStudioT={model,paint,geo,randomize,get S(){ return ST; },setLook,RL,PRESETS,recipe,norm,mkLayer,act,layerS,applyPreset,newText,layerAct,addLayer};   /* for tests */
};
