/* Observation-only water surfaces: same wave equation, neutral water material. */
(() => {
  'use strict';
  const hosts=[...document.querySelectorAll('[data-water-observation]')];
  const previews=new Map();let last=0;
  function start(host){
    const owner={phase:0,lambda:.22/3,sources:[{x:.39,y:.79},{x:.61,y:.79}],markers:[],probe:null,
      pathData(x,y){return window.WaterInterferenceSim.prototype.pathData.call(this,x,y);}};
    let surface;
    try{surface=new window.ThreeWaterSurface(host,owner);}catch(_){surface=null;}
    if(!surface?.supported){const img=host.querySelector('img');if(img)img.hidden=false;host.setAttribute('aria-label','水波槽照片備援畫面');return {owner,surface:null};}
    surface.scene.background.setHex(0xe6f0ef);surface.scene.fog.color.setHex(0xe6f0ef);
    surface.water.material.vertexColors=false;surface.water.material.color.setHex(0x81c3cd);
    surface.water.material.roughness=.18;surface.water.material.metalness=.12;surface.water.material.needsUpdate=true;
    surface.sourceMeshes.forEach(mesh=>{mesh.material.color.setHex(0x596c74);mesh.material.emissive.setHex(0x000000);});
    surface.renderer.domElement.setAttribute('aria-label','雙點波源造成的動態水面起伏；電腦模擬');
    return {owner,surface};
  }
  function tick(time){
    if(time-last>48&&!document.hidden){last=time;
      for(const host of hosts){
        if(host.closest('[hidden]')||!host.getClientRects().length)continue;
        const r=host.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;
        if(!previews.has(host))previews.set(host,start(host));
        const p=previews.get(host);p.owner.phase=time*.0016%(Math.PI*2);p.surface?.update();
      }
    }
    requestAnimationFrame(tick);
  }
  if(hosts.length)requestAnimationFrame(tick);
})();
