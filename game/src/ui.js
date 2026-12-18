'use strict';
const app=document.querySelector('#app'),modal=document.querySelector('#modal');
let battle=null,screen='title',busy=false,lockFusion=false,fusionPicks=[],currentSeed=0,detail=null;
let soundEnabled=true,fast=false;
const eName=(element)=>ELEMENTS[element].name;
function escapeHTML(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function cardMarkup(c,idx,enemy=false){
 const e=ELEMENTS[c.element],f=getForm(c),r=RARITIES[c.rarity],trait=getTrait(c),fn=EFFECTS[c.action];
 let off=!enemy&&c.cost>battle.player.energy, selected=fusionPicks.includes(c.id),intent=enemy&&idx===battle.enemyIndex;
 const reaction=!enemy?reactionBetween(battle.player.thread,c.element):null;
 return '<button type="button" class="spell-card '+(enemy?'enemy-card ':'')+(intent?'intent-card ':'')+(off?'unaffordable ':'')+(selected?'fusion-selected ':'')+(c.fusion?'fused-card ':'')+'" style="'+artifactStyle(c)+'" '+(enemy?'data-enemy="'+c.id+'"':'data-card="'+c.id+'"')+' data-action="'+c.action+'" data-power="'+c.power+'" data-element="'+c.element+'" data-cost="'+c.cost+'" aria-label="'+escapeHTML(c.name)+' '+escapeHTML(cardDescription(c))+'">'+
 '<div class="card-art"><span class="card-cost">'+c.cost+'</span><span class="card-rarity">'+r.name+'</span><span class="card-element">'+ICONS[c.element]+'</span>'+(intent?'<span class="intent-tag">NEXT · 预告</span>':'')+(c.fusion?'<span class="fusion-tag">融合</span>':'')+'</div>'+
 '<div class="card-content"><div class="card-name">'+escapeHTML(c.name)+'</div><div class="card-meta">'+e.en+' / '+f.en+'</div><div class="card-effect"><b>'+fn.name+'</b> '+escapeHTML(fn.desc(c.power))+'</div>'+
 (!enemy?'<div class="card-augment">'+(c.parts.length?'＋ '+escapeHTML(EFFECTS[c.parts[0].action].desc(c.parts[0].power)) : reaction?'✦ '+reaction.name+' · '+EFFECTS[reaction.bonus].name:'◆ '+trait.text)+'</div>':'')+
 (enemy?'':'<div class="card-key"><span>'+r.en+'</span><kbd>'+(idx+1)+'</kbd></div>')+'</div></button>';
}
function fighterHUD(a,name,sub){
 const bar=Math.max(0,a.hp/a.max*100);
 const status=[a.burnTurns?'灼蚀 '+a.burnTurns+'T':'',a.freeze?'霜冻':'',a.reflect?'反射':'',a.amp?'强化 +'+a.amp:''].filter(Boolean);
 return '<div class="fighter-hud '+a.side+'-hud"><div class="fighter-title"><div><small>'+sub+'</small><h2>'+name+'</h2></div><div class="hpnum">'+a.hp+'<small> / '+a.max+'</small></div></div><div class="hp-meter"><i style="width:'+bar+'%"></i></div><div class="status-list"><span>⬡ 护盾 '+a.shield+'</span>'+(status.length?status.map(x=>'<span class="status">'+x+'</span>').join(''):'')+'</div></div>';
}
function render(){
 if(screen==='title'){
  app.innerHTML='<main class="title-screen"><div class="title-wash"></div><div class="title-eyebrow"><span class="brand-mark">✦</span> THE ASTRAL WAR</div><div class="title-panel"><p class="eyebrow">程序生成 · 元素召唤 · 战术融合</p><h1>SOLSTICE</h1><h2>星 界 召 唤</h2><p class="title-description">命运随机铸造法术。用星辰、灵魂与远古战灵，粉碎蚀界之王。</p><button id="start" class="button primary title-start">开启远征 <span>ENTER THE RIFT　↵</span></button><button id="rules" class="button ghost">查看星界规则</button><div class="seed-field"><label for="seed">命运种子（可选）</label><input id="seed" type="text" maxlength="10" inputmode="numeric" placeholder="随机"></div><div class="title-bottom">7 元素 · 12 原型 · 16 技能 · 随机融合<br>完全离线 · 键盘 / 鼠标</div></div><div class="title-emblem"><img src="'+spriteURL(0)+'" alt="星辉骑士"></div><div class="title-opponent"><img src="'+spriteURL(4)+'" alt="蚀界之王"></div></main>';
 }else if(screen==='play'){
  const p=battle.player,o=battle.enemy,intent=battle.intent,e=ELEMENTS[intent.element];
  const reaction=p.thread?elementChip(p.thread):'<span class="dim">等待施法</span>';
  app.innerHTML='<main class="game"><header class="topbar"><div class="logo">✦ SOLSTICE <span>星界召唤</span></div><div class="round-label">ROUND '+String(battle.round).padStart(2,'0')+' <span>·</span> '+battle.seed.toString(16).toUpperCase()+'</div><div class="top-actions"><button id="rules" class="button small ghost">规则</button><button id="speed" class="button small ghost">'+(fast?'快进 ×3':'演出 ×1')+'</button><button id="sound" class="button small ghost">'+(soundEnabled?'♪':'静音')+'</button><button id="quit" class="button small ghost">退出</button></div></header>'+
  '<section class="battlefield"><div class="stage-overlay"></div><div class="combat-line"><div class="battle-left">'+fighterHUD(p,'晨星使者','AURORA · PLAYER')+'</div><div class="battle-right">'+fighterHUD(o,'蚀界之王','ECLIPSE · BOSS')+'</div></div>'+
  '<div class="hero team-player"><div class="foot-aura"></div><img src="'+spriteURL(0)+'" alt="晨星使者"></div><div class="hero team-enemy"><div class="foot-aura"></div><img src="'+spriteURL(4)+'" alt="蚀界之王"></div>'+
  '<div class="unit-row units-player">'+p.summons.map(showUnit).join('')+'</div><div class="unit-row units-enemy">'+o.summons.map(showUnit).join('')+'</div>'+
  '<div class="enemy-forecast" style="--element:'+e.color+'"><span class="forecast-label">ENEMY INTENT · 敌人预告</span><b>'+escapeHTML(intent.name)+'</b><span>'+escapeHTML(EFFECTS[intent.action].desc(intent.power))+'</span><small>额外蚀界脉冲 '+battle.pulse+' 伤害 · '+escapeHTML(getTrait(intent).text)+'</small></div><div class="enemy-hand"><span class="hand-label">敌方明牌 / ENEMY HAND</span><div class="enemy-card-row">'+o.hand.map((c,i)=>cardMarkup(c,i,true)).join('')+'</div></div>'+
  '<div class="battle-feed"><span class="feed-dot"></span>'+escapeHTML(battle.log.at(-1)||'战斗开始')+'</div></section>'+
  '<section class="command"><div class="control-bar"><div class="energy"><small>ENERGY / 能量</small><div class="pips">'+Array.from({length:7},(_,i)=>'<i class="'+(i<p.energy?'active':'')+(i>=4?' extra':'')+'"></i>').join('')+'<b>'+p.energy+'</b></div></div><div class="element-link"><small>REACTION / 连击</small>'+reaction+(p.amp?' <b>+ '+p.amp+' 威力</b>':'')+'</div><div class="fusion-hint">'+(lockFusion?'选择两张不同的牌 · '+fusionPicks.length+'/2':battle.fusedThisRound?'本回合融合已使用':'融合：消耗 1 能量，合并两张手牌')+'</div><button id="fusion" class="button '+(lockFusion?'selected':'fusion-button')+'" '+(busy||battle.fusedThisRound||p.energy<1?'disabled':'')+'>✦ '+(lockFusion?'取消融合':'融合')+' <kbd>F</kbd></button><button id="end" class="button primary" '+(busy?'disabled':'')+'>结束回合 <kbd>SPACE</kbd></button></div>'+
  '<div class="player-hand">'+(p.hand.length?p.hand.map((c,i)=>cardMarkup(c,i)).join(''):'<div class="empty-hand">本回合牌已用尽 · 结束回合</div>')+'</div><div class="command-footer"><span>手牌 '+p.hand.length+'/6　·　召唤物 '+p.summons.length+'/2</span><span>1–6 施放　F 融合　Space 结束　右键查看</span></div></section></main>';
  if(busy)app.classList.add('busy');else app.classList.remove('busy');
 }else{
  const win=screen==='win';
  app.innerHTML='<main class="result '+screen+'"><div class="result-image"><img src="'+spriteURL(win?0:4)+'" alt=""></div><div class="result-content"><p class="eyebrow">THE ASTRAL WAR · '+(win?'ASCENSION':'ECLIPSE')+'</p><h1>'+ (win?'VICTORY':'DEFEAT')+'</h1><h2>'+ (win?'星界加冕':'光明陨落')+'</h2><p>'+(win?'蚀界之王已溃败。命运星辰重新归位。':'蚀界吞没了你的力量，再度进入裂隙改写命运。')+'</p><div class="stats">'+[['回合',battle.round],['伤害',battle.stats.damage],['连击',battle.stats.reactions],['融合',battle.stats.fusions],['召唤',battle.stats.summons]].map(x=>'<div><small>'+x[0]+'</small><b>'+x[1]+'</b></div>').join('')+'</div><button id="start" class="button primary">开启新远征 <span>↵</span></button><button id="quit" class="button ghost">返回标题</button></div></main>';
 }
}
function startGame(seed){
 if(busy)return;const entered=document.querySelector('#seed')?.value.trim();if(entered&&/^\d{1,10}$/.test(entered))seed=Number(entered)>>>0;currentSeed=Number.isInteger(seed)?seed>>>0:(Date.now()^Math.floor(Math.random()*0xffffffff))>>>0;
 battle=new Battle(currentSeed);screen='play';lockFusion=false;fusionPicks=[];modal.replaceChildren();render();
}
function closeModal(){modal.replaceChildren();detail=null}
function showRules(){
 modal.innerHTML='<div class="shade"><section class="modal-pane"><button class="button ghost close" id="close">关闭 / ESC</button><p class="eyebrow">ASTRAL CODEX</p><h2>星界规则</h2><div class="rules-grid"><article><h3>01 · 命运铸牌</h3><p>每回合生成 6 张手牌。元素、载体、技能、稀有度、词条和数值按规则随机排列。至少提供一张攻击、一张防御与一张召唤类牌。</p></article><article><h3>02 · 阅读预告</h3><p>敌人从三张公开卡牌中选定一张，提前揭示给你。敌方还会释放可预知的蚀界脉冲。用 4 点能量施法，选择攻击、防御或控制。</p></article><article><h3>03 · 元素联动</h3><p>同回合不同元素相邻触发连击。特定顺序有特殊连击，其他元素组合获得 2 伤害。</p></article><article><h3>04 · 融合</h3><p>每回合一次，消耗 1 能量选择两张非融合牌。较强牌负责主体，另一张提供 85% 威力的副技能，并触发双元素融合连动。融合牌仍需支付两牌中较高的费用。</p></article><article><h3>05 · 战灵</h3><p>每方最多保留 2 个召唤物，多数召唤牌会立刻发动入场攻击；回合末继续自动攻击，通常持续 3 回合。放逐或升格可改变战灵。</p></article><article><h3>06 · 终结</h3><p>生命归零即结束。护盾下一己方行动时清除，灼蚀持续，凝滞削弱下一攻击。24 回合后按剩余生命比例结算。</p></article></div><div class="reaction-table">'+Object.entries(REACTIONS).map(([k,v])=>'<div>'+k.split('-').map(elementChip).join(' → ')+'<b>'+v.name+'：'+EFFECTS[v.bonus].desc(v.n)+'</b></div>').join('')+'</div></section></div>';
}
function inspect(c){
 if(!c)return;detail=c;
 const f=getForm(c),r=RARITIES[c.rarity],t=getTrait(c);
 modal.innerHTML='<div class="shade"><section class="modal-pane inspect"><button id="close" class="button ghost close">关闭 / ESC</button><div class="inspect-art" style="'+artifactStyle(c)+'"></div><div class="inspect-copy"><p class="eyebrow">'+r.en+' · '+r.name+' · '+f.en+'</p><h2>'+escapeHTML(c.name)+'</h2>'+elementChip(c.element)+(c.element2?' '+elementChip(c.element2):'')+'<h3>能量 '+c.cost+'　威力 '+c.power+'</h3><p>'+escapeHTML(cardDescription(c))+'</p><p>词条：'+t.name+' / '+t.en+'</p></div></section></div>';
}
function toggleFusion(){
 if(busy||battle.fusedThisRound||battle.player.energy<1)return;
 lockFusion=!lockFusion;fusionPicks=[];render();
}
async function chooseCard(id){
 if(busy||screen!=='play')return;
 const c=battle.player.hand.find(x=>x.id===id);if(!c)return;
 if(lockFusion){
  if(c.fusion)return;
  if(fusionPicks.includes(id))fusionPicks=fusionPicks.filter(x=>x!==id);else fusionPicks.push(id);
  if(fusionPicks.length===2){let merged=battle.fuse(...fusionPicks);lockFusion=false;fusionPicks=[];render();if(merged){const fx=createFx('reaction-banner fusion-flare','--fx:#ffcf72;--ms:1100ms','FUSION COMPLETE <b>'+merged.name+'</b>');sound('summon');setTimeout(()=>fx.remove(),1200)}}
  else render();return;
 }
 if(c.cost>battle.player.energy){inspect(c);return}
 busy=true;render();const move=battle.play(id);if(move)await animateMove(move);
 busy=false;if(battle.status!=='play'){screen=battle.status;document.querySelector('#vfx').replaceChildren();}render()
}
async function endRound(){
 if(busy||screen!=='play')return;busy=true;lockFusion=false;fusionPicks=[];render();
 const moves=battle.endTurn();
 for(const move of moves)await animateMove(move);
 busy=false;if(battle.status!=='play'){screen=battle.status;document.querySelector('#vfx').replaceChildren()}render()
}
app.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 if(b.id==='start')startGame();else if(b.id==='rules')showRules();else if(b.id==='quit'&&!busy){screen='title';render()}else if(b.id==='sound'){soundEnabled=!soundEnabled;audioOn=soundEnabled;render()}else if(b.id==='speed'){fast=!fast;fxSpeed=fast?.3:1;render()}else if(b.id==='fusion')toggleFusion();else if(b.id==='end')endRound();else if(b.dataset.card)chooseCard(Number(b.dataset.card));else if(b.dataset.enemy)inspect(battle.enemy.hand.find(c=>c.id===Number(b.dataset.enemy)))
});
app.addEventListener('contextmenu',event=>{const b=event.target.closest('[data-card],[data-enemy]');if(!b)return;event.preventDefault();inspect((b.dataset.card?battle.player.hand:battle.enemy.hand).find(c=>c.id===Number(b.dataset.card||b.dataset.enemy)))});
modal.addEventListener('click',e=>{if(e.target.id==='close'||e.target.classList.contains('shade'))closeModal()});
document.addEventListener('keydown',e=>{
 if(e.repeat)return;if(modal.innerHTML){if(e.key==='Escape')closeModal();return;}
 if(screen==='play'){if(/^[1-6]$/.test(e.key)){e.preventDefault();const c=battle.player.hand[Number(e.key)-1];if(c)chooseCard(c.id)}else if(e.key.toLowerCase()==='f'){e.preventDefault();toggleFusion()}else if(e.code==='Space'){e.preventDefault();endRound()}}
 else if(e.key==='Enter')startGame()
});
render();
