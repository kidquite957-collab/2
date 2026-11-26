import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// Standalone OPERATION SHADOW game prototype.
const $=s=>document.querySelector(s),canvas=$('#world');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9aaeb0);scene.fog=new THREE.Fog(0x9aaeb0,42,120);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,220);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
scene.add(new THREE.HemisphereLight(0xc8e5ee,0x35423b,1.8));const sun=new THREE.DirectionalLight(0xffe2b1,2.2);sun.position.set(-25,40,20);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const mat=(c,r=.86)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
function cube(x,y,z,sx,sy,sz,color){const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(color));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
const floor=new THREE.Mesh(new THREE.PlaneGeometry(150,150),mat(0x53634d));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(150,60,0x7d9982,0x647c6c);grid.position.y=.01;grid.material.transparent=true;grid.material.opacity=.12;
scene.add(grid);
function building(x,z,w,d,h,c){cube(x,h/2,z,w,h,d,c);cube(x,h+.15,z,w+.3,.3,d+.3,0x394748);for(let yy=1.4;yy<h-.3;yy+=1.7)for(let xx=x-w/2+1;xx<x+w/2-.4;xx+=2.5)cube(xx,yy,z-d/2-.02,.8,.65,.05,0x263e48)}
building(-13,-13,13,10,7,0x777e79);building(13,-17,14,12,9,0x5f6b68);building(0,15,20,10,6,0x7a7669);building(23,10,8,9,5,0x606e70);
for(let i=-5;i<=5;i++){cube(i*10,2,-35,.4,4,.4,0x485452);cube(-35,2,i*10,.4,4,.4,0x485452);cube(35,2,i*10,.4,4,.4,0x485452)}
for(const [x,z] of [[-28,-27],[28,-27],[-28,27],[28,27]]){cube(x,5,z,2,10,2,0x424d4d);cube(x,10.2,z,3.6,.6,3.6,0x343e40);let lamp=new THREE.PointLight(0xe9d79a,7,14);lamp.position.set(x,10,z);scene.add(lamp)}
for(let i=0;i<24;i++){let x=(Math.random()-.5)*55,z=(Math.random()-.5)*55;if(Math.abs(x)>8||Math.abs(z)>8)cube(x,.55,z,1.4,1.1,1.4,0x625747)}
// Agent Owen with articulated procedural limbs.
const agent=new THREE.Group();scene.add(agent);
const torso=cube(0,1.4,0,.72,.9,.42,0x263d37);torso.position.set(0,1.4,0);agent.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),mat(0x98775d));head.position.y=2.05;agent.add(head);
const pack=cube(0,1.5,.29,.45,.62,.2,0x182c27);agent.add(pack);
const limbs=[];for(const x of [-.23,.23]){const arm=new THREE.Group();arm.position.set(x,1.78,0);let a=new THREE.Mesh(new THREE.CapsuleGeometry(.1,.45,4,8),mat(0x263d37));a.position.y=-.28;arm.add(a);agent.add(arm);limbs.push(arm);const leg=new THREE.Group();leg.position.set(x*.65,1,0);let l=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.5,4,8),mat(0x303a32));l.position.y=-.3;leg.add(l);agent.add(leg);limbs.push(leg)}
agent.position.set(0,0,4);let yaw=0,crouched=false,aiming=false,paused=false,droneMode=false,drone=null,droneAltitude=5;
const objective=new THREE.Vector3(0,0,-22),marker=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.08,24),new THREE.MeshBasicMaterial({color:0x38d8ff,transparent:true,opacity:.7}));marker.position.set(0,.1,-22);scene.add(marker);
const beacon=new THREE.PointLight(0x26cfff,18,9);beacon.position.set(0,1,-22);scene.add(beacon);
// Guards: patrol -> investigate noise/visual contact -> pursue -> attack -> search.
const guards=[];const guardBodyMat=mat(0x70503d);
for(let i=0;i<6;i++){const g=new THREE.Group();let body=new THREE.Mesh(new THREE.CapsuleGeometry(.27,.7,4,8),guardBodyMat);body.position.y=1;g.add(body);let gh=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),mat(0x98775f));gh.position.y=1.55;g.add(gh);let gun=cube(0,1.05,-.32,.12,.12,.7,0x22282a);g.add(gun);g.position.set([-18,17,-8,24,-24,5][i],0,[-8,-24,20,4,17,-29][i]);scene.add(g);guards.push({mesh:g,home:g.position.clone(),phase:i*1.4,state:'patrol',timer:0,lastSeen:null,hp:100,patrolRadius:5,fireAt:0})}
const stateKey='operationShadowStandalone_v2';let completed=[];try{completed=JSON.parse(localStorage.getItem(stateKey)||'[]')}catch{}
const missions=[{id:1,name:"THE GENERAL'S FILE",desc:"Enter the command zone and recover the General's briefing file."},{id:2,name:"SILENT PERIMETER",desc:"Cross the outer patrol route without raising an alarm."},{id:3,name:"EYES IN THE SKY",desc:"Find and disable the surveillance relay."}];
let health=100,ammo={pistol:12,rifle:30},reserve={pistol:48,rifle:120},weapon='pistol',missionComplete=completed.includes(1),move={x:0,y:0},lastShot=0,noisePoint=null,noiseUntil=0,toastTimer;
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),1700)}
function hud(){let d=agent.position.distanceTo(objective);$('#objective-distance').textContent=missionComplete?'Mission 01 archived':`Objective range: ${Math.round(d)} m`;}
function complete(){if(missionComplete)return;missionComplete=true;completed.push(1);localStorage.setItem(stateKey,JSON.stringify(completed));$('#mission-status').textContent='MISSION 01 · FILE RECOVERED';$('#objective-text').textContent='Briefing file secured';toast('MISSION 01 COMPLETE — FILE ARCHIVED')}
function interact(){if(agent.position.distanceTo(objective)<3.4)complete();else toast('MOVE CLOSER TO THE OBJECTIVE')}
function updateAmmo(){ $('#ammo-label').textContent=`${weapon.toUpperCase()} ${ammo[weapon]} / ${reserve[weapon]}` }
function swapWeapon(){weapon=weapon==='pistol'?'rifle':'pistol';updateAmmo();toast(`${weapon.toUpperCase()} EQUIPPED`)}
const raycaster=new THREE.Raycaster();
function fire(){if(performance.now()-lastShot< (weapon==='pistol'?300:110))return;lastShot=performance.now();if(ammo[weapon]<=0){toast('EMPTY — RELOAD');return}ammo[weapon]--;updateAmmo();noisePoint=agent.position.clone();noiseUntil=performance.now()+6500;
 const dir=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).normalize();raycaster.set(camera.position,dir);const hits=raycaster.intersectObjects(guards.map(g=>g.mesh),true);if(hits.length&&hits[0].distance<45){let root=hits[0].object;while(root.parent&&!guards.some(g=>g.mesh===root))root=root.parent;let target=guards.find(g=>g.mesh===root);if(target){target.hp-=weapon==='rifle'?55:35;target.state=target.hp<=0?'down':'investigate';target.timer=0;if(target.hp<=0){target.mesh.visible=false;toast('HOSTILE NEUTRALIZED')}else toast('TARGET HIT')}}}
function reload(){let need=(weapon==='pistol'?12:30)-ammo[weapon],n=Math.min(need,reserve[weapon]);if(n<=0){toast('NO RESERVE AMMUNITION');return}ammo[weapon]+=n;reserve[weapon]-=n;updateAmmo();toast('RELOADED')}
function deployDrone(){if(droneMode){droneMode=false;toast('DRONE VIEW — AGENT VIEW RESTORED');return}if(!drone){drone=new THREE.Group();let core=new THREE.Mesh(new THREE.BoxGeometry(.5,.18,.5),mat(0x263b42));drone.add(core);for(const [x,z] of [[-.42,-.42],[.42,-.42],[-.42,.42],[.42,.42]]){let arm=cube(0,0,0,.65,.035,.05,0x27353a);arm.position.set(x,0,z);drone.add(arm);let rotor=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.025,12),mat(0x9bd8df));rotor.position.set(x*1.45,.12,z*1.45);drone.add(rotor)}scene.add(drone)}drone.position.copy(agent.position).add(new THREE.Vector3(0,droneAltitude,-1));droneMode=true;toast('RECON DRONE DEPLOYED')}
function droneMove(e){if(!droneMode||!drone)return;drone.position.x+=move.x*.13;drone.position.z+=move.y*.13;drone.position.y=THREE.MathUtils.clamp(drone.position.y+e,-2+1,22)}
// UI actions.
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();const a=b.dataset.action;if(a==='interact')interact();if(a==='jump'&&agent.position.y<.05)agent.userData.vy=.2;if(a==='crouch'){crouched=!crouched;torso.scale.y=crouched?.72:1;torso.position.y=crouched?1.25:1.4;head.position.y=crouched?1.75:2.05;toast(crouched?'CROUCHING':'STANDING')}if(a==='aim'){aiming=!aiming;camera.fov=aiming?42:62;camera.updateProjectionMatrix();toast(aiming?'AIM MODE':'AIM RELEASED')}if(a==='shoot')fire();if(a==='reload')reload();if(a==='weapon')swapWeapon();if(a==='drone')deployDrone();if(a==='drone-up')droneMove(.7);if(a==='drone-down')droneMove(-.7)}));
$('#pause-btn').onclick=()=>{paused=true;$('#pause-screen').classList.remove('hidden')};$('#resume-btn').onclick=()=>{paused=false;$('#pause-screen').classList.add('hidden')};
$('#close-panel').onclick=()=>$('#panel').classList.add('hidden');document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
function openPanel(name){const p=$('#panel'),c=$('#panel-content');$('#panel-title').textContent=name.toUpperCase();p.classList.remove('hidden');c.innerHTML='';
 if(name==='missions')c.innerHTML=missions.map(m=>`<article class="mission-card"><span class="tag">MISSION 0${m.id} · ${completed.includes(m.id)?'COMPLETED':m.id===1?'AVAILABLE':'LOCKED'}</span><h3>${m.name}</h3><p>${m.desc}</p>${completed.includes(m.id)?'<b>ARCHIVED FILE ✓</b>':m.id===1?'<button class="primary" id="start-mission">START MISSION</button>':'<span>Complete previous mission first.</span>'}</article>`).join('');
 if(name==='satellite')c.innerHTML=`<p>TACTICAL RECON FEED · ENEMIES ARE APPROXIMATE LIVE POSITIONS</p><div class="map-screen"><span class="map-pin" style="left:48%;top:52%"></span>${guards.filter(g=>g.mesh.visible).map(g=>`<span class="map-pin enemy" style="left:${Math.max(4,Math.min(92,50+g.mesh.position.x))}%;top:${Math.max(5,Math.min(90,50+g.mesh.position.z))}%"></span>`).join('')}</div><p>Blue: Agent Owen · Red: hostile patrols. Close the overlay to return to the same field position.</p>`;
 if(name==='gear')c.innerHTML=`<div class="gear-card"><h3>SERVICE PISTOL</h3><p>12-round sidearm · lower rate of fire</p><button id="equip-pistol">EQUIP PISTOL</button></div><div class="gear-card"><h3>ASSAULT RIFLE</h3><p>30-round magazine · faster fire · higher damage</p><button id="equip-rifle">EQUIP RIFLE</button></div><div class="gear-card"><h3>RECON DRONE</h3><p>Deploy a controllable aerial camera from the field controls.</p><button id="equip-drone">DEPLOY DRONE</button></div><div class="gear-card"><h3>FIELD GADGETS</h3><p>Smoke, medkit, binoculars and night vision are reserved for future systems.</p></div>`;
 if(name==='audio')audioPanel(c);
}
$('#panel').addEventListener('click',e=>{if(e.target.id==='start-mission'){$('#panel').classList.add('hidden');toast('MISSION 01 ACTIVE')}if(e.target.id==='equip-pistol'){weapon='pistol';updateAmmo();toast('PISTOL EQUIPPED')}if(e.target.id==='equip-rifle'){weapon='rifle';updateAmmo();toast('RIFLE EQUIPPED')}if(e.target.id==='equip-drone'){deployDrone();$('#panel').classList.add('hidden')}});

// Audio Lab: audio files play directly; video audio can be captured in real time when the browser exposes captureStream().
let userAudio=null,video=null,recorder=null,recordedChunks=[],audioObjectUrl=null;
function audioPanel(c){c.innerHTML=`<p>Import an audio file, or select a video and capture its audio track in real time. Extraction is limited by browser codecs, CORS and captureStream support.</p><div class="audio-row"><label>AUDIO FILE <input id="audio-file" type="file" accept="audio/*"></label></div><div class="audio-row"><label>VIDEO FILE <input id="video-file" type="file" accept="video/*"></label></div><div class="audio-row"><button id="capture-start" class="primary">START VIDEO AUDIO CAPTURE</button><button id="capture-stop">STOP & SAVE AUDIO</button></div><div class="audio-row"><button id="audio-play">PLAY</button><button id="audio-stop">STOP</button><label>VOLUME <input id="audio-volume" type="range" min="0" max="1" step=".05" value=".7"></label></div><p id="audio-name">No file selected.</p><audio id="lab-audio" controls></audio><video id="lab-video" controls playsinline style="display:none;max-width:100%;width:100%"></video><p id="capture-status" class="tag">VIDEO AUDIO CAPTURE SUPPORT VARIES BY BROWSER.</p>`;
 userAudio=$('#lab-audio');video=$('#lab-video');userAudio.volume=.7;
 $('#audio-file').onchange=e=>{const f=e.target.files[0];if(f){setAudioFile(f);$('#audio-name').textContent=f.name}};
 $('#video-file').onchange=e=>{const f=e.target.files[0];if(f){video.src=URL.createObjectURL(f);video.style.display='block';$('#audio-name').textContent='Video selected: '+f.name}};
 $('#audio-play').onclick=()=>userAudio.play().catch(()=>toast('PLAYBACK NEEDS A USER TAP'));$('#audio-stop').onclick=()=>{userAudio.pause();userAudio.currentTime=0};
 $('#audio-volume').oninput=e=>userAudio.volume=+e.target.value;
 $('#capture-start').onclick=startCapture;$('#capture-stop').onclick=stopCapture;
}
function setAudioFile(file){if(audioObjectUrl)URL.revokeObjectURL(audioObjectUrl);audioObjectUrl=URL.createObjectURL(file);userAudio.src=audioObjectUrl;userAudio.load();toast('AUDIO LOADED')}
function startCapture(){if(!video?.src){toast('SELECT A VIDEO FIRST');return}const capture=video.captureStream||video.mozCaptureStream;if(!capture||!window.MediaRecorder){$('#capture-status').textContent='THIS BROWSER DOES NOT SUPPORT VIDEO AUDIO CAPTURE';return}try{const stream=capture.call(video);const tracks=stream.getAudioTracks();if(!tracks.length){$('#capture-status').textContent='NO CAPTURABLE AUDIO TRACK FOUND';return}recordedChunks=[];let options={};if(MediaRecorder.isTypeSupported('audio/webm;codecs=opus'))options.mimeType='audio/webm;codecs=opus';recorder=new MediaRecorder(new MediaStream(tracks),options);recorder.ondataavailable=e=>{if(e.data.size)recordedChunks.push(e.data)};recorder.onstop=()=>{const blob=new Blob(recordedChunks,{type:recorder.mimeType||'audio/webm'});const f=new File([blob],'extracted-video-audio.webm',{type:blob.type});setAudioFile(f);$('#audio-name').textContent='Extracted audio: '+f.name;$('#capture-status').textContent='CAPTURE SAVED — USE PLAY TO LISTEN'};recorder.start();video.currentTime=0;video.play();$('#capture-status').textContent='CAPTURING VIDEO AUDIO…';}catch(err){$('#capture-status').textContent='CAPTURE FAILED: '+err.message}}
function stopCapture(){if(recorder&&recorder.state!=='inactive'){recorder.stop();video.pause()}else toast('NO ACTIVE CAPTURE')}

// Mobile joystick and desktop keyboard.
const pad=$('#move-pad'),stick=$('#stick');let pointer=null;
function setPad(e){const r=pad.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),d=Math.hypot(dx,dy),k=Math.min(1,34/(d||1));move={x:dx*k/34,y:dy*k/34};stick.style.transform=`translate(${dx*k}px,${dy*k}px)`}
function resetPad(){pointer=null;move={x:0,y:0};stick.style.transform='translate(0,0)'}
pad.onpointerdown=e=>{pointer=e.pointerId;pad.setPointerCapture(pointer);setPad(e)};pad.onpointermove=e=>{if(e.pointerId===pointer)setPad(e)};pad.onpointerup=resetPad;pad.onpointercancel=resetPad;
addEventListener('keydown',e=>{if(e.key==='w'||e.key==='ArrowUp')move.y=-1;if(e.key==='s'||e.key==='ArrowDown')move.y=1;if(e.key==='a'||e.key==='ArrowLeft')move.x=-1;if(e.key==='d'||e.key==='ArrowRight')move.x=1;if(e.key===' ')agent.userData.vy=.2;if(e.key.toLowerCase()==='e')interact();if(e.key.toLowerCase()==='r')reload();if(e.key.toLowerCase()==='q')swapWeapon()});
addEventListener('keyup',e=>{if(['w','s','a','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))move={x:0,y:0}});
const clock=new THREE.Clock(),temp=new THREE.Vector3();
function guardAI(g,dt){if(!g.mesh.visible)return;const p=g.mesh.position,dist=p.distanceTo(agent.position),facing=new THREE.Vector3(Math.sin(g.mesh.rotation.y),0,Math.cos(g.mesh.rotation.y));const toAgent=agent.position.clone().sub(p);toAgent.y=0;const angle=toAgent.length()?facing.angleTo(toAgent.clone().normalize()):Math.PI;const sees=dist< (crouched?8:17)&&angle<1.25;
 if(sees){g.state='chase';g.lastSeen=agent.position.clone();g.timer=4}else if(g.state==='chase'&&g.timer>0)g.timer-=dt;else if(g.state==='chase'){g.state='search';g.timer=3}
 if(noisePoint&&performance.now()<noiseUntil&&p.distanceTo(noisePoint)<23&&g.state==='patrol'){g.state='investigate';g.lastSeen=noisePoint.clone();g.timer=5}
 let target=null,speed=0;
 if(g.state==='patrol'){let t=performance.now()*.00035+g.phase;target=g.home.clone().add(new THREE.Vector3(Math.sin(t)*g.patrolRadius,0,Math.cos(t)*g.patrolRadius));speed=1.1}
 if(g.state==='investigate'||g.state==='search'){target=g.lastSeen||g.home;speed=g.state==='investigate'?2.2:1.1;g.timer-=dt;if(g.timer<=0){g.state='patrol';g.lastSeen=null}}
 if(g.state==='chase'){target=agent.position;speed=3.4}
 if(target){const delta=target.clone().sub(p);delta.y=0;if(delta.length()>.6){delta.normalize();p.addScaledVector(delta,speed*dt);g.mesh.rotation.y=Math.atan2(delta.x,delta.z)}}
 if(g.state==='chase'&&dist<9&&performance.now()>g.fireAt){g.fireAt=performance.now()+1200;if(Math.random()<.55){health=Math.max(0,health-5);$('#health-label').textContent=`HEALTH ${health}%` ;$('#health-fill').style.width=health+'%';if(health===0){toast('AGENT DOWN — RESTART TO RETRY');paused=true;$('#pause-screen').classList.remove('hidden')}}}
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);if(!paused){if(droneMode&&drone){drone.position.x+=move.x*7*dt;drone.position.z+=move.y*7*dt;const focus=drone.position.clone();camera.position.lerp(focus.clone().add(new THREE.Vector3(0,3,7)),.08);camera.lookAt(focus)}else{let v=new THREE.Vector3(move.x,0,move.y);if(v.lengthSq()>.01){v.normalize();yaw=Math.atan2(v.x,v.z);agent.rotation.y=yaw;agent.position.addScaledVector(v,(crouched?2:4.3)*dt)}agent.position.x=THREE.MathUtils.clamp(agent.position.x,-32,32);agent.position.z=THREE.MathUtils.clamp(agent.position.z,-32,32);agent.userData.vy=(agent.userData.vy||0)-.012;agent.position.y+=agent.userData.vy;if(agent.position.y<0){agent.position.y=0;agent.userData.vy=0}let s=Math.sin(performance.now()*.012)*.55;limbs[0].rotation.x=s;limbs[1].rotation.x=-s;limbs[2].rotation.x=-s;limbs[3].rotation.x=s;let focus=agent.position.clone().add(new THREE.Vector3(0,1.5,0)),back=new THREE.Vector3(Math.sin(yaw)*8,4.1,Math.cos(yaw)*8);camera.position.lerp(focus.clone().add(back),1-Math.pow(.001,dt));camera.lookAt(focus)}
 guards.forEach(g=>guardAI(g,dt));marker.rotation.y+=dt*.6;hud();}
 renderer.render(scene,camera)}
animate();updateAmmo();if(missionComplete){$('#mission-status').textContent='MISSION 01 · FILE RECOVERED';$('#objective-text').textContent='Briefing file secured'}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
