/* Native SVG overview: the screen, wavefronts and selected paths share one geometry. */
(() => {
 'use strict';
 const NS='http://www.w3.org/2000/svg';
 class NativeDoubleSlitModel {
  constructor(svg){
   this.svg=svg;this.sourceX=300;this.sourceYs=[170,330];this.screenX=870;this.centerY=250;this.wavelength=64;
   let lo=this.centerY,hi=450;for(let i=0;i<50;i++){const mid=(lo+hi)/2;if(this.delta(mid)<this.wavelength/2)lo=mid;else hi=mid;}this.darkY=(lo+hi)/2;
   this.buttons=[...document.querySelectorAll('[data-q6-position]')];this.buttons.forEach(b=>b.addEventListener('click',()=>this.select(b.dataset.q6Position)));
   this.draw();this.select('center');window.LightQ6Model=this;
  }
  node(tag,attributes={},text,parent=this.svg){const el=document.createElementNS(NS,tag);for(const [key,value]of Object.entries(attributes))el.setAttribute(key,String(value));if(text!=null)el.textContent=text;parent.append(el);return el;}
  delta(y){return Math.abs(Math.hypot(this.screenX-this.sourceX,y-this.sourceYs[0])-Math.hypot(this.screenX-this.sourceX,y-this.sourceYs[1]));}
  draw(){
   const svg=this.svg;svg.replaceChildren();
   this.node('title',{},'雙狹縫的兩個次波源、波面與屏幕亮暗');
   this.node('desc',{},'切換中央亮紋或相鄰暗紋，比較兩條狹縫到同一位置的光路。圓弧表示波峰。');
   const defs=this.node('defs'),clip=this.node('clipPath',{id:'q6-wavefront-clip'},null,defs);this.node('rect',{x:305,y:35,width:560,height:420},null,clip);
   this.node('rect',{x:0,y:0,width:1100,height:500,rx:14,fill:'#f4faf7'});
   for(let x=60;x<=250;x+=45)this.node('line',{x1:x,y1:80,x2:x,y2:420,stroke:'#519b91','stroke-width':3});
   this.node('line',{x1:115,y1:250,x2:225,y2:250,stroke:'#236f65','stroke-width':3});this.node('path',{d:'M225 250 L210 242 L210 258 Z',fill:'#236f65'});
   const waves=this.node('g',{'clip-path':'url(#q6-wavefront-clip)',fill:'none',stroke:'#df8b70','stroke-width':2,opacity:.65});
   for(const sy of this.sourceYs)for(let radius=this.wavelength;radius<950;radius+=this.wavelength)this.node('circle',{cx:this.sourceX,cy:sy,r:radius},null,waves);
   for(const [y,height]of [[55,103],[182,136],[342,103]])this.node('rect',{x:275,y,width:25,height,fill:'#17453c'});
   for(let y=45;y<455;y+=2){const strength=Math.cos(Math.PI*this.delta(y)/this.wavelength)**2;const rgb=[15,37,33].map((v,i)=>Math.round(v+([255,167,96][i]-v)*strength));this.node('rect',{x:885,y,width:25,height:2,fill:'rgb('+rgb.join(',')+')'});}
   this.paths=this.node('g',{'data-native-paths':''});
   for(let i=0;i<2;i++){const sy=this.sourceYs[i];this.node('circle',{cx:300,cy:sy,r:7,fill:'#e37350',stroke:'#fff','stroke-width':2});this.node('text',{x:255,y:sy+5,'text-anchor':'end',fill:'#183b38','font-size':20,'font-weight':800},i?'S₂':'S₁');}
   for(const [name,y]of [['中央亮紋',this.centerY],['相鄰暗紋',this.darkY]]){
    this.node('line',{x1:this.screenX,y1:y,x2:935,y2:y,stroke:'#728b80','stroke-width':1.5});this.node('circle',{cx:this.screenX,cy:y,r:6,fill:name==='中央亮紋'?'#edb55b':'#36564d',stroke:'#fff','stroke-width':2});this.node('text',{x:945,y:y+6,fill:'#183b38','font-size':20,'font-weight':800},name+(name==='中央亮紋'?'B':'D'));
   }
   for(const [text,x]of [['單色入射光',145],['雙狹縫／兩個次波源',300],['屏幕',900]])this.node('text',{x,y:487,'text-anchor':'middle',fill:'#3b6157','font-size':18,'font-weight':700},text);
  }
  select(position){
   this.paths.replaceChildren();const output=document.querySelector('#q6-symmetry-readout');if(output)output.hidden=position!=='symmetry';
   if(position==='symmetry'){
    const points=[{name:'P',y:this.centerY-150,color:'#2b74a5'},{name:'P′',y:this.centerY+150,color:'#9a4a7d'}];
    const readings=[];
    for(const p of points){for(const sy of this.sourceYs)this.node('line',{x1:this.sourceX,y1:sy,x2:this.screenX,y2:p.y,stroke:p.color,'stroke-width':3,'stroke-linecap':'round'},null,this.paths);this.node('circle',{cx:this.screenX,cy:p.y,r:9,fill:'#fff',stroke:p.color,'stroke-width':3},null,this.paths);this.node('text',{x:945,y:p.y+7,fill:p.color,'font-size':24,'font-weight':800},p.name,this.paths);readings.push({name:p.name,y:p.y,r1:Math.hypot(this.screenX-this.sourceX,p.y-this.sourceYs[0])/this.wavelength,r2:Math.hypot(this.screenX-this.sourceX,p.y-this.sourceYs[1])/this.wavelength,delta:this.delta(p.y)/this.wavelength});}
    this.svg.dataset.selectedPosition='symmetry';this.svg.dataset.symmetricPaths=JSON.stringify(readings);
    if(output)output.innerHTML=readings.map(p=>p.name+'：<math><mfrac><msub><mi>r</mi><mn>1</mn></msub><mi>λ</mi></mfrac><mo>=</mo><mn>'+p.r1.toFixed(3)+'</mn><mo>，</mo><mfrac><msub><mi>r</mi><mn>2</mn></msub><mi>λ</mi></mfrac><mo>=</mo><mn>'+p.r2.toFixed(3)+'</mn></math>').join('<br>');
    this.buttons.forEach(b=>{const on=b.dataset.q6Position===position;b.classList.toggle('is-active',on);b.setAttribute('aria-pressed',String(on));});return;
   }
   const center=position==='center',y=center?this.centerY:this.darkY,color=center?'#2b74a5':'#bd5735';
   for(const sy of this.sourceYs)this.node('line',{x1:this.sourceX,y1:sy,x2:this.screenX,y2:y,stroke:color,'stroke-width':3,'stroke-linecap':'round'},null,this.paths);
   this.node('circle',{cx:this.screenX,cy:y,r:11,fill:'none',stroke:color,'stroke-width':3},null,this.paths);
   this.svg.dataset.selectedPosition=center?'center':'dark';this.svg.dataset.pathDifference=this.delta(y).toFixed(6);this.svg.dataset.modelWavelength=this.wavelength;
   this.buttons.forEach(b=>{const on=b.dataset.q6Position===position;b.classList.toggle('is-active',on);b.setAttribute('aria-pressed',String(on));});
  }
 }
 window.Lesson2Simulations.NativeDoubleSlitModel=NativeDoubleSlitModel;
})();
