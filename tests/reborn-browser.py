"""Real gameplay through visible page controls in offline Chromium. No forced state."""
from pathlib import Path
import os,sys,json
from PIL import Image
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'screenshots'
out.mkdir(parents=True,exist_ok=True)
evidence=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else out.parent/'effects-preview'
evidence.mkdir(parents=True,exist_ok=True)
chrome=os.environ.get('SOLSTICE_CHROME')
trace=[]
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':chrome} if chrome else {}),headless=True,args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1,offline=True)
 page=ctx.new_page();errors=[];requests=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r:requests.append(r.url))
 def snap(path,quality=79):
  page.mouse.move(2,2)
  page.screenshot(path=str(path),type='jpeg',quality=quality)
  with Image.open(path) as im:assert im.size==(1280,720)
  assert path.stat().st_size<=262144,(str(path),path.stat().st_size)
  trace.append({'screenshot':path.name,'bytes':path.stat().st_size})
 def wait_idle():
  page.wait_for_function("!document.querySelector('#app').classList.contains('busy') || !!document.querySelector('.result')",timeout=25000)
 def get_seed(seed):
  page.goto((root/'game/index.html').as_uri())
  page.locator('#seed').fill(str(seed));page.locator('#start').click()
  assert page.locator('.player-hand .spell-card').count()==6
  assert page.locator('.enemy-card').count()==3
 def current():return 'win' if page.locator('.result.win').count() else 'loss' if page.locator('.result.loss').count() else 'play'
 def energy():return int(page.locator('.pips b').inner_text())
 def card_info():
  cards=[]
  for c in page.locator('.player-hand .spell-card').all():
   cards.append(dict(id=c.get_attribute('data-card'),action=c.get_attribute('data-action'),element=c.get_attribute('data-element'),power=int(c.get_attribute('data-power')),cost=int(c.get_attribute('data-cost')),name=c.locator('.card-name').inner_text()))
  return cards
 meteor_captured=False
 def click_card(card):
  global meteor_captured
  if not meteor_captured and '坠星' in card['name']:
   was_fast=page.locator('#speed').inner_text()=='快进 ×3'
   if was_fast:page.locator('#speed').click()
   page.locator('[data-card="'+card['id']+'"]').click()
   page.wait_for_selector('.meteor',timeout=3000);page.wait_for_timeout(400)
   snap(evidence/'meteor-descent.jpg',73)
   page.wait_for_timeout(190);snap(evidence/'meteor-impact.jpg',73)
   wait_idle()
   if was_fast and current()=='play':page.locator('#speed').click()
   meteor_captured=True;trace.append({'play':card['name'],'action':card['action'],'effect_capture':True});return
  page.locator('[data-card="'+card['id']+'"]').click();trace.append({'play':card['name'],'action':card['action']});wait_idle()
 def hp(selector):return int(page.locator(selector+' .hpnum').inner_text().split('/')[0])
 def score(c,hpval,shield,units,thread):
  action=c['action']
  family={'strike':'offense','barrage':'offense','summon':'summon','shield':'defense','reflect':'defense','heal':'defense','burn':'offense','freeze':'control','siphon':'offense','shatter':'offense','rewind':'defense','mirror':'special','energy':'special','amplify':'special','dispel':'control','evolve':'summon'}[action]
  weights={'offense':1,'defense':.95 if hpval<40 else .38,'control':.8,'summon':1.45 if units<2 else .4,'special':.4}
  w=weights[family]
  if action=='heal' and hpval>65:w=.05
  if action=='rewind':w=.15
  if action in ('shield','reflect'):w=.88 if shield<8 else .12
  if action=='mirror':w=.10
  if action=='energy':w=1.1
  if action=='freeze':w=1.05
  return c['power']*w/c['cost']+(2 if thread and thread!=c['element'] else 0)
 page.goto((root/'game/index.html').as_uri());page.wait_for_timeout(500);snap(out/'02-title.jpg')
 page.locator('#rules').click();assert page.locator('.rules-grid article').count()==6;page.keyboard.press('Escape')
 # Use an ordinary shared seed, visible on the title. This seed has a knight summon.
 get_seed(1);page.wait_for_timeout(250)
 # Capture a genuine full-speed summoning cast at its peak, then switch to fast mode.
 summon=next(c for c in card_info() if c['action']=='summon')
 page.locator('[data-card="'+summon['id']+'"]').click()
 page.wait_for_selector('.summon-rise',timeout=3000)
 page.wait_for_timeout(310)
 snap(evidence/'summoning.jpg',73)
 wait_idle();assert page.locator('.units-player .summon-unit').count()>=1
 trace.append({'summon':summon['name']})
 page.locator('#speed').click()
 assert page.locator('#speed').inner_text()=='快进 ×3'
 # Guard once before the enemy executes its forecast.
 cards=[c for c in card_info() if c['cost']<=energy()]
 if cards:click_card(max(cards,key=lambda c:score(c,hp('.player-hud'),0,1,summon['element'])))
 page.keyboard.press('Space');wait_idle()
 assert page.locator('.player-hand .spell-card').count()==6
 snap(out/'01-cover.jpg')
 # Real fusion on a later turn. Pick a 1/2-cost strong primary and a second
 # compatible card, then spend energy on the actual fused card.
 if current()=='play':
  page.locator('#fusion').click()
  cards=card_info()
  order=sorted(cards,key=lambda c:score(c,hp('.player-hud'),0,page.locator('.units-player .summon-unit').count(),None),reverse=True)
  page.locator('[data-card="'+order[0]['id']+'"]').click()
  page.locator('[data-card="'+order[1]['id']+'"]').click()
  assert page.locator('.fused-card').count()==1;snap(evidence/'fusion.jpg',73);trace.append({'fusion':page.locator('.fused-card .card-name').inner_text()})
  page.locator('.fused-card').click();wait_idle()
 # Win with adaptive decisions using the live card data and current visible stats.
 for _ in range(160):
  if current()!='play':break
  cards=[c for c in card_info() if c['cost']<=energy()]
  if not cards:
   page.locator('#end').click();trace.append({'end_round':page.locator('.round-label').inner_text()});wait_idle();continue
  health=hp('.player-hud');units=page.locator('.units-player .summon-unit').count()
  shield=int(page.locator('.player-hud .status-list span').first.inner_text().split()[-1])
  active=page.locator('.element-link .element-chip')
  thread=next((e for e in ['fire','ice','storm','light','shadow','time','void'] if active.count() and {'fire':'Ember','ice':'Frost','storm':'Storm','light':'Radiant','shadow':'Umbral','time':'Chronal','void':'Astral'}[e] in active.inner_text()),None)
  card=max(cards,key=lambda c:score(c,health,shield,units,thread));click_card(card)
 assert current()=='win',{'outcome':current(),'trace':trace[-12:]}
 snap(out/'03-victory.jpg');trace.append({'result':'win','stats':page.locator('.stats').inner_text()})
 # Start a second match and intentionally play only attacks, ignoring survival.
 page.locator('#quit').click();page.locator('#seed').fill('42');page.locator('#start').click();page.locator('#speed').click() if page.locator('#speed').inner_text()!='快进 ×3' else None
 for _ in range(24):
  if current()!='play':break
  cards=[c for c in card_info() if c['action'] in ('strike','barrage','burn','shatter') and c['cost']<=energy()]
  if cards:click_card(min(cards,key=lambda c:c['power']))
  if current()=='play':page.locator('#end').click();wait_idle()
 assert current()=='loss',current()
 snap(out/'04-defeat.jpg');trace.append({'result':'loss','stats':page.locator('.stats').inner_text()})
 assert not errors,errors
 assert all(u.startswith('file:') or u.startswith('data:') for u in requests),requests
 trace.append({'browser':b.version,'offline':True,'requests':len(requests),'nonlocal_requests':[],'page_errors':errors})
 b.close()
print(json.dumps(trace,ensure_ascii=False,indent=2))
