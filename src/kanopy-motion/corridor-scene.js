import gsap from 'gsap';

// An original, deterministic illustration. No imagery or inspection data is loaded.
export function createCorridorScene(reduced) {
  const host = document.getElementById('survey-scene');
  const canvas = document.getElementById('forest-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return { refresh() {} };
  const records = [ ['0418',1.2],['0133',2.1],['0271',1.7],['0092',3.4],['0186',5.2],['0204',7.1],['0316',2.8],['0352',4.5],['0390',8.4],['0421',3.1],['0477',6.3],['0502',9.2] ];
  const points = [];
  let seed=72819, width=0, height=0, mode='survey', selected='0418', target=4, planned=['0418','0271','0316'];
  const camera={angle:-.32};
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  function tree(x,z,h,r,id=null,pine=false){
    for(let n=0;n<180;n++){
      const a=random()*Math.PI*2,t=random(),rad=Math.sqrt(random());
      const yy=pine?h*.18+t*h*.82:h*.5+(t-.5)*h;
      const spread=pine?r*(1-t):r*Math.sqrt(Math.max(0,1-Math.pow((t-.5)*2,2)));
      points.push({x:x+Math.cos(a)*spread*rad,y:yy,z:z+Math.sin(a)*spread*rad,id,tone:random(),trunk:false});
    }
    for(let n=0;n<12;n++)points.push({x,y:n*h/24,z,id,tone:.2,trunk:true});
  }
  for(let n=0;n<130;n++){
    const x=(random()-.5)*150,z=(random()>.5?1:-1)*(12+random()*31);
    tree(x,z,9+random()*15,3+random()*3,null,random()>.6);
  }
  records.forEach(([id,clearance],i)=>tree(-66+i*12,i%2?5:-5,24-clearance,4.3,id,i%3===0));
  // Sparse survey returns on the ground give the terrain an actual material.
  for(let n=0;n<1800;n++)points.push({x:(random()-.5)*160,y:0,z:(random()-.5)*90,tone:random(),ground:true});
  function project(x,y,z){
    const ca=Math.cos(camera.angle),sa=Math.sin(camera.angle),xx=x*ca-z*sa,zz=x*sa+z*ca;
    const scale=Math.min(width/190,height/91);
    return {x:width*.5+xx*scale,y:height*.59+(zz*.48-y*.88)*scale,depth:zz+y*.05,scale};
  }
  function path(coords,color,lineWidth=1,dash=[]){ctx.beginPath();coords.forEach(([x,y,z],i)=>{const p=project(x,y,z);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
  function polygon(coords,fill){ctx.beginPath();coords.forEach(([x,y,z],i)=>{const p=project(x,y,z);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  function render(){
    ctx.clearRect(0,0,width,height);
    polygon([[-80,0,45],[80,0,45],[80,-3,45],[-80,-3,45]],'#a7afa0');
    polygon([[80,0,-45],[80,0,45],[80,-3,45],[80,-3,-45]],'#939e8f');
    polygon([[-80,0,-45],[80,0,-45],[80,0,45],[-80,0,45]],'#c4ceba');
    polygon([[-80,.1,-7],[80,.1,-7],[80,.1,7],[-80,.1,7]],'#d8dac6');
    for(let x=-80;x<=80;x+=10)path([[x,.1,-45],[x,.1,45]],'#bbc6b3',.4);
    for(let z=-45;z<=45;z+=10)path([[-80,.1,z],[80,.1,z]],'#bbc6b3',.4);
    const projected=points.map(p=>({...p,...project(p.x,p.y,p.z)})).sort((a,b)=>a.depth-b.depth);
    for(const p of projected){
      const record=p.id&&records.find(r=>r[0]===p.id);
      const highlighted=mode==='clearance'?record&&record[1]<target:mode==='plan'?planned.includes(p.id):false;
      if(p.ground)ctx.fillStyle=p.tone>.6?'#8f9e81':'#b4bfa7';
      else if(p.trunk)ctx.fillStyle='#71735c';
      else if(highlighted)ctx.fillStyle=['#8f411c','#b66029','#ce8743','#e0a55f'][Math.floor(p.tone*4)];
      else ctx.fillStyle=['#263e32','#3d5940','#57734c','#7a8e5b','#9eab77'][Math.floor(p.tone*5)];
      const size=p.ground?.7:Math.max(.8,p.scale*.57);
      ctx.fillRect(p.x,p.y,size,size);
    }
    for(const x of [-76,0,76]){
      path([[x,0,0],[x,27,0]],'#555f56',2.2);path([[x,25,-5],[x,25,5]],'#555f56',2);
      for(const z of [-4,0,4])path([[x,25,z],[x,26,z]],'#eff1e8',2);
    }
    for(const z of [-4,0,4]){
      const wire=[];for(let x=-76;x<=76;x+=2){const k=((x+76)%76)/76;wire.push([x,26-Math.sin(k*Math.PI)*2,z])}
      path(wire,'#596158',.9);
    }
    if(mode!=='survey'){
      records.forEach(([id,c],i)=>{
        if(mode==='plan'&&!planned.includes(id))return;
        if(mode==='clearance'&&id!==selected)return;
        const x=-66+i*12,z=i%2?5:-5,p=project(x,29,z);
        path([[x,24-c,z],[x,29,z]],'#925127',1,[3,3]);
        const label=mode==='plan'?'NR-'+id:c.toFixed(1)+' ft';
        ctx.font='11px Consolas, monospace';const tw=ctx.measureText(label).width;
        ctx.fillStyle='#f8f8ef';ctx.fillRect(p.x-tw/2-8,p.y-20,tw+16,25);
        ctx.fillStyle='#61452b';ctx.fillText(label,p.x-tw/2,p.y-3);
      });
    }
    host.dataset.ready='true';
  }
  const descriptions={survey:['A corridor, made legible.','An illustrative point cloud of a utility corridor. Rotate the view, then reveal the clearance observations.'],clearance:['Know where to look.','Amber crowns fall below your clearance target. The selected span is labeled; the planner below holds its full record.'],plan:['A day of work, in view.','Only the spans in your proposed work plan are highlighted. Adjust crew capacity below to see this selection change.']};
  function setMode(next){mode=next;document.querySelectorAll('[data-scene-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sceneMode===mode)));document.getElementById('scene-title').textContent=descriptions[mode][0];document.getElementById('scene-description').textContent=descriptions[mode][1];render()}
  document.querySelectorAll('[data-scene-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.sceneMode)));
  document.querySelectorAll('[data-orbit]').forEach(b=>b.addEventListener('click',()=>{const angle=b.dataset.orbit==='reset'?-.32:camera.angle+Number(b.dataset.orbit);gsap.to(camera,{angle,duration:reduced()?0:.7,ease:'power2.inOut',overwrite:true,onUpdate:render})}));
  document.addEventListener('kanopy:render',e=>{selected=e.detail.selected;target=e.detail.target;planned=e.detail.plan.split(',');render()});
  new ResizeObserver(()=>{const box=canvas.getBoundingClientRect();width=box.width;height=box.height;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);render()}).observe(canvas);
  return {refresh(){gsap.killTweensOf(camera);render()}};
}
