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
const IO_PATS=[['none','None'],['fade','Fade'],['flicker','Flicker']].concat(TRANS);         // a layer's in / out
const SIO_PATS=[['cut','Cut'],['fade','Fade']].concat(TRANS);                                 // the scene's in / out
const SIO_COLS=[['#121212','Black'],['#1F1F1F','Dark'],['#E6212F','Red'],['#EBF0FA','Light'],['clear','Clear']];
const SPEEDS=[[.25,'¼×'],[.5,'½×'],[1,'1×'],[1.5,'1½×'],[2,'2×'],[3,'3×'],[4,'4×']];
const EASE_O=[['io','Smooth'],['out','Out'],['in','In'],['lin','Linear'],['cut','Cut']];
const LIST=API.lists||{FILL_MODULES:[],TXT:[],GRAPHS:[],MICROS:[],COMBOS:[],PATTERNS:[]};
const CT_KINDS=[['text','Readouts','Key / values, logs, hashes, status lines, counters'],['graph','Graphs','Lines, bars, candles, waveforms, volume…'],['micro','Micrographics','Gauges, scopes, spark tables, spec sheets, timelines, radar, block chains… with their own type'],['combo','Stats & badges','Icon + big number, status badges, icon rows'],['icon','Icons','A pixel icon in open space'],['pat','Patterns','Dots, crosses, hatching in the space that’s left']];
const onSet=(list,on)=>{ const o={}; list.forEach(x=>o[x[0]]=on.indexOf(x[0])>=0); return o; };
const TXT_O=LIST.FILL_MODULES.filter(m=>LIST.TXT.indexOf(m[0])>=0);
const CT_DEF={builder:false,kinds:{text:true,graph:true,micro:true,combo:true,icon:true,pat:false},
  mods:onSet(TXT_O,['kv','status','hashes','block','log','counter','barcode','phrase','mempool','validator','latency','progress','consensus']),
  graphs:onSet(LIST.GRAPHS,['line','area','bars','hist','candles','meter','network','wave']),
  micros:onSet(LIST.MICROS,LIST.MICROS.map(m=>m[0]).filter(k=>k!=='globe')),mtype:'all',mirror:'flip',
  combos:onSet(LIST.COMBOS,['stat','badge','iconrow','labelgraph']),pats:onSet(LIST.PATTERNS,['dots','cross'])};
const AN_DEF={inMode:'type',cps:69,buildDur:12,steps:0,stagger:4,delay:0,outMode:'typeoff',outDur:12,liveRate:6,count:true,scramble:true};
/* colours and sizes for each part of the HUD ('text' = same as the text). Sizes are at 1080 and scale with the canvas */
const LOOK_DEF={gcol:'text',icol:'text',ncol:'text',pcol:'text',gsize:100,isize:24,lw:1.5,psp:8};

/* ------------------------------------------------------------------ the look: canvas, squares and mirror for the scene, then a stack of layers (first = bottom) */
const FILLS=[['solid','Solid'],['outline','Outline'],['corners','Corners'],['mix','Mix'],['none','None']];
const REFRESH=[[0,'Off'],[1,'1s'],[1.5,'1.5s'],[2,'2s'],[3,'3s'],[5,'5s']];
const GRID_ANIMS=[['none','None'],['draw','Draw on'],['build','Build'],['scan','Scan'],['ripple','Ripple'],['wave','Wave'],['sparkle','Sparkle'],['pulse','Pulse'],['flicker','Flicker'],['blink','Blink'],['fade','Fade'],['twinkle','Twinkle']];
const PERG={pulse:1,flicker:1,blink:1,fade:1,twinkle:1};          // grid animations that act on each line / cross / dot / cell
const LT={            // layer types and what each one holds (opacity, blend, time offset, mirror and squares are common)
  blocks:{name:'Blocks',c:'#E6212F',d:{walk:{pattern:'walk',bw:3,bh:1,mix:false,wMin:1,wMax:5,hMin:1,hMax:2,square:false,lines:1,dir:'ltr',cycle:'onoff',cycles:1,pace:36,order:'walk',appear:'wipe',exit:'wipe',exitOrder:'same',fill:'solid',color:'red',fx:'none',fxAmt:60,fxRate:3,fxSync:false},
    hud:{on:true,density:'medium',size:9,color:'auto',live:true,seed:0,refresh:0,op:100,follow:true,lift:0,fx:'none',fxAmt:60,fxRate:3,fxSync:false,ct:CT_DEF,an:AN_DEF,look:LOOK_DEF}}},
  cubes:{name:'Cubes',c:'#FF7F7B',d:{cubes:{mode:'hop',count:14,size:2,scale:100,mix:false,style:'solid',motion:'smooth',speed:1,trail:0,tgap:1.5,spin:'none',depth:30,color:'red',fx:'none',fxAmt:60,fxRate:3,fxSync:false}}},
  grid:{name:'Grid',c:'#A2AFB2',d:{grid:{style:'lines',color:'#3B484B',lw:1,mark:18,dot:4,round:false,cell:22,every:1,anim:'none',speed:1,amt:100,str:70,sync:false,hl:'auto'}}},
  text:{name:'Text',c:'#ffb44d',d:{gap:{amount:4,density:'light',size:'m',color:'#E6212F',timing:'follow'},hud:{size:9,live:true,seed:0,refresh:0,op:100,fx:'none',fxAmt:60,fxRate:3,fxSync:false,ct:CT_DEF,an:AN_DEF,look:LOOK_DEF}}},
  trans:{name:'Transition',c:'#3176D3',d:{trans:{pattern:'wipeR',place:'through',len:70,cell:1,appear:'pop',color:'red'}}}
};
const LCOM={on:true,lock:false,op:100,blend:'normal',z:0,offset:0,speed:1,mirror:'scene',sqm:'scene',sq:{rows:14,gap:1,edge:'bleed'},keys:[],kback:true,io:{in:{p:'none',dur:.6,at:0,ap:'wipe',cell:1},out:{p:'none',dur:.6,at:0,ap:'wipe',cell:1}}};
const LDEF={}; Object.keys(LT).forEach(k=>{ LDEF[k]=merge(clone(LCOM),clone(LT[k].d)); LDEF[k].type=k; });
const SDEF={v:2,seed:7,
  canvas:{size:'1920x1080',w:1920,h:1080,dur:6,fps:30,bg:'none',loops:1},
  io:{in:{on:false,p:'wipeR',from:'#121212',dur:1},out:{on:false,p:'wipeR',to:'#121212',dur:1},cell:1,ap:'pop',stagger:0},
  sq:{by:'auto',rows:7,px:150,gap:1,edge:'bleed'},
  sym:{mode:'none'},
  /* depth: layers sit at their own distance (Layer › Depth), a camera moves past them. Flat: straight on, with parallax.
     Tilted: the stack lies back and spreads out (an exploded view) */
  depth:{on:false,view:'flat',tilt:50,spin:-30,cam:'none',amt:30,rate:1,persp:50,zoom:100,dof:0,focus:0,shadow:0,fill:true},
  lock:{sq:true,sym:false,depth:true},      // scene parts Randomize leaves alone (square size, depth: locked until you unlock them)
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
  if(!o.lock) o.lock={sq:true,sym:false,depth:true};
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
  const Wk=S.walk, cyc=Wk.cycle, K=cyc==='onlyon'?1:clamp(Math.round(Wk.cycles)||1,1,24), one=Wk.pattern==='scatter'||Wk.pattern==='bars', nl=one?1:clamp(Math.round(Wk.lines)||1,1,3);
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
    copies(S,G,b).forEach((cp,ci)=>{ const q=cell(G,cp.c,cp.r,b.w,b.h); if(q.x+q.w<=0||q.x>=G.W) return;
      ev.push({q,c:cp.c,r:cp.r,w:b.w,h:b.h,dx:b.dx*cp.fx,dy:b.dy*cp.fy,col,fill,tOn,dIn,tOff,dOut,inS:Wk.appear,outS:Wk.exit,id:i+1,fx:cp.fx,fy:cp.fy,cp:ci}); }); };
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
    copies(S,G,{c,r:rr,w,h}).forEach((cp,ci)=>{ const q=cell(G,cp.c,cp.r,w,h); times.forEach(tm=>out.push({q,c:cp.c,r:cp.r,w,h,id,tOn:tm[0],tOff:tm[1],fx:cp.fx,fy:cp.fy,cp:ci})); });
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
  return {q,sz,off,nx0,nx1,ny,sp:clamp(Math.round(+Cb.speed)||1,1,16),cubes:out};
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
/* the grid cut into chunks (mw × mh squares), each with a delay d (0..1) for a pattern — used by transitions and by in / out */
function chunkOrder(G,P,mw,mh,seed,m){
  const ch=[], fx=!!SYMX[m], fy=!!SYMY[m]||m==='rot', c0=G.cA-mod(G.cA,mw);
  let i=0, j=0;
  for(let r=0;r<G.R;r+=mh,j++){ i=0; for(let c=c0;c<=G.cB;c+=mw,i++){ const q=cell(G,c,r,mw,Math.min(mh,G.R-r)); ch.push({q,i,j,c,r}); } }
  const nI=i, nJ=j, sp=[];
  if(P==='spiral'){ let x0=0,y0=0,x1=nI-1,y1=nJ-1; while(x0<=x1&&y0<=y1){ for(let x=x0;x<=x1;x++) sp.push(x+','+y0); for(let y=y0+1;y<=y1;y++) sp.push(x1+','+y); if(y1>y0) for(let x=x1-1;x>=x0;x--) sp.push(x+','+y1); if(x1>x0) for(let y=y1-1;y>y0;y--) sp.push(x0+','+y); x0++;y0++;x1--;y1--; } }
  const spi={}; sp.forEach((k,n)=>spi[k]=n);
  ch.forEach(o=>{ let u=(o.q.x+o.q.w/2)/G.W, v=(o.q.y+o.q.h/2)/G.H; if(fx) u=1-Math.abs(2*u-1); if(fy) v=1-Math.abs(2*v-1);
    const h1=hash(seed*3+o.i,o.j*17+1), ar=G.H/G.W; let d;
    switch(P){ case 'wipeR': d=u; break; case 'wipeL': d=1-u; break; case 'wipeD': d=v; break; case 'wipeU': d=1-v; break;
      case 'diag': d=u+v*ar; break; case 'diag2': d=u+(1-v)*ar; break;
      case 'iris': d=Math.max(Math.abs(u-.5),Math.abs(v-.5)*ar); break; case 'edges': d=-Math.max(Math.abs(u-.5),Math.abs(v-.5)*ar); break;
      case 'split': d=Math.abs(u-.5); break; case 'clock': d=Math.atan2(v-.5,u-.5); break;
      case 'spiral': d=spi[o.i+','+o.j]||0; break; case 'snake': d=o.j*nI+(o.j%2?nI-1-o.i:o.i); break;
      case 'blinds': d=o.j%2?u:1-u; break; case 'checker': d=((o.i+o.j)%2)+h1*.9; break;
      case 'rain': d=hash(seed+o.i,5)*.7+v*.5; break; case 'stairs': d=Math.floor(u*7)+(1-v)*.8; break;
      case 'rows': d=o.j*.5+u*1.5; break; default: d=h1; }
    o.d=d; });
  let lo=Infinity, hi=-Infinity; ch.forEach(o=>{ lo=Math.min(lo,o.d); hi=Math.max(hi,o.d); }); ch.forEach(o=>o.d=hi>lo?(o.d-lo)/(hi-lo):0);
  return ch; }
const wipeDir=P=>{ const dy=P==='wipeU'?-1:P==='wipeD'||P==='rain'?1:0; return [dy?0:(P==='wipeL'?-1:1),dy]; };
function schedTrans(S,G,N){
  const T=S.trans; if(!T.on) return null;
  const mw=T.cell==='block'?clamp(Math.round(S.walk.bw)||1,1,24):clamp(Math.round(T.cell)||1,1,8), mh=T.cell==='block'?clamp(Math.round(S.walk.bh)||1,1,G.R):mw;
  const pal=PALS[T.color]||PALS.red, P=T.pattern, ch=chunkOrder(G,P,mw,mh,S.seed,S.sym.mode);
  ch.forEach(o=>{ o.col=pal[Math.floor(hash(S.seed+o.i*7,o.j)*pal.length)]; });
  const len=N*clamp(+T.len||70,10,100)/100, half=len/2, hold=Math.min(len*.08,N*.04), ph=[];
  if(T.place==='through'){ const m0=N/2; ph.push(['cover',m0-half,m0-hold/2],['uncover',m0+hold/2,m0+half]); }
  else if(T.place==='reveal') ph.push(['uncover',0,half]);
  else if(T.place==='cover') ph.push(['cover',N-half,N]);
  else ph.push(['uncover',0,half],['cover',N-half,N]);
  const dirx=P==='wipeL'?-1:1, diry=P==='wipeU'?-1:P==='wipeD'||P==='rain'?1:0;
  return {ch,ph,startCovered:ph[0][0]==='uncover',dx:diry?0:dirx,dy:diry};
}

/* ------------------------------------------------------------------ the model for a look (cached): one sub-model per layer, plus its changes over time,
   its speed (a time remap) and its in / out. The timeline is the loop played canvas.loops times; changes repeat every loop. */
const MCACHE=new Map(), CHC=new Map();
const BLENDS={normal:'source-over',add:'lighter',screen:'screen',multiply:'multiply'};
function buildLM(S,L,ctx){ const LS=layerS(S,L,ctx.firstB), LG=geo(LS), reg=region(LS,LG), N=ctx.N; let blocks=[], gaps=[], cubes=null, trans=null, wrap=true;
  if(L.type==='blocks'){ blocks=schedBlocks(LS,LG,N,reg); wrap=LS.walk.cycle!=='onlyon'; }
  else if(L.type==='text'){ const fB=ctx.firstB, tm=LS.gap.timing||'follow', fw=tm==='follow'&&fB?fB.walk:null, cyc=tm==='on'?'on':fw?fw.cycle:'flicker';
    gaps=schedGaps(LS,LG,N,reg,ctx.bR,cyc,cyc==='onoff'?clamp(Math.round(fw.cycles)||1,1,24):1); wrap=cyc!=='onlyon'; }
  else if(L.type==='cubes') cubes=schedCubes(LS,LG,N,reg);
  else if(L.type==='trans') trans=schedTrans(LS,LG,N);
  return {type:L.type,S:LS,G:LG,N,fps:ctx.fps,blocks,gaps,cubes,trans,wrap}; }
/* changes over time. A change (key) holds only what it changes; values carry forward to the next change and, unless the layer says not to,
   ease back to the start just before the loop ends, so it still loops. What only affects drawing (opacity, flicker, the grid's look, cube style…)
   tweens; anything that changes the layout (pattern, size, seed, content…) crossfades or cuts between two layouts.
   "Start again" restarts the layer's animation at the change. */
const KNOKEY=/^(name|offset|io\.|lock|on$|kback)/;
const KDRAW=/^(op|blend|speed|z|hud\.(op|fx|fxAmt|fxRate|fxSync|follow|lift)|walk\.(fx|fxAmt|fxRate|fxSync)|grid\.[a-zA-Z]+|cubes\.(fx|fxAmt|fxRate|fxSync|style|depth|spin|trail|tgap|motion)|gap\.color)$/;
const KSKIP={keys:1,id:1,name:1,lock:1,on:1,io:1,kback:1,type:1};
const NOLERP=/(^grid\.speed|fxRate|^grid\.every)$/;      // rates and counts crossfade: tweening a rate would race the animation through its cycle
const EASES={io:E.io,out:E.out,in:E.in,lin:u=>u,cut:u=>u};
function leaves(o,pre,out){ for(const k in o){ if(!pre&&KSKIP[k]) continue; const v=o[k], p=pre+k; if(v&&typeof v==='object'&&!Array.isArray(v)) leaves(v,p+'.',out); else out[p]=v; } return out; }
function leafDiff(a,b){ const A=leaves(a,'',{}), B=leaves(b,'',{}), out=[]; for(const p in Object.assign({},A,B)) if(JSON.stringify(A[p])!==JSON.stringify(B[p])) out.push(p); return out; }
function structKey(L){ const A=leaves(L,'',{}), o={}; for(const p in A) if(!KDRAW.test(p)) o[p]=A[p]; return JSON.stringify(o); }
const isHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const lerpHex=(a,b,k)=>{ const x=rgb(a), y=rgb(b); return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join(''); };
const canLerp=(a,b)=>(typeof a==='number'&&typeof b==='number')||(isHex(a)&&isHex(b))||a===b;
const sortedKeys=L=>(L.keys||[]).slice().sort((a,b)=>a.t-b.t);
/* the full settings at each change, in time order: [{K, L}] */
function keyStates(L){ const out=[]; let cur=L; sortedKeys(L).forEach(K=>{ cur=clone(cur); for(const p in K.set) if(!KNOKEY.test(p)) setP(cur,p,clone(K.set[p])); out.push({K,L:cur}); }); return out; }
function prepKeys(o,N){ const L=o.L; o.sk0=structKey(L); o.st0={L,sk:o.sk0,toff:null}; o.vars=new Map([[o.sk0,o.M]]); o.ks=null;
  const KS=keyStates(L); if(!KS.length) return;
  const list=[], mk=(prev,st)=>{ st.diff=leafDiff(prev.L,st.L); st.lerp=st.diff.every(p=>KDRAW.test(p)&&!NOLERP.test(p)&&canLerp(getP(prev.L,p),getP(st.L,p))); return st; };
  let prev=o.st0, toff=null;
  KS.forEach(x=>{ const K=x.K, t=clamp(+K.t||0,0,.998), d=K.ease==='cut'?0:clamp(+K.d||0,0,1-t); if(K.fresh) toff=t*N;
    const st=mk(prev,{L:x.L,sk:structKey(x.L),toff,K}); list.push({t,d,ease:K.ease||'io',prev,st}); prev=st; });
  if(L.kback!==false){ const last=list[list.length-1], end=last.t+last.d, back=Math.min(Math.max(last.d,.06),1-end);
    if(back>.001) list.push({t:1-back,d:back,ease:'io',prev,st:mk(prev,{L,sk:o.sk0,toff:null}),back:true}); }
  o.ks=list; }
function kState(o,u){ const ks=o.ks; if(!ks) return {A:o.st0}; let i=-1; for(let j=0;j<ks.length;j++){ if(ks[j].t<=u) i=j; else break; }
  if(i<0) return {A:o.st0}; const e=ks[i];
  if(e.d>0&&u<e.t+e.d) return {A:e.prev,B:e.st,k:(EASES[e.ease]||E.io)(clamp((u-e.t)/e.d,0,1)),e};
  return {A:e.st}; }
/* speed: the layer's own clock runs faster or slower (ramps between changes). On a looping layer the total is evened out to whole laps of the loop */
function prepSpeed(o,N,TL){ const L=o.L, sp=u=>{ const s=kState(o,u), a=+s.A.L.speed||1; return s.B?a+((+s.B.L.speed||1)-a)*s.k:a; };
  o.tau=null; o.laps=null; if((+L.speed||1)===1&&!(o.ks&&o.ks.some(e=>(+e.st.L.speed||1)!==1))) return;
  const R=2, n=Math.round(TL*R), arr=new Float32Array(n+1); let acc=0;
  for(let i=1;i<=n;i++){ acc+=Math.max(0,sp(mod((i-.5)/R,N)/N))/R; arr[i]=acc; }
  if(o.M.wrap){ const laps=Math.max(1,Math.round(acc/N)), sc=acc>0?laps*N/acc:1; for(let i=0;i<=n;i++) arr[i]*=sc; o.laps=laps; o.lapsRaw=acc/N; }
  o.tau=arr; o.tauR=R; }
function tauAt(o,t){ if(!o.tau) return t; const R=o.tauR, a=o.tau, n=a.length-1, x=t*R; if(x<=0) return t; if(x>=n) return a[n]+(x-n)/R; const i=Math.floor(x); return a[i]+(a[i+1]-a[i])*(x-i); }
function model(S0){
  const k=JSON.stringify(S0,(kk,v)=>kk==='name'||kk==='lock'?undefined:v);
  let M=MCACHE.get(k); if(M) return M;
  const S=clone(S0), G=geo(S), fps=clamp(Math.round(S.canvas.fps)||30,1,120), N=Math.max(2,Math.round(clamp(+S.canvas.dur||6,.2,600)*fps)), loops=clamp(Math.round(+S.canvas.loops)||1,1,12);
  const firstB=S.layers.find(L=>L.type==='blocks'&&L.on), ctx={firstB,bR:[],N,fps}, layers=S.layers.map(L=>({L}));
  layers.forEach(o=>{ if(o.L.type!=='blocks') return; o.M=buildLM(S,o.L,ctx);
    if(o.L.on){ const seen={}; o.M.blocks.forEach(e=>{ const kk=Math.round(e.q.x)+','+Math.round(e.q.y)+','+Math.round(e.q.w)+','+Math.round(e.q.h); if(!seen[kk]){ seen[kk]=1; ctx.bR.push(e.q); } }); } });
  layers.forEach(o=>{ if(!o.M) o.M=buildLM(S,o.L,ctx); });
  const vis=layers.filter(o=>o.L.on); vis.forEach((o,i)=>{ o.rank=i; o.rankTop=vis.length-1-i; });
  layers.forEach(o=>{ prepKeys(o,N); prepSpeed(o,N,N*loops); });
  M={S,G,N,fps,loops,TL:N*loops,layers,ctx};
  MCACHE.set(k,M); if(MCACHE.size>40) MCACHE.delete(MCACHE.keys().next().value); return M; }
/* a drawable for one state of a layer: its layout (built once per distinct layout) with that state's drawing settings */
function viewOf(M,o,st){ if(st.V) return st.V; let base=o.vars.get(st.sk);
  if(!base){ base=buildLM(M.S,st.L,M.ctx); o.vars.set(st.sk,base); if(o.vars.size>16){ for(const kk of o.vars.keys()){ if(kk!==o.sk0){ o.vars.delete(kk); break; } } } }
  st.V=st.L===o.L?base:Object.assign({},base,{S:layerS(M.S,st.L,M.ctx.firstB)}); return st.V; }
function lerpView(M,o,A,B,k){ const Li=clone(A.L);
  B.diff.forEach(p=>{ const a=getP(A.L,p), b=getP(B.L,p); setP(Li,p,typeof a==='number'&&typeof b==='number'?a+(b-a)*k:isHex(a)&&isHex(b)?lerpHex(a,b,k):(k<.5?a:b)); });
  return Object.assign({},viewOf(M,o,A),{S:layerS(M.S,Li,M.ctx.firstB),Lx:Li}); }

/* ------------------------------------------------------------------ in / out. Chunks of the grid reveal or hide (or a fade / flicker).
   The scene's in starts from a solid colour (or clear) and its out ends on one; each layer can come in and go out on its own,
   and "Layers one by one" staggers them, bottom first */
function chunkSet(G,P,cellN,seed){ const k=[G.W,G.H,G.R,G.C,G.gut,P,cellN,seed].join('|'); let ch=CHC.get(k); if(ch) return ch;
  ch=chunkOrder(G,P,cellN,cellN,seed,'none'); CHC.set(k,ch); if(CHC.size>60) CHC.delete(CHC.keys().next().value); return ch; }
/* the rects drawn for progress p (0..1). reveal-*: what shows of the content; cover-*: what the solid still covers */
function ioRects(ch,G,p,ap,dx,dy,mode){ const w=.4, out=[];
  ch.forEach(o=>{ const f=clamp((p-o.d*(1-w))/w,0,1), q={x:o.q.x,y:o.q.y,w:o.q.w+G.gut,h:o.q.h+G.gut};
    const v=mode==='reveal-in'||mode==='cover-out'?f:1-f, arriving=mode==='reveal-in'||mode==='cover-out';
    if(v<=0) return; if(v>=1){ out.push(q); return; }
    if(ap==='pop'){ if(v>=.5) out.push(q); return; }
    if(ap==='fade'){ out.push({x:q.x,y:q.y,w:q.w,h:q.h,a:v}); return; }
    if(ap==='scale'){ const s=arriving?E.out(v):E.in(v); out.push({x:q.x+q.w*(1-s)/2,y:q.y+q.h*(1-s)/2,w:q.w*s,h:q.h*s}); return; }
    out.push(arriving?wipeRect(q,dx,dy,E.out(v),false):wipeRect(q,dx,dy,E.in(1-v),true)); });
  return out; }
const ioLen=(w,fps)=>Math.max(1,(+w.dur||.6)*fps);
function layerIO(M,o,t){ const L=o.L, IO=L.io||{}, fps=M.fps, sc=M.S.io||{}, I=IO.in||{}, O=IO.out||{};
  const st=sc.in&&sc.in.on?+sc.stagger||0:0, so=sc.out&&sc.out.on?+sc.stagger||0:0; let a=1, clip=null;
  const run=(w,p,inn)=>{ const P=w.p;
    if(P==='fade'){ a*=inn?E.io(p):1-E.io(p); return; }
    if(P==='flicker'){ a*=hash((o.rank+1)*977+Math.floor(t/2),13)<(inn?p:1-p)?1:0; return; }
    const [dx,dy]=wipeDir(P), ap=w.ap==='fade'||!w.ap?'pop':w.ap;
    clip=ioRects(chunkSet(M.G,P,clamp(Math.round(+w.cell)||1,1,8),M.S.seed+(o.rank|0)*7),M.G,p,ap,dx,dy,inn?'reveal-in':'reveal-out'); };
  const wi=I.p&&I.p!=='none'?I:st>0?{p:'fade',dur:.5}:null, wo=O.p&&O.p!=='none'?O:so>0?{p:'fade',dur:.5}:null;
  if(wi){ const s0=((+I.at||0)+st*(o.rank|0))*fps, len=ioLen(wi,fps); if(t<s0) return {a:0}; if(t<s0+len) run(wi,(t-s0)/len,true); }
  if(wo){ const e1=M.TL-((+O.at||0)+so*(o.rankTop|0))*fps, len=ioLen(wo,fps); if(t>=e1) return {a:0}; if(t>e1-len&&!clip) run(wo,(t-(e1-len))/len,false); }
  return {a,clip}; }
function sceneIO(M,t){ const sc=M.S.io||{}, fps=M.fps, G=M.G, r={};
  const run=(w,p,inn)=>{ const P=w.p||'fade', col=inn?w.from:w.to, clr=col==='clear';
    if(P==='cut') return;
    if(P==='fade'){ const v=inn?E.io(p):1-E.io(p); if(clr) r.alpha=v; else { r.solid=col; r.solidA=1-v; } return; }
    const [dx,dy]=wipeDir(P), ap=sc.ap||'pop', ch=chunkSet(G,P,clamp(Math.round(+sc.cell)||1,1,8),M.S.seed);
    if(clr) r.clip=ioRects(ch,G,p,ap==='fade'?'pop':ap,dx,dy,inn?'reveal-in':'reveal-out');
    else { r.cover=ioRects(ch,G,p,ap,dx,dy,inn?'cover-in':'cover-out'); r.color=col; } };
  const I=sc.in, O=sc.out;
  if(I&&I.on){ const len=Math.max(1,(+I.dur||1)*fps); if(t<len) run(I,t/len,true); }
  if(O&&O.on&&!r.clip&&!r.cover&&r.alpha==null&&r.solid==null){ const len=Math.max(1,(+O.dur||1)*fps), s0=M.TL-len; if(t>=s0) run(O,(t-s0)/len,false); }
  return r; }

/* ------------------------------------------------------------------ drawing (g is in canvas pixels: 0..W, 0..H) */
const hudO=(M,gap,color)=>{ const H=M.S.hud, an=Object.assign({},AN_DEF,H.an||{}), sec=M.N/M.fps;
  an.liveRate=Math.round(Math.max(24,Math.round(sec*(+an.liveRate||6)/24)*24)/sec*1000)/1000;     // whole cycles of the live frames a loop, so it loops
  delete an.delay; if(!(+an.steps>1)) delete an.steps;
  const K=Object.assign({},LOOK_DEF,H.look||{}), k=M.G.k, pc=v=>/^#[0-9a-f]{6}$/i.test(v)?v:'text';
  const look={gfxColor:pc(K.gcol),iconColor:pc(K.icol),numColor:pc(K.ncol),patColor:pc(K.pcol),gfxScale:clamp(+K.gsize||100,25,400),
    iconSize:Math.max(6,Math.round(clamp(+K.isize||24,6,400)*k)),graphW:Math.round(clamp(+K.lw||1.5,.25,24)*k*100)/100,dotSpacing:Math.round(clamp(+K.psp||8,2,200)*k*10)/10};
  return {seed:M.S.seed%9973,density:gap?M.S.gap.density:M.S.hud.density,size:Math.round(clamp(+M.S.hud.size||9,4,80)*M.G.k*10)/10,textColor:color,fps:M.fps,live:!!M.S.hud.live,gap:!!gap,
    ct:H.ct&&!H.ct.builder?H.ct:null,an,look}; };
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
function drawM(g,m,tl){ try{ if(m.type==='grid') drawGrid(g,m,tl); else if(m.type==='text'){ if(m.gaps.length) drawGaps(g,m,tl); }
  else if(m.type==='cubes'){ if(m.cubes) drawCubes(g,m,tl); } else if(m.type==='blocks') drawBlocks(g,m,tl); else if(m.trans) drawTrans(g,m,tl); }catch(e){ console.error(e); } }
/* PART: while a Blocks layer draws in two passes, 'fill' draws just its blocks and 'hud' just their text */
let PART=null;
function paintLayer(g,M,o,t,P){ const L=o.L; if(!L.on||!o.M) return; const N=M.N;
  const io=layerIO(M,o,t); if(io.a<=.002) return;
  const s=kState(o,mod(t,N)/N), tA=tauAt(o,t), loop0=Math.floor(t/N)*N, off=(+L.offset||0)/100*N;
  const ltOf=st=>st.toff==null?tA-off:tA-tauAt(o,loop0+st.toff);
  /* flat: drawn into a layer of its own (for blur or a shadow), so the layer's blend is used when that is put down */
  const body=(gg,flat)=>{ const a0=gg.globalAlpha; gg.save(); if(io.clip){ gg.beginPath(); io.clip.forEach(r=>gg.rect(r.x,r.y,Math.max(0,r.w),Math.max(0,r.h))); gg.clip(); }
    const one=(m,Ls,lt,w)=>{ const a=clamp(Ls.op==null?100:+Ls.op,0,100)/100*w*io.a; if(a<=.002) return; gg.globalAlpha=a0*a; gg.globalCompositeOperation=flat?'source-over':BLENDS[Ls.blend]||'source-over'; drawM(gg,m,m.wrap?mod(lt,N):lt); };
    if(!s.B) one(viewOf(M,o,s.A),s.A.L,ltOf(s.A),1);
    else if(s.B.lerp&&s.A.toff===s.B.toff){ const m=lerpView(M,o,s.A,s.B,s.k); one(m,m.Lx,ltOf(s.A),1); }
    else { one(viewOf(M,o,s.A),s.A.L,ltOf(s.A),1-s.k); one(viewOf(M,o,s.B),s.B.L,ltOf(s.B),s.k); }
    gg.restore(); gg.globalAlpha=a0; };
  PART=P&&P.part||null;
  try{ if(P&&P.D) depthDraw(g,P,body,BLENDS[(s.B&&s.k>.5?s.B:s.A).L.blend]||'source-over'); else body(g,false); } finally{ PART=null; } }
/* a value of a layer at time t, eased between its changes */
function keyedAt(o,M,t,p,d){ const s=kState(o,mod(t,M.N)/M.N), a=+getP(s.A.L,p)||d||0; if(!s.B) return a; const b=+getP(s.B.L,p)||d||0; return a+(b-a)*s.k; }
/* what gets drawn, back to front: a layer (or a Blocks layer's blocks, then its text) at its depth. only: just one of them (a file per layer) */
function passes(M,t,D,only){ const out=[];
  M.layers.forEach((o,i)=>{ const L=o.L; if(!L.on||!o.M) return; if(only&&only.id!==L.id) return;
    const z=D?keyedAt(o,M,t,'z'):0, two=L.type==='blocks'&&L.hud&&L.hud.on&&(only&&only.part||D&&keyedAt(o,M,t,'hud.lift')>.01), want=pt=>!only||!only.part||only.part===pt;
    if(two){ const lift=D?keyedAt(o,M,t,'hud.lift'):0; if(want('fill')) out.push({o,i,z,part:'fill'}); if(want('hud')) out.push({o,i:i+.5,z:z-lift,part:'hud',lift}); }
    else out.push({o,i,z,part:null}); });
  if(D) out.sort((a,b)=>b.z-a.z||a.i-b.i);        // far first
  return out; }
function paint(g,M,t,only){
  const S=M.S, G=M.G, a0=g.globalAlpha, sc=sceneIO(M,t), D=depthOn(S)?depthFrame(M,t):null, PS=passes(M,t,D,only);
  g.save();
  if(sc.clip){ g.beginPath(); sc.clip.forEach(r=>g.rect(r.x,r.y,Math.max(0,r.w),Math.max(0,r.h))); g.clip(); }
  if(sc.alpha!=null) g.globalAlpha=a0*sc.alpha;
  if(S.canvas.bg!=='none'&&!only){ g.fillStyle=S.canvas.bg; g.fillRect(0,0,G.W,G.H); }
  const a1=g.globalAlpha; PS.forEach((P,j)=>{ g.globalAlpha=a1; if(D){ P.D=D; depthPass(M,D,P,j>0?PS[j-1]:null); } paintLayer(g,M,P.o,t,P); });
  g.restore(); g.globalAlpha=a0; g.globalCompositeOperation='source-over';
  if(!only){
    if(sc.solid&&sc.solidA>.002){ g.globalAlpha=a0*sc.solidA; g.fillStyle=sc.solid; g.fillRect(0,0,G.W,G.H); }
    if(sc.cover){ g.fillStyle=sc.color; sc.cover.forEach(r=>{ g.globalAlpha=a0*(r.a==null?1:r.a); g.fillRect(r.x,r.y,r.w,r.h); }); } }
  g.globalAlpha=a0; }

/* ------------------------------------------------------------------ depth. z: -100 (near) … 100 (far), in units of 0.6 × the frame height.
   The camera's drift, sway, orbit and breathe go round whole times a loop (so it still loops); push, pull and pan run once over the timeline */
const depthOn=S=>!!(S.depth&&S.depth.on);
const ZU=G=>.006*G.H;
const CAMS=[['none','Still'],['drift','Drift'],['sway','Sway'],['orbit','Orbit'],['breathe','Breathe'],['push','Push in'],['pull','Pull out'],['pan','Pan']];
const CAM_ONCE={push:1,pull:1,pan:1};
function camAt(M,t){ const Dp=M.S.depth, G=M.G, A=clamp(+Dp.amt||0,0,100)/100, mv=A*.08*Math.hypot(G.W,G.H), R=clamp(Math.round(+Dp.rate)||1,1,16);
  const u=mod(t,M.N)/M.N, v=clamp(t/Math.max(1,M.TL-1),0,1), TAU=2*Math.PI, c={x:0,y:0,z:0,rot:0,zm:1,mv:0,my:0};
  switch(Dp.cam){
    case 'drift': c.x=mv*Math.sin(TAU*R*u); c.y=.5*mv*Math.sin(TAU*2*R*u+1.1); c.mv=mv; c.my=.5*mv; break;
    case 'sway': c.x=mv*Math.sin(TAU*R*u); c.mv=mv; break;
    case 'orbit': c.x=mv*Math.sin(TAU*R*u); c.y=.6*mv*Math.cos(TAU*R*u); c.rot=TAU*R*u; c.mv=mv; c.my=.6*mv; break;
    case 'breathe': { const e=.5-.5*Math.cos(TAU*R*u); c.z=e*A*.35; c.zm=1+.2*A*e; break; }
    case 'push': { const e=E.io(v); c.z=e*A*.6; c.zm=1+.5*A*e; break; }
    case 'pull': { const e=1-E.io(v); c.z=e*A*.6; c.zm=1+.5*A*e; break; }
    case 'pan': c.x=1.5*mv*(2*v-1); c.mv=1.5*mv; break; }
  return c; }
/* the range of depths in the look (changes included), so the tilted view frames all of it */
function zRange(M){ if(M.zr) return M.zr; let lo=0, hi=0;
  M.layers.forEach(o=>{ const L=o.L; if(!L.on) return; const zs=[+L.z||0], ls=[L.hud&&L.hud.on?+L.hud.lift||0:0];
    (L.keys||[]).forEach(K=>{ if(K.set.z!=null) zs.push(+K.set.z||0); if(K.set['hud.lift']!=null) ls.push(+K.set['hud.lift']||0); });
    const lm=Math.max.apply(null,ls); zs.forEach(z=>{ lo=Math.min(lo,z-lm); hi=Math.max(hi,z); }); });
  return M.zr={lo,hi}; }
function depthFrame(M,t){ const S=M.S, Dp=S.depth, G=M.G, W=G.W, H=G.H, cam=camAt(M,t), zr=zRange(M), zm=clamp(+Dp.zoom||100,10,400)/100;
  const D={view:Dp.view==='tilt'?'tilt':'flat',cam,W,H,zm,u:ZU(G)*(Dp.view==='tilt'?.55:1),fill:Dp.fill!==false,dof:clamp(+Dp.dof||0,0,100)/100,focus:+Dp.focus||0,sh:clamp(+Dp.shadow||0,0,100)/100};
  D.f=H*(.8+4*(1-clamp(+Dp.persp||0,0,100)/100));
  if(D.view==='tilt'){ const T=clamp(+Dp.tilt||0,0,85)*Math.PI/180, sp=(+Dp.spin||0)*Math.PI/180, orb=Dp.cam==='orbit';
    D.sinT=Math.sin(T); D.cosT=Math.cos(T); D.spin=sp+(orb?cam.rot:0);
    const bw=orb?Math.hypot(W,H):Math.abs(W*Math.cos(sp))+Math.abs(H*Math.sin(sp)), bh0=orb?Math.hypot(W,H):Math.abs(W*Math.sin(sp))+Math.abs(H*Math.cos(sp));
    const span=(zr.hi-zr.lo)*D.u*D.sinT; D.Z=.94*Math.min(W/bw,H/(bh0*D.cosT+span)); D.zc=(zr.lo+zr.hi)/2*D.u; }
  return D; }
/* where one pass sits: its transform, its blur (depth of field) and its shadow on what is under it */
function depthPass(M,D,P,below){ const W=D.W, H=D.H, zk=P.z*D.u, cam=D.cam; let k=1;
  if(D.view==='flat'){ const f=D.f, zz=Math.max(zk-cam.z*f,-.75*f), pr=f/(f+zz), pr0=f/Math.max(.25*f,f+zk), base=D.fill?(f+zk)/f:1;
    const ov=D.fill&&(cam.mv||cam.my)?1+2*Math.max(cam.mv/W,cam.my/H)*pr0*1.04:1, s=pr*base*D.zm*ov, tx=-cam.x*pr*D.zm, ty=-cam.y*pr*D.zm; k=s;
    P.apply=g=>{ g.translate(W/2+tx,H/2+ty); g.scale(s,s); g.translate(-W/2,-H/2); }; }
  else { const Z=D.Z*D.zm*cam.zm; k=Z;
    P.apply=g=>{ g.translate(W/2+cam.x,H/2+cam.y); g.scale(Z,Z); g.translate(0,(zk-D.zc)*D.sinT); g.scale(1,D.cosT); g.rotate(D.spin); g.translate(-W/2,-H/2); }; }
  P.blur=D.dof>0?Math.min(.03*H,D.dof*Math.abs(P.z-D.focus)/100*.012*H):0;
  P.shadow=null; if(D.sh>0&&(below||P.part==='hud')){ const gap=P.part==='hud'?P.lift||0:below?Math.max(0,below.z-P.z):0, d=D.sh*.012*Math.min(W,H)*(1+gap/40)*(D.view==='tilt'?D.Z:1);
    P.shadow={x:D.view==='tilt'?0:d*.35,y:d,b:d*1.3,c:`rgba(0,0,0,${(.35+.4*D.sh).toFixed(3)})`}; }
  return P; }
const DPOOL={c:null};
let CANFILTER=null;
function canFilter(g){ if(CANFILTER==null){ try{ const f0=g.filter; g.filter='blur(1px)'; CANFILTER=g.filter==='blur(1px)'; g.filter=f0||'none'; }catch(e){ CANFILTER=false; } } return CANFILTER; }
function depthDraw(g,P,body,blend){ const fx=(P.blur>.05&&canFilter(g))||!!P.shadow;
  if(!fx){ g.save(); P.apply(g); body(g,false); g.restore(); return; }
  const cv=g.canvas; let oc=DPOOL.c; if(!oc){ oc=DPOOL.c=document.createElement('canvas'); }
  if(oc.width!==cv.width||oc.height!==cv.height){ oc.width=cv.width; oc.height=cv.height; }
  const og=oc.getContext('2d'), T=g.getTransform(), k0=Math.hypot(T.a,T.b)||1;
  og.setTransform(1,0,0,1,0,0); og.clearRect(0,0,oc.width,oc.height); og.globalAlpha=1; og.globalCompositeOperation='source-over';
  og.setTransform(T); P.apply(og); body(og,true); og.setTransform(1,0,0,1,0,0);
  g.save(); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation=blend;
  if(P.blur>.05&&canFilter(g)) g.filter=`blur(${(P.blur*k0).toFixed(2)}px)`;
  if(P.shadow){ g.shadowColor=P.shadow.c; g.shadowBlur=P.shadow.b*k0; g.shadowOffsetX=P.shadow.x*k0; g.shadowOffsetY=P.shadow.y*k0; }
  g.drawImage(oc,0,0); g.restore(); }
/* how busy a layer is over the timeline (0..1), for its row in the timeline */
function activity(M,o){ if(o.act) return o.act; const n=180, out=new Float32Array(n), m=o.M, N=M.N, off=(+o.L.offset||0)/100*N; let mx=0;
  for(let i=0;i<n;i++){ const t=(i+.5)/n*M.TL, l0=tauAt(o,t)-off, tl=m.wrap?mod(l0,N):l0, ks=m.wrap?[0,1,-1]:[0]; let v=0;
    if(m.type==='blocks') m.blocks.forEach(e=>{ for(const k of ks){ const tt=tl+k*N; if(tt>=e.tOn&&tt<e.tOff+e.dOut){ v+=e.q.w*e.q.h; break; } } });
    else if(m.type==='text') m.gaps.forEach(e=>{ for(const k of ks){ const tt=tl+k*N; if(tt>=e.tOn&&tt<e.tOff){ v+=1; break; } } });
    else if(m.type==='trans'&&m.trans){ const T=m.trans; let c=T.startCovered?1:0; for(const p of T.ph){ if(tl>=p[1]&&tl<p[2]){ const k=(tl-p[1])/(p[2]-p[1]); c=p[0]==='cover'?k:1-k; break; } if(tl>=p[2]) c=p[0]==='cover'?1:0; } v=c; }
    else v=1;
    out[i]=v; mx=Math.max(mx,v); }
  if(mx>0) for(let i=0;i<n;i++) out[i]/=mx; o.act=out; return out; }
function drawGrid(g,M,t){
  const S=M.S, Gd=S.grid, G=M.G, N=M.N, u=t/N, sp=clamp(Math.round(+Gd.speed)||1,1,16), us=u*sp, a0=g.globalAlpha;
  const an=Gd.anim||'none', st=Gd.style||'lines', lw=Math.max(1,(+Gd.lw||1)*G.k), col=Gd.color||'#3B484B', hl=Gd.hl&&Gd.hl!=='auto'?Gd.hl:shade(col,.45), ev=clamp(Math.round(+Gd.every)||1,1,12);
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
  const rf=+H.refresh||0, dl=Math.max(0,+(H.an&&H.an.delay)||0)*M.fps;
  if(base<-1e8) base=-M.N*4096;            // always on: a whole number of loops back, so live graphics loop too
  if(rf>0){ const n=Math.max(1,Math.round(M.N/(rf*M.fps))), P=M.N/n, lt=mod(tt,M.N); j=Math.min(n-1,Math.floor(lt/P)); const s0=tt-(lt-j*P), s1=s0+P;
    if(n>1){ if(s0>base) base=s0; if(end==null||s1<end) end=s1; } }
  base+=dl; if(tt<base) return;
  if(!e.it) e.it={}; let it=e.it[j];
  /* a mirrored copy: mirror where its content sits (the type still reads), keep it the same, or give it its own */
  const mm=(H.ct&&H.ct.mirror)||'flip', ci=e.cp||0;
  if(!it){ try{ it=API.hudItems({id:(gap?900000+e.id*7:e.id)+(mm==='own'&&ci?ci*100003:0),c:e.c,r:e.r,w:e.w,h:e.h,flipX:mm==='flip'&&e.fx<0,flipY:mm==='flip'&&e.fy<0,color:gap?col:(e.fill==='solid'?e.col:bgOf(S)),fillSeed:(S.seed%997)+(+H.seed||0)*1009+j*37},e.q,o); }catch(err){ it=[]; } e.it[j]=it; }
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
  if(bA>.003&&PART!=='hud'){ g.globalAlpha=a0*bA; paintBlock(g,M,e,trace); }
  if(H.on&&hA>.003&&PART!=='fill'&&(trace==null||trace>.6)){ if(!e.tc) e.tc=textCol(M,e); g.globalAlpha=a0*hA; hudDraw(g,M,e,tt,a0*hA,false,e.tc); }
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
    if(W.fill==='none'&&!H.on) W.fill='solid'; rct(H,r); },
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
    H.size=pick(r,[8,9,9,10]); H.live=r()<.7; H.refresh=Gp.timing==='on'?pick(r,[1.5,2,3]):pickW(r,[[0,5],[2,1],[3,1]]); rfx(H,r,[['none',5],['flicker',1.5],['bursts',1.5],['pulse',.6],['blink',.5]]); rct(H,r); },
  trans(L,r){ const T=L.trans; T.pattern=pick(r,TRANS)[0]; T.place=pickW(r,[['through',3],['both',1.5],['reveal',1],['cover',1]]); T.len=Math.round(40+r()*50);
    T.cell=pickW(r,[[1,4],[2,2],['block',1]]); T.appear=pickW(r,[['pop',3],['scale',2],['wipe',2],['fade',1]]); T.color=pickW(r,[['red',5],['reds',2],['brand',1.5],['dark',1],['white',1]]); }
};
/* content: which kinds show, a few of each, and how they animate on (the Builder's picks stay if the layer uses them) */
function rct(H,r){ if(H.ct&&H.ct.builder) return; const c=clone(CT_DEF), some=(list,lo,hi)=>{ const ks=list.map(x=>x[0]).sort(()=>r()-.5), n=Math.min(ks.length,lo+Math.floor(r()*(hi-lo+1))); return onSet(list,ks.slice(0,n)); };
  c.kinds={text:r()<.85,graph:r()<.7,micro:r()<.65,combo:r()<.45,icon:r()<.45,pat:r()<.18}; if(!c.kinds.text&&!c.kinds.graph&&!c.kinds.micro) c.kinds.text=true;
  if(r()<.6) c.micros=some(LIST.MICROS,3,7); if(r()<.4) c.graphs=some(LIST.GRAPHS,3,6);
  H.ct=c; const an=clone(AN_DEF); an.inMode=pickW(r,[['type',6],['fade',2],['cut',.7]]); an.steps=pickW(r,[[0,6],[3,1],[5,1],[8,.8]]); an.stagger=pick(r,[2,3,4,4,6,9]);
  an.buildDur=pick(r,[8,10,12,12,16,22]); an.cps=pick(r,[45,69,69,90,130]); an.outMode=pickW(r,[['typeoff',5],['fade',2],['cut',1]]); an.liveRate=pick(r,[4,6,6,10]); H.an=an; }
function randSq(s,r){ s.sq.by='rows'; s.sq.rows=pickW(r,[[5,1],[6,1.5],[7,3],[8,2],[9,1.5],[10,1],[12,.8],[14,.5]]); s.sq.gap=pickW(r,[[0,1.2],[1,5],[2,1],[4,.5]]); }
function randSym(s,r){ s.sym.mode=pickW(r,[['none',7],['x',2.5],['y',1],['quad',1],['rot',1]]); }
/* depth: a view, a camera, and the layers spread from far (bottom) to near (top); some HUD text lifts off its blocks */
function randDepth(s,r){ const D=s.depth; D.on=true; D.view=pickW(r,[['flat',3],['tilt',1.4]]);
  D.cam=pickW(r,D.view==='tilt'?[['none',1],['sway',2],['drift',1.5],['orbit',1],['breathe',1]]:[['drift',3],['sway',2],['orbit',1.5],['breathe',1.5],['push',.7],['pull',.5],['pan',.5]]);
  D.amt=pick(r,[15,20,25,30,40]); D.rate=pickW(r,[[1,5],[2,1.5]]); D.tilt=pick(r,[35,45,50,55,60]); D.spin=pick(r,[-35,-30,-20,0,20,30]);
  D.zoom=100; D.persp=pick(r,[35,50,60]); D.fill=true; D.dof=pickW(r,[[0,3],[20,1],[35,1]]); D.focus=0; D.shadow=D.view==='tilt'?pick(r,[30,45,60]):pickW(r,[[0,3],[30,1]]);
  const vis=s.layers.filter(L=>L.on), n=vis.length, far=pick(r,[60,80,100]), near=pick(r,[-30,-40,-60]);
  vis.forEach((L,i)=>{ L.z=n>1?Math.round(far+(near-far)*i/(n-1)):0; if(L.type==='blocks'&&L.hud) L.hud.lift=pickW(r,[[0,2],[20,1],[35,1.2],[50,.6]]); }); }
/* Randomize: same layers, new settings and layouts (locked layers stay). New mix: a new stack of layers (locked layers stay put).
   {layer:id}: just that layer. {only:'sq'|'sym'}: just the scene's squares or mirror */
function randomize(S0,o){ o=o||{}; const s=clone(S0), r=rng(RSEED()), nsd=()=>1+Math.floor(r()*99999);
  if(o.only==='sq'){ randSq(s,r); return s; } if(o.only==='sym'){ randSym(s,r); return s; } if(o.only==='depth'){ randDepth(s,r); return s; }
  if(o.layer){ const L=s.layers.find(x=>x.id===o.layer); if(L){ RL[L.type](L,r,s); L.seed=nsd(); } return s; }
  if(o.mix||!s.layers.length) return mixStack(s,r);
  s.seed=nsd(); if(!s.lock.sq) randSq(s,r); if(!s.lock.sym) randSym(s,r);
  s.layers.forEach(L=>{ if(L.lock) return; RL[L.type](L,r,s); L.seed=nsd(); });
  if(!s.lock.depth){ if(r()<.55) randDepth(s,r); else s.depth.on=false; }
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
  if(!s.lock.depth){ if(r()<.55) randDepth(s,r); else s.depth.on=false; }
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
  ['Transition',{},[['trans',{trans:{place:'through',len:85,cell:1,appear:'pop'}}]]],
  ['Intro / outro',{io:{in:{on:true,p:'wipeR',from:'#121212',dur:1.2},out:{on:true,p:'diag',to:'#121212',dur:1},ap:'pop',cell:1,stagger:.25}},[['grid',{grid:{style:'crosses',anim:'draw'}}],['text',{gap:{amount:5,timing:'on'}}],['blocks',{walk:{pattern:'walk',cycle:'onoff',fill:'solid'},hud:{on:true,density:'medium'}}]]],
  ['Speed ramp',{},[['grid',{grid:{style:'lines',anim:'scan'},keys:[{id:'kg1',t:.4,d:.1,ease:'io',set:{'grid.speed':4,'op':100}}]}],['blocks',{walk:{pattern:'walk',cycle:'stream',cycles:2,fill:'solid'},keys:[{id:'kb1',t:.3,d:.15,ease:'io',set:{speed:3}},{id:'kb2',t:.55,d:.1,ease:'out',set:{speed:.5}}]}]]],
  ['Depth parallax',{depth:{on:true,view:'flat',cam:'drift',amt:35,rate:1,dof:30,focus:0,shadow:0,persp:55}},[['grid',{z:90,grid:{style:'crosses',mark:14}}],['text',{z:45,gap:{amount:5,timing:'follow'}}],['blocks',{z:0,walk:{pattern:'walk',cycle:'onoff',fill:'solid'},hud:{on:true,lift:30}}],['cubes',{z:-55,op:85,cubes:{mode:'drift',count:12,size:3,style:'solid',color:'red'}}]]],
  ['Exploded view',{depth:{on:true,view:'tilt',tilt:55,spin:-30,cam:'sway',amt:22,rate:1,shadow:50}},[['grid',{z:70,op:55,grid:{style:'lines',color:'#A2AFB2'}}],['text',{z:25,gap:{amount:5}}],['blocks',{z:-15,walk:{pattern:'scatter',cycle:'flicker',cycles:2,fill:'solid'},hud:{on:true,lift:45,density:'busy'}}]]],
  ['Build-up',{},[['grid',{grid:{style:'dots',anim:'none'},keys:[{id:'kg1',t:.45,d:.08,ease:'io',set:{'grid.anim':'sparkle','grid.color':'#A2AFB2'}}]}],['cubes',{cubes:{mode:'drift',count:10,size:2,style:'solid',color:'red'},keys:[{id:'kc1',t:.3,d:.15,ease:'io',set:{'cubes.count':48,'cubes.fx':'flicker','cubes.fxAmt':60}},{id:'kc2',t:.6,d:.05,ease:'cut',set:{'cubes.mode':'burst','cubes.size':3},fresh:true}]}]]]
];
function applyPreset(i){ const P=PRESETS[i], s=clone(ST), sd=1+Math.floor(Math.random()*99999);
  s.sym={mode:'none'}; s.io=clone(SDEF.io); s.depth=clone(SDEF.depth); merge(s,clone(P[1])); s.seed=sd;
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
  const M=model(ST); if(T.t>=M.TL) T.t=T.t%M.TL; fit(); if(o.build) buildSide(); else syncSide(); updRecipe(); xSeg('stLoops',M.loops); }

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
  const f=Math.floor(T.t); $('#stTc').textContent=(T.t/M.fps).toFixed(2)+'s · f'+f+' / '+M.TL+(M.loops>1?' · loop '+(Math.floor(T.t/M.N)+1)+'/'+M.loops:'');
  $('#stSizeTag').textContent=G.W+' × '+G.H+' · '+M.fps+' fps · '+(M.N/M.fps).toFixed(1)+'s loop'+(M.loops>1?' × '+M.loops:'')+' · '+Math.round(G.s)+' px squares';
  tlDraw(); }
function tick(ts){ if(!T.playing) return; const M=model(ST); if(T.last) T.t=(T.t+(ts-T.last)/1000*M.fps)%M.TL; T.last=ts; draw(); T.raf=requestAnimationFrame(tick); }
function play(on){ if(on==null) on=!T.playing; T.playing=!!on&&isOn(); cancelAnimationFrame(T.raf); T.last=0; if(T.playing) T.raf=requestAnimationFrame(tick);
  $('#stIcoPlay').innerHTML=T.playing?'<path d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/>':'<path d="M4 2.5v11l9-5.5z"/>'; }

/* ------------------------------------------------------------------ timeline: a ruler, the scene's in / out, then a row per layer (top first) showing how busy it is,
   its in / out, and its changes (◆, with the blend as a line). Click to scrub; click a ◆ to edit that change, drag it to move it, drag the end of its line
   to blend longer; drag an in / out edge to make it longer; double-click a row to add a change there */
const tlc=$('#stTlCv'), tlw=$('#stTlWrap'), TLV={w:0,h:0,LX:136,RH:20,TH:18,hits:[],drag:null,font:''};
const KCOL='#F5A524';
function keyTarget(){ return layerById(SELL)||ST.layers.slice().reverse().find(L=>LOPEN[L.id])||ST.layers[ST.layers.length-1]||null; }
function ioSpan(M,o){ const L=o.L, IO=L.io||{}, fps=M.fps, sc=M.S.io||{}, I=IO.in||{}, O=IO.out||{}, r={};
  const st=sc.in&&sc.in.on?+sc.stagger||0:0, so=sc.out&&sc.out.on?+sc.stagger||0:0;
  const wi=I.p&&I.p!=='none'?I:st>0?{p:'fade',dur:.5}:null, wo=O.p&&O.p!=='none'?O:so>0?{p:'fade',dur:.5}:null;
  if(wi){ const s0=((+I.at||0)+st*(o.rank|0))*fps; r.in=[s0,s0+ioLen(wi,fps),wi===I]; }
  if(wo){ const e1=M.TL-((+O.at||0)+so*(o.rankTop|0))*fps; r.out=[e1-ioLen(wo,fps),e1,wo===O]; }
  return r; }
const tlX=(M,t)=>TLV.LX+(TLV.w-TLV.LX-12)*clamp(t/M.TL,0,1);
const tlT=(M,x)=>clamp((x-TLV.LX)/Math.max(1,TLV.w-TLV.LX-12),0,1)*M.TL;
const rgba=(h,a)=>'rgba('+rgb(h).join(',')+','+a+')';
function clipText(g,s,w){ if(g.measureText(s).width<=w) return s; while(s.length>1&&g.measureText(s+'…').width>w) s=s.slice(0,-1); return s+'…'; }
function dia(g,x,y,r,fill,sel){ g.beginPath(); g.moveTo(x,y-r); g.lineTo(x+r,y); g.lineTo(x,y+r); g.lineTo(x-r,y); g.closePath();
  if(fill){ g.fillStyle=KCOL; g.fill(); } else { g.fillStyle='#161619'; g.fill(); g.strokeStyle=KCOL; g.lineWidth=1; g.stroke(); }
  if(sel){ g.strokeStyle='#fff'; g.lineWidth=1.5; g.stroke(); } }
function tlDraw(){ if(!isOn()||!tlc) return; const rc=tlw.getBoundingClientRect(); if(!rc.width) return;
  const M=model(ST), d=window.devicePixelRatio||1, rows=ST.layers.slice().reverse(), RH=TLV.RH, TH=TLV.TH, H=TH+RH*(rows.length+1)+2, W=rc.width;
  TLV.w=W; TLV.h=H; const cw=Math.round(W*d), ch=Math.round(H*d); if(tlc.width!==cw||tlc.height!==ch){ tlc.width=cw; tlc.height=ch; tlc.style.height=H+'px'; }
  if(!TLV.font) TLV.font=getComputedStyle(document.body).fontFamily||'sans-serif';
  const g=tlc.getContext('2d'), LX=TLV.LX, X=t=>tlX(M,t), hits=[], N=M.N, fps=M.fps, x1=W-12, F=TLV.font;
  g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,W,H); g.textBaseline='middle'; g.textAlign='left'; g.globalAlpha=1;
  g.fillStyle='#161619'; g.fillRect(0,0,LX-4,H);
  /* ruler: seconds, and where each loop starts */
  g.fillStyle='#1c1c20'; g.fillRect(LX-4,0,W-LX+4,TH);
  const sec=M.TL/fps, step=sec>90?15:sec>40?5:sec>16?2:1, pps=(x1-LX)/Math.max(.01,sec), sub=pps>90?4:pps>40?2:1;
  g.font='9.5px '+F; g.strokeStyle='rgba(255,255,255,.25)'; g.lineWidth=1; g.beginPath();
  for(let i=0;i<=Math.floor(sec*sub+1e-6);i++){ const s=i/sub, x=Math.round(X(s*fps))+.5, maj=i%(step*sub)===0; g.moveTo(x,TH); g.lineTo(x,TH-(maj?7:3)); if(maj&&x<x1-16){ g.fillStyle='#8a8a94'; g.fillText(Math.round(s)+'s',x+3,TH/2-1); } }
  g.stroke();
  g.fillStyle='#6d6d76'; g.fillText(M.loops>1?'Loop × '+M.loops:'Time',10,TH/2);
  /* the scene's in / out */
  let y=TH; const sc=ST.io||{}, SI=sc.in||{}, SO=sc.out||{};
  g.fillStyle='rgba(255,255,255,.025)'; g.fillRect(LX-4,y,W,RH);
  g.font='11px '+F; g.fillStyle='#9a9aa3'; g.fillText('Scene in / out',10,y+RH/2);
  hits.push({k:'label',lid:null,x1:LX-4,y0:y,y1:y+RH}); hits.push({k:'srow',y0:y,y1:y+RH});
  const sBand=(w,inn)=>{ const len=Math.max(1,(+w.dur||1)*fps), xa=inn?X(0):X(M.TL-len), xb=inn?X(len):X(M.TL), col=inn?w.from:w.to, c=col==='clear'?'#9a9aa2':col;
    const gr=g.createLinearGradient(xa,0,xb,0); gr.addColorStop(inn?0:1,rgba(c,.95)); gr.addColorStop(inn?1:0,rgba(c,.08)); g.fillStyle=gr; g.fillRect(xa,y+3,xb-xa,RH-6);
    g.font='10px '+F; g.fillStyle=lum(c)>.55?'#121212':'#EBF0FA'; if(xb-xa>44) g.fillText(clipText(g,nameOf(SIO_PATS,w.p),xb-xa-8),inn?xa+4:xa+(xb-xa)*.35,y+RH/2);
    const hx=inn?xb:xa; g.fillStyle='#e8e8ee'; g.fillRect(hx-1,y+4,2,RH-8); hits.push({k:'sio',w:inn?'in':'out',x:hx,y0:y,y1:y+RH}); };
  if(SI.on) sBand(SI,true); if(SO.on) sBand(SO,false);
  if(!SI.on&&!SO.on){ g.font='10.5px '+F; g.fillStyle='#55555c'; g.fillText('Loops seamlessly — double-click to add an in (left) or an out (right)',LX+4,y+RH/2); }
  /* layers, top first */
  rows.forEach((L,i)=>{ const y=TH+RH*(i+1), o=M.layers.find(q=>q.L.id===L.id), sel=SELL===L.id, dim=!L.on, mid=y+RH/2, base=dim?.38:1;
    g.globalAlpha=1; g.fillStyle='rgba(255,255,255,.04)'; g.fillRect(0,y,W,1);
    if(sel){ g.fillStyle='rgba(255,255,255,.06)'; g.fillRect(0,y,W,RH); g.fillStyle=LT[L.type].c; g.fillRect(0,y,2,RH); }
    g.globalAlpha=base; g.fillStyle=LT[L.type].c; g.fillRect(10,mid-3.5,7,7);
    const nk=(L.keys||[]).length; g.font=(sel?'600 ':'')+'11px '+F; g.fillStyle=sel?'#ececf1':'#b4b4bd'; g.fillText(clipText(g,L.name,LX-36-(nk?22:0)),22,mid);
    if(nk){ g.font='10px '+F; g.fillStyle=KCOL; g.textAlign='right'; g.fillText('◆'+nk,LX-10,mid); g.textAlign='left'; }
    hits.push({k:'label',lid:L.id,x1:LX-4,y0:y,y1:y+RH}); hits.push({k:'row',lid:L.id,y0:y,y1:y+RH});
    if(!o||!o.M) return;
    const a=activity(M,o), n=a.length, yb=y+RH-3, hh=RH-7;
    g.beginPath(); g.moveTo(LX,yb); for(let j=0;j<n;j++) g.lineTo(LX+(x1-LX)*j/(n-1),yb-a[j]*hh); g.lineTo(x1,yb); g.closePath();
    g.fillStyle=rgba(LT[L.type].c,.2); g.fill(); g.strokeStyle=rgba(LT[L.type].c,.5); g.lineWidth=1; g.stroke();
    const sp=ioSpan(M,o); g.lineWidth=1.25;
    if(sp.in){ const [s0,s1,own]=sp.in; g.fillStyle='rgba(12,12,14,.72)'; g.fillRect(LX,y+1,Math.max(0,X(s0)-LX),RH-1);
      g.strokeStyle='rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(X(s0),yb); g.lineTo(X(s1),y+3); g.stroke();
      if(own){ g.fillStyle='#e8e8ee'; g.fillRect(X(s1)-1,y+4,2,RH-8); hits.push({k:'lio',w:'in',lid:L.id,x:X(s1),s0,y0:y,y1:y+RH}); } }
    if(sp.out){ const [e0,e1,own]=sp.out; g.fillStyle='rgba(12,12,14,.72)'; g.fillRect(X(e1),y+1,Math.max(0,x1-X(e1)),RH-1);
      g.strokeStyle='rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(X(e0),y+3); g.lineTo(X(e1),yb); g.stroke();
      if(own){ g.fillStyle='#e8e8ee'; g.fillRect(X(e0)-1,y+4,2,RH-8); hits.push({k:'lio',w:'out',lid:L.id,x:X(e0),s0:e1,y0:y,y1:y+RH}); } }
    const ks=sortedKeys(L), lp=Math.floor(T.t/N), back=o.ks&&o.ks.find(e=>e.back);
    for(let l=0;l<M.loops;l++){ g.globalAlpha=base*(l===lp?1:.4);
      if(back&&ks.length){ const xa=X(l*N+back.t*N), xb=X(l*N+N); g.strokeStyle=KCOL; g.lineWidth=1; g.setLineDash([2,3]); g.beginPath(); g.moveTo(xa,mid); g.lineTo(xb,mid); g.stroke(); g.setLineDash([]); dia(g,xa,mid,3.5,false,false); }
      ks.forEach(K=>{ const on=SEL.kid===K.id, dd=K.ease==='cut'?0:+K.d||0, xa=X(l*N+K.t*N), xb=X(l*N+(K.t+dd)*N);
        if(xb-xa>1){ g.strokeStyle=KCOL; g.lineWidth=on?2:1.5; g.beginPath(); g.moveTo(xa,mid); g.lineTo(xb,mid); g.moveTo(xb,mid-3.5); g.lineTo(xb,mid+3.5); g.stroke(); }
        dia(g,xa,mid,on?6:4.5,true,on);
        hits.push({k:'key',lid:L.id,kid:K.id,l,x:xa,y:mid}); if(xb-xa>3||on) hits.push({k:'kd',lid:L.id,kid:K.id,l,x:xb,y:mid}); }); }
    g.globalAlpha=1; });
  /* playhead */
  const px=Math.round(X(T.t))+.5; g.globalAlpha=1; g.strokeStyle='#E6212F'; g.lineWidth=1.5; g.beginPath(); g.moveTo(px,0); g.lineTo(px,H); g.stroke();
  g.fillStyle='#E6212F'; g.beginPath(); g.moveTo(px-4.5,0); g.lineTo(px+4.5,0); g.lineTo(px,6); g.closePath(); g.fill();
  TLV.hits=hits; }
function tlHit(x,y){ const hs=TLV.hits; let best=null, bd=1e9;
  for(const h of hs){ if(h.k!=='key'&&h.k!=='kd') continue; const dx=Math.abs(x-h.x), dy=Math.abs(y-h.y); if(dx<=(h.k==='key'?7:5)&&dy<=8){ const v=dx+(h.k==='key'?0:2.5); if(v<bd){ bd=v; best=h; } } }
  if(best) return best;
  for(const h of hs) if((h.k==='lio'||h.k==='sio')&&Math.abs(x-h.x)<=5&&y>=h.y0&&y<h.y1) return h;
  for(const h of hs) if(h.k==='label'&&x<h.x1&&y>=h.y0&&y<h.y1) return h;
  if(y<TLV.TH) return {k:'ruler'};
  for(const h of hs) if((h.k==='row'||h.k==='srow')&&y>=h.y0&&y<h.y1) return h;
  return {k:'track'}; }
const TLHINT={key:'◆ A change — click to edit it, drag to move it · Delete removes it',kd:'Drag: blend into this change over a longer or shorter time',lio:'Drag: a longer or shorter in / out for this layer',
  sio:'Drag: a longer or shorter scene in / out',label:'Click to open this layer’s settings',row:'Click to scrub · double-click to add a change here (or press K)',
  srow:'Double-click: add an in (left half) or an out (right half)',ruler:'Click or drag to scrub',track:'Click or drag to scrub'};
function tlHint(h){ const el=$('#stTlHint'); if(el) el.textContent=h?TLHINT[h.k]||'':'Click to scrub · double-click a layer row to add a change ◆'; }
function openSceneIO(){ GOPEN['S:io']=true; store.set('gb.studio.g',GOPEN); const el=$('[data-g="S:io"]'); if(el){ el.classList.remove('closed'); el.scrollIntoView({block:'nearest',behavior:'smooth'}); } }
function tlEvents(){
  const pos=e=>{ const r=tlc.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
  tlc.addEventListener('pointerdown',e=>{ if(e.button!==0) return; const [x,y]=pos(e), M=model(ST), h=tlHit(x,y); try{ tlc.setPointerCapture(e.pointerId); }catch(_){}
    if(h.k==='key'||h.k==='kd'){ const L=layerById(h.lid), K=L&&(L.keys||[]).find(k=>k.id===h.kid); if(!K) return; play(false);
      if(h.k==='key') T.t=Math.min(M.TL-1,h.l*M.N+Math.round(K.t*M.N)); selKey(L,K,false); TLV.drag={k:h.k,L,K,l:h.l}; return; }
    if(h.k==='lio'||h.k==='sio'){ TLV.drag=h; return; }
    if(h.k==='label'){ if(h.lid) selLayer(h.lid,true); else openSceneIO(); return; }
    if(h.lid&&SELL!==h.lid){ SELL=h.lid; syncSide(); }
    play(false); T.t=Math.min(M.TL-1,Math.max(0,Math.round(tlT(M,x)))); TLV.drag={k:'scrub'}; draw(); });
  tlc.addEventListener('pointermove',e=>{ const [x,y]=pos(e), M=model(ST), D=TLV.drag;
    if(!D){ const h=tlHit(x,y); tlc.style.cursor=h.k==='key'?'grab':h.k==='kd'||h.k==='lio'||h.k==='sio'?'ew-resize':h.k==='label'?'pointer':'text'; tlHint(h); return; }
    const t=tlT(M,x), N=M.N;
    if(D.k==='scrub'){ T.t=Math.min(M.TL-1,Math.max(0,Math.round(t))); draw(); return; }
    if(D.k==='key'){ const u=clamp(Math.round(t-D.l*N)/N,0,(N-1)/N); if(u!==D.K.t){ D.K.t=u; D.K.d=Math.min(+D.K.d||0,Math.max(0,1-u-1/N)); T.t=Math.min(M.TL-1,D.l*N+Math.round(u*N)); changed({hist:false}); } return; }
    if(D.k==='kd'){ const dd=clamp(Math.round(t-D.l*N)/N-D.K.t,0,1-D.K.t); if(dd!==D.K.d){ D.K.d=dd; if(D.K.ease==='cut'&&dd>0) D.K.ease='io'; changed({hist:false}); } return; }
    if(D.k==='lio'){ const L=layerById(D.lid); if(!L) return; const v=D.w==='in'?(t-D.s0)/M.fps:(D.s0-t)/M.fps; L.io[D.w].dur=clamp(Math.round(v*10)/10,.1,6); changed({hist:false}); return; }
    if(D.k==='sio'){ const v=D.w==='in'?t/M.fps:(M.TL-t)/M.fps; ST.io[D.w].dur=clamp(Math.round(v*10)/10,.2,6); changed({hist:false}); } });
  const up=()=>{ const D=TLV.drag; if(!D) return; TLV.drag=null; if(D.k!=='scrub') changed({hist:'now'}); };
  tlc.addEventListener('pointerup',up); tlc.addEventListener('pointercancel',up);
  tlc.addEventListener('pointerleave',()=>{ if(!TLV.drag) tlHint(null); });
  tlc.addEventListener('dblclick',e=>{ const [x,y]=pos(e), M=model(ST), h=tlHit(x,y);
    if(h.k==='srow'){ if(tlT(M,x)<M.TL/2) ST.io.in.on=true; else ST.io.out.on=true; changed({hist:'now'}); openSceneIO(); return; }
    if(h.k==='row'&&h.lid) addKey(layerById(h.lid),(Math.round(tlT(M,x))%M.N)/M.N); });
  tlHint(null); }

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
  if(S.depth&&S.depth.on) p.push((S.depth.view==='tilt'?'tilted':'depth')+(S.depth.cam!=='none'?' · '+nameOf(CAMS,S.depth.cam).toLowerCase()+' camera':''));
  return p.join(short?' · ':'   ·   ')||(short?'Grid':'Empty'); }
function updRecipe(){ $('#stRecipe').textContent=recipe(ST); }

/* ------------------------------------------------------------------ side panel: scene groups, then the layer stack. Each layer is a card of
   twirldown groups; the main settings show, the finer ones wait under “More options” */
const FXR=[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[6,'6'],[8,'8']];
const FXF=(o,allMore,name)=>{ const on=L=>getP(L,o+'.fx')!=='none';
  return [{p:o+'.fx',t:name||'',type:'grid',opts:FX,cols:4,more:allMore,tip:'Flicker: random dips · Blink: hard on / off · Pulse: breathes · Fade: slow uneven fades · Wave: a pulse sweeping across · Bursts: short bursts of activity'},
    {p:o+'.fxAmt',t:'Strength',type:'range',min:5,max:100,step:1,unit:'%',show:on,more:allMore},
    {p:o+'.fxRate',t:'Beats a loop',type:'seg',opts:FXR,custom:{min:1,max:16,step:1,ph:'#'},show:on,more:allMore,tip:'How many times a loop it happens (whole numbers, so it still loops)'},
    {p:o+'.fxSync',t:'',type:'check',label:'All together (not each on its own)',show:on,more:true}]; };
const COLS_TXT=[['#E6212F','Red'],['#A2AFB2','Slate'],['#EBF0FA','White'],['#3B484B','Steel'],['#121212','Black']];
const LAYERG={t:'Layer',sum:L=>[L.op<100?L.op+'%':'',+L.z&&ST.depth.on?'depth '+L.z:'',(+L.speed||1)!==1?nameOf(SPEEDS,+L.speed):'',L.blend!=='normal'?nameOf(BLENDS_O,L.blend):'',L.mirror!=='scene'?nameOf(SYMS,L.mirror):'',L.sqm!=='scene'?'squares '+nameOf(SQM,L.sqm):'',+L.offset?'+'+L.offset+'%':''].filter(Boolean).join(' · '),f:[
  {p:'op',t:'Opacity',type:'range',min:0,max:100,step:1,unit:'%'},
  {p:'z',t:'Depth',type:'range',min:-100,max:100,step:1,unit:'',tip:'How far back this layer sits: −100 near … 100 far. With Scene › Depth on, near layers move more as the camera moves, and can blur or cast shadows'},
  {p:'blend',t:'Blend',type:'seg',opts:[['normal','Normal'],['add','Add'],['screen','Screen'],['multiply','Multiply']]},
  {p:'mirror',t:'Mirror',type:'select',opts:[['scene','Like the scene']].concat(SYMS),tip:'Mirror this layer its own way'},
  {p:'sqm',t:'Squares',type:'seg',opts:SQM,tip:'This layer’s own square size: 2× bigger, ½ or ⅓ the size, or set your own'},
  {p:'sq.rows',t:'Rows',type:'num',min:2,max:60,step:1,unit:'rows',show:L=>L.sqm==='custom'},
  {p:'sq.gap',t:'Gap',type:'num',min:0,max:200,step:1,unit:'px',show:L=>L.sqm==='custom'},
  {p:'sq.edge',t:'Sides',type:'seg',opts:[['bleed','Bleed off'],['fit','Whole squares']],show:L=>L.sqm==='custom'},
  {info:'lsq',fn:L=>{ const G=geo(layerS(ST,L)); return G.R+' rows · '+Math.round(G.s)+' px squares'; },show:L=>L.sqm!=='scene'},
  {p:'speed',t:'Speed',type:'seg',opts:SPEEDS,custom:{min:.05,max:8,step:.05,ph:'×'},tip:'This layer’s own clock. Add changes to ramp it up or down. On a looping layer it’s evened out to whole laps, so it still loops'},
  {info:'lspeed',fn:L=>{ const o=model(ST).layers.find(x=>x.L.id===L.id); return o&&o.laps?(Math.abs(o.lapsRaw-o.laps)>.02?'Evened out to '+o.laps+(o.laps>1?' laps':' lap')+' over the timeline (from '+(Math.round(o.lapsRaw*100)/100)+'), so it loops':o.laps+(o.laps>1?' laps':' lap')+' over the timeline'):''; },show:L=>(+L.speed||1)!==1||(L.keys||[]).some(k=>k.set&&k.set.speed!=null)},
  {p:'offset',t:'Time offset',type:'range',min:0,max:99,step:1,unit:'%',more:true,tip:'Starts this layer later in the loop (it still loops)'},
  {p:'name',t:'Name',type:'text',more:true}]};
const BLENDS_O=[['normal','Normal'],['add','Add'],['screen','Screen'],['multiply','Multiply']];
const isChunk=p=>p&&p!=='none'&&p!=='fade'&&p!=='flicker';
const IOG={t:'In & out',sum:L=>{ const I=L.io.in, O=L.io.out; return [I.p!=='none'?'In: '+nameOf(IO_PATS,I.p):'',O.p!=='none'?'Out: '+nameOf(IO_PATS,O.p):''].filter(Boolean).join(' · ')||'None'; },f:[
  {p:'io.in.p',t:'In',type:'select',opts:IO_PATS,tip:'How this layer comes in at the start of the timeline'},
  {p:'io.in.dur',t:'In length',type:'range',min:.1,max:6,step:.1,unit:'s',show:L=>L.io.in.p!=='none'},
  {p:'io.in.at',t:'In starts',type:'range',min:0,max:10,step:.1,unit:'s',show:L=>L.io.in.p!=='none',tip:'Wait this long before it comes in (stagger layers)'},
  {p:'io.out.p',t:'Out',type:'select',opts:IO_PATS,tip:'How this layer goes out at the end of the timeline'},
  {p:'io.out.dur',t:'Out length',type:'range',min:.1,max:6,step:.1,unit:'s',show:L=>L.io.out.p!=='none'},
  {p:'io.out.at',t:'Out ends',type:'range',min:0,max:10,step:.1,unit:'s',show:L=>L.io.out.p!=='none',tip:'Gone this long before the end'},
  {p:'io.in.ap',t:'Each square',type:'seg',opts:[['wipe','Wipe'],['pop','Pop'],['scale','Scale']],show:L=>isChunk(L.io.in.p)||isChunk(L.io.out.p),more:true},
  {p:'io.in.cell',t:'Chunk',type:'seg',opts:[[1,'1 square'],[2,'2 × 2'],[3,'3 × 3']],custom:{min:1,max:8,step:1,ph:'#'},show:L=>isChunk(L.io.in.p)||isChunk(L.io.out.p),more:true},
  {note:'In and out happen once, at the start and end of the timeline (not every loop). Scene › In & out can start from a solid colour.',more:true}]};
const ctOn=k=>L=>!!(L.hud.ct&&!L.hud.ct.builder&&L.hud.ct.kinds[k]);
const mirOn=L=>(L.mirror&&L.mirror!=='scene'?L.mirror:(ST&&ST.sym&&ST.sym.mode)||'none')!=='none';
const ctSum=c=>!c?'':c.builder?'Builder look':CT_KINDS.filter(k=>c.kinds[k[0]]).map(k=>k[1]).join(' · ')||'Nothing';
const CTG=(blocks)=>({t:'Content',show:blocks?L=>!!L.hud.on:null,sum:L=>ctSum(L.hud.ct),f:[
  {p:'hud.ct.kinds',t:'',type:'chips',opts:CT_KINDS,show:L=>!L.hud.ct.builder,tip:'What can appear'},
  {p:'hud.ct.micros',t:'Micro',type:'chips',opts:LIST.MICROS,show:ctOn('micro')},
  {p:'hud.ct.mtype',t:'Micro type',type:'seg',opts:[['all','Labels + readouts'],['read','Readouts'],['none','None']],show:ctOn('micro'),tip:'The type that goes with the micrographics: labels, tick numbers, header bars, and the readouts that follow the graphics'},
  {p:'hud.ct.mirror',t:'Mirrored copies',type:'seg',opts:[['flip','Mirror layout'],['same','Same'],['own','Own content']],show:L=>mirOn(L),tip:'When the scene or this layer mirrors: the copies mirror where things sit (type still reads), match the original, or each copy gets its own content'},
  {p:'hud.ct.graphs',t:'Graphs',type:'chips',opts:LIST.GRAPHS,show:ctOn('graph'),more:true},
  {p:'hud.ct.mods',t:'Readouts',type:'chips',opts:TXT_O,show:ctOn('text'),more:true},
  {p:'hud.ct.combos',t:'Stats',type:'chips',opts:LIST.COMBOS,show:ctOn('combo'),more:true},
  {p:'hud.ct.pats',t:'Patterns',type:'chips',opts:LIST.PATTERNS,show:ctOn('pat'),more:true},
  {p:'hud.seed',t:'Seed',type:'num',min:0,max:9972,step:1,unit:'',tip:'Which words, numbers and graphics — same places, new content (T is +1)'},
  {p:'hud.ct.builder',t:'',type:'check',label:'Use the Builder’s Text HUD picks instead',more:true}]});
/* colours and sizes: the text, and each part that can differ from it (graphics, icons, numbers, patterns). Every swatch row also takes any colour */
const ctMay=k=>L=>!!(L.hud.ct&&(L.hud.ct.builder||L.hud.ct.kinds[k]));     // the Builder's picks may have it too
const SW_COLS=[['#EBF0FA','White'],['#E6212F','Red'],['#FF7F7B','Coral'],['#A2AFB2','Slate'],['#3B484B','Steel'],['#121212','Black'],['#0061E2','Blue']];
const SW_PART=[['text','Same as the text']].concat(SW_COLS);
const colName=v=>{ const o=SW_COLS.concat(COLS_TXT).find(x=>String(x[0]).toUpperCase()===String(v).toUpperCase()); return o?o[1]:v==='auto'?'Auto':String(v).toUpperCase(); };
const csSum=(L,blocks)=>{ const K=Object.assign({},LOOK_DEF,L.hud.look||{}), t=blocks?L.hud.color:L.gap.color, parts=[['gcol','graphics'],['icol','icons'],['ncol','numbers'],['pcol','patterns']].filter(p=>K[p[0]]&&K[p[0]]!=='text');
  return [colName(t)+(parts.length?' · '+parts.map(p=>p[1]+' '+colName(K[p[0]]).toLowerCase()).join(', '):''),(+L.hud.size||9)+' px',+K.gsize!==100?'graphics '+K.gsize+'%':''].filter(Boolean).join(' · '); };
const CSG=(blocks)=>({t:'Colours & sizes',show:blocks?L=>!!L.hud.on:null,sum:L=>csSum(L,blocks),f:[
  blocks?{p:'hud.color',t:'Text',type:'swatch',opts:[['auto','Auto: reads on its block']].concat(SW_COLS),tip:'The colour of the type. Auto picks one that reads on each block'}
        :{p:'gap.color',t:'Text',type:'swatch',opts:COLS_TXT.concat([['#FF7F7B','Coral'],['#0061E2','Blue']]),tip:'The colour of the type'},
  {p:'hud.look.gcol',t:'Graphics',type:'swatch',opts:SW_PART,tip:'Graphs, micrographics, bars, frames and rules. Aa: same as the text'},
  {p:'hud.look.icol',t:'Icons',type:'swatch',opts:SW_PART,show:ctMay('icon'),tip:'Pixel and line icons, the ring and the logo. Aa: same as the text'},
  {p:'hud.look.ncol',t:'Numbers',type:'swatch',opts:SW_PART,more:true,tip:'Readouts and counters: the numbers in micrographics, stats and counters. Aa: same as the text'},
  {p:'hud.look.pcol',t:'Patterns',type:'swatch',opts:SW_PART,more:true,tip:'Dots, crosses and hatching. Aa: same as the text'},
  {p:'hud.size',t:'Text size',type:'range',min:6,max:24,tmax:80,step:1,unit:'px',tip:'At 1080 — scales with the canvas'},
  {p:'hud.look.gsize',t:'Graphic size',type:'range',min:40,max:250,tmax:400,step:5,unit:'%',tip:'Micrographics (with their type) and graphs, against the text size. Bigger ones need roomier blocks'},
  {p:'hud.look.isize',t:'Icon size',type:'range',min:12,max:96,tmax:400,step:1,unit:'px',show:ctMay('icon'),tip:'At 1080 — scales with the canvas. Pixel icons snap to 12 px steps so they stay crisp'},
  {p:'hud.look.lw',t:'Line weight',type:'range',min:.5,max:6,tmax:24,step:.25,unit:'px',more:true,tip:'Graphs, micrographics, frames and hatching. At 1080 — scales with the canvas'},
  {p:'hud.look.psp',t:'Pattern spacing',type:'range',min:3,max:40,tmax:200,step:1,unit:'px',show:ctMay('pat'),more:true,tip:'Distance between dots, crosses and lines. At 1080 — scales with the canvas'},
  {note:'On a solid block, a colour too close to the block’s own swaps for one that reads on it.',more:true}]});
const ANG={t:'Content animation',sum:L=>{ const A=L.hud.an; return [nameOf([['type','Type on'],['fade','Fade'],['cut','Cut']],A.inMode),+A.steps>1?A.steps+' steps':'',+A.delay?'+'+A.delay+'s':''].filter(Boolean).join(' · '); },f:[
  {p:'hud.an.inMode',t:'Appear',type:'seg',opts:[['type','Type / build'],['fade','Fade'],['cut','Cut']],tip:'Type / build: text types on, graphs and graphics draw on'},
  {p:'hud.an.cps',t:'Type speed',type:'range',min:10,max:240,step:1,unit:'/s',show:L=>L.hud.an.inMode==='type',tip:'Letters a second'},
  {p:'hud.an.buildDur',t:'Draw time',type:'range',min:1,max:60,step:1,unit:' fr',show:L=>L.hud.an.inMode!=='cut',tip:'How long graphs and graphics take to draw on (or fade)'},
  {p:'hud.an.steps',t:'Steps',type:'seg',opts:[[0,'Smooth'],[3,'3'],[5,'5'],[8,'8'],[12,'12']],custom:{min:2,max:60,step:1,ph:'#'},show:L=>L.hud.an.inMode==='type',tip:'Builds and type-on jump in steps instead of running smoothly'},
  {p:'hud.an.stagger',t:'Stagger',type:'range',min:0,max:30,step:1,unit:' fr',tip:'Frames between each item in a block'},
  {p:'hud.an.delay',t:'Delay',type:'range',min:0,max:3,step:.1,unit:'s',tip:'Wait after the block lands (or the area appears)'},
  {p:'hud.an.outMode',t:'Leave',type:'seg',opts:[['typeoff','Type off'],['fade','Fade'],['cut','Cut']]},
  {p:'hud.live',t:'',type:'check',label:'Live: graphs scroll, dials and scopes move, numbers tick'},
  {p:'hud.an.liveRate',t:'Live rate',type:'seg',opts:[[2,'2'],[4,'4'],[6,'6'],[10,'10'],[15,'15']],custom:{min:1,max:30,step:1,ph:'#'},show:L=>!!L.hud.live,more:true,tip:'Updates a second (rounded so the loop still loops)'},
  {p:'hud.an.outDur',t:'Leave time',type:'range',min:1,max:40,step:1,unit:' fr',show:L=>L.hud.an.outMode!=='cut',more:true},
  {p:'hud.an.count',t:'',type:'check',label:'Numbers count up',more:true},
  {p:'hud.an.scramble',t:'',type:'check',label:'Hashes scramble as they settle',more:true}]};
const SG=[
  {k:'canvas',t:'Canvas',sum:S=>S.canvas.w+' × '+S.canvas.h+' · '+S.canvas.dur+'s'+(S.canvas.bg==='none'?' · clear':''),f:[
    {p:'canvas.size',t:'Size',type:'select',opts:SIZES},
    {p:'canvas.w',t:'Width',type:'num',min:16,max:8192,step:2,unit:'px',show:S=>S.canvas.size==='custom'},
    {p:'canvas.h',t:'Height',type:'num',min:16,max:8192,step:2,unit:'px',show:S=>S.canvas.size==='custom'},
    {p:'canvas.dur',t:'Loop length',type:'num',min:.5,max:120,step:.5,unit:'s',tip:'Everything loops seamlessly over this length'},
    {p:'canvas.bg',t:'Background',type:'seg',opts:[['none','Clear'],['#1F1F1F','Dark'],['#121212','Black'],['#EBF0FA','Light'],['#E6212F','Red']],tip:'Clear = transparent in MOV and PNG'},
    {p:'canvas.fps',t:'Frame rate',type:'seg',opts:[[24,'24'],[25,'25'],[30,'30'],[60,'60']],custom:{min:1,max:120,step:1,ph:'#'},more:true}]},
  {k:'sq',t:'Squares',lock:'sq',dice:'sq',sum:S=>{ const G=geo(S); return G.R+' rows · '+Math.round(G.s)+' px'; },f:[
    {p:'sq.by',t:'Set by',type:'seg',opts:[['auto','Auto'],['rows','Rows'],['px','Size']],tip:'Auto: about 7 rows. Rows: how many fit the height. Size: the square size in pixels'},
    {p:'sq.rows',t:'Rows',type:'num',min:2,max:60,step:1,unit:'rows',show:S=>S.sq.by==='rows'},
    {p:'sq.px',t:'Size',type:'num',min:4,max:2000,step:2,unit:'px',show:S=>S.sq.by==='px',tip:'Rounded so whole rows fit the height'},
    {p:'sq.gap',t:'Gap',type:'num',min:0,max:200,step:1,unit:'px',tip:'Space between squares, at 1080 (scales with the canvas)'},
    {info:'sq',fn:S=>{ const G=geo(S); return G.R+' rows × '+(G.cF1-G.cF0+1)+' columns · '+(Math.round(G.s*10)/10)+' px squares'+(G.gut?' · '+G.gut+' px gaps':''); }},
    {p:'sq.edge',t:'Sides',type:'seg',opts:[['bleed','Bleed off'],['fit','Whole squares']],more:true,tip:'Bleed off: columns run off both sides. Whole squares: only whole squares show, centred'},
    {note:'Locked: Randomize leaves the square size alone. Each layer can also have its own (Layer › Squares).',more:true}]},
  {k:'io',t:'In & out',sum:S=>[S.io.in.on?'In: '+nameOf(SIO_PATS,S.io.in.p)+(S.io.in.from==='clear'?'':' from '+nameOf(SIO_COLS,S.io.in.from).toLowerCase()):'',S.io.out.on?'Out: '+nameOf(SIO_PATS,S.io.out.p):'',+S.io.stagger&&(S.io.in.on||S.io.out.on)?'one by one':''].filter(Boolean).join(' · ')||'Loops',f:[
    {p:'io.in.on',t:'',type:'check',label:'Start from a solid colour (an intro)'},
    {p:'io.in.from',t:'From',type:'swatch',opts:SIO_COLS,show:S=>S.io.in.on,tip:'Clear: the look builds in from nothing'},
    {p:'io.in.p',t:'In',type:'select',opts:SIO_PATS,show:S=>S.io.in.on},
    {p:'io.in.dur',t:'In length',type:'range',min:.2,max:6,step:.1,unit:'s',show:S=>S.io.in.on},
    {p:'io.out.on',t:'',type:'check',label:'End on a solid colour (an outro)'},
    {p:'io.out.to',t:'To',type:'swatch',opts:SIO_COLS,show:S=>S.io.out.on},
    {p:'io.out.p',t:'Out',type:'select',opts:SIO_PATS,show:S=>S.io.out.on},
    {p:'io.out.dur',t:'Out length',type:'range',min:.2,max:6,step:.1,unit:'s',show:S=>S.io.out.on},
    {p:'io.stagger',t:'Layers',type:'range',min:0,max:2,step:.05,unit:'s',show:S=>S.io.in.on||S.io.out.on,tip:'Layers come in one by one (bottom first) and go out top first, this far apart. Each layer’s own In & out settings are used if it has them; otherwise it fades'},
    {p:'io.ap',t:'Each square',type:'seg',opts:[['pop','Pop'],['scale','Scale'],['wipe','Wipe'],['fade','Fade']],show:S=>S.io.in.on||S.io.out.on,more:true},
    {p:'io.cell',t:'Chunk',type:'seg',opts:[[1,'1 square'],[2,'2 × 2'],[3,'3 × 3']],custom:{min:1,max:8,step:1,ph:'#'},show:S=>S.io.in.on||S.io.out.on,more:true},
    {p:'canvas.loops',t:'Plays',type:'seg',opts:[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×']],custom:{min:1,max:12,step:1,ph:'#'},more:true,tip:'How many times the loop plays on the timeline (and in the export) — the in is at the start, the out at the end'},
    {note:'With an in or out the file starts / ends on the colour, so it’s an intro or outro rather than a loop.',show:S=>S.io.in.on||S.io.out.on,more:true}]},
  {k:'depth',t:'Depth',on:'depth.on',lock:'depth',dice:'depth',sum:S=>!S.depth.on?'Off':[S.depth.view==='tilt'?'Tilted':'Flat',S.depth.cam!=='none'?nameOf(CAMS,S.depth.cam):'',+S.depth.dof?'focus':'',+S.depth.shadow?'shadows':''].filter(Boolean).join(' · '),f:[
    {p:'depth.view',t:'View',type:'seg',opts:[['flat','Flat'],['tilt','Tilted']],tip:'Flat: straight on — layers slide past each other as the camera moves (parallax). Tilted: the stack lies back and spreads apart, an exploded view'},
    {p:'depth.tilt',t:'Tilt',type:'range',min:0,max:80,step:1,unit:'°',show:S=>S.depth.view==='tilt'},
    {p:'depth.spin',t:'Turn',type:'range',min:-90,max:90,step:1,unit:'°',show:S=>S.depth.view==='tilt'},
    {p:'depth.cam',t:'Camera',type:'grid',opts:CAMS,cols:4,tip:'Drift, sway, orbit and breathe go round whole times a loop, so it still loops. Push in, pull out and pan run once over the timeline (not a loop)'},
    {p:'depth.amt',t:'Amount',type:'range',min:0,max:100,tmax:300,step:1,unit:'%',show:S=>S.depth.cam!=='none'},
    {p:'depth.rate',t:'Times a loop',type:'seg',opts:[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×']],custom:{min:1,max:16,step:1,ph:'#'},show:S=>S.depth.cam!=='none'&&!CAM_ONCE[S.depth.cam]},
    {p:'depth.zoom',t:'Zoom',type:'range',min:50,max:200,tmax:400,step:1,unit:'%'},
    {p:'depth.shadow',t:'Shadows',type:'range',min:0,max:100,step:1,unit:'%',tip:'Each layer casts a soft shadow on what is under it; lifted HUD text shadows its blocks'},
    {p:'depth.dof',t:'Focus blur',type:'range',min:0,max:100,step:1,unit:'%',more:true,tip:'Layers away from the focus depth go soft (depth of field)'},
    {p:'depth.focus',t:'Focus at',type:'range',min:-100,max:100,step:1,show:S=>+S.depth.dof>0,more:true,tip:'The depth that stays sharp (Layer › Depth uses the same numbers)'},
    {p:'depth.persp',t:'Perspective',type:'range',min:0,max:100,step:1,unit:'%',show:S=>S.depth.view!=='tilt',more:true,tip:'How strongly near and far differ in size and speed'},
    {p:'depth.fill',t:'',type:'check',label:'Keep the frame filled (layers scale to cover it)',show:S=>S.depth.view!=='tilt',more:true},
    {note:'Each layer’s depth: Layer › Depth (−100 near … 100 far). A Blocks layer’s HUD text can lift off its blocks: HUD text › Lift.',more:true}]},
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
      {p:'walk.cycles',t:'Times a loop',type:'seg',opts:[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×']],custom:{min:1,max:24,step:1,ph:'#'},show:L=>L.walk.cycle!=='onlyon'},
      {p:'walk.appear',t:'Appear',type:'grid',opts:STYLES},
      {p:'walk.exit',t:'Leave',type:'grid',opts:STYLES,show:L=>L.walk.cycle!=='onlyon'},
      {p:'walk.pace',t:'Walk time',type:'range',min:10,max:46,step:1,unit:'%',more:true,tip:'How much of the loop the walk on (and off) takes'},
      {p:'walk.order',t:'Order on',type:'seg',opts:[['walk','Walk'],['random','Random'],['center','Centre out'],['all','All']],more:true},
      {p:'walk.exitOrder',t:'Order off',type:'seg',opts:[['same','Walk off'],['reverse','Reverse'],['all','Together'],['random','Random']],show:L=>L.walk.cycle==='onoff',more:true}]},
    {t:'Flicker & pulse',sum:L=>fxSum(L.walk)||'Steady',f:FXF('walk',false,'')},
    {t:'HUD text',on:'hud.on',sum:L=>[L.hud.refresh>0?'↻ '+L.hud.refresh+'s':'',fxSum(L.hud)].filter(Boolean).join(' · '),f:[
      {p:'hud.density',t:'Amount',type:'seg',opts:[['light','Light'],['medium','Medium'],['busy','Busy']]},
      {p:'hud.refresh',t:'Refresh',type:'seg',opts:REFRESH,custom:{min:.5,max:60,step:.5,ph:'s'},tip:'Swap in new text every few seconds (it still loops)'},
      {btn:'newtext',t:'New text ↻',tip:'Same blocks, new words and numbers (T)'},
      {p:'hud.lift',t:'Lift',type:'range',min:0,max:100,tmax:200,step:1,unit:'',tip:'Lifts the text off its blocks towards the camera, as its own depth layer (turns on Scene › Depth). In a file per layer export it can be its own file'},
      {note:'Colours and sizes of the text, graphics and icons: Colours & sizes, below.',more:true},
      {p:'hud.op',t:'Opacity',type:'range',min:5,max:100,step:1,unit:'%',more:true},
      {p:'hud.follow',t:'',type:'check',label:'Flickers with its block',more:true},
      ...FXF('hud',true,'Text flicker')]},
    CTG(true),CSG(true),Object.assign({},ANG,{show:L=>!!L.hud.on}),IOG,
    LAYERG],
  cubes:[
    {t:'Cubes',sum:L=>nameOf(CUBE_MODES,L.cubes.mode)+' ×'+L.cubes.count,f:[
      {p:'cubes.mode',t:'',type:'grid',opts:CUBE_MODES,cols:4},
      {p:'cubes.count',t:'How many',type:'range',min:1,max:120,tmax:500,step:1,unit:''},
      {p:'cubes.size',t:'Size',type:'seg',opts:CUBE_SIZES,tip:'In squares of the grid'},
      {p:'cubes.color',t:'Colour',type:'pal',opts:PAL_OPTS},
      {p:'cubes.speed',t:'Speed',type:'seg',opts:[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×'],[6,'6×']],custom:{min:1,max:16,step:1,ph:'#'},more:true,tip:'Whole laps a loop, so it still loops'},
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
    IOG,LAYERG],
  grid:[
    {t:'Grid',sum:L=>nameOf(GSTYLES,L.grid.style),f:[
      {p:'grid.style',t:'Style',type:'seg',opts:GSTYLES},
      {p:'grid.color',t:'Colour',type:'swatch',opts:[['#3B484B','Steel'],['#2A2F31','Dim'],['#A2AFB2','Slate'],['#E6212F','Red'],['#EBF0FA','White']]},
      {p:'grid.mark',t:'Cross size',type:'range',min:2,max:100,step:1,unit:'%',show:L=>L.grid.style==='crosses',tip:'How far the arms reach, as a share of a square'},
      {p:'grid.dot',t:'Dot size',type:'range',min:1,max:40,step:1,unit:'px',show:L=>L.grid.style==='dots',tip:'At 1080 — scales with the canvas'},
      {p:'grid.round',t:'',type:'check',label:'Round dots',show:L=>L.grid.style==='dots'},
      {p:'grid.cell',t:'Strength',type:'range',min:2,max:100,step:1,unit:'%',show:L=>L.grid.style==='cells'},
      {p:'grid.lw',t:'Line width',type:'range',min:1,max:8,step:.5,unit:'px',show:L=>L.grid.style==='lines'||L.grid.style==='crosses',more:true},
      {p:'grid.every',t:'Every',type:'seg',opts:[[1,'All'],[2,'2nd'],[3,'3rd'],[4,'4th']],custom:{min:1,max:12,step:1,ph:'#'},more:true,tip:'Only every 2nd, 3rd… line or mark, counted from the centre'}]},
    {t:'Animation',sum:L=>L.grid.anim==='none'?'None':nameOf(GRID_ANIMS,L.grid.anim)+(PERG[L.grid.anim]?' '+L.grid.str+'%':''),f:[
      {p:'grid.anim',t:'',type:'grid',opts:GRID_ANIMS,cols:4,tip:'Draw on / Build: the grid comes and goes. Scan, Ripple, Wave, Sparkle: light runs over the squares. Pulse, Flicker, Blink, Fade, Twinkle: each line or mark on its own'},
      {p:'grid.str',t:'Strength',type:'range',min:5,max:100,step:1,unit:'%',show:L=>!!(PERG[L.grid.anim]||HLG[L.grid.anim])},
      {p:'grid.amt',t:'How many',type:'range',min:5,max:100,step:1,unit:'%',show:L=>!!PERG[L.grid.anim]||L.grid.anim==='sparkle',tip:'Share of the lines / marks that animate'},
      {p:'grid.speed',t:'Speed',type:'seg',opts:[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×'],[6,'6×']],custom:{min:1,max:16,step:1,ph:'#'},show:L=>!/^(none|draw|build)$/.test(L.grid.anim)},
      {p:'grid.sync',t:'',type:'check',label:'All together (not each on its own)',show:L=>!!PERG[L.grid.anim],more:true},
      {p:'grid.hl',t:'Light',type:'swatch',opts:[['auto','Auto (lighter grid colour)'],['#E6212F','Red'],['#EBF0FA','White'],['#A2AFB2','Slate'],['#0061E2','Blue']],show:L=>!!HLG[L.grid.anim],more:true}]},
    IOG,LAYERG],
  text:[
    {t:'Text between blocks',sum:L=>L.gap.amount+' areas',f:[
      {p:'gap.amount',t:'Areas',type:'range',min:1,max:16,tmax:40,step:1,unit:''},
      {p:'gap.timing',t:'Timing',type:'seg',opts:[['follow','With blocks'],['blink','Blink'],['on','Always on']],tip:'With blocks: comes and goes like the first block layer. Blink: each area on and off. Always on: stays (try Refresh)'},
      {p:'hud.refresh',t:'Refresh',type:'seg',opts:REFRESH,custom:{min:.5,max:60,step:.5,ph:'s'},tip:'Swap in new text every few seconds (it still loops)'},
      {btn:'newtext',t:'New text ↻',tip:'Same places, new words and numbers (T)'},
      {p:'gap.density',t:'Amount',type:'seg',opts:[['light','Light'],['medium','Medium'],['busy','Busy']],more:true},
      {p:'gap.size',t:'Area size',type:'seg',opts:[['s','Small'],['m','Medium'],['l','Large']],more:true}]},
    CTG(false),CSG(false),ANG,
    {t:'Flicker & pulse',sum:L=>fxSum(L.hud)||'Steady',f:FXF('hud',false,'')},
    IOG,LAYERG],
  trans:[
    {t:'Transition',sum:L=>nameOf(TRANS,L.trans.pattern),f:[
      {p:'trans.pattern',t:'',type:'grid',opts:TRANS,cols:3},
      {p:'trans.place',t:'When',type:'seg',opts:[['through','Pass-through'],['reveal','Reveal'],['cover','Cover'],['both','Both ends']],tip:'Pass-through: covers then clears mid-loop (a cut transition). Reveal: starts covered. Cover: ends covered. Both ends: a seamless loop that hides at the seam'},
      {p:'trans.len',t:'Length',type:'range',min:10,max:100,step:1,unit:'%'},
      {p:'trans.color',t:'Colour',type:'pal',opts:PAL_OPTS},
      {p:'trans.cell',t:'Chunk',type:'seg',opts:[[1,'1 square'],[2,'2 × 2'],[3,'3 × 3'],['block','Block size']],custom:{min:1,max:8,step:1,ph:'#'},more:true},
      {p:'trans.appear',t:'Each chunk',type:'seg',opts:[['pop','Pop'],['scale','Scale'],['wipe','Wipe'],['fade','Fade']],more:true}]},
    IOG,LAYERG]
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
const MD=k=>`<i class="st-md" data-rst="${k}" title="Edited — click to put it back to the default"></i>`;
function fieldHTML(f){
  if(f.note) return `<div class="st-info note">${esc(f.note)}</div>`;
  if(f.info) return `<div class="st-info" data-row="info:${f.info}" data-info="${f.info}"></div>`;
  if(f.btn) return `<div class="st-f" data-row="btn:${f.btn}"><span class="lbl"></span><button class="btn st-fbtn" data-act="${f.btn}" title="${esc(f.tip||'')}">${esc(f.t)}</button></div>`;
  const key=f.p||f.pair.join('|'), tip=f.tip?` title="${esc(f.tip)}"`:'';
  if(f.type==='check') return `<label class="check st-ck" data-row="${key}"${tip}><input type="checkbox" data-p="${f.p}"> <span>${esc(f.label)}</span>${MD(key)}</label>`;
  let c='';
  if(f.type==='seg') c=`<div class="seg${f.custom?' hasc':''}" data-p="${f.p}">${f.opts.map(o=>`<button data-v="${esc(o[0])}">${esc(o[1])}</button>`).join('')}`+
    (f.custom?`<input class="segc" type="text" inputmode="decimal" spellcheck="false" data-sc="${f.p}" placeholder="${esc(f.custom.ph||'#')}" title="Type any value (${f.custom.min}–${f.custom.max}), then Enter">`:'')+`</div>`;
  else if(f.type==='grid') c=`<div class="st-pgrid" data-p="${f.p}" style="grid-template-columns:repeat(${f.cols||4},minmax(0,1fr))">${f.opts.map(o=>`<button data-v="${esc(o[0])}" title="${esc(o[1])}">${esc(o[1])}</button>`).join('')}</div>`;
  else if(f.type==='pal') c=`<div class="st-pal" data-p="${f.p}">${f.opts.map(o=>`<button data-v="${o[0]}" title="${esc(o[1])}">${PALS[o[0]].slice(0,4).map(h=>`<i style="background:${h}"></i>`).join('')}</button>`).join('')}</div>`;
  else if(f.type==='swatch') c=`<div class="st-pal" data-p="${f.p}">${f.opts.map(o=>`<button data-v="${o[0]}" title="${esc(o[1])}"${o[0]==='auto'?' class="auto"':o[0]==='text'?' class="same"':''}>${o[0]==='text'?'<i>Aa</i>':`<i${o[0]==='auto'?'':` style="background:${o[0]}"`}></i>`}</button>`).join('')}`+
    `<label class="st-swc" title="Any colour"><input type="color" data-swc="${f.p}"></label></div>`;
  else if(f.type==='num') c=`<div class="num"><button data-d="-1">−</button><input type="number" data-p="${f.p}" min="${f.min}" max="${f.max}" step="${f.step}"><span class="unit">${esc(f.unit||'')}</span><button data-d="1">+</button></div>`;
  else if(f.type==='pair') c=`<div class="st-pair">${f.pair.map(p=>`<div class="num"><button data-d="-1">−</button><input type="number" data-p="${p}" min="${f.min}" max="${f.max}" step="${f.step}"><button data-d="1">+</button></div>`).join('<span>to</span>')}</div>`;
  else if(f.type==='range') c=`<div class="rv"><input type="range" data-p="${f.p}" min="${f.min}" max="${f.max}" step="${f.step}"><input class="rvt" type="text" inputmode="decimal" spellcheck="false" data-rv="${f.p}" title="Type a value, then Enter"><span class="rvu">${esc(String(f.unit||'').trim())}</span></div>`;
  else if(f.type==='select') c=`<select class="msel" data-p="${f.p}">${f.opts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`;
  else if(f.type==='text') c=`<input class="st-txt" type="text" data-p="${f.p}" maxlength="40" spellcheck="false">`;
  else if(f.type==='chips') c=`<div class="st-chipset" data-pc="${f.p}" title="Click to turn on or off · Alt-click: only this one">${f.opts.map((o,i)=>(o[3]&&(!i||f.opts[i-1][3]!==o[3])?`<i class="st-chipsep">${esc(o[3])}</i>`:'')+`<button data-k="${esc(o[0])}"${o[2]?` title="${esc(o[2])}"`:''}>${esc(o[1])}</button>`).join('')}</div>`;
  const stk=!f.t||f.type==='grid'||f.type==='chips'||(f.type==='seg'&&(f.opts.length+(f.custom?1:0)>4||f.opts.reduce((n,o)=>n+String(o[1]).length,0)+(f.custom?3:0)>22));
  return `<div class="st-f${stk?' stk':''}" data-row="${key}">${f.t?`<span class="lbl"${tip}>${MD(key)}${esc(f.t)}</span>`:`<i class="st-md abs" data-rst="${key}" title="Edited — click to put it back to the default"></i>`}${c}</div>`;
}
let GOPEN=store.get('gb.studio.g',{}), MORE=store.get('gb.studio.more',{});
const GDEF={'blocks:Blocks':1,'cubes:Cubes':1,'grid:Grid':1,'text:Text between blocks':1,'trans:Transition':1,'grid:Animation':1,'blocks:Content':1,'text:Content':1};      // groups open until you close them
const gkey=(type,g)=>type+':'+(g.k||g.t);
function groupHTML(g,key){ const open=key in GOPEN?!!GOPEN[key]:!!GDEF[key], mo=!!MORE[key], main=g.f.filter(f=>!f.more), more=g.f.filter(f=>f.more);
  return `<div class="st-g${open?'':' closed'}" data-g="${key}"><div class="st-gh" data-gt="${key}"><span class="car">${CAR}</span><span class="tt">${esc(g.t)}</span><button class="st-gm" data-gm="${key}" hidden></button><span class="gs" data-gs></span>`+
    (g.on?`<button class="st-sw" data-on="${g.on}" title="On / off"></button>`:'')+
    (g.lock?`<button class="st-ib" data-lock="${g.lock}" title="Lock: Randomize and New mix leave this alone">${ICO.lock}</button>`:'')+
    (g.dice?`<button class="st-ib" data-dice="${g.dice}" title="Randomize just this">${ICO.dice}</button>`:'')+
    `</div><div class="st-gb">${main.map(fieldHTML).join('')}`+
    (more.length?`<button class="st-more${mo?' on':''}" data-more="${key}"><span>${mo?'Fewer options':'More options'}</span><b>${CAR}</b><i class="st-mm" data-mm hidden></i></button><div class="st-mb"${mo?'':' hidden'}>${more.map(fieldHTML).join('')}</div>`:'')+
    `</div></div>`; }
const cardBody=L=>`<div class="st-kbarw" data-kbar></div>`+LG[L.type].map(g=>groupHTML(g,gkey(L.type,g))).join('');
function layerHTML(L){ const open=!!LOPEN[L.id];
  return `<div class="st-layer${open?' open':''}${L.on?'':' off'}" data-lid="${L.id}"><div class="st-lh" draggable="true" data-lopen title="Click to open or close · drag to reorder">`+
    `<button class="st-eye" data-eye title="Show / hide · Alt-click: show only this">${L.on?ICO.eye:ICO.eyeOff}</button>`+
    `<span class="st-dot" style="background:${LT[L.type].c}"></span><span class="car">${CAR}</span>`+
    `<span class="st-lname"><b title="Double-click to rename">${esc(L.name)}</b><i>${esc(layerSum(L))}</i></span><span class="st-kc" data-kc hidden title="Changes over time — see the timeline"></span>`+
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
  SG.forEach(g=>{ const el=$(`[data-g="S:${g.k}"]`,side); if(el) syncGroup(el,g,ST,null,SDEF); });
  $$('.st-layer',side).forEach(card=>{ const L=ST.layers.find(x=>x.id===card.dataset.lid); if(L) syncCard(card,L); }); }
function syncCard(card,L){ card.classList.toggle('off',!L.on); const eye=$('[data-eye]',card); if(eye.dataset.s!==String(L.on)){ eye.innerHTML=L.on?ICO.eye:ICO.eyeOff; eye.dataset.s=String(L.on); }
  $('[data-llock]',card).classList.toggle('on',!!L.lock);
  const K=keyOf(L), V=VIEW(L), nk=(L.keys||[]).length, kc=$('[data-kc]',card); kc.hidden=!nk; kc.textContent='◆ '+nk;
  card.classList.toggle('kedit',!!K); card.classList.toggle('sel',SELL===L.id);
  const nm=$('.st-lname b',card); if(nm&&nm.contentEditable!=='true') nm.textContent=L.name; $('.st-lname i',card).textContent=K?'Editing the change at '+fmtT(K.t*model(ST).N/model(ST).fps):layerSum(L);
  if(card.classList.contains('open')){ syncKeyBar(card,L,K);
    const mk={set:K?K.set||{}:null,any:K?null:anyKeyPaths(L)};
    LG[L.type].forEach(g=>{ const el=$(`[data-g="${gkey(L.type,g)}"]`,card); if(el) syncGroup(el,g,V,mk,LDEF[L.type]); }); } }
function anyKeyPaths(L){ const o={}; (L.keys||[]).forEach(K=>{ for(const p in K.set||{}) o[p]=1; }); return o; }
const pathHit=(set,p)=>{ if(!set||!p) return false; if(p in set) return true; for(const k in set) if(k.indexOf(p+'.')===0) return true; return false; };
/* a group: show / hide, its switch, its markers — ◆ what a change sets, and ● what is edited from the default (a count in the header, and on "More options") */
function syncGroup(el,g,o,mk,def){
  if(g.show){ const h=!g.show(o); if(el.hidden!==h) el.hidden=h; }
  if(g.on){ const on=!!getP(o,g.on); el.classList.toggle('off',!on); const sw=$('.st-gh .st-sw',el); if(sw){ sw.classList.toggle('on',on); sw.classList.toggle('mod',!!def&&on!==!!getP(def,g.on)); } }
  if(g.lock){ const lk=$('[data-lock]',el); if(lk) lk.classList.toggle('on',!!ST.lock[g.lock]); }
  const gs=$('[data-gs]',el); if(gs) gs.textContent=g.sum?g.sum(o):'';
  let ks=false, ka=false, nm=0, nmm=0; g.f.forEach(f=>{ const r=syncField(el,f,o,mk,def)|0; if(r&1) ks=true; else if(r&2) ka=true; if(r&4){ nm++; if(f.more) nmm++; } });
  if(g.on&&mk){ if(pathHit(mk.set,g.on)) ks=true; else if(pathHit(mk.any,g.on)) ka=true; }
  if(g.on&&def&&!!getP(o,g.on)!==!!getP(def,g.on)) nm++;
  el.classList.toggle('kset',ks); el.classList.toggle('kany',!ks&&ka);
  const gm=el.querySelector(':scope>.st-gh>[data-gm]'); if(gm){ gm.hidden=!nm; gm.textContent=nm; gm.title=nm+(nm>1?' settings':' setting')+' edited from the default — click to put this group back to its defaults (⌘Z undoes)'; }
  const mm=el.querySelector(':scope>.st-gb>.st-more>[data-mm]'); if(mm){ mm.hidden=!nmm; mm.textContent=nmm+' edited'; } }
const NOMOD={name:1};
const isMod=(f,o,def)=>!!def&&!NOMOD[f.p]&&(f.pair||[f.p]).some(p=>JSON.stringify(getP(o,p))!==JSON.stringify(getP(def,p)));
const fmtN=v=>v==null||v===''?'':String(Math.round(+v*100)/100);
/* one field. Returns flags: 1 a picked change sets it, 2 some change sets it, 4 edited from the default */
function syncField(el,f,o,mk,def){
  const key=f.p||(f.pair&&f.pair.join('|'))||(f.btn&&'btn:'+f.btn)||(f.info&&'info:'+f.info); if(!key) return 0;
  const row=el.querySelector(`[data-row="${key}"]`);
  if(f.show&&row) row.hidden=!f.show(o,ST);
  if(f.info){ const n=el.querySelector(`[data-info="${f.info}"]`); if(n&&!n.hidden) n.textContent=f.fn(o); return 0; }
  if(f.btn) return 0;
  let mr=0; if(mk&&row){ const ps=f.pair||[f.p]; mr=ps.some(p=>pathHit(mk.set,p))?1:ps.some(p=>pathHit(mk.any,p))?2:0; row.classList.toggle('kset',mr===1); row.classList.toggle('kany',mr===2); }
  if(row){ const md=!row.hidden&&isMod(f,o,def); row.classList.toggle('mod',md); if(md){ mr|=4; const d=row.querySelector('[data-rst]'); if(d) d.title='Edited — click to put it back to the default: '+defText(f,def); } }
  if(f.pair){ f.pair.forEach(p=>{ const inp=el.querySelector(`[data-p="${p}"]`); if(inp&&document.activeElement!==inp) inp.value=getP(o,p); }); return mr; }
  const v=getP(o,f.p);
  if(f.type==='chips'){ const m=v||{}; $$(`[data-pc="${f.p}"] [data-k]`,el).forEach(b=>b.classList.toggle('on',!!m[b.dataset.k])); return mr; }
  if(f.type==='seg'||f.type==='grid'||f.type==='pal'||f.type==='swatch'){ const sv=String(v); let hit=false; $$(`[data-p="${f.p}"] [data-v]`,el).forEach(b=>{ const on=b.dataset.v===sv; if(on) hit=true; b.classList.toggle('on',on); });
    if(f.custom){ const ci=el.querySelector(`[data-sc="${f.p}"]`); if(ci){ ci.classList.toggle('on',!hit); if(document.activeElement!==ci) ci.value=hit?'':fmtN(v); } }
    if(f.type==='swatch'){ const pi=el.querySelector(`[data-swc="${f.p}"]`); if(pi){ const hx=/^#[0-9a-f]{6}$/i.test(sv), own=!hit&&hx, lb=pi.parentElement;      // a colour of your own: the picker shows it
        lb.classList.toggle('on',own); lb.style.background=own?sv:''; lb.title=own?'Your colour '+sv.toUpperCase()+' — click to change':'Any colour'; if(hx&&document.activeElement!==pi) pi.value=sv.toLowerCase(); } } }
  else { const inp=el.querySelector(`[data-p="${f.p}"]`); if(!inp) return mr;
    if(f.type==='range'){ const ti=inp.parentElement.querySelector('.rvt'); if(ti&&document.activeElement!==ti) ti.value=fmtN(v); }
    if(document.activeElement===inp) return mr; if(f.type==='check') inp.checked=!!v; else inp.value=v==null?'':v; }
  return mr; }
function defText(f,def){ if(f.pair) return f.pair.map(p=>fmtN(getP(def,p))).join(' to '); const v=getP(def,f.p);
  if(f.type==='chips'){ const on=f.opts.filter(x=>v&&v[x[0]]).map(x=>x[1]); return on.length?on.join(', '):'none'; }
  if(f.type==='check') return v?'on':'off'; if(f.opts) return nameOf(f.opts,v); return fmtN(v)+(f.unit||''); }
const defOf=o=>o===ST?SDEF:LDEF[o.type];
/* put settings back to their defaults (on the picked change, while one is picked) */
function resetPaths(o,ps){ const def=defOf(o); if(!def) return; clearTimeout(histT); pushHist();      // what you had is one undo away
  const fn=x=>ps.forEach(p=>setP(x,p,clone(getP(def,p))));
  const K=o===ST?null:keyOf(o); if(K) editKey(o,K,fn); else { fn(o); if(o===ST&&ps.indexOf('canvas.size')>=0){ const m=String(ST.canvas.size).split('x'); ST.canvas.w=+m[0]; ST.canvas.h=+m[1]; } }
  changed({hist:'now'}); }
const groupPaths=g=>{ const ps=[]; g.f.forEach(f=>{ if(f.p) ps.push(f.p); if(f.pair) ps.push.apply(ps,f.pair); }); if(g.on) ps.push(g.on); return ps; };
function typed(f,raw,cur){ if(!f) return raw; if(f.opts){ const o=f.opts.find(x=>String(x[0])===String(raw)); if(o) return o[0];
    if(f.custom){ const n=parseFloat(String(raw).replace(',','.')), C=f.custom, st=+C.step||1; return isFinite(n)?+clamp(Math.round(n/st)*st,C.min,C.max).toFixed(4):cur; } return raw; }
  if(f.type==='num'||f.type==='range'||f.type==='pair'){ const n=+raw; return isFinite(n)&&String(raw).trim()!==''?clamp(n,f.min,f.max):cur; } return raw; }
/* a setting changes: on the layer itself, or — while one of its changes is picked — on that change (only what differs from before it is kept) */
function setVal(o,p,v){ const sc=o===ST, K=sc?null:keyOf(o);
  if(K&&!KNOKEY.test(p)){ editKey(o,K,x=>applyVal(x,p,v,false)); depthNudge(o,p,v); changed(); return; }
  applyVal(o,p,v,sc);
  if(!sc&&p==='walk.fill'&&v==='none'&&!o.hud.on) API.toast('No fill: turn on HUD text so the blocks show something','ok');
  depthNudge(o,p,v); changed(); }
/* setting a layer's depth or lifting HUD text needs depth on: turn it on, and say so */
function depthNudge(o,p,v){ if(o===ST||ST.depth.on||!(p==='z'||p==='hud.lift')||!+v) return; ST.depth.on=true;
  const still=ST.depth.cam==='none'&&ST.depth.view==='flat'; if(still) ST.depth.cam='drift';     // a still, flat camera shows no depth: give it a gentle drift
  API.toast(`Depth is on${still?', with a gentle camera drift':''} — Scene › Depth sets the camera and view`,'ok'); }
function applyVal(o,p,v,sc){
  if(sc&&p==='sq.by'&&v!==ST.sq.by){ const G=geo(ST); ST.sq.rows=G.R; ST.sq.px=Math.round(G.s); }          // start from what shows now
  if(!sc&&p==='sqm'&&v==='custom'&&o.sqm!=='custom'){ const G=geo(layerS(ST,o)); o.sq={rows:G.R,gap:ST.sq.gap,edge:ST.sq.edge}; }
  if(!sc&&p==='walk.mix'&&v&&!o.walk.mix) mixFrom(o.walk);
  if(!sc&&p==='name'){ v=String(v).trim().slice(0,40); if(!v) v=o.name; }
  setP(o,p,v);
  if(sc&&p==='canvas.size'&&v!=='custom'){ const m=String(v).split('x'); ST.canvas.w=+m[0]; ST.canvas.h=+m[1]; } }
function editKey(L,K,fn){ const KS=keyStates(L), i=KS.findIndex(x=>x.K===K); if(i<0) return; const prev=i>0?KS[i-1].L:L, cur=clone(KS[i].L), A=leaves(cur,'',{});
  fn(cur); const B=leaves(cur,'',{}), P=leaves(prev,'',{}); if(!K.set) K.set={};
  for(const p in B) if(JSON.stringify(A[p])!==JSON.stringify(B[p])&&!KNOKEY.test(p)) K.set[p]=clone(B[p]);
  for(const p in K.set) if(JSON.stringify(P[p])===JSON.stringify(K.set[p])) delete K.set[p]; }
const cur=(o,p)=>getP(o===ST?ST:VIEW(o),p);

/* ------------------------------------------------------------------ changes over time. Pick a change (in the timeline or the layer's card) and the
   card shows the layer as it is there; anything you set then happens at that change, and carries on to the next one */
let SEL={lid:null,kid:null}, SELL=null;
const newKid=()=>'k'+Date.now().toString(36).slice(-4)+Math.floor(Math.random()*46656).toString(36);
const fmtT=sec=>(Math.round(sec*100)/100)+'s';
function keyOf(L){ if(!L||!SEL.kid||SEL.lid!==L.id) return null; return (L.keys||[]).find(K=>K.id===SEL.kid)||null; }
function VIEW(L){ const K=keyOf(L); if(!K) return L; const x=keyStates(L).find(st=>st.K===K); return x?x.L:L; }
const layerById=id=>ST.layers.find(x=>x.id===id)||null;
function selLayer(id,open){ SELL=id; const L=layerById(id); if(L&&open&&!LOPEN[id]){ LOPEN[id]=true; rebuildCard(L); }
  if(open){ const card=$(`.st-layer[data-lid="${id}"]`); if(card) card.scrollIntoView({block:'nearest',behavior:'smooth'}); }
  syncSide(); tlDraw(); }
/* pick a change: the playhead jumps to it (in the loop it is in now) and the card shows it */
function selKey(L,K,jump){ const was=SEL.lid; SEL={lid:L.id,kid:K?K.id:null}; SELL=L.id;
  if(K&&jump!==false){ play(false); const M=model(ST); T.t=Math.min(M.TL-1,Math.floor(T.t/M.N)*M.N+Math.round(K.t*M.N)); }
  if(was&&was!==L.id){ const W=layerById(was); if(W) rebuildCard(W); }
  if(!LOPEN[L.id]){ LOPEN[L.id]=true; } rebuildCard(L);
  const card=$(`.st-layer[data-lid="${L.id}"]`); if(card&&K) card.scrollIntoView({block:'nearest',behavior:'smooth'});
  draw(); }
function deselKey(){ if(!SEL.kid) return; const L=layerById(SEL.lid); SEL={lid:null,kid:null}; if(L) rebuildCard(L); draw(); }
/* a change for a layer at the playhead (or a given time, 0..1 of the loop). One already there gets picked instead */
function addKey(L,u){ if(!L){ API.toast('Pick a layer first — click its name in the timeline or its card'); return; }
  const M=model(ST), N=M.N; if(u==null) u=(T.t%N)/N; const f=Math.round(u*N); u=clamp(f/N,0,(N-1)/N);
  const near=(L.keys||[]).find(K=>Math.abs(Math.round(K.t*N)-f)<=1); if(near){ selKey(L,near); return; }
  const K={id:newKid(),t:u,d:Math.min(Math.round(.5*M.fps)/N,Math.max(0,1-u-1/N)),ease:'io',fresh:false,set:{}};
  if(!L.keys) L.keys=[]; L.keys.push(K); changed({hist:'now'}); selKey(L,K);
  API.toast(`Change added at ${fmtT(f/M.fps)} — now set anything in ${L.name}: it changes there`,'ok'); }
function delKey(L,K){ L.keys=(L.keys||[]).filter(x=>x!==K); if(SEL.kid===K.id) SEL.kid=null; changed({hist:'now'}); rebuildCard(L); }
/* what a change sets, in words: "Blocks › Pattern: Zigzag" */
function keyLabel(type,p){ if(p==='seed') return ['Layout','new']; for(const g of LG[type]) for(const f of g.f){
    if(f.p===p||(f.pair&&f.pair.indexOf(p)>=0)){ const w=p.split('.').pop(), nm=f.t||f.label||{fx:'Effect',fxAmt:'Strength',fxRate:'Beats',anim:'Animation',mode:'Mode',style:'Style'}[w]||w.charAt(0).toUpperCase()+w.slice(1); return [g.t+' › '+nm,f]; }
    if(f.p&&f.type==='chips'&&p.indexOf(f.p+'.')===0){ const k=p.slice(f.p.length+1), o=f.opts.find(x=>String(x[0])===k); return [g.t+(f.t?' › '+f.t:'')+' › '+(o?o[1]:k),{type:'onoff'}]; }
    if(g.on===p) return [g.t,{type:'onoff'}]; }
  return [p.replace(/\./g,' › '),null]; }
function keyVal(f,v){ if(!f||typeof f==='string') return typeof v==='number'?String(Math.round(v*100)/100):String(v);
  if(f.type==='onoff'||f.type==='check') return v?'on':'off'; if(f.opts) return nameOf(f.opts,v); if(f.type==='swatch') return String(v); return fmtV(v,f); }
function keyBarHTML(L,K){ const M=model(ST), sec=M.N/M.fps, ks=sortedKeys(L);
  if(!K) return `<div class="st-kbar"><div class="st-krow"><button class="btn st-kadd" data-kadd title="Add a change for this layer at the playhead (K), then set anything — it changes there">◆ Change at playhead</button>`+
      ks.map(k=>`<button class="st-kchip" data-ksel="${k.id}" title="Edit this change">◆ ${fmtT(k.t*sec)}</button>`).join('')+`</div>`+
      (ks.length?`<label class="check st-ck" title="Ease back to how it starts before the loop ends, so it still loops seamlessly"><input type="checkbox" data-kback${L.kback!==false?' checked':''}> Ease back to the start by the loop end</label>`:
        `<div class="st-info note">Make it change over time: put the playhead somewhere, add a change, then set anything (speed, pattern, opacity, content…).</div>`)+`</div>`;
  const i=ks.indexOf(K), set=K.set||{}, ps=Object.keys(set), hud=L.type==='text'||(L.type==='blocks'&&VIEW(L).hud.on), st=1/M.fps;
  return `<div class="st-kbar edit" data-kid="${K.id}"><div class="st-kh"><span class="kd">◆</span><b>Change ${i+1} of ${ks.length}</b><span class="kt">at ${fmtT(K.t*sec)}</span><span class="spacer"></span>`+
    `<button class="st-ib" data-kstep="-1" title="Previous change"${ks.length<2?' disabled':''}>‹</button><button class="st-ib" data-kstep="1" title="Next change"${ks.length<2?' disabled':''}>›</button>`+
    `<button class="btn st-kdone" data-kdone title="Back to the layer’s starting settings (Esc)">Done</button></div>`+
    `<div class="st-f"><span class="lbl">At</span><div class="rv"><input type="range" data-kf="t" min="0" max="${(M.N-1)/M.fps}" step="${st}" value="${K.t*sec}"><span class="rvv">${fmtT(K.t*sec)}</span></div></div>`+
    `<div class="st-f"><span class="lbl" title="How long it takes to get there">Blend over</span><div class="rv"><input type="range" data-kf="d" min="0" max="${Math.max(st,sec)}" step="${st}" value="${(+K.d||0)*sec}"><span class="rvv">${K.ease==='cut'?'cut':fmtT((+K.d||0)*sec)}</span></div></div>`+
    `<div class="st-f"><span class="lbl">Ease</span><div class="seg" data-kseg="ease">${EASE_O.map(o=>`<button data-v="${o[0]}"${(K.ease||'io')===o[0]?' class="on"':''}>${o[1]}</button>`).join('')}</div></div>`+
    `<label class="check st-ck" title="The walk, cubes or grid animation starts again from the top here"><input type="checkbox" data-kf="fresh"${K.fresh?' checked':''}> Start its animation again here</label>`+
    `<div class="st-krow"><button class="btn" data-kact="seed" title="A new layout from here on (a new seed)">New layout</button>${hud?'<button class="btn" data-kact="text" title="New words and numbers from here on">New text</button>':''}<span class="spacer"></span><button class="btn st-kdel" data-kact="del" title="Delete this change (Delete)">Delete</button></div>`+
    `<div class="st-klist">${ps.length?ps.map(p=>{ const x=keyLabel(L.type,p); return `<div class="st-kli"><span>${esc(x[0])}</span><b>${esc(keyVal(x[1],set[p]))}</b><button data-kunset="${esc(p)}" title="Don’t change this here">✕</button></div>`; }).join(''):
      '<div class="st-info note">Nothing changes here yet. Set anything below — it changes at this point, marked ◆.</div>'}</div></div>`; }
function syncKeyBar(card,L,K){ const w=$('[data-kbar]',card); if(!w) return; const a=document.activeElement;
  if(a&&w.contains(a)&&a.type==='range') return;                // dragging one of its sliders
  const h=keyBarHTML(L,K); if(w.dataset.h!==h){ w.innerHTML=h; w.dataset.h=h; } }
function ctxOf(el){ const card=el.closest('[data-lid]'); if(card){ const L=ST.layers.find(x=>x.id===card.dataset.lid); return L?{o:L,F:FL[L.type],card}:null; } return {o:ST,F:FS,card:null}; }
let DRAG=null;
function sideEvents(){ const side=$('#stSide');
  side.addEventListener('click',e=>{ const t=e.target; if(t.closest('[contenteditable="true"]')) return;
    const add=t.closest('[data-add]'); if(add){ popAdd(add); return; }
    const c=ctxOf(t); if(!c) return; const o=c.o;
    const rs=t.closest('[data-rst]'); if(rs){ e.preventDefault(); e.stopPropagation(); resetPaths(o,rs.dataset.rst.split('|')); return; }
    const gm=t.closest('[data-gm]'); if(gm){ e.stopPropagation(); const k=gm.dataset.gm, g=o===ST?SG.find(x=>'S:'+x.k===k):LG[o.type].find(x=>gkey(o.type,x)===k);
      if(g){ resetPaths(o,groupPaths(g)); API.toast(`${g.t}: back to the defaults — ⌘Z undoes it`); } return; }
    if(t.closest('.segc,.rvt')) return;
    if(c.card){ const L=o; SELL=L.id;
      const K=keyOf(L), kb=t.closest('[data-kbar]');
      if(kb){
        if(t.closest('[data-kadd]')){ addKey(L); return; }
        const ks=t.closest('[data-ksel]'); if(ks){ const k=(L.keys||[]).find(x=>x.id===ks.dataset.ksel); if(k) selKey(L,k); return; }
        if(t.closest('[data-kdone]')){ deselKey(); return; }
        const st=t.closest('[data-kstep]'); if(st&&K){ const a=sortedKeys(L), j=mod(a.indexOf(K)+(+st.dataset.kstep),a.length); selKey(L,a[j]); return; }
        const ka=t.closest('[data-kact]'); if(ka&&K){ const w=ka.dataset.kact;
          if(w==='del'){ delKey(L,K); return; }
          if(w==='seed') editKey(L,K,x=>x.seed=1+Math.floor(Math.random()*99999)); else if(w==='text') editKey(L,K,x=>x.hud.seed=((+x.hud.seed||0)+1)%9973);
          changed({hist:'now'}); return; }
        const un=t.closest('[data-kunset]'); if(un&&K){ delete K.set[un.dataset.kunset]; changed({hist:'now'}); return; }
        const ke=t.closest('[data-kseg] [data-v]'); if(ke&&K){ K.ease=ke.dataset.v; if(K.ease!=='cut'&&!(+K.d>0)){ const M=model(ST); K.d=Math.min(Math.round(.5*M.fps)/M.N,Math.max(0,1-K.t-1/M.N)); } changed(); return; }
        return; }
      if(t.closest('[data-eye]')){ if(e.altKey){ const solo=ST.layers.every(x=>x===L?x.on:!x.on); ST.layers.forEach(x=>x.on=solo?true:x===L); } else L.on=!L.on; changed(); return; }
      if(t.closest('[data-ldice]')){ setLook(randomize(ST,{layer:L.id})); return; }
      if(t.closest('[data-llock]')){ L.lock=!L.lock; changed({hist:false}); return; }
      const mb=t.closest('[data-lmenu]'); if(mb){ popLayer(mb,L); return; }
      if(t.closest('[data-lopen]')&&!t.closest('button')){ LOPEN[L.id]=!LOPEN[L.id]; rebuildCard(L); syncSide(); tlDraw(); return; } }
    const sw=t.closest('.st-sw'); if(sw){ setVal(o,sw.dataset.on,!cur(o,sw.dataset.on)); return; }
    const ck=t.closest('[data-pc] [data-k]'); if(ck){ const p=ck.parentElement.dataset.pc, k=ck.dataset.k, f=c.F[p], m=cur(o,p)||{};
      if(e.altKey&&f){ const nv={}; f.opts.forEach(x=>nv[x[0]]=String(x[0])===k); setVal(o,p,nv); } else setVal(o,p+'.'+k,!m[k]); return; }
    const lk=t.closest('[data-lock]'); if(lk){ ST.lock[lk.dataset.lock]=!ST.lock[lk.dataset.lock]; changed({hist:false}); return; }
    const dc=t.closest('[data-dice]'); if(dc){ setLook(randomize(ST,{only:dc.dataset.dice})); return; }
    const mo=t.closest('[data-more]'); if(mo){ const k=mo.dataset.more; MORE[k]=!MORE[k]; store.set('gb.studio.more',MORE); mo.classList.toggle('on',MORE[k]); mo.firstElementChild.textContent=MORE[k]?'Fewer options':'More options'; mo.nextElementSibling.hidden=!MORE[k]; return; }
    const ac=t.closest('[data-act]'); if(ac){ if(ac.dataset.act==='newtext') newText(c.card?o:null); return; }
    const gh=t.closest('[data-gt]'); if(gh&&!t.closest('button')){ const k=gh.dataset.gt, g=gh.parentElement, cl=!g.classList.contains('closed'); g.classList.toggle('closed',cl); GOPEN[k]=!cl; store.set('gb.studio.g',GOPEN); return; }
    const sb=t.closest('[data-p] [data-v]'); if(sb){ const p=sb.parentElement.dataset.p; setVal(o,p,typed(c.F[p],sb.dataset.v,cur(o,p))); return; }
    const nb=t.closest('.num [data-d]'); if(nb){ const inp=$('input',nb.parentElement), p=inp.dataset.p, f=c.F[p]; setVal(o,p,typed(f,(+inp.value||0)+(+nb.dataset.d)*(f.step||1),cur(o,p))); return; } });
  side.addEventListener('input',e=>{ const t=e.target; if(!t.dataset) return;
    if(t.dataset.kf&&t.type==='range'){ const c=ctxOf(t), L=c&&c.o, K=L&&keyOf(L); if(!K) return; const M=model(ST), N=M.N, sec=N/M.fps, v=+t.value;
      if(t.dataset.kf==='t'){ K.t=clamp(Math.round(v*M.fps)/N,0,(N-1)/N); K.d=Math.min(+K.d||0,Math.max(0,1-K.t-1/N)); T.t=Math.min(M.TL-1,Math.floor(T.t/N)*N+Math.round(K.t*N)); play(false); }
      else { K.d=clamp(Math.round(v*M.fps)/N,0,1-K.t); if(K.ease==='cut'&&K.d>0) K.ease='io'; }
      const sp=t.parentElement.querySelector('.rvv'); if(sp) sp.textContent=fmtT((t.dataset.kf==='t'?K.t:K.d)*sec); changed(); return; }
    if(t.dataset.swc){ const c=ctxOf(t); if(c) setVal(c.o,t.dataset.swc,String(t.value).toUpperCase()); return; }
    if(!t.dataset.p) return; const c=ctxOf(t); if(!c) return; const p=t.dataset.p, f=c.F[p];
    if(f&&f.type==='range'){ setVal(c.o,p,typed(f,t.value,cur(c.o,p))); const ti=t.parentElement.querySelector('.rvt'); if(ti) ti.value=fmtN(cur(c.o,p)); } });
  side.addEventListener('change',e=>{ const t=e.target; if(!t.dataset) return;
    if(t.dataset.kf||t.dataset.kback!=null){ const c=ctxOf(t), L=c&&c.o; if(!L||!c.card) return; const K=keyOf(L);
      if(t.dataset.kback!=null) L.kback=t.checked; else if(t.dataset.kf==='fresh'&&K) K.fresh=t.checked;
      changed({hist:'now'}); if(t.type==='range'){ t.blur(); syncSide(); } return; }
    if(t.dataset.sc||t.dataset.rv){ const c=ctxOf(t); if(!c) return; const p=t.dataset.sc||t.dataset.rv, f=c.F[p]; if(!f) return; const n=parseFloat(String(t.value).replace(',','.'));
      if(!isFinite(n)){ syncSide(); return; }
      if(t.dataset.sc) setVal(c.o,p,typed(f,n,cur(c.o,p)));
      else { let v=clamp(n,f.min,f.tmax!=null?f.tmax:f.max); if(f.step) v=+(Math.round(v/f.step)*f.step).toFixed(4); setVal(c.o,p,v); }
      return; }
    if(!t.dataset.p) return; const c=ctxOf(t); if(!c) return; const p=t.dataset.p, f=c.F[p]; if(!f||f.type==='range') return;
    setVal(c.o,p,f.type==='check'?t.checked:typed(f,t.value,cur(c.o,p))); if(f.type==='num'||f.type==='pair') t.value=cur(c.o,p); });
  side.addEventListener('keydown',e=>{ const t=e.target; if(!t.matches||!t.matches('.segc,.rvt')) return;
    if(e.key==='Enter'){ e.preventDefault(); t.blur(); } else if(e.key==='Escape'){ e.preventDefault(); t.value=''; t.blur(); syncSide(); }
    else if(e.key==='ArrowUp'||e.key==='ArrowDown'){ const c=ctxOf(t); if(!c) return; const p=t.dataset.sc||t.dataset.rv, f=c.F[p]; if(!f) return; e.preventDefault();
      const st=(f.custom&&f.custom.step)||f.step||1, n=(parseFloat(t.value)||+cur(c.o,p)||0)+(e.key==='ArrowUp'?1:-1)*st*(e.shiftKey?10:1); t.value=fmtN(n); } });
  side.addEventListener('focusin',e=>{ const t=e.target; if(t.matches&&t.matches('.segc,.rvt')) setTimeout(()=>{ try{ t.select(); }catch(x){} },0); });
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
const XP=Object.assign({fmt:'mov',size:'1',loops:'1',split:'all'},store.get('gb.studio.exp',{}));
/* the files an export makes: one, or one per visible layer (bottom first), with Blocks layers' HUD text apart if asked */
function xJobs(){ if(XP.split!=='each'&&XP.split!=='hud') return [{only:null,label:''}]; const out=[];
  ST.layers.filter(L=>L.on).forEach(L=>{ if(XP.split==='hud'&&L.type==='blocks'&&L.hud&&L.hud.on){ out.push({only:{id:L.id,part:'fill'},label:L.name+' blocks'}); out.push({only:{id:L.id,part:'hud'},label:L.name+' HUD'}); }
    else out.push({only:{id:L.id,part:null},label:L.name}); });
  return out.length?out:[{only:null,label:''}]; }
const fileBit=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'layer';
function xSeg(id,v){ let hit=false; $$('#'+id+' [data-v]').forEach(b=>{ const on=b.dataset.v===String(v); if(on) hit=true; b.classList.toggle('on',on); });
  const ci=$('#'+id+' .segc'); if(ci){ ci.classList.toggle('on',!hit); if(document.activeElement!==ci) ci.value=hit?'':fmtN(v); } }
/* the typed box at the end of a fixed option row outside the side panel (Plays, Loops in the file) */
function segBox(id,min,max,set){ const el=$('#'+id+' .segc'); if(!el) return;
  el.addEventListener('change',()=>{ const n=Math.round(parseFloat(el.value)); if(isFinite(n)) set(clamp(n,min,max)); else changed({hist:false}); });
  el.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); el.blur(); } else if(e.key==='Escape'){ e.preventDefault(); el.value=''; el.blur(); }
    else if(e.key==='ArrowUp'||e.key==='ArrowDown'){ e.preventDefault(); el.value=clamp((parseFloat(el.value)||+model(ST).loops||1)+(e.key==='ArrowUp'?1:-1),min,max); } e.stopPropagation(); });
  el.addEventListener('focus',()=>setTimeout(()=>{ try{ el.select(); }catch(x){} },0)); }
function xInfo(){ const M=model(ST), k=+XP.size, mp4=XP.fmt==='mp4', W=mp4?Math.max(2,Math.round(M.G.W*k/2)*2):Math.round(M.G.W*k), H=mp4?Math.max(2,Math.round(M.G.H*k/2)*2):Math.round(M.G.H*k);
  $('#stxLoopsF').hidden=XP.fmt==='png';
  const fr=M.TL, clear=ST.canvas.bg==='none', sio=ST.io||{};
  let t=`<b>${W} × ${H}</b> px`+(XP.fmt==='png'?` · frame ${Math.floor(T.t)}`:` · ${fr} frames · ${(fr/M.fps).toFixed(1)}s at ${M.fps} fps`);
  if(XP.fmt==='mp4'&&clear) t+='<br>The background is clear — MP4 has no transparency, so it comes out black. Use MOV with alpha to overlay it.';
  if(XP.fmt==='mov'&&clear) t+='<br>Transparent background: drop it over footage in After Effects or Premiere.';
  if(ST.layers.some(L=>L.on&&L.type==='blocks'&&L.walk.cycle==='onlyon')&&XP.fmt!=='png') t+='<br><span style="color:#F5A524">“On, stay” walks on and holds — it isn’t a loop.</span>';
  if(XP.fmt!=='png'&&((sio.in&&sio.in.on)||(sio.out&&sio.out.on)||ST.layers.some(L=>L.on&&L.io&&(L.io.in.p!=='none'||L.io.out.p!=='none')))) t+='<br>It has an in / out, so it plays once as an intro or outro (not a seamless loop).';
  else if(XP.fmt!=='png'&&M.loops>1) t+=`<br>The loop plays ${M.loops} times.`;
  if(XP.fmt!=='png'&&depthOn(ST)&&CAM_ONCE[ST.depth.cam]) t+=`<br><span style="color:#F5A524">The camera’s ${nameOf(CAMS,ST.depth.cam).toLowerCase()} runs once over the timeline, so it isn’t a seamless loop.</span>`;
  const J=xJobs(); if(J.length>1){ t+=`<br><b>${J.length} files</b>, bottom first: ${J.map(j=>esc(j.label)).join(' · ')}. Same size and length — stack them in that order.`+(ST.canvas.bg!=='none'||(sio.in&&sio.in.on)||(sio.out&&sio.out.on)?' The background and the scene’s solid-colour in / out stay out of them.':'')+(XP.fmt==='mp4'?' MP4 has no transparency, so each one is on black — MOV with alpha stacks cleanly.':''); }
  if(XP.fmt==='mp4'&&typeof VideoEncoder==='undefined') t+='<br><span style="color:#F5A524">This browser / After Effects version can’t encode MP4 — use MOV with alpha, or the web app in Chrome.</span>';
  $('#stxInfo').innerHTML=t; $('#stxGo').disabled=XP.fmt==='mp4'&&typeof VideoEncoder==='undefined'; }
function xOpen(){ play(false); xSeg('stxFmt',XP.fmt); xSeg('stxSize',XP.size); xSeg('stxSplit',XP.split); xSeg('stxLoops',model(ST).loops); $('#stxBar').hidden=true; $('#stxGo').hidden=false; $('#stxCancel').textContent='Cancel'; xInfo(); $('#stExpModal').hidden=false; }
const XS={busy:false,cancel:false};
const xBytes=d=>d instanceof ArrayBuffer?new Uint8Array(d.slice(0)):new Uint8Array(d.buffer,d.byteOffset||0,d.byteLength).slice();
async function xRun(){
  const M=model(ST), G=M.G, fps=M.fps, k=+XP.size||1, fmt=XP.fmt, mp4=fmt==='mp4';
  const W=mp4?Math.max(2,Math.round(G.W*k/2)*2):Math.max(1,Math.round(G.W*k)), H=mp4?Math.max(2,Math.round(G.H*k/2)*2):Math.max(1,Math.round(G.H*k));
  const vis=ST.layers.filter(L=>L.on), fb=vis.find(L=>L.type==='blocks'), slug='studio-'+(fb?fb.walk.pattern:vis.some(L=>L.type==='cubes')?'cubes':vis.some(L=>L.type==='trans')?'transition':'grid')+'-s'+ST.seed+'-'+W+'x'+H;
  const J=xJobs(), many=J.length>1, nameOf_=(j,i)=>API.projFile(many?slug+'_'+String(i+1).padStart(2,'0')+'-'+fileBit(j.label):slug,fmt);
  const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
  let only=null; const frame=f=>{ g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,W,H); g.setTransform(W/G.W,0,0,H/G.H,0,0); paint(g,M,f%M.TL,only);
    if(mp4&&(ST.canvas.bg==='none'||only)){ g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='destination-over'; g.fillStyle='#000'; g.fillRect(0,0,W,H); g.globalCompositeOperation='source-over'; } };
  /* the first file asks where to save (in After Effects); the others go next to it */
  let dir=null; const sinkFor=async(name,i)=>{ if(i===0||!API.expSinkAt||!dir){ const sk=await API.expSink(name); if(sk&&sk.path&&API.expSinkAt) dir=String(sk.path).replace(/[\\/][^\\/]*$/,''); return sk; } return API.expSinkAt(dir+'/'+name); };
  if(fmt==='png'){ const saved=[];
    for(let i=0;i<J.length;i++){ only=J[i].only; frame(Math.floor(T.t)); const bytes=new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer()), name=nameOf_(J[i],i);
      const sink=await sinkFor(name,i); if(!sink) return; sink.write(bytes); await sink.close(); saved.push(name); }
    $('#stExpModal').hidden=true; API.toast(`${API.inAE?'Saved':'Exported'} ${many?saved.length+' files':saved[0]}`,'ok'); return; }
  const N=M.TL, bar=$('#stxBar'), info=$('#stxInfo');
  let jl='', prog=(i,txt)=>{ bar.firstElementChild.style.width=Math.round(100*i/N)+'%'; info.textContent=txt||`${jl}Frame ${i} of ${N}`; };
  XS.busy=true; XS.cancel=false; bar.hidden=false; $('#stxGo').hidden=true; $('#stxCancel').textContent='Stop';
  let enc=null, err=null, sink=null, done=[];
  try{ for(let ji=0;ji<J.length;ji++){ only=J[ji].only; jl=many?`File ${ji+1} of ${J.length} (${J[ji].label}) · `:''; enc=null; err=null;
    const name=nameOf_(J[ji],ji); sink=await sinkFor(name,ji); if(!sink){ if(ji===0){ XS.busy=false; bar.hidden=true; $('#stxGo').hidden=false; $('#stxCancel').textContent='Cancel'; return; } throw new Error('could not save '+name); }
    let mux;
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
    prog(N,jl+'Finishing…'); mux.finish(); await sink.close(); done.push(API.inAE?sink.path:name); sink=null; try{ enc&&enc.state!=='closed'&&enc.close(); }catch(x){} }
    API.toast(many?`${API.inAE?'Saved':'Exported'} ${done.length} files, one per layer`:API.inAE?`Saved ${done[0]}`:`Exported ${done[0]}`,'ok'); $('#stExpModal').hidden=true;
  }catch(e){ if(String(e&&e.message)==='stopped') API.toast('Export stopped'); else API.toast('Export failed: '+(e&&e.message||e),'err'); try{ if(API.inAE&&sink&&sink.close) await sink.close(); }catch(x){} }
  finally{ try{ enc&&enc.state!=='closed'&&enc.close(); }catch(x){} XS.busy=false; $('#stxBar').hidden=true; $('#stxGo').hidden=false; $('#stxCancel').textContent='Cancel'; }
}
$('#stExpModal').addEventListener('click',e=>{ const M=$('#stExpModal'), sb=e.target.closest('.seg [data-v]');
  if(sb&&!XS.busy){ const id=sb.parentElement.id;
    if(id==='stxLoops'){ setVal(ST,'canvas.loops',+sb.dataset.v); xSeg(id,sb.dataset.v); xInfo(); return; }
    const key={stxFmt:'fmt',stxSize:'size',stxSplit:'split'}[id]; if(key){ XP[key]=sb.dataset.v; store.set('gb.studio.exp',XP); xSeg(id,sb.dataset.v); xInfo(); } return; }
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
  ls.forEach(x=>{ const K=keyOf(x); if(K) editKey(x,K,y=>y.hud.seed=((+y.hud.seed||0)+1)%9973); else x.hud.seed=((+x.hud.seed||0)+1)%9973; }); changed({hist:'now'}); }
$('#stRand').onclick=doRand; $('#stMix').onclick=doMix; $('#stShuffle').onclick=doShuffle; $('#stBack').onclick=()=>goHist(-1); $('#stFwd').onclick=()=>goHist(1);
$('#stExport').onclick=xOpen; $('#stPlay').onclick=()=>play();
$('#stChecker').onchange=()=>draw();
$('#stLoops').addEventListener('click',e=>{ const b=e.target.closest('[data-v]'); if(b) setVal(ST,'canvas.loops',+b.dataset.v); });
segBox('stLoops',1,12,n=>setVal(ST,'canvas.loops',n));
segBox('stxLoops',1,12,n=>{ setVal(ST,'canvas.loops',n); xSeg('stxLoops',n); xInfo(); });
$('#stAddKey').onclick=()=>addKey(keyTarget());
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
  else if(kl==='e') xOpen(); else if(kl==='v') makeVars(); else if(kl==='k') addKey(keyTarget());
  else if((k==='Delete'||k==='Backspace')&&SEL.kid){ e.preventDefault(); const L=layerById(SEL.lid), K=keyOf(L); if(K) delKey(L,K); }
  else if(k==='Escape'&&SEL.kid){ e.preventDefault(); deselKey(); }
  else if(k==='ArrowLeft'||k==='ArrowRight'){ e.preventDefault(); play(false); const M=model(ST); T.t=mod2(Math.floor(T.t)+(k==='ArrowLeft'?-1:1)*(e.shiftKey?10:1),M.TL); draw(); }
  else if(k==='Home'){ play(false); T.t=0; draw(); } });
const mod2=(v,m)=>((v%m)+m)%m;

/* ------------------------------------------------------------------ start */
buildSide(); sideEvents(); tlEvents(); renderChips(); updRecipe(); pushHist();
if(window.ResizeObserver) new ResizeObserver(()=>{ if(isOn()) fit(); }).observe(stage); else window.addEventListener('resize',()=>{ if(isOn()) fit(); });
const fontsIn=()=>{ API.hudReset(); MCACHE.clear(); if(isOn()){ draw(); VARS.forEach(v=>drawThumb(v)); } };   /* text is measured with the real font once it arrives */
try{ if(document.fonts){ if(document.fonts.ready) document.fonts.ready.then(fontsIn); if(document.fonts.addEventListener) document.fonts.addEventListener('loadingdone',fontsIn); } }catch(e){}
if(store.get('gb.mode','builder')==='studio') setMode('studio');
window.__gbStudioT={API,model,paint,geo,randomize,get S(){ return ST; },setLook,RL,PRESETS,recipe,norm,mkLayer,act,layerS,applyPreset,newText,layerAct,addLayer,addKey,selKey,deselKey,keyStates,kState,tauAt,layerIO,sceneIO,T,get SEL(){ return SEL; },setVal,tlDraw,TLV,activity};   /* for tests */
};
