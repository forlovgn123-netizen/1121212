const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const context=vm.createContext({console});
for(const file of ['cards','engine'])vm.runInContext(fs.readFileSync('game/src/'+file+'.js','utf8'),context);
const result=vm.runInContext(`(()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 let rng=new RNG(123),names=new Set(),actions=new Set(),forms=new Set(),elems=new Set(),rarities=new Set();
 for(let i=0;i<12000;i++){let c=generateCard(rng);names.add(c.name+' '+c.action+' '+c.power+' '+c.cost+' '+c.rarity);actions.add(c.action);forms.add(c.form);elems.add(c.element);rarities.add(c.rarity);check(getForm(c).actions.includes(c.action),'invalid form/action combination');check(c.cost>=1&&c.cost<=2&&c.power>=3,'invalid cost/power');}
 check(actions.size===16&&forms.size===12&&elems.size===7&&rarities.size===4,'coverage');
 let g=new Battle(42),p=g.player;
 check(p.hand.length===6&&g.enemy.hand.length===3,'hand size');
 check(p.hand.some(c=>EFFECTS[c.action].family==='offense')&&p.hand.some(c=>EFFECTS[c.action].family==='defense'),'draft guarantees');
 let a=p.hand[0],b=p.hand[1],fusion=g.fuse(a.id,b.id);
 check(fusion&&fusion.parts.length===1&&p.energy===3&&p.hand.length===5&&g.fuse(p.hand[0].id,p.hand[1].id)===null,'fusion once per turn');
 let m=g.play(fusion.id);check(m&&m.card.fusion,'fused cast');
 const exact=new Battle(9);exact.player.shield=4;exact.enemy.freeze=true;let ev=[];
 let hit=exact.damage(exact.enemy,exact.player,12,ev,'ice');check(hit===2&&exact.player.hp===78&&exact.player.shield===0,'freeze and shield');
 exact.addSummon(exact.player,{form:'knight',element:'light'},10,ev);let s=exact.player.summons[0];check(s.attack===5&&s.turns===3,'summon creation');
 let enemyHp=exact.enemy.hp;exact.summonActions(exact.player,exact.enemy);check(exact.enemy.hp===enemyHp-5&&s.turns===2,'summon attack');
 function play(seed,weak=false){
  const game=new Battle(seed);let turns=0;
  while(game.status==='play'&&turns++<24){
   if(!weak){
    let limit=0;
    while(game.player.energy>0&&limit++<12&&game.status==='play'){
     const a=game.player,b=game.enemy,need=a.hp<40;
     const options=a.hand.filter(c=>c.cost<=a.energy).map(c=>{
      let w={offense:1,defense:need?.95:.38,control:.8,summon:a.summons.length<2?1.45:.4,special:.40}[EFFECTS[c.action].family];
      if(c.action==='heal'&&a.hp>75)w=.03;
      if(c.action==='rewind'&&a.lastHurt<3)w=.04;
      if(c.action==='shield'||c.action==='reflect')w=a.shield<8?.64:.12;
      if(c.action==='mirror')w=.1;
      if(c.action==='energy')w=1.1;
      return {c,rank:c.power*w/c.cost+(reactionBetween(a.thread,c.element)?2:0)}
     }).sort((x,y)=>y.rank-x.rank);
     if(!options.length)break;game.play(options[0].c.id)
    }
   }
   game.endTurn()
  }
  return {seed,status:game.status,round:game.round,player:game.player.hp,enemy:game.enemy.hp,stats:game.stats};
 }
 let runs=Array.from({length:40},(_,i)=>play(i+1)),loss=play(42,true);
 check(runs.filter(x=>x.status==='win').length>=10,'reasonable winning strategy');
 check(loss.status==='loss','weak strategy loses');
 return {generatedDistinct:names.size,actions:actions.size,forms:forms.size,elements:elems.size,rarities:rarities.size,wins:runs.filter(x=>x.status==='win').length,losses:runs.filter(x=>x.status==='loss').length,example:runs[0],loss};
})()`,context);
console.log(JSON.stringify(result,null,2));
