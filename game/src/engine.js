'use strict';
class Battle{
 constructor(seed=Date.now()>>>0){
  this.rng=new RNG(seed);this.seed=seed;this.round=0;this.status='play';this.log=[];this.stats={damage:0,blocked:0,reactions:0,fusions:0,summons:0};this.uid=0;
  this.player=this.actor('player',80); this.enemy=this.actor('enemy',178);
  this.startRound();
 }
 actor(side,max){return{side,hp:max,max,shield:0,energy:4,amp:0,reflect:false,freeze:false,burn:0,burnTurns:0,lastHurt:0,thread:null,summons:[],hand:[]}}
 logIt(text){this.log.push(text);if(this.log.length>80)this.log.shift()}
 newCard(options={}){return generateCard(this.rng,options)}
 drawHand(side){
  const a=this[side];a.hand=[];
  if(side==='player'){
   // At least one offensive and one protecting option, with four fully random
   // drafts. The other cells may be summons, control, rituals, or any affinity.
   a.hand.push(this.newCard({family:'offense'}),this.newCard({family:'defense'}),this.newCard({family:'summon'}));
   while(a.hand.length<6)a.hand.push(this.newCard());
   for(let i=a.hand.length-1;i>0;i--){let j=this.rng.int(0,i);[a.hand[i],a.hand[j]]=[a.hand[j],a.hand[i]]}
  }else{
   a.hand.push(this.newCard({family:'offense'}),this.newCard({family:'defense'}),this.newCard({family:this.rng.pick(['offense','control','summon'])}));
   for(const c of a.hand)c.power+=4+Math.floor(this.round/3);
  }
 }
 startRound(){
  this.round++;this.player.energy=4;this.player.shield=0;this.player.thread=null;this.enemy.thread=null;this.fusedThisRound=false;
  this.drawHand('player');this.drawHand('enemy');this.enemyIndex=this.chooseEnemy();
  this.logIt('第 '+this.round+' 回合 · 敌方预告 '+this.intent.name);
 }
 get intent(){return this.enemy.hand[this.enemyIndex]}
 get pulse(){return Math.min(12,5+Math.floor(this.round/2))}
 chooseEnemy(){
  const a=this.enemy,b=this.player;let index=0,best=-999;
  a.hand.forEach((c,i)=>{
   let score=c.power+(this.rng.next()*4);
   if(EFFECTS[c.action].family==='defense')score+=a.hp<34?9:-7;
   if(c.action==='shatter') score+=b.shield*.4;
   if(c.action==='summon')score+=a.summons.length<2?5:-8;
   if(c.action==='dispel')score+=b.summons.length?6:-3;
   if(c.action==='rewind')score+=a.lastHurt>5?4:-6;
   if(score>best){best=score;index=i}
  });return index;
 }
 check(){if(this.enemy.hp<=0)this.status='win';else if(this.player.hp<=0)this.status='loss'}
 damage(a,b,n,events,element){
  n=Math.max(0,Math.round(n));
  if(a.freeze){n=Math.floor(n/2);a.freeze=false;events.push({kind:'status',side:a.side,label:'霜冻减伤'})}
  const absorbed=Math.min(b.shield,n);b.shield-=absorbed;const d=Math.min(b.hp,n-absorbed);b.hp-=d;b.lastHurt=d;
  if(a.side==='player')this.stats.damage+=d;else this.stats.blocked+=absorbed;
  events.push({kind:'damage',side:b.side,amount:d,absorb:absorbed,element});
  if(b.reflect&&n>0){b.reflect=false;const back=Math.min(a.hp,Math.floor(n*.5));a.hp-=back;if(b.side==='player')this.stats.damage+=back;events.push({kind:'damage',side:a.side,amount:back,absorb:0,element:'light'});}
  this.check();return d;
 }
 heal(a,n,events){const h=Math.min(a.max-a.hp,Math.max(0,Math.round(n)));a.hp+=h;events.push({kind:'heal',side:a.side,amount:h});return h}
 guard(a,n,events){a.shield+=Math.max(0,Math.round(n));events.push({kind:'guard',side:a.side,amount:Math.round(n)});}
 addSummon(a,c,power,events){
  let s={id:++this.uid,form:c.form,element:c.element,attack:Math.max(2,Math.ceil(power/2)),turns:3};
  if(a.summons.length>=2)a.summons.shift();a.summons.push(s);
  if(a.side==='player')this.stats.summons++;
  events.push({kind:'summon',side:a.side,unit:s});return s
 }
 applyEffect(a,b,c,n,events){
  const d=v=>this.damage(a,b,v,events,c.element);
  switch(c.action){
  case 'strike':d(n);break;
  case 'barrage':for(let i=0;i<3&&this.status==='play';i++)d(Math.max(1,Math.floor(n/3)));break;
  case 'summon':this.addSummon(a,c,n,events);d(Math.max(2,Math.ceil(n/3)));break;
  case 'shield':this.guard(a,n,events);break;
  case 'reflect':this.guard(a,n,events);a.reflect=true;break;
  case 'heal':this.heal(a,Math.max(2,Math.floor(n*.7)),events);break;
  case 'burn':d(Math.ceil(n*.45));b.burn=Math.max(b.burn,Math.max(2,Math.ceil(n*.25)));b.burnTurns=3;events.push({kind:'status',side:b.side,label:'灼蚀 3 回合'});break;
  case 'freeze':d(Math.ceil(n*.45));b.freeze=true;events.push({kind:'status',side:b.side,label:'霜冻'});break;
  case 'siphon':this.heal(a,Math.ceil(d(Math.ceil(n*.65))*.6),events);break;
  case 'shatter':if(b.shield){events.push({kind:'status',side:b.side,label:'护盾破碎'});b.shield=0}d(Math.ceil(n*.75));break;
  case 'rewind':this.heal(a,Math.min(n,a.lastHurt),events);a.lastHurt=0;a.burn=0;a.burnTurns=0;break;
  case 'mirror':{
   if(a===this.player&&a.hand.length>=6){this.guard(a,4,events);break}
   const original=b===this.enemy?this.intent:b.hand.find(Boolean);
   if(original){const clone={...original,id:++sequence,name:'镜映·'+original.name,cost:Math.max(1,original.cost),power:Math.max(3,original.power-1),parts:[]};a.hand.push(clone);events.push({kind:'status',side:a.side,label:'复制 '+getForm(clone).name})}
   else this.guard(a,4,events);
   break;}
  case 'energy':a.energy=Math.min(7,a.energy+1);a.amp+=Math.max(2,Math.floor(n*.45));events.push({kind:'status',side:a.side,label:'能量 +1'});break;
  case 'amplify':a.amp+=Math.ceil(n*.8);this.guard(a,2,events);break;
  case 'dispel':if(b.summons.length){b.summons.sort((x,y)=>y.attack-x.attack);b.summons.shift();events.push({kind:'status',side:b.side,label:'召唤物被放逐'})}else d(Math.ceil(n*.65));break;
  case 'evolve':if(a.summons.length){const s=[...a.summons].sort((x,y)=>y.attack-x.attack)[0];s.attack+=Math.max(2,Math.ceil(n/2));s.turns=Math.min(5,s.turns+1);events.push({kind:'summon',side:a.side,unit:s})}else this.addSummon(a,c,n,events);break;
  }
 }
 resolveCard(a,b,c){
  const events=[];let n=c.power;const trait=getTrait(c);
  if(a.amp&&c.action!=='amplify'){n+=a.amp;a.amp=0}
  if(trait.bonus==='chaos')n+=this.rng.int(0,4);
  const reaction=reactionBetween(a.thread,c.element);a.thread=c.element2||c.element;
  this.applyEffect(a,b,c,n,events);
  const submoves=[];
  if(c.parts.length){
   submoves.push({card:{...c,fusion:false,parts:[],name:getForm(c).name+' · 融合主式'},side:a.side,events:events.slice()});
   if(this.status==='play')for(const part of c.parts){
    const start=events.length;this.applyEffect(a,b,part,part.power,events);
    submoves.push({card:{...c,...part,fusion:false,parts:[],name:getForm(part).name+' · 融合副式'},side:a.side,events:events.slice(start)})
   }
  }
  const bonusStart=events.length;
  const internal=c.fusion?reactionBetween(c.element,c.element2):null;
  if(internal&&this.status==='play'){this.applyEffect(a,b,{...c,action:internal.bonus},internal.n,events);events.push({kind:'reaction',side:a.side,label:internal.name});if(a.side==='player')this.stats.reactions++}
  if(this.status==='play'&&reaction){this.applyEffect(a,b,{...c,action:reaction.bonus},reaction.n,events);events.push({kind:'reaction',side:a.side,label:reaction.name});if(a.side==='player')this.stats.reactions++}
  if(trait.bonus==='echo'&&this.status==='play')this.damage(a,b,2,events,c.element);
  if(trait.bonus==='ward')this.guard(a,3,events);
  if(trait.bonus==='heal')this.heal(a,2,events);
  if(trait.bonus==='charge')a.amp+=2;
  this.logIt((a.side==='player'?'你':'敌方')+'释放 '+c.name+(reaction?' · '+reaction.name:''));
  if(submoves.length){submoves.at(-1).events.push(...events.slice(bonusStart));submoves.at(-1).reaction=[reaction?.name,internal?.name].filter(Boolean).join(' · ')||null}
  this.check();return {card:c,side:a.side,events,reaction:reaction?.name||null,submoves}
 }
 play(id){
  if(this.status!=='play')return null;
  const i=this.player.hand.findIndex(c=>c.id===id);if(i<0)return null;
  const c=this.player.hand[i];if(c.cost>this.player.energy)return null;
  this.player.energy-=c.cost;this.player.hand.splice(i,1);return this.resolveCard(this.player,this.enemy,c);
 }
 fuse(idA,idB){
  if(idA===idB||this.fusedThisRound||this.player.energy<1)return null;
  const a=this.player.hand.find(c=>c.id===idA),b=this.player.hand.find(c=>c.id===idB);
  if(!a||!b||a.fusion||b.fusion)return null;
  const c=fuseCards(a,b);this.player.hand=this.player.hand.filter(c=>c!==a&&c!==b);this.player.hand.push(c);this.player.energy--;this.fusedThisRound=true;this.stats.fusions++;this.logIt('融合成功 · '+c.name);return c
 }
 summonActions(a,b){
  let list=[];
  for(const s of a.summons){
   if(this.status!=='play')break;
   const events=[];this.damage(a,b,s.attack,events,s.element);s.turns--;
   list.push({card:{name:getForm(s).name+' 追击',form:s.form,element:s.element,action:'strike',parts:[]},side:a.side,events});
  }
  a.summons=a.summons.filter(s=>s.turns>0);return list
 }
 tickBurn(a){
  if(a.burnTurns<=0||this.status!=='play')return null;
  const events=[],hurt=Math.min(a.hp,a.burn);a.hp-=hurt;a.burnTurns--;a.lastHurt=hurt;
  if(a.side==='enemy')this.stats.damage+=hurt;
  events.push({kind:'damage',side:a.side,amount:hurt,absorb:0,element:'fire'});this.check();return{card:{name:'灼蚀',form:'meteor',element:'fire',action:'burn',parts:[]},side:a.side==='enemy'?'player':'enemy',events}
 }
 endTurn(){
  if(this.status!=='play')return [];
  let moves=[];moves.push(...this.summonActions(this.player,this.enemy));
  const b=this.tickBurn(this.enemy);if(b)moves.push(b);
  if(this.status==='play'){
   this.enemy.shield=0;const c=this.intent;this.enemy.hand.splice(this.enemyIndex,1);
   moves.push(this.resolveCard(this.enemy,this.player,c));
   if(this.status==='play'){const events=[];this.damage(this.enemy,this.player,this.pulse,events,'void');moves.push({card:{name:'蚀界脉冲 · '+this.pulse,form:'singularity',element:'void',action:'strike',parts:[]},side:'enemy',events})}
   moves.push(...this.summonActions(this.enemy,this.player));
   const burn=this.tickBurn(this.player);if(burn)moves.push(burn);
  }
  if(this.round>=24&&this.status==='play'){this.status=this.player.hp/this.player.max>=this.enemy.hp/this.enemy.max?'win':'loss';this.logIt('星界收束：生命比例裁决')}
  if(this.status==='play')this.startRound();return moves
 }
}
