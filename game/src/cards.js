'use strict';
// The card grammar: forms, elemental affinities, effects, modifiers and rarity are
// orthogonal data tables. No pre-authored card catalogue is used in a run.
const ELEMENTS={
 fire:{name:'炎',en:'Ember',color:'#ff8148',rgb:'255,108,46',status:'burn'},
 ice:{name:'霜',en:'Frost',color:'#72dcff',rgb:'91,202,255',status:'freeze'},
 storm:{name:'雷',en:'Storm',color:'#c9a1ff',rgb:'170,104,255',status:'shock'},
 light:{name:'光',en:'Radiant',color:'#ffe3a0',rgb:'255,215,111',status:'bless'},
 shadow:{name:'暗',en:'Umbral',color:'#c58cdb',rgb:'171,85,207',status:'curse'},
 time:{name:'时',en:'Chronal',color:'#8be4d1',rgb:'70,224,181',status:'echo'},
 void:{name:'空',en:'Astral',color:'#a5a8ff',rgb:'117,114,255',status:'fracture'}
};
const EFFECTS={
 strike:{name:'重击',desc:n=>'造成 '+n+' 伤害',family:'offense',weight:1},
 barrage:{name:'连击',desc:n=>'连续 3 次攻击，每次 '+Math.max(1,Math.floor(n/3))+' 伤害',family:'offense',weight:1},
 summon:{name:'召唤',desc:n=>'召唤战灵，入场攻击 '+Math.max(2,Math.ceil(n/3))+'，每回合攻击 '+Math.max(2,Math.ceil(n/2))+'，持续 3 回合',family:'summon',weight:1},
 shield:{name:'屏障',desc:n=>'获得 '+n+' 护盾',family:'defense',weight:1},
 reflect:{name:'反射',desc:n=>'获得 '+n+' 护盾，并反弹下一次伤害的 50%',family:'defense',weight:1},
 heal:{name:'复苏',desc:n=>'恢复 '+Math.max(2,Math.floor(n*.7))+' 生命',family:'defense',weight:.8},
 burn:{name:'灼蚀',desc:n=>'造成 '+Math.ceil(n*.45)+' 伤害，施加 3 回合灼蚀',family:'offense',weight:.8},
 freeze:{name:'凝滞',desc:n=>'造成 '+Math.ceil(n*.45)+' 伤害，下次敌方攻击减半',family:'control',weight:.8},
 siphon:{name:'汲魂',desc:n=>'造成 '+Math.ceil(n*.65)+' 伤害，恢复实际伤害的 60%',family:'offense',weight:.8},
 shatter:{name:'破界',desc:n=>'驱散敌方护盾，再造成 '+Math.ceil(n*.75)+' 伤害',family:'offense',weight:1},
 rewind:{name:'回溯',desc:n=>'恢复上次所受伤害，最多 '+n+'；解除灼蚀',family:'defense',weight:1},
 mirror:{name:'镜映',desc:n=>'复制敌方预告行动为可用卡牌（最多 6 张手牌）',family:'special',weight:1},
 energy:{name:'聚能',desc:n=>'返还 1 能量，并使下张牌强化 '+Math.max(2,Math.floor(n*.45)),family:'special',weight:.8},
 amplify:{name:'共鸣',desc:n=>'下张非共鸣牌强化 '+Math.ceil(n*.8)+'，获得 2 护盾',family:'special',weight:1},
 dispel:{name:'放逐',desc:n=>'放逐敌方最强召唤物；若无召唤物则造成 '+Math.ceil(n*.65)+' 伤害',family:'control',weight:.9},
 evolve:{name:'升格',desc:n=>'强化最强友方召唤物 +'+Math.max(2,Math.ceil(n/2))+' 攻击并延长 1 回合；无召唤物则召唤',family:'summon',weight:1}
};
const FORMS=[
 {id:'knight',name:'星辉骑士',en:'Astral Knight',art:0,sprite:0,fx:'sword',actions:['strike','summon','reflect','evolve','barrage']},
 {id:'dragon',name:'巨龙',en:'Dragon',art:1,sprite:1,fx:'breath',actions:['summon','freeze','burn','strike','barrage']},
 {id:'meteor',name:'坠星',en:'Falling Star',art:2,fx:'meteor',actions:['strike','burn','shatter','barrage']},
 {id:'blade',name:'天罚神剑',en:'Judgment Blade',art:3,fx:'sword',actions:['strike','barrage','shatter','siphon']},
 {id:'wraith',name:'幽魂',en:'Wraith',art:4,sprite:3,fx:'specter',actions:['summon','siphon','freeze','dispel']},
 {id:'golem',name:'晶岩守护者',en:'Crystal Guardian',art:5,sprite:4,fx:'slam',actions:['summon','shield','reflect','evolve']},
 {id:'hourglass',name:'时砂之轮',en:'Chronal Wheel',art:6,fx:'time',actions:['rewind','freeze','energy','amplify']},
 {id:'singularity',name:'虚空奇点',en:'Singularity',art:7,fx:'vortex',actions:['shatter','dispel','siphon','strike']},
 {id:'phoenix',name:'不死焰鸟',en:'Phoenix',art:8,sprite:2,fx:'phoenix',actions:['summon','heal','burn','evolve']},
 {id:'mirror',name:'幻镜',en:'Mirror',art:9,fx:'mirror',actions:['mirror','reflect','amplify','freeze']},
 {id:'wolf',name:'灵狼',en:'Spirit Wolf',art:10,sprite:5,fx:'specter',actions:['summon','barrage','siphon','strike']},
 {id:'obelisk',name:'极光方碑',en:'Aurora Obelisk',art:11,fx:'beam',actions:['shield','energy','amplify','heal','strike']}
];
const TRAITS=[
 {id:'keen',name:'锋锐',en:'Keen',text:'+2 基础威力',power:2},
 {id:'echo',name:'双相',en:'Echo',text:'附加 2 伤害',bonus:'echo'},
 {id:'warded',name:'守誓',en:'Warded',text:'附加 3 护盾',bonus:'ward'},
 {id:'vital',name:'生机',en:'Vital',text:'附加 2 治疗',bonus:'heal'},
 {id:'charged',name:'蓄势',en:'Charged',text:'下一张牌 +2 威力',bonus:'charge'},
 {id:'chaos',name:'混沌',en:'Chaotic',text:'威力随机 +0~4',bonus:'chaos'},
 {id:'swift',name:'迅捷',en:'Swift',text:'降低 1 费（最低 1）；基础威力降低 1',cost:-1,power:-1},
 {id:'pure',name:'原初',en:'Prime',text:'+1 基础威力',power:1}
];
const RARITIES=[
 {name:'普通',en:'Common',color:'#a7bac7',boost:0},
 {name:'稀有',en:'Rare',color:'#79d9ff',boost:1},
 {name:'史诗',en:'Epic',color:'#d4a7ff',boost:3},
 {name:'传说',en:'Legendary',color:'#ffce72',boost:5}
];
const REACTIONS={
 'fire-ice':{name:'蒸汽爆裂',en:'Steam Burst',bonus:'strike',n:5},
 'ice-storm':{name:'超导',en:'Superconduct',bonus:'shatter',n:4},
 'storm-fire':{name:'雷炎风暴',en:'Thunderfire',bonus:'barrage',n:6},
 'light-shadow':{name:'日蚀',en:'Eclipse',bonus:'siphon',n:7},
 'shadow-light':{name:'黄昏反转',en:'Twilight',bonus:'heal',n:6},
 'time-void':{name:'时空裂隙',en:'Rift',bonus:'amplify',n:4},
 'void-time':{name:'逆时空',en:'Reversal',bonus:'rewind',n:6},
 'fire-storm':{name:'太阳风暴',en:'Solar Storm',bonus:'strike',n:5},
 'ice-light':{name:'冰晶圣殿',en:'Crystal Temple',bonus:'shield',n:6},
 'void-shadow':{name:'深渊共鸣',en:'Abyss',bonus:'siphon',n:6}
};
class RNG{
 constructor(seed){this.s=seed>>>0||1}
 next(){this.s=(Math.imul(this.s,1664525)+1013904223)>>>0;return this.s/4294967296}
 pick(xs){return xs[Math.floor(this.next()*xs.length)]}
 int(a,b){return a+Math.floor(this.next()*(b-a+1))}
}
let sequence=0;
function generateCard(rng,options={}){
 const keys=Object.keys(ELEMENTS);
 const element=options.element||rng.pick(keys);
 const forms=options.family?FORMS.filter(f=>f.actions.some(a=>EFFECTS[a].family===options.family)):FORMS;
 const form=options.form?FORMS.find(f=>f.id===options.form):rng.pick(forms.length?forms:FORMS);
 const possible=options.family?form.actions.filter(a=>EFFECTS[a].family===options.family):form.actions;
 const action=options.action||rng.pick(possible.length?possible:form.actions);
 const trait=rng.pick(TRAITS); const roll=rng.next();
 const rarity=options.rarity??(roll<.05?3:roll<.20?2:roll<.52?1:0);
 const baseCost=options.cost??(rng.next()<.51?1:2);
 const cost=Math.max(1,baseCost+(trait.cost||0));
 const skill=Math.max(3,baseCost*4+3+RARITIES[rarity].boost+(trait.power||0)+rng.int(-1,1));
 const name=ELEMENTS[element].name+'·'+trait.name+form.name;
 return {id:++sequence,element,form:form.id,action,trait:trait.id,rarity,cost,power:skill,name,parts:[],fusion:false};
}
function getForm(c){return FORMS.find(f=>f.id===c.form)}
function getTrait(c){return TRAITS.find(t=>t.id===c.trait)}
function reactionBetween(a,b){
 if(!a||a===b)return null;
 return REACTIONS[a+'-'+b]||{name:'元素交织',en:'Weave',bonus:'strike',n:2};
}
function fuseCards(a,b){
 const main=a.power>=b.power?a:b,other=main===a?b:a;
 const bonus=Math.max(2,Math.floor(other.power*.85));
 return {...main,id:++sequence,name:ELEMENTS[a.element].name+ELEMENTS[b.element].name+'·'+getForm(main).name+'融合',element:a.element,element2:b.element,rarity:Math.min(3,Math.max(a.rarity,b.rarity)+1),cost:Math.max(a.cost,b.cost),power:main.power+3,parts:[{action:other.action,power:bonus,element:other.element,form:other.form}],fusion:true};
}
function cardDescription(c){
 const base=EFFECTS[c.action].desc(c.power);
 const chain=c.fusion?reactionBetween(c.element,c.element2):null;
 return base+(c.parts.length?'；'+c.parts.map(p=>EFFECTS[p.action].desc(p.power)).join('；'):'')+(chain?'；融合连动 '+chain.name+'：'+EFFECTS[chain.bonus].desc(chain.n):'')+'。'+getTrait(c).text;
}
