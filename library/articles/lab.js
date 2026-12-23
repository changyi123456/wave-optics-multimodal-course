/* Eight small experiments for the wave and optics readings.
   All times are in seconds, path lengths in m for sound and nm for light. */
(() => {
'use strict';
const $=s=>document.querySelector(s), fig=$('figure[data-lab]'), id=fig.dataset.lab;
const model=$('#model'), picture=$('#picture'), tools=$('.lab-tools'), modal=$('.wide-lab');
const canvas=model.querySelector('canvas'), g=canvas.getContext('2d'), controls=$('.lab-controls');
const W=480,H=252,T=2*Math.PI, rad=T/360, {cos,sin,sqrt,abs,round,hypot}=Math;
const mint='#74ebc3', gold='#ffd17c', sky='#7fcfff', paper='#f8f6e9', faint='#b9d3d3', grid='#426063', axis='#68888a';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const state={},sliders={},defaults={};
let paint, calculate, draw, gesture, action, ticker=0, run=null, ac, generation=0;
const num=(v,d=0)=>Number(v).toFixed(d).replace(/^-/,'−');
const nm=v=>num(v)+' nm', hz=v=>v+' Hz', deg=v=>num(v)+'°';
const env=(f,t)=>abs(cos(Math.PI*(f-440)*t));
const pressure=(f,t)=>.5*(sin(T*f*t)+sin(T*440*t));
const sumAmp=(gain,phase)=>hypot(1+gain*cos(phase),gain*sin(phase));
const reflectance=(t,w)=>{
  // Lossless single layer, including repeated internal reflections.
  const n=1.375, a=(1-n)/(1+n), b=(n-1.52)/(n+1.52), cross=2*a*b*cos(T*2*n*t/w);
  return (a*a+b*b+cross)/(1+(a*b)**2+cross);
};
const spectrum=w=>{
  // Illustrative hue, not a calibrated colorimetric prediction.
  if(w<400||w>700)return '#8da8a6';
  const stops=[[400,272],[440,245],[465,217],[490,184],[510,151],[535,110],[565,67],[585,43],[610,20],[650,3],[700,0]];
  const i=stops.findIndex(([nm])=>nm>=w);
  const [l,h]=stops[i], [a,b]=stops[Math.max(0,i-1)];
  return 'hsl('+(i?b+(h-b)*(w-a)/(l-a):h)+',94%,62%)';
};
function line(x,y,u,v,c=grid,width=1,dash=[]){
 g.beginPath();g.setLineDash(dash);g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=width;g.stroke();g.setLineDash([]);
}
function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,T);g.fill()}
function rect(x,y,w,h,c,r=0){
 g.fillStyle=c;g.beginPath();if(r&&g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fill();
}
function path(points,c,width=0){
 g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
 if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke()}else{g.closePath();g.fillStyle=c;g.fill()}
}
function arrow(x,y,u,v,c,width=2){
 const a=Math.atan2(v-y,u-x);line(x,y,u,v,c,width);
 path([[u,v],[u-9*cos(a-.44),v-9*sin(a-.44)],[u-9*cos(a+.44),v-9*sin(a+.44)]],c);
}
function text(s,x,y,c=paper,size=15,align='left',weight=600){
 g.fillStyle=c;g.textAlign=align;g.textBaseline='middle';g.font=weight+' '+size+'px "PingFang TC","Noto Sans TC",system-ui,sans-serif';g.fillText(s,x,y);
}
function center(s,x,y,c,size,weight){text(s,x,y,c,size,'center',weight)}
function curve(x,y,w,amp,fn,c,width=2,dash=[]){
 g.beginPath();g.setLineDash(dash);
 for(let i=0;i<=w;i++)g.lineTo(x+i,y-amp*fn(i/w));
 g.strokeStyle=c;g.lineWidth=width;g.stroke();g.setLineDash([]);
}
function spectrumBar(x,y,w,h,mark){
 for(let i=0;i<w;i++)rect(x+i,y,1.1,h,spectrum(400+300*i/w));
 text('400',x,y+h+15,faint,14);center('550',x+w/2,y+h+15,faint,14);text('700 nm',x+w,y+h+15,faint,14,'right');
 if(mark>=400&&mark<=700){
  const m=x+w*(mark-400)/300;
  path([[m-6,y-9],[m+6,y-9],[m,y-1]],paper);
  line(m,y-1,m,y+h+2,'#152e31',2);
 }
}
function eye(x,y,c){
 path([[x-16,y],[x-7,y-8],[x+6,y-8],[x+16,y],[x+6,y+8],[x-7,y+8]],paper);
 dot(x,y,7,'#0b3339');dot(x,y,4.6,c);dot(x-1.5,y-2,1.6,'white');
}
function guide(question,limit,desc){
 $('.experiment').textContent=question;$('.assume').textContent=limit;
 canvas.setAttribute('aria-label',desc);
}
function range(key,label,lo,hi,step,value,fmt){
 const wrap=document.createElement('label');wrap.className='adjust';wrap.htmlFor=key;
 const span=document.createElement('span');span.textContent=label;
 const field=document.createElement('input');Object.assign(field,{type:'range',id:key,min:lo,max:hi,step,value});
 const number=document.createElement('output');number.htmlFor.add(key);
 wrap.append(span,field,number);controls.append(wrap);
 state[key]=defaults[key]=value;sliders[key]={field,number,fmt};
 field.oninput=()=>change(key,+field.value);
}
function row(){const node=document.createElement('div');node.className='lab-buttons';controls.append(node);return node}
function button(group,label,fn,primary=false){
 const el=document.createElement('button');el.type='button';el.textContent=label;
 el.className=primary?'lab-action':'lab-aux';el.onclick=fn;group.append(el);return el;
}
function change(key,v){
 const {field}=sliders[key];field.value=v;state[key]=+field.value;
 const restart=run?.type==='sound'&&key==='tone';
 if(run && (restart||run.key===key))stop();
 if(key==='tone')state.time=0;
 refresh();
 if(restart)playSound();
}
function stats(a,b,c,d){
 const root=$('.readouts');root.replaceChildren();
 for(const [k,v] of [[a,b],[c,d]]){
  const cell=document.createElement('div'),value=document.createElement('b');
  value.textContent=v;cell.append(k,value);root.append(cell);
 }
}
function sync(key){
 const {field,number,fmt}=sliders[key];field.value=state[key];
 number.value=fmt(state[key]);field.setAttribute('aria-valuetext',number.value);
}
function refresh(){
 for(const k in sliders)sync(k);
 paint=calculate();render();
}
function render(){
 if(model.hidden)return;
 const scale=canvas.width/W;g.setTransform(scale,0,0,scale,0,0);
 g.lineCap='round';g.lineJoin='round';
 const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#143b40');bg.addColorStop(1,'#0c232d');
 rect(0,0,W,H,bg);draw(paint);
}
function stop(){
 generation++;cancelAnimationFrame(ticker);
 if(run?.type==='sound'){
  const t=ac.currentTime;
  run.gain.gain.cancelScheduledValues(t);run.gain.gain.setTargetAtTime(0,t,.005);
  for(const osc of run.tones)osc.stop(t+.04);
 }
 run=null;if(action)action.textContent=action.dataset.start;
}
function playButton(node,label,play){
 action=button(node,label,()=>run?stop():play(),true);action.dataset.start=label;
}
async function playSound(){
 stop();const token=generation;
 try{
  ac??=new AudioContext();await ac.resume();
  if(token!==generation||document.hidden||model.hidden)return;
  const start=ac.currentTime+.05,gain=ac.createGain();gain.connect(ac.destination);
  gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.035,start+.025);
  gain.gain.setValueAtTime(.035,start+7.97);gain.gain.linearRampToValueAtTime(0,start+8);
  const tones=[440,state.tone].map(f=>{
   const o=ac.createOscillator();o.frequency.value=f;o.connect(gain);o.start(start);o.stop(start+8);return o;
  });
  run={type:'sound',key:'time',tones,gain};action.textContent='停止試聽';
  function step(){
   const t=Math.max(0,ac.currentTime-start);
   if(t>=8){stop();state.time=0;refresh();return}
   state.time=t%1;sync('time');render();ticker=requestAnimationFrame(step);
  }
  step();
 }catch(e){stop();$('.experiment').textContent='此瀏覽器無法播放聲音。拖動時間標記，仍可觀察聲壓怎麼變化。'}
}
function scan(key,from,to,seconds){
 stop();run={type:'scan',key};action.textContent='暫停';
 const t0=performance.now();
 function step(t){
  const s=clamp((t-t0)/(seconds*1000),0,1),field=sliders[key].field;
  field.value=from+(to-from)*s;
  if(state[key]!==+field.value){state[key]=+field.value;refresh()}
  if(s<1)ticker=requestAnimationFrame(step);else stop();
 }
 step(t0);
}

function room(){
 guide('把座位留在 3 公尺處，將 85 Hz 改成 170 Hz。反射聲多走的路，相當於幾個波長？','俯視圖。聲速每秒 340 公尺，喇叭和座位都離牆 2 公尺。只考慮一次硬牆反射，振幅以直達聲為基準，反射聲振幅固定為 0.75 倍。','可沿水平線拖動座位。上方顯示兩條聲音路徑，下方比較耳邊的聲壓。');
 range('seat','距喇叭',1,6,.1,3,v=>num(v,1)+' m');range('pitch','頻率',50,250,5,85,hz);
 const presets=row();for(const f of [85,170])button(presets,hz(f),()=>change('pitch',f));
 gesture=(x,y)=>{if(y<145)change('seat',(x-47)/48.5)};
 calculate=()=>{
  const {seat:d,pitch:f}=state,extra=hypot(d,4)-d,cycles=extra*f/340,phase=cycles*T;
  stats('多走的距離',num(extra,2)+' m','合成振幅',num(sumAmp(.75,phase),2)+' 倍');
  return {x:47+48.5*d,phase,cycles};
 };
 draw=({x,phase,cycles})=>{
  const b=(x+47)/2;
  line(20,20,460,20,axis,6);text('牆',454,39,faint,14,'right');
  line(47,117,338,117,axis,1,[2,4]);
  for(let i=1;i<=6;i++)line(47+i*48.5,112,47+i*48.5,122,axis);
  line(47,117,b,20,gold,2.5,[7,4]);line(b,20,x,117,gold,2.5,[7,4]);dot(b,20,4,gold);
  line(47,117,x,117,sky,3);
  rect(21,104,12,26,sky,3);path([[31,108],[46,97],[46,137],[31,126]],sky);
  dot(x,117,14,'#317269');dot(x,117,9,mint);dot(x,117,4,'#12342f');center('座位',x,141,mint);
  center('反射聲多走',404,62,faint,14);center(num(cycles,2)+' 個波長',404,86,gold,16);
  line(20,154,460,154,grid);text('直達聲',18,172,sky,14);text('反射聲',18,199,gold,14);text('合成聲壓',18,226,mint,14);
  line(101,201,460,201,axis);
  const wave=z=>sin(.02*state.pitch*T*z),echo=z=>.75*sin(.02*state.pitch*T*z-phase);
  curve(101,201,359,21,wave,sky,1.8);curve(101,201,359,21,echo,gold,2,[6,4]);
  curve(101,201,359,21,z=>wave(z)+echo(z),mint,3);
  text('0',99,240,faint,13,'right');text('20 ms',473,240,faint,13,'right');
 };
}
function noise(){
 guide('先把延遲調至 2.50 毫秒，再改變控制聲波的振幅。什麼時候下方的合成聲壓會一直是零？','比較耳邊同一位置的兩個 200 Hz 純音。振幅都以原噪音的聲壓振幅為基準，百分比不代表主觀音量。','上方兩條曲線分別為噪音與控制聲波，下方曲線顯示同時刻的合成聲壓。');
 range('delay','控制聲波延遲',0,5,.05,2.5,v=>num(v,2)+' ms');
 range('gain','控制聲波振幅',0,120,5,50,v=>v+'%');
 const buttons=row();button(buttons,'關閉控制聲波',()=>change('gain',0));
 button(buttons,'理想相消',()=>{state.gain=100;change('delay',2.5)});
 calculate=()=>{
  const phase=T*state.delay/5,amp=state.gain/100;
  stats('相位差',deg(phase/rad),'合成振幅',num(100*sumAmp(amp,phase),1)+'%');
  return {phase,amp};
 };
 draw=({phase,amp})=>{
  for(let i=0;i<5;i++){
   const x=105+i*86;line(x,18,x,220,grid,1,[2,4]);center(i===4?'10 ms':String(i*2.5),x,236,faint,14);
  }
  const a=t=>sin(T*2*t),b=t=>amp*sin(T*2*t-phase);
  for(const [y,label,c,f] of [[42,'外來噪音',sky,a],[103,'控制聲波',gold,b],[177,'合成聲壓',mint,t=>a(t)+b(t)]]){
   text(label,19,y,c,16);line(105,y,449,y,axis);curve(105,y,344,19,f,c,2.8);
  }
 };
}
function beats(){
 guide('先聽 442 Hz，再換成 438 Hz。兩次聲音的強弱變化有多快？停止試聽後，可拖動橙線上的標記，放大觀察波形。','參考音固定為 440 Hz，兩個純音的振幅相等。按下試聽才會發聲，每次播放 8 秒。','上圖為一秒內的振幅包絡線，下圖顯示選定時刻起算 10 毫秒內的合成聲壓。');
 range('tone','第二個音',438,442,1,442,hz);range('time','起始時刻',0,1,.001,0,v=>num(v,3)+' s');
 const buttons=row();playButton(buttons,'試聽 8 秒',playSound);
 for(let f of [438,440,442])button(buttons,hz(f),()=>change('tone',f));
 gesture=(x,y)=>{if(y<148)change('time',(x-28)/424)};
 calculate=()=>{
  const n=abs(state.tone-440);stats('拍頻',hz(n),'相鄰兩拍間隔',n?num(1/n,2)+' s':'沒有拍音');
  return state.tone;
 };
 draw=f=>{
  text('振幅包絡線',24,21,gold,16);text('1 秒',455,21,faint,14,'right');
  for(let i=0;i<=4;i++){line(28+i*106,37,28+i*106,114,grid);center(String(i/4),28+i*106,128,faint,14)}
  const points=[];for(const s of [1,-1])for(let i=0;i<=424;i++){const x=s===1?i:424-i;points.push([28+x,75+s*36*env(f,x/424)])}
  path(points,'#27596c');line(28,75,452,75,axis);
  for(let s of [-1,1])curve(28,75,424,s*36,t=>env(f,t),gold,2.5);
  const x=28+state.time*424;line(x,32,x,115,paper,1.8);dot(x,75-36*env(f,state.time),5,paper);
  text('合成聲壓',24,155,mint,16);text('放大觀察 10 ms',455,155,faint,14,'right');
  line(28,205,452,205,axis);
  curve(28,205,424,34,t=>pressure(f,state.time+.01*t),mint,2.7);
 };
}

function coating(){
 guide('先選 550 nm 的綠光，在 100 nm 附近來回調整膜厚。保持膜厚不變，對紅光也有同樣的效果嗎？','光垂直入射，光線錯開繪製。空氣、薄膜、玻璃的折射率依序為 1、1.375、1.52。曲線計入膜內多次反射。色塊以三種波長的反射率示意白光反射色。','左側為薄膜上下表面反射的兩條光路。右側顯示不同波長的反射率和白光反射色。');
 range('film','膜厚',0,240,1,100,nm);range('light','真空波長',400,700,5,550,nm);
 const group=row();button(group,'無鍍膜',()=>change('film',0));button(group,'鍍膜 100 nm',()=>change('film',100));
 calculate=()=>{
  const {film:t,light:w}=state,r=reflectance(t,w),extra=2*1.375*t;
  stats('往返光程',num(extra,2).replace(/\.00$/,'')+' nm','反射率',num(100*r,2)+'%');
  const rgb=[650,550,450].map(k=>round(255*sqrt(reflectance(t,k)/.043)));
  return {t,w,r,color:'rgb('+rgb.join(',')+')'};
 };
 draw=({t,w,r,color})=>{
  const y=91+t*.43,c=spectrum(w);
  rect(18,91,188,y-91,'#38796e');rect(18,y,188,231-y,'#235270');
  if(t)line(18,91,206,91,mint,2);line(18,y,206,y,sky,2);
  text('空氣',25,68,faint,15);text('玻璃',25,215,paper,15);
  if(t>52)text('薄膜',25,(91+y)/2,paper,15);
  text('入射',67,24,faint,14);center('反射光',155,23,paper,15);
  arrow(93,39,93,91,c,3);line(93,91,129,91,c,2);
  arrow(129,91,129,38,c,3);
  if(t){
   line(93,91,93,y,c,3);line(93,y,174,y,c,3);
   if(t>46)arrow(93,91,93,y,c,2);
   arrow(174,y,174,38,c,3);
   if(t>46)arrow(174,y,174,95,c,2);
   dot(93,91,4,paper);dot(93,y,4,paper);
  }
  line(220,18,220,233,grid);text('反射率',242,24,paper,16);
  for(const v of [0,2,4]){
   const y=146-24*v;line(274,y,459,y,grid);text(v+'%',265,y,faint,14,'right');
  }
  curve(274,146,185,2400,p=>reflectance(t,400+300*p),paper);
  const x=274+(w-400)/300*185;line(x,38,x,151,axis,1.3,[4,4]);dot(x,146-2400*r,6,paper);dot(x,146-2400*r,4,c);
  spectrumBar(274,158,185,9,w);
  text('白光反射色',241,221,faint,15);rect(339,206,120,30,color,6);
 };
}
function structure(){
 guide('先固定平均折射率，將螺距從 300 nm 拉到 420 nm。反射的光會往光譜的哪一端移動？','這裡模擬膽固醇型液晶。短棒代表不同深度的分子平均朝向，亮點追蹤同一端。沿螺旋軸入射，顏色為示意，溫度和螺距的關係依材料而異。','液晶的平均朝向沿垂直軸扭轉。左邊標出一圈的螺距，右邊顯示反射顏色和中心波長。');
 range('spacing','螺距',280,440,5,300,nm);range('index','平均折射率',1.45,1.55,.01,1.5,v=>num(v,2));
 const buttons=row();playButton(buttons,'逐漸拉長螺距',()=>scan('spacing',state.spacing>=440?280:state.spacing,440,5));
 button(buttons,'藍光示例',()=>{state.index=1.5;change('spacing',300)});
 button(buttons,'紅光示例',()=>{state.index=1.5;change('spacing',420)});
 calculate=()=>{
  const w=state.index*state.spacing;
  stats('一圈的距離',nm(state.spacing),'中心波長',nm(w));
  return {w,p:state.spacing*.35,c:spectrum(w)};
 };
 draw=({w,p,c})=>{
  text('液晶排列',21,21,faint,15);line(108,37,108,233,axis,1,[3,5]);
  const coord=z=>[108+56*cos(z*T/p),48+z+11*sin(z*T/p)];
  for(let z=0;z<=176;z+=8){
   const [x,y]=coord(z),start=216-x,end=96+2*z-y;
   line(start,end,x,y,'#244047',8);
   line(start,end,x,y,sin(z*T/p)>0?'#81beb8':'#47888f',5);
   dot(x,y,3.8,c);
  }
  path(Array.from({length:177},(_,i)=>coord(i)),c,1.6);
  for(let y of [48,48+p]){line(164,y,191,y,gold);dot(164,y,4.3,gold)}
  line(188,48,188,48+p,gold,1.6);text('螺距',194,48+p/2,gold,14);
  line(239,18,239,232,grid);
  center('反射色',352,23,faint,15);
  const tile=[[266,91],[311,51],[443,51],[399,91]];
  path([[266,91],[399,91],[443,51],[443,68],[399,108],[266,108]],'#99b7bf');
  path([[399,91],[443,51],[443,68],[399,108]],'#4f7781');path(tile,c);
  path([[287,88],[329,54],[360,54],[319,88]],'#ffffff40');
  center(nm(w),355,143,paper,24);
  spectrumBar(261,182,195,14,w);
 };
}
function grating(){
 guide('把細紋間距設為 1000 nm，將視線從 30° 移到 40°。接著縮小間距，要往哪裡移動才找得回原來的紅光？','白光垂直入射，只畫右側第一級、波長 400 至 700 nm 的色光。角度從法線量起。巧克力的紋路已放大，亮度和色彩為示意。','垂直入射的白光照在巧克力上，第一級光譜向右展開。沿著圓弧拖曳眼睛，查看該方向的波長。');
 range('angle','觀察角度',12,62,1,30,deg);range('groove','細紋間距',800,1600,25,1000,nm);
 const buttons=row();playButton(buttons,'掃過光譜',()=>scan('angle',12,62,6));
 button(buttons,'看 30°',()=>change('angle',30));button(buttons,'看 40°',()=>change('angle',40));
 const ox=191,oy=188,R=163;
 const at=(a,r)=>[ox+r*sin(a),oy-r*cos(a)];
 gesture=(x,y)=>{if(x>=ox&&y<oy)change('angle',Math.atan2(x-ox,oy-y)/rad)};
 calculate=()=>{
  const {angle,groove:d}=state,a=angle*rad,w=d*sin(a),ok=w>=400&&w<=700;
  const hue=w<445?'紫':w<485?'藍':w<510?'藍綠':w<560?'綠':w<585?'黃':w<620?'橙':'紅';
  stats('波程差',nm(w),'第一級色光',ok?hue+'光 '+nm(w):'超出圖示範圍');
  return {a,d,w,ok};
 };
 draw=({a,d,w,ok})=>{
  const c=spectrum(w),[ex,ey]=at(a,R);
  text('白光',137,27,paper,15);text('法線',181,83,faint,14,'right');
  line(ox,14,ox,oy,axis,1.4,[3,4]);arrow(ox,28,ox,oy,paper,3.5);
  const stripe=(r1,r2)=>{
   for(let k=400;k<700;k+=2){
    const t=Math.asin(k/d),u=Math.asin((k+2.6)/d);
    path([at(t,r1),at(t,r2),at(u,r2),at(u,r1)],spectrum(k));
   }
  };
  g.globalAlpha=.36;stripe(0,R-20);g.globalAlpha=1;stripe(R-29,R-18);
  g.beginPath();g.arc(ox,oy,R,-Math.PI/2+12*rad,-Math.PI/2+62*rad);g.lineWidth=1.5;g.strokeStyle=axis;g.stroke();
  line(ox,oy,ex,ey,ok?c:faint,2.6,ok?[]:[5,4]);
  g.beginPath();g.arc(ox,oy,55,-Math.PI/2,a-Math.PI/2);g.strokeStyle=paper;g.lineWidth=1.5;g.stroke();
  eye(ex,ey,c);text(deg(state.angle),ex+22,ey,paper,16);
  const brown=g.createLinearGradient(0,173,0,236);brown.addColorStop(0,'#bc835b');brown.addColorStop(1,'#623221');
  path([[30,208],[343,208],[377,174],[377,200],[343,235],[30,235]],'#50251e');
  path([[30,208],[343,208],[377,174],[66,174]],brown);
  for(let x=35;x<343;x+=d/115){
   line(x,207,x+34,175,'#60311c',2);line(x+2,206,x+36,175,'#d29d77',1.2);
  }
  if(ok){
   const glow=g.createRadialGradient(ox,oy,3,ox,oy,92);glow.addColorStop(0,c);glow.addColorStop(1,'#ffffff00');
   path([[54,206],[341,206],[375,175],[68,175]],glow);
  }
  dot(ox,oy,4,'#fff');
  center('巧克力表面',180,222,'#ffe1c0',14);
  rect(19,24,93,49,ok?c:'#3a5053',6);center(ok?'觀察色':'範圍外',65,89,faint,14);
 };
}

function holography(){
 guide('先比較兩組雷射光的夾角和條紋疏密，再切到觀看。從 15° 移到 35°，哪些小區域會把光送進眼睛？','用 532 nm 雷射對稱曝光，觀看時以同波長的光垂直照射。示意兩組小光柵的第一級繞射，圖案亮度與可見角度範圍為示意。','記錄時兩組雷射分別形成疏密不同的條紋。觀看時移動視線，比較圓環和星形各自在什麼方向變亮。');
 const modes=row();
 const phaseButtons=['① 記錄條紋','② 觀看圖案'].map((label,i)=>button(modes,label,()=>{stop();state.stage=i;refresh()}));
 state.stage=defaults.stage=0;
 range('view','觀看角度',5,45,1,15,deg);
 sliders.view.field.oninput=()=>{state.stage=1;change('view',+sliders.view.field.value)};
 let elapsed=0;
 playButton(modes,'播放過程',()=>{
  stop();run={type:'holo',key:'view'};action.textContent='暫停';
  const start=performance.now()-elapsed*1000;let last=-1;
  function step(t){
   const sec=(t-start)/1000;elapsed=sec;
   if(sec<3){state.stage=0;state.view=15;exposure=Math.max(.02,sec/3);refresh()}
   else{
    exposure=1;state.stage=1;
    state.view=round(15+20*clamp((sec-4)/4,0,1));
    if(last!==state.view){last=state.view;refresh()}
   }
   if(sec<9)ticker=requestAnimationFrame(step);else {elapsed=0;stop()}
  }
  step(start);
 });
 let exposure=1;
 const channels=[15,35].map((angle,i)=>{
  const pitch=532/sin(angle*rad);
  return {angle,pitch,half:Math.asin(532/(2*pitch)),shape:i?'星形':'圓環'};
 });
 calculate=()=>{
  const {stage,view}=state;
  if(!run){exposure=1;elapsed=0}
  phaseButtons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===stage)));
  if(!stage)stats('圓環區間距',nm(channels[0].pitch),'星形區間距',nm(channels[1].pitch));
  else stats('觀看方向',deg(view),'較亮的圖案',view===25?'兩者同樣暗':view<25?'圓環':'星形');
  return {stage,view};
 };
 function recording(ch,x){
  const gap=Math.tan(ch.half)*103;
  center(ch.shape+'區',x,21,paper,16);
  for(const side of [-1,1]){
   const sx=x+side*gap;
   line(sx,46,x,149,'#7cff8e28',16);
   arrow(sx,46,x,149,mint,3);dot(sx,46,4,paper);
  }
  text(num(2*ch.half/rad,1)+'°',x+36,77,gold,15);
  rect(x-81,147,162,10,'#8caeb0',4);
  line(x-15,157,x-78,179,axis);line(x+15,157,x+78,179,axis);
  rect(x-81,177,162,43,'#1c4a44',3);
  for(let i=0;i<160;i++){
   const shade=(.5+.5*cos(T*i/(ch.pitch/77)))*exposure;
   rect(x-80+i,178,1.05,40,'rgba(112,255,170,'+shade+')');
  }
  center(ch.angle===15?'條紋較疏':'條紋較密',x,236,faint,14);
 }
 function badge(view){
  const grad=g.createLinearGradient(269,40,449,207);
  grad.addColorStop(0,'#7ca29b');grad.addColorStop(.45,'#254557');grad.addColorStop(1,'#506880');
  rect(261,38,192,177,grad,12);rect(265,42,184,169,'#0d2530aa',10);
  // Pixel masks are interleaved groups of microgratings.
  const star=new Path2D();
  for(let i=0;i<10;i++){const r=i%2?30:70,a=i*T/10-Math.PI/2;star.lineTo(357+r*cos(a),127+r*sin(a))}star.closePath();
  for(let y=52;y<=200;y+=4)for(let x=280;x<=434;x+=4){
   const ring=abs(hypot(x-357,y-126)-54)<6;
   const isStar=g.isPointInPath(star,x*canvas.width/W,y*canvas.width/W);
   const weight=(a)=>Math.exp(-.5*((view-a)/4.8)**2);
   const l=(ring?weight(15):0)+(isStar?weight(35):0);
   dot(x,y,1.6,'rgba(145,255,151,'+(.07+.93*l)+')');
  }
 }
 draw=({stage,view})=>{
  if(!stage){
   line(240,17,240,235,grid);recording(channels[0],120);recording(channels[1],360);
   center('放大',240,166,faint,13);return;
  }
  const x=73,y=201,point=(a,r)=>[x+r*sin(a*rad),y-r*cos(a*rad)];
  arrow(x,27,x,y,mint,3);text('入射光',x-9,26,faint,14,'right');
  for(const ch of channels){
   const [u,v]=point(ch.angle,143);
   line(x,y,u,v,'#7edca2',2,[6,4]);
   const [lx,ly]=point(ch.angle,176);
   text(ch.shape+' '+deg(ch.angle),lx+18,ly,faint,14);
  }
  const [ex,ey]=point(view,138);line(x,y,ex,ey,gold,2);eye(ex,ey,mint);
  rect(22,201,182,8,axis,3);for(let i=0;i<175;i+=5)line(26+i,201,26+i,207,paper,1);
  center('貼紙剖面',113,230,faint,14);
  badge(view);center('眼睛看見的圖案',357,232,faint,14);
 };
}
function inspection(){
 guide('先看沒有起伏時的直條紋，再讓中央凹下 150 nm。最後改成凸起 150 nm，沿著同一條亮紋看它往哪邊彎。','在空氣中近乎垂直反射。正值表示凹下，負值表示凸起。兩束光略有夾角，形成直條紋。左圖放大顯示表面起伏，右圖亮度為理想干涉結果。','左側顯示鏡面中央相對於設計曲面的高低差，右側顯示同一區域的反射干涉條紋。');
 range('depth','中央凹陷量',-300,300,5,150,nm);range('lambda','檢測光波長',450,650,10,600,nm);
 const buttons=row();for(const [l,h] of [['凸起 150',-150],['平整',0],['凹下 150',150]])button(buttons,l+(h?' nm':''),()=>change('depth',h));
 const size=320,temp=document.createElement('canvas');temp.width=temp.height=size;
 const pen=temp.getContext('2d'),pixels=pen.createImageData(size,size);
 const profile=r=>Math.exp(-4*r*r);
 calculate=()=>{
  const h=state.depth,w=state.lambda,cycles=2*h/w;
  stats('光程差變化',nm(2*h),'相差波長數',num(cycles,2));
  for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++){
   const u=(x-size/2)/(size/2),v=(y-size/2)/(size/2),z=h*profile(hypot(u,v));
   const intensity=(1+cos(T*(2400*u+2*z)/w))*.5;
   const value=round(12+230*intensity);
   pixels.data[i++]=value*.93;pixels.data[i++]=value;pixels.data[i++]=value*.97;pixels.data[i++]=255;
  }
  pen.putImageData(pixels,0,0);return h;
 };
 draw=h=>{
  center('表面剖面',110,23,faint);center('干涉條紋',351,23,faint);
  const y=125;
  const values=Array.from({length:187},(_,i)=>[18+i,y+h*.19*profile((i-93)/93)]);
  path([...values,[204,211],[18,211]],'#235473');path(values,sky,3);
  line(16,y,204,y,paper,1.3,[4,4]);line(26,196,55,196,paper,1.5,[4,3]);text('基準面',64,196,paper,14);
  for(const i of [44,93,142]){
   const [x,v]=values[i];arrow(x-4,42,x-4,v-3,gold,2);arrow(x+4,v-3,x+4,42,mint,2);
  }
  center(h?(h>0?'凹下 ':'凸起 ')+nm(abs(h)):'符合基準面',111,230,paper,15);
  g.save();g.beginPath();g.arc(351,136,96,0,T);g.clip();g.drawImage(temp,255,40,192,192);g.restore();
  for(let y of [36,236])line(351,y-3,351,y+3,gold,2);
  for(let x of [251,451])line(x-3,136,x+3,136,gold,2);
 };
}

const setup={'room-acoustics':room,'noise-cancellation':noise,beats,coating,'structural-color':structure,grating,holography,interferometry:inspection};
setup[id]();
function fit(){fig.classList.toggle('fits',fig.offsetHeight+28<=innerHeight)}
function resize(){
 const w=Math.max(480,Math.round(canvas.getBoundingClientRect().width*Math.min(3,devicePixelRatio||1)));
 if(w!==canvas.width){canvas.width=w;canvas.height=round(w*H/W)}
 render();fit();
}
const scene=$('#scene');
const panels=scene?{scene,picture,model}:{picture,model};
function switchMode(key){
 if(key!=='model')stop();
 for(const [name,panel] of Object.entries(panels))panel.hidden=name!==key;
 for(const btn of tools.querySelectorAll('.mode')){
  btn.setAttribute('aria-pressed',String(btn.getAttribute('aria-controls')===key));
 }
 $('.reset').hidden=$('.enlarge').hidden=key!=='model';
 resize();
}
for(const btn of tools.querySelectorAll('.mode'))btn.onclick=()=>switchMode(btn.getAttribute('aria-controls'));
const picks=scene?.querySelectorAll('.photo-picks button') || [];
for(const btn of picks)btn.onclick=()=>{
 for(const other of picks){
  const active=btn===other;
  other.setAttribute('aria-pressed',String(active));
  document.getElementById(other.getAttribute('aria-controls')).hidden=!active;
 }
 fit();
};

$('.reset').onclick=()=>{stop();Object.assign(state,defaults);refresh()};
$('.enlarge').onclick=()=>{modal.append(model);modal.showModal();resize()};
$('.exit-lab').onclick=()=>modal.close();
modal.onclose=()=>{picture.before(model);resize();$('.enlarge').focus({preventScroll:true})};
if(gesture){
 canvas.classList.add('touch');
 const locate=e=>{
  const box=canvas.getBoundingClientRect();gesture((e.clientX-box.x)*W/box.width,(e.clientY-box.y)*H/box.height);
 };
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);locate(e)};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))locate(e)};
}
const observer=new ResizeObserver(resize);observer.observe(canvas);observer.observe(fig);
window.addEventListener('resize',fit);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',()=>{stop();observer.disconnect();ac?.close();ac=null});
window.addEventListener('pageshow',e=>{if(e.persisted){observer.observe(canvas);observer.observe(fig);resize()}});
refresh();tools.hidden=false;switchMode(scene?'scene':'model');
})();
