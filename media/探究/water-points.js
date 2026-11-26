/* Fixed-point evidence and final wave-field summary share the same ideal wave equation. */
(() => {
 'use strict';
 const TAU=Math.PI*2, points={A1:{x:5/3,y:Math.sqrt(128/9)},B1:{x:11/12,y:Math.sqrt(2975)/12}};
 const sample=(x,y,theta)=>{const one=Math.sin(theta-Math.PI*Math.hypot(x+3,y)),two=Math.sin(theta-Math.PI*Math.hypot(x-3,y));return{one,two,sum:one+two};};
 const controllers=new Map();
 for(const canvas of document.querySelectorAll('[data-water-points]')){
  const ctx=canvas.getContext('2d'),final=canvas.dataset.showLines==='true';
  const off=document.createElement('canvas');off.width=320;off.height=200;const oc=off.getContext('2d'),img=oc.createImageData(320,200);
  const sin=new Float32Array(64000),cos=new Float32Array(64000);
  for(let j=0;j<200;j++)for(let i=0;i<320;i++){const n=j*320+i,x=-8+(i+.5)/320*16,y=10-(j+.5)/200*10,r1=Math.PI*Math.hypot(x+3,y),r2=Math.PI*Math.hypot(x-3,y);sin[n]=Math.sin(r1)+Math.sin(r2);cos[n]=Math.cos(r1)+Math.cos(r2);}
  let running=true,clock=0,last=null,lastDraw=-1;
  function theta(){const f=(clock%8000)/2000,q=Math.floor(f),u=f-q;return TAU/4*(q+Math.max(0,(u-.52)/.48));}
  const rect={x:36,y:65,w:928,h:580},X=x=>rect.x+(x+8)/16*rect.w,Y=y=>rect.y+(10-y)/10*rect.h;
  function strokePath(delta,color){ctx.beginPath();for(let y=0;y<=10;y+=.06){const a=Math.abs(delta)/2,x=delta===0?0:Math.sign(delta)*a*Math.sqrt(1+y*y/(9-a*a));if(Math.abs(x)>8)break;const px=X(x),py=Y(y);if(y===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.strokeStyle='#ffffff';ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke();}
  function draw(t=theta()){
   const a=Math.sin(t),b=Math.cos(t),d=img.data;
   for(let n=0;n<64000;n++){const z=(a*cos[n]-b*sin[n])/2,v=Math.min(1,Math.abs(z)),c=z>=0?[42,111,153]:[183,82,49],k=n*4;d[k]=255+(c[0]-255)*v;d[k+1]=255+(c[1]-255)*v;d[k+2]=255+(c[2]-255)*v;d[k+3]=255;}
   oc.putImageData(img,0,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,690);ctx.imageSmoothingEnabled=true;ctx.drawImage(off,rect.x,rect.y,rect.w,rect.h);
   if(final){for(const v of [-4,-2,0,2,4])strokePath(v,'#2b74a5');for(const v of [-5,-3,-1,1,3,5])strokePath(v,'#bd5735');}
   ctx.strokeStyle='#839b96';ctx.lineWidth=1.5;ctx.strokeRect(rect.x,rect.y,rect.w,rect.h);
   ctx.textAlign='left';ctx.font='700 26px system-ui';ctx.fillStyle='#193c39';ctx.fillText(final?'水面持續振動，腹線與節線位置固定':'固定觀察 A1、B1 的整個週期',36,34);
   const q=t/TAU,labels=[[0,'0'],[.25,'T/4'],[.5,'T/2'],[.75,'3T/4'],[1,'T']];let label=labels.find(([v])=>Math.abs(q-v)<.001)?.[1]||q.toFixed(2)+' T';ctx.textAlign='right';ctx.fillText('時刻 '+label,963,34);
   for(const [name,p] of Object.entries(points)){ctx.beginPath();ctx.arc(X(p.x),Y(p.y),7,0,TAU);ctx.fillStyle='#142f35';ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(X(p.x)+10,Y(p.y)-29,48,31);ctx.fillStyle='#142f35';ctx.textAlign='left';ctx.font='700 24px system-ui';ctx.fillText(name,X(p.x)+12,Y(p.y)-5);}
   for(const x of [-3,3]){ctx.beginPath();ctx.arc(X(x),Y(0)-7,8,0,TAU);ctx.fillStyle='#ed8b45';ctx.fill();}
   ctx.textAlign='left';ctx.font='20px system-ui';ctx.fillStyle='#49665f';ctx.fillText('兩固定點波源；同頻率、同時到達最高與最低點；各列波相對振幅1。',36,677);
   canvas.dataset.frame=String(Math.round(t*10000));canvas.dataset.timeLabel=label;
  }
  const root=canvas.closest('section'),play=root.querySelector('[data-points-action="play"],#water-points-play'),pause=root.querySelector('[data-points-action="pause"],#water-points-pause');
  function ui(){play?.setAttribute('aria-pressed',String(running));pause?.setAttribute('aria-pressed',String(!running));play?.classList.toggle('is-active',running);pause?.classList.toggle('is-active',!running);}
  play?.addEventListener('click',()=>{running=true;last=null;ui();});pause?.addEventListener('click',()=>{running=false;ui();});ui();draw();
  const controller={sample,points,draw,setFraction(f){clock=f*8000;running=false;draw(f*TAU);ui();},get running(){return running;}};controllers.set(canvas.id,controller);
  function tick(time){const visible=!document.hidden&&!canvas.closest('[hidden]')&&canvas.getClientRects().length;if(visible){if(running&&last!==null)clock+=Math.min(time-last,80);if(time-lastDraw>55){draw();lastDraw=time;}}last=visible?time:null;requestAnimationFrame(tick);}requestAnimationFrame(tick);
 }
 window.WaterPointEvidence={sample,points,controllers};
})();
