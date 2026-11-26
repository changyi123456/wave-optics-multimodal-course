/* Map input to the bitmap, respecting border, padding, CSS zoom and object-fit. */
(() => {
 'use strict';
 const number=x=>parseFloat(x)||0;
 function bounds(canvas){
  const r=canvas.getBoundingClientRect(),s=getComputedStyle(canvas);
  const borderX=number(s.borderLeftWidth)+number(s.borderRightWidth),borderY=number(s.borderTopWidth)+number(s.borderBottomWidth);
  const padX=number(s.paddingLeft)+number(s.paddingRight),padY=number(s.paddingTop)+number(s.paddingBottom);
  const bw=number(s.width)+(s.boxSizing==='border-box'?0:borderX+padX),bh=number(s.height)+(s.boxSizing==='border-box'?0:borderY+padY);
  const sx=r.width/(bw||canvas.offsetWidth||r.width),sy=r.height/(bh||canvas.offsetHeight||r.height);
  const cw=r.width-(borderX+padX)*sx,ch=r.height-(borderY+padY)*sy;
  let width=cw,height=ch;
  if(['contain','cover','scale-down','none'].includes(s.objectFit)){
   let scale=s.objectFit==='cover'?Math.max(cw/canvas.width,ch/canvas.height):s.objectFit==='none'?1:Math.min(cw/canvas.width,ch/canvas.height);
   if(s.objectFit==='scale-down')scale=Math.min(1,scale);
   width=canvas.width*scale;height=canvas.height*scale;
  }
  const position=s.objectPosition.split(/\s+/);  const fraction=(value,space)=>{
   if(!value||value==='center')return .5;
   if(value==='left'||value==='top')return 0;
   if(value==='right'||value==='bottom')return 1;
   if(value.endsWith('%'))return number(value)/100;
   return value.endsWith('px')&&space?number(value)/space:.5;
  };
  const px=position[0]||'50%',py=position[1]||'50%';
  return{left:r.left+(number(s.borderLeftWidth)+number(s.paddingLeft))*sx+(cw-width)*fraction(px,cw-width),top:r.top+(number(s.borderTopWidth)+number(s.paddingTop))*sy+(ch-height)*fraction(py,ch-height),width,height};
 }
 function point(canvas,event){const b=bounds(canvas);if(!b.width||!b.height)return null;const x=(event.clientX-b.left)*canvas.width/b.width,y=(event.clientY-b.top)*canvas.height/b.height;if(x<0||x>canvas.width||y<0||y>canvas.height)return null;return{x,y};}
 window.InquiryCanvasGeometry={bounds,point};
})();
