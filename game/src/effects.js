'use strict';
let fxSpeed=1, audioOn=true,audioContext;
const stage=()=>document.querySelector('.battlefield');
const wait=ms=>new Promise(r=>setTimeout(r,ms*fxSpeed));
function sound(kind,element){
 if(!audioOn)return;
 try{
  audioContext ||= new(window.AudioContext||window.webkitAudioContext)();
  const ctx=audioContext,t=ctx.currentTime;
  const list=kind==='meteor'?[108,62,39]:kind==='sword'?[540,230,87]:kind==='vortex'?[105,178,52]:kind==='shield'?[350,700,980]:kind==='summon'?[130,260,390]:[210,460,120];
  list.forEach((hz,i)=>{
   const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();const p=t+i*.06;
   o.type=i===0?'sawtooth':i===1?'triangle':'sine';o.frequency.setValueAtTime(hz,p);o.frequency.exponentialRampToValueAtTime(Math.max(24,hz*.36),p+.28);
   f.type='lowpass';f.frequency.setValueAtTime(1400,p);f.frequency.exponentialRampToValueAtTime(220,p+.32);
   g.gain.setValueAtTime(.0001,p);g.gain.exponentialRampToValueAtTime(.07,p+.025);g.gain.exponentialRampToValueAtTime(.0001,p+.42);
   o.connect(f);f.connect(g);g.connect(ctx.destination);o.start(p);o.stop(p+.45);
  });
  if(kind==='meteor'||kind==='slam'||kind==='sword'){
   let buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.35),ctx.sampleRate),d=buffer.getChannelData(0);
   for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(d.length*.17));
   const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
   s.buffer=buffer;f.type='lowpass';f.frequency.value=kind==='meteor'?230:1300;g.gain.value=.10;s.connect(f);f.connect(g);g.connect(ctx.destination);s.start(t+.16);
  }
 }catch(e){}
}
function particleBurst(x,y,color,count=32){
 const host=document.querySelector('#vfx');const frag=document.createDocumentFragment();
 for(let n=0;n<count;n++){let p=document.createElement('i');p.className='spark';let a=Math.random()*Math.PI*2,d=70+Math.random()*220;p.style.cssText='left:'+x+'%;top:'+y+'%;--fx:'+color+';--dx:'+Math.cos(a)*d+'px;--dy:'+Math.sin(a)*d+'px;--sz:'+(2+Math.random()*7)+'px;--time:'+(350+Math.random()*420)*fxSpeed+'ms';frag.append(p);setTimeout(()=>p.remove(),1000*fxSpeed)}
 host.append(frag)
}
function createFx(cls,style='',html=''){
 const el=document.createElement('div');el.className='fx '+cls;el.style.cssText=style;el.innerHTML=html;
 document.querySelector('#vfx').append(el);return el;
}
function pulse(side,color,kind='impact'){
 const x=side==='player'?29:71;const y=43;
 const shock=createFx('shockwave '+kind,'--fx:'+color+';left:'+x+'%;top:'+y+'%;--ms:'+600*fxSpeed+'ms');
 particleBurst(x,y,color,kind==='impact'?48:23);
 if(kind==='impact'){
  const b=stage();b?.classList.remove('shake');void b?.offsetWidth;b?.classList.add('shake');
  let flash=createFx('screen-flash','--fx:'+color+';--ms:'+350*fxSpeed+'ms');setTimeout(()=>flash.remove(),400*fxSpeed)
 }
 setTimeout(()=>shock.remove(),720*fxSpeed)
}
function floating(event){
 const side=event.side,x=side==='player'?28:72;
 if(event.kind==='damage'&&(event.amount||event.absorb)){
  const el=createFx('float-number','left:'+x+'%;top:37%;--ms:'+940*fxSpeed+'ms;--fx:'+(event.amount?'#ffab7d':'#7fe5ff'),event.amount?'−'+event.amount:'BLOCK '+event.absorb);
  setTimeout(()=>el.remove(),1000*fxSpeed);
 } else if(event.kind==='guard'||event.kind==='heal'||event.kind==='status'||event.kind==='reaction'){
  const label=event.kind==='guard'?'⬡ +'+event.amount:event.kind==='heal'?'✚ '+event.amount:event.label;
  const el=createFx('float-number minor','left:'+x+'%;top:48%;--ms:'+900*fxSpeed+'ms;--fx:'+(event.kind==='heal'?'#a9ffba':'#a8efff'),label);
  setTimeout(()=>el.remove(),1000*fxSpeed)
 }
}
async function animateMove(move){
 if(move.submoves?.length){let label=createFx('reaction-banner fusion-flare','--fx:#ffd772;--ms:'+1000*fxSpeed+'ms','FUSION OVERDRIVE <b>'+move.card.name+'</b>');await wait(650);label.remove();for(const m of move.submoves)await animateMove(m);return;}
 const c=move.card,form=getForm(c),elem=ELEMENTS[c.element],side=move.side,target=side==='player'?'enemy':'player';
 let from=side==='player'?27:73,to=side==='player'?73:27,fx=form.fx;
 const defense=['shield','reflect','heal','rewind','mirror','energy','amplify'].includes(c.action);
 const cast=createFx('cast-banner','--fx:'+elem.color+';--ms:'+1100*fxSpeed+'ms','<small>'+elem.en+' · '+EFFECTS[c.action]?.name+'</small><b>'+c.name+'</b>'+(move.reaction?'<span>✦ '+move.reaction+'</span>':''));
 let seal=createFx('cast-seal','left:'+from+'%;top:49%;--fx:'+elem.color+';--ms:'+900*fxSpeed+'ms','<i></i><b>'+ICONS[c.element]+'</b>');
 sound(defense?'shield':c.action==='summon'?'summon':fx,c.element);
 // Action-specific choreography: a descending meteor, an actual traveling
 // Knight/summon sprite, a dragon breath beam, temporal clock, vortex, etc.
 let visual;
 if(defense){
  visual=createFx('defense-field '+(fx==='time'?'chrono-ring':''),'left:'+from+'%;top:43%;--fx:'+elem.color+';--ms:'+950*fxSpeed+'ms','<i></i><b>'+ICONS[c.element]+'</b>');
  await wait(400);pulse(side,elem.color,'ward');
 }else if(c.action==='summon'||c.action==='evolve'){
  const img=form.sprite!==undefined?spriteURL(form.sprite):assetURL('card-'+form.art+'.jpg');
  const gate=side==='player'?41:59;
  visual=createFx('summon-rise','left:'+gate+'%;top:43%;--fx:'+elem.color+';--hue:'+elementHue(c)+';--ms:'+970*fxSpeed+'ms','<img src="'+img+'" alt=""><div></div>');
  await wait(470);particleBurst(gate,43,elem.color,45);
  if(move.events.some(x=>x.kind==='damage'&&x.side===target)){
   visual.remove();visual=createFx('charge-attack summon-charge','--start:'+gate+'%;--end:'+to+'%;--fx:'+elem.color+';--hue:'+elementHue(c)+';--ms:'+650*fxSpeed+'ms;--flip:'+(side==='enemy'?-1:1),'<img src="'+img+'" alt=""><b class="slash"></b>');
   sound(form.fx,c.element);await wait(480);pulse(target,elem.color);
  }else pulse(side,elem.color,'ward');
 }else if(fx==='meteor'){
  visual=createFx('meteor','left:'+to+'%;top:42%;--fx:'+elem.color+';--ms:'+780*fxSpeed+'ms','<div class="meteor-tail"></div><div class="meteor-core"></div>');
  await wait(570);pulse(target,elem.color);
 }else if(fx==='vortex'){
  visual=createFx('vortex-attack','left:'+to+'%;top:43%;--fx:'+elem.color+';--ms:'+1000*fxSpeed+'ms','<i></i><i></i><i></i><b></b>');
  await wait(600);pulse(target,elem.color);
 }else if(fx==='breath'||fx==='beam'){
  const img=form.sprite!==undefined?spriteURL(form.sprite):assetURL('card-'+form.art+'.jpg');
  visual=createFx('dragon-cast','left:'+from+'%;top:40%;--fx:'+elem.color+';--ms:'+1000*fxSpeed+'ms;--flip:'+(side==='enemy'?-1:1),'<img src="'+img+'"><div class="beam-ray"></div>');
  await wait(560);pulse(target,elem.color);
 }else if(fx==='sword'&&form.sprite===undefined){
  visual=createFx('blade-projectile','--start:'+from+'%;--end:'+to+'%;--fx:'+elem.color+';--ms:'+650*fxSpeed+'ms;--flip:'+(side==='enemy'?-1:1),'<div class="blade-core"></div><i></i>');
  await wait(460);pulse(target,elem.color);
 }else{
  const img=form.sprite!==undefined?spriteURL(form.sprite):assetURL('card-'+form.art+'.jpg');
  visual=createFx('charge-attack '+(fx==='sword'?'sword-charge':fx==='phoenix'?'phoenix-dive':fx==='slam'?'golem-slam':'specter-charge'),'--start:'+from+'%;--end:'+to+'%;--fx:'+elem.color+';--ms:'+650*fxSpeed+'ms;--flip:'+(side==='enemy'?-1:1),'<img src="'+img+'" alt=""><b class="slash"></b>');
  await wait(470);pulse(target,elem.color);
 }
 for(let i=0;i<move.events.length;i++){
  floating(move.events[i]);if(move.events[i].kind==='damage'&&i>0&&c.action==='barrage'){particleBurst(to,43,elem.color,16);await wait(100)}
 }
 if(move.reaction){const r=createFx('reaction-banner','--fx:'+elem.color+';--ms:'+1050*fxSpeed+'ms','ELEMENTAL REACTION <b>'+move.reaction+'</b>');setTimeout(()=>r.remove(),1100*fxSpeed)}
 if(c.fusion){const r=createFx('reaction-banner fusion-flare','--fx:#ffd772;--ms:'+1050*fxSpeed+'ms','FUSION OVERDRIVE <b>融合爆发</b>');setTimeout(()=>r.remove(),1150*fxSpeed)}
 await wait(440);[visual,seal,cast].forEach(e=>e?.remove())
}
