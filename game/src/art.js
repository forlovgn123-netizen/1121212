'use strict';
const ASSETS='assets/';
function assetURL(name){return ASSETS+name}
const ICONS={fire:'✹',ice:'❄',storm:'ϟ',light:'✦',shadow:'☾',time:'◴',void:'◈'};
const BASE_HUES=[42,200,25,275,177,190,280,28,26,245,150,240];
const ELEMENT_HUES={fire:25,ice:200,storm:275,light:46,shadow:295,time:155,void:240};
function elementHue(card){return (ELEMENT_HUES[card.element]-BASE_HUES[getForm(card).art])+'deg'}
function artifactStyle(card){
 const form=getForm(card),e=ELEMENTS[card.element];
 return '--element:'+e.color+';--glow:'+e.rgb+';--hue:'+elementHue(card)+';--rare:'+RARITIES[card.rarity].color+';--art:url('+assetURL('card-'+form.art+'.jpg')+')'+(card.parts?.length?';--art2:url('+assetURL('card-'+getForm(card.parts[0]).art+'.jpg')+');--hue2:'+elementHue(card.parts[0]):'');
}
function elementChip(el){const e=ELEMENTS[el];return '<span class="element-chip" style="--element:'+e.color+'">'+ICONS[el]+' '+e.name+' · '+e.en+'</span>'}
function spriteURL(index){return assetURL('sprite-'+index+'.png')}
function formImage(c,cls=''){return '<span class="artwork '+cls+'" style="'+artifactStyle({...c,rarity:c.rarity??0})+'"></span>'}
function showUnit(s){
 const f=getForm(s),e=ELEMENTS[s.element];
 return '<div class="summon-unit" style="--element:'+e.color+';--hue:'+elementHue(s)+'"><img draggable="false" src="'+(f.sprite!==undefined?spriteURL(f.sprite):assetURL('card-'+f.art+'.jpg'))+'" alt="" onerror="this.style.visibility=\'hidden\'"><b>'+f.name+'</b><span>⚔ '+s.attack+' · '+s.turns+'T</span></div>'
}
