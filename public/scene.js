import * as T from './vendor/three.module.js';
import {worlds,inks} from './worlds.js';

const palettes=['#f2a2ce','#91cfff','#f19883','#99e6c2','#a995ec','#efc053','#76ddd5','#e59bea'];
const white='#fff6fc',stem='#37986f',dark='#452c53',gold='#ffbf36';
export function createScene(host,key,target,reduce){
  const config=worlds[key],scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,9,-9,.1,90);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(1.65,window.devicePixelRatio));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label',config.title+' · Pilih objek di pulau');
  host.style.background=`linear-gradient(${config.sky},#fff4f6)`;
  camera.position.set(0,16,14);camera.lookAt(0,0,0);
  const sun=new T.DirectionalLight(0xffefdf,2.2);
  sun.position.set(-7,14,5);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,far:48});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.028;
  scene.add(sun,new T.HemisphereLight(0xfffaff,0xc9b8ff,1.99));
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,r=i%2?.55:1;
    shape[i===0?'moveTo':'lineTo'](Math.cos(a)*r,Math.sin(a)*r);
  }
  shape.closePath();
  const forms={
    round:new T.SphereGeometry(1,20,14),block:new T.BoxGeometry(1,1,1),
    disc:new T.CylinderGeometry(1,1,1,56),cone:new T.CylinderGeometry(.86,1,1,10),
    pine:new T.ConeGeometry(1,1,9),gem:new T.OctahedronGeometry(1),
    star:new T.ExtrudeGeometry(shape,{depth:.23,bevelThickness:.08,bevelSize:.08,bevelSegments:3})
  };
  const mats=new Map(),sprites=new Map(),avatars=new Map(),items=[],clouds=[];
  function add(parent,obj,x=0,y=0,z=0){
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  function group(parent,...point){return add(parent,new T.Group(),...point)}
  function form(parent,kind,color,x,y,z,a,b=a,c=a){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.76}));
    const o=add(parent,new T.Mesh(forms[kind],mats.get(color)),x,y,z);
    o.scale.set(a,b,c);o.castShadow=o.receiveShadow=true;
    return o;
  }
  const ball=(parent,...args)=>form(parent,'round',...args);
  function label(parent,text,height){
    if(!sprites.has(text)){
      const c=document.createElement('canvas');c.width=384;c.height=88;
      const ctx=c.getContext('2d');
      ctx.font='bold 40px Arial';
      const length=Math.min(382,ctx.measureText(text).width+54);
      ctx.fillStyle='#49315e';ctx.beginPath();ctx.roundRect(192-length/2,5,length,78,39);ctx.fill();
      ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText(text,192,58,340);
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
      sprites.set(text,new T.SpriteMaterial({map,depthTest:false}));
    }
    const tag=add(parent,new T.Sprite(sprites.get(text)),0,height,0);
    tag.scale.set(3.2,.74,1);tag.renderOrder=10;return tag;
  }
  function rabbit(p){
    const g=group(scene,p.x,0,p.z),body=group(g),scarf=palettes[p.color%palettes.length];
    ball(body,white,0,.51,0,.38,.44,.34);
    ball(body,white,0,.47,-.32,.18);
    ball(body,scarf,0,.76,0,.42,.13,.38);
    ball(body,white,0,1.1,0,.54,.47,.48);
    for(const d of [-1,1]){
      const ear=group(body,d*.21,1.43,0);
      ear.rotation.z=-d*.16;
      ball(ear,white,0,.22,0,.133,.39,.125);
      ball(ear,'#ffadc6',0,.24,.08,.076,.26,.056);
      ball(body,dark,d*.19,1.16,.444,.056,.076,.036);
      ball(body,'#fca2bd',d*.31,1.073,.389,.085,.043,.039);
      ball(body,white,d*.198,.17,.125,.19,.15,.216);
      ball(body,white,d*.334,.51,.128,.13,.205,.13).rotation.z=d*.43;
    }
    ball(body,dark,0,1.075,.481,.042,.033,.032);
    form(body,'star',gold,.32,1.4,.302,.15).rotation.x=-.3;
    label(g,p.me?'Kamu':p.alias,2.34);
    return {g,body};
  }
  // The backdrop, terrain and interactive props are built from shared geometry.
  for(let i=0;i<13;i++){
    const g=group(scene,(i%2?1:-1)*(7.2+i%4*2.15),-2-i%3,(i*7%17)-10);
    for(let j=-1;j<=1;j++)ball(g,white,j*.76,0,0,1,j===0?.86:.53,.66).castShadow=false;
    clouds.push(g);
  }
  const square=key==='draw'||key==='friendship';
  const base=key==='garden'?'#bb7954':key==='puzzle'?'#7955b4':key==='world'?'#488fb7':'#cf8176';
  form(scene,'disc',base,0,-.95,0,7.32,1.35,7.32);
  form(scene,'disc',config.ground,0,-.22,0,7.48,.46,7.48);
  if(square){
    form(scene,'block',base,0,-.58,0,11,1,11);
    for(let i=0;i<11;i++)form(scene,'block',i%2?config.ground:'#ffe1be',i-5,-.02,0,.98,.12,11);
  }
  for(let i=0;i<32;i++){
    const angle=i*Math.PI/16,x=Math.sin(angle)*7.04,z=Math.cos(angle)*7.04;
    if(z<2&&i%2===0){
      const g=group(scene,x,0,z),h=1.8+(i%3)*.44;
      if(key==='puzzle'){
        form(g,'gem',palettes[i%8],0,h/3,0,.52,h*.72,.52);
        form(g,'gem','#fce6ff',.43,.36,.2,.32,1,.32);
      }else if(key==='friendship'||key==='draw'){
        form(g,'disc','#aa6757',0,h*.4,0,.107,h*.8,.107);
        form(g,'round',palettes[i%8],0,h*.8,0,.58,.74,.58);
        form(g,'star',gold,0,h*.8,.53,.26);
      }else{
        form(g,'cone','#995c52',0,.69,0,.228,1.32,.228);
        const green=key==='world'?['#5cb898','#399893']:['#6ac278','#a0d45d'];
        if(i%4===0){
          form(g,'pine',green[0],0,h*.6,0,.93,1.84,.93);
          form(g,'pine',green[1],0,h*.9,0,.7,1.63,.7);
        }else{
          ball(g,green[0],0,h*.62,0,1,.91,.95);
          ball(g,green[1],.16,h*.92,0,.73,.73,.73);
          for(const d of [-1,1])ball(g,'#ff8b81',d*.51,h*.67,.78,.138);
        }
      }
    }else{
      ball(scene,i%3===0?white:config.ground,x,.08,z,.33,.19,.3);
      ball(scene,i%3===0?gold:palettes[i%8],x+.24,.18,z,.125);
    }
  }
  if(key==='garden'||key==='world'){
    for(let i=0;i<42;i++){
      const a=i*2.4,r=2.1+(i%6)*.68;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      if(config.points.some(([u,v])=>Math.hypot(u-x,v-z)<1))continue;
      for(const d of [-1,1])ball(scene,stem,x+d*.075,.125,z,.053,.16,.047).rotation.z=-d*.4;
      if(i%3===1)ball(scene,i%2?white:gold,x,.265,z,.103);
    }
  }
  for(const [at,[x,z]] of config.points.entries()){
    const g=group(scene,x,0,z);
    g.userData.at=at;
    items.push({g,cell:-1});
  }
  let dirty=true,rendered=-100;
  function update(cells){
    dirty=true;
    for(const [at,v] of cells.entries()){
      const item=items[at];
      if(item.cell===v)continue;
      const {g}=item;
      item.cell=v;g.clear();
      item.hover=null;
      if(key==='draw'){
        form(g,'block',v?inks[v-1]:'#fff6ea',0,.12,0,1.46,.18,1.46);continue;
      }
      form(g,'disc',v?'#d4ffdb':'#fff1ae',0,.085,0,.85,.12,.85);
      if(key==='garden'){
        form(g,'cone','#c16d4f',0,.32,0,.49,.42,.49).rotation.z=Math.PI;
        form(g,'disc','#ec906b',0,.53,0,.57,.18,.57);
        form(g,'disc','#864b3a',0,.62,0,.46,.044,.46);
        if(v===0){ball(g,'#ffdd88',0,.68,0,.12);continue}
        form(g,'disc',stem,0,.98,0,.075,.8,.075);
        for(const d of [-1,1])ball(g,stem,d*.24,1.05,.02,.34,.126,.17).rotation.z=d*.49;
        if(v===2){
          const bud=group(g,0,1.62,0);bud.rotation.x=-.62;
          for(let i=0;i<6;i++)ball(bud,palettes[at],.31*Math.cos(i*1.047),.31*Math.sin(i*1.047),0,.23);
          ball(bud,gold,0,0,.16,.236);
        }
      }else if(!v){
        const prop=group(g,0,1,0);item.hover=prop;
        if(key==='puzzle'){
          form(prop,'gem',inks[at],0,0,0,.55,.84,.55);
          label(g,String(at+1),2.08);
        }else if(key==='world'){
          form(prop,'star',gold,0,0,0,.68).rotation.x=-.6;
        }else{
          form(prop,'disc',dark,0,-.48,0,.43,.16,.43);
          ball(prop,gold,0,0,0,.46,.6,.46);
          form(prop,'pine',dark,0,.62,0,.66,.44,.66);
        }
      }else form(g,'star','#519e81',0,.21,0,.39).rotation.x=-1.57;
    }
  }
  const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
  canvas.onpointerdown=ev=>{
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((ev.clientX-r.left)/r.width*2-1,1-(ev.clientY-r.top)/r.height*2),camera);
    const hit=ray.intersectObjects(items.map(i=>i.g),true)[0];
    if(hit){
      let node=hit.object;
      while(node.userData.at===undefined)node=node.parent;
      const i=node.userData.at;target(...config.points[i],i);return;
    }
    const point=ray.ray.intersectPlane(floor,new T.Vector3());
    if(!point)return;
    const d=Math.max(1,Math.hypot(point.x,point.z)/6.68);
    target(point.x/d,point.z/d);
  };
  function resize(){
    dirty=true;
    const {clientWidth:w,clientHeight:h}=host;
    if(!h||!w)return;
    const y=Math.max(7.45,8.4*h/w),x=y*w/h;
    Object.assign(camera,{left:-x,right:x,top:y,bottom:-y});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  }
  host.append(canvas);
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  function draw(t,pos,players,dt){
    if(!reduce){
      dirty=true;
      items.forEach(({hover},i)=>{if(hover){hover.position.y=1+.13*Math.sin(t*.002+i);hover.rotation.y=.42*Math.sin(t*.002+i)}});
      clouds.forEach((g,i)=>g.position.y=-2-i%3+.25*Math.sin(t*.0006+i));
    }
    for(const [id,{g}] of avatars)if(!players.some(p=>p.alias===id)){dirty=true;scene.remove(g);avatars.delete(id)}
    for(const p of players){
      if(!avatars.has(p.alias)){dirty=true;avatars.set(p.alias,rabbit(p))}
      const {g,body}=avatars.get(p.alias);
      const {x,z}=p.me?pos:p;
      const dx=x-g.position.x,dz=z-g.position.z,f=p.me?1:Math.min(1,dt*10);
      g.position.x+=dx*f;g.position.z+=dz*f;
      const moving=Math.hypot(dx,dz)>.002;
      if(moving){dirty=true;body.rotation.y=Math.atan2(dx,dz)}
      if(!reduce){
        body.position.y=moving?.155*Math.abs(Math.sin(t*.012)):.022*Math.sin(t*.003);
        body.rotation.z=moving?.095*Math.sin(t*.012):0;
      }
    }
    if(dirty&&t-rendered>=32){
      rendered=t;
      renderer.render(scene,camera);
      dirty=false;
    }
  }
  function dispose(){
    observer.disconnect();canvas.remove();
    Object.values(forms).forEach(g=>g.dispose());
    mats.forEach(m=>m.dispose());sprites.forEach(m=>{m.map.dispose();m.dispose()});
    sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();
  }
  return {draw,update,dispose};
}
