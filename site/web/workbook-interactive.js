import {esc,icon} from './ui.js';
import {formMatches} from './study.js';

export const exerciseKey=(id,kind)=>id+':'+kind;

const controls=(canCheck,done)=>`
  <div class="actions workbook-interactive-controls">
    <button type="submit" class="button secondary slim" name="action" value="save">Taslağı kaydet</button>
    ${canCheck
      ?`<button type="submit" class="button slim" name="action" value="check">${icon('check')} Cevapları kontrol et</button>`
      :`<button type="submit" class="button slim" name="action" value="${done?'undo':'finish'}">${icon(done?'refresh':'check')} ${done?'Yeniden aç':'Tamamlandı olarak işaretle'}</button>`}
  </div>`;

function feedback(keys,saved,matches=formMatches){
  if(!saved?.checked)return saved?.done?'<p class="small workbook-correct" role="status" data-workbook-feedback>Tamamlandı</p>':
    saved?'<p class="small muted" role="status" data-workbook-feedback>Taslak kaydedildi.</p>':'';
  const known=keys.filter(key=>key?.length).length;
  const correct=keys.filter((key,i)=>key?.length&&matches(saved.answers[i]||'',key,i)).length;
  return `<p class="small ${known===correct?'workbook-correct':'workbook-error'}" role="status" data-workbook-feedback>${correct} / ${known} doğru${known<keys.length?' · Diğer yanıtları kendin kontrol et.':''}</p>`;
}

const keyState=(saved,answers,index,matches=formMatches)=>saved?.checked&&saved.answers[index]&&answers?.length
  ?matches(saved.answers[index],answers,index)?'correct':'incorrect':'';

function fieldMatcher(fields){
  const clean=value=>String(value).normalize('NFC').trim().replace(/\s+/g,' ');
  return (value,answers,index)=>fields[index]?.strict?answers.some(answer=>clean(answer)===clean(value)):formMatches(value,answers);
}

export function gapExercise(id,gaps,saved,scan){
  const keys=gaps.map(gap=>gap.answers);
  const hasKey=keys.some(key=>key?.length);
  const inputs=gaps.map(({x,y,w,label},i)=>`
    <input class="workbook-inline-gap" name="answer" type="text" lang="de" maxlength="100"
      autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${esc(label||`Boşluk ${i+1}`)}"
      aria-invalid="${keyState(saved,keys[i],i)==='incorrect'}" data-result="${keyState(saved,keys[i],i)}"
      style="--x:${x*100}%;--y:${y*100}%;--w:${w*100}%"
      value="${esc(saved?.answers[i]||'')}">`).join('');
  const wrong=saved?.checked?keys.flatMap((key,i)=>keyState(saved,key,i)==='incorrect'
    ?[`<li><span>Boşluk ${i+1}</span> <strong lang="de">${esc(key.join(' / '))}</strong></li>`]:[]):[];
  return `<form class="workbook-interactive" data-workbook-activity="gaps" data-workbook-id="${esc(id)}">
    <div class="workbook-instruction"><p>Kitaptaki boşluğa dokun ve cevabını yaz.<small class="workbook-scroll-hint">Sayfayı yana kaydırabilirsin.</small></p>
    <button type="button" class="button ghost slim" data-workbook-zoom aria-pressed="false">Yakınlaştır</button></div>
    <div class="workbook-scan-scroll">${scan(inputs)}</div>
    ${controls(hasKey,saved?.done)}
    ${feedback(keys,saved)}
    ${wrong.length?`<details class="workbook-corrections" data-workbook-feedback><summary>Doğru cevapları göster</summary><ol>${wrong.join('')}</ol></details>`:''}
  </form>`;
}

export function replyExercise(id,fields,saved){
  const keys=fields.map(field=>field.answers);
  const matches=fieldMatcher(fields);
  const hasKey=keys.some(key=>key?.length);
  return `<form class="workbook-interactive" data-workbook-activity="replies" data-workbook-id="${esc(id)}">
    <p>Kitaptaki sorular için ayrılan alanları doldur.</p>
    <div class="workbook-replies">
      ${fields.map(({label},i)=>{
        const placeholder=label.indexOf('___');
        const result=keyState(saved,keys[i],i,matches);
        const input=`<input class="workbook-reply" name="answer" type="text" lang="de" maxlength="100"
          autocomplete="off" spellcheck="false" aria-label="${esc(label.replace('___','boşluk'))}"
          aria-invalid="${result==='incorrect'}" data-result="${result}" value="${esc(saved?.answers[i]||'')}">`;
        return `<label class="field" lang="de">${placeholder<0?`<span>${esc(label)}</span>${input}`:
          `<span class="workbook-sentence">${esc(label.slice(0,placeholder))}${input}${esc(label.slice(placeholder+3))}</span>`}
          ${result==='incorrect'?`<span class="small workbook-error" data-workbook-feedback>Doğru cevap · ${esc(keys[i].join(' / '))}</span>`:''}</label>`;
      }).join('')}
    </div>
    ${controls(hasKey,saved?.done)}
    ${feedback(keys,saved,matches)}
  </form>`;
}

const selection=value=>value?value.split(','):[];
const orderedSelection=values=>values.sort((a,b)=>Number(a)-Number(b)).join(',');
const pairBadge=matches=>matches.length>3?`×${matches.length}`:matches.join(', ');
const pairKeys=pairs=>pairs.left.map((_,i)=>{
  const key=pairs.answers?.[i];
  return pairs.multi&&key?.length?[orderedSelection(key.map(String))]:key?.map(String);
});
const matchingKey=(value,keys)=>keys.includes(value);

export function pairExercise(id,pairs,saved){
  const keys=pairKeys(pairs);
  const hasKey=keys.some(key=>key?.length);
  const valueAt=i=>saved?.answers[i]||'';
  return `<form class="workbook-interactive" data-workbook-activity="pairs" data-workbook-id="${esc(id)}"
    data-reuse="${Boolean(pairs.reuse)}" data-multi="${Boolean(pairs.multi)}">
    <p>${pairs.multi?'Soldaki öğeyi seç, sonra sağda ona uyan tüm karşılıklara dokun.':'Soldaki öğeye, ardından sağdaki karşılığına dokun.'}</p>
    <div class="workbook-pairs">
      <div class="workbook-pair-list" role="group" aria-label="Eşleştirilecek öğeler">
        ${pairs.left.map((text,i)=>`
          <div>
            <input type="hidden" name="answer" value="${esc(valueAt(i))}">
            <button type="button" lang="de" data-pair-left="${i}" data-result="${keyState(saved,keys[i],i,matchingKey)}" aria-pressed="false">
              <span>${esc(text)}</span><span class="workbook-pair-number" aria-hidden="true" ${valueAt(i)?'':'hidden'}>${i+1}</span>
            </button>
            ${keyState(saved,keys[i],i,matchingKey)==='incorrect'?`<span class="small workbook-error" lang="de" data-workbook-feedback>${esc(selection(keys[i][0]).map(key=>pairs.right[Number(key)]).join(' · '))}</span>`:''}
          </div>`).join('')}
      </div>
      <div class="workbook-pair-list" role="group" aria-label="Karşılıklar">
        ${pairs.right.map((text,i)=>{
          const matches=pairs.left.map((_,j)=>selection(valueAt(j)).includes(String(i))?j+1:null).filter(Boolean);
          return `<button type="button" lang="de" data-pair-right="${i}" aria-pressed="${matches.length>0}">
            <span>${esc(text)}</span><span class="workbook-pair-number" aria-hidden="true" title="${matches.join(', ')}" ${matches.length?'':'hidden'}>${pairBadge(matches)}</span>
          </button>`;
        }).join('')}
      </div>
    </div>
    <span class="small muted" data-workbook-pair-status role="status"></span>
    ${controls(hasKey,saved?.done)}
    ${feedback(keys,saved,matchingKey)}
  </form>`;
}

export function pairClick(target){
  const button=target.closest('[data-pair-left],[data-pair-right]');
  if(!button)return false;
  const form=button.closest('form');
  const left=[...form.querySelectorAll('[data-pair-left]')];
  const rightOptions=[...form.querySelectorAll('[data-pair-right]')];
  const inputs=[...form.querySelectorAll('[name="answer"]')];
  const status=form.querySelector('[data-workbook-pair-status]');
  const previous=left.findIndex(el=>el.getAttribute('aria-pressed')==='true');
  const multi=form.dataset.multi==='true';
  if(button.hasAttribute('data-pair-left')){
    left.forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    if(multi){
      const current=selection(inputs[Number(button.dataset.pairLeft)].value);
      rightOptions.forEach(el=>el.setAttribute('aria-pressed',String(current.includes(el.dataset.pairRight))));
    }
    status.textContent=multi?'Şimdi uyan karşılıkları seç.':'Şimdi karşılığını seç.';
    return true;
  }
  if(previous<0){status.textContent='Önce soldan bir öğe seç.';return true;}
  const right=button.dataset.pairRight;
  if(form.dataset.reuse!=='true'){
    const used=inputs.findIndex(input=>input.value===right);
    if(used!==previous&&used>=0)inputs[used].value='';
  }
  const selected=selection(inputs[previous].value);
  inputs[previous].value=multi?orderedSelection(selected.includes(right)?selected.filter(key=>key!==right):[...selected,right]):
    inputs[previous].value===right?'':right;
  left.forEach((el,i)=>{
    el.setAttribute('aria-pressed',String(multi&&i===previous));
    el.removeAttribute('data-result');
    el.querySelector('.workbook-pair-number').hidden=!inputs[i].value;
  });
  const current=selection(inputs[previous].value);
  for(const option of rightOptions){
    const matches=inputs.flatMap((input,i)=>selection(input.value).includes(option.dataset.pairRight)?[i+1]:[]);
    const badge=option.querySelector('.workbook-pair-number');
    badge.hidden=!matches.length;
    badge.textContent=pairBadge(matches);
    badge.title=matches.join(', ');
    option.setAttribute('aria-pressed',String(multi?current.includes(option.dataset.pairRight):Boolean(matches.length)));
  }
  status.textContent=multi?`${selection(inputs[previous].value).length} karşılık seçildi.`:
    inputs[previous].value?'Eşleştirme yapıldı.':'Eşleştirme kaldırıldı.';
  return true;
}

export function interactiveResult(region,kind,saved,values,action){
  if(kind==='paper'){
    const answers=values.flatMap(value=>{
      const mark=readMark(value);
      return mark?[JSON.stringify(mark)]:[];
    }).slice(0,60);
    return {answers,checked:false,done:action==='finish'||(action==='save'&&saved?.done===true),at:Date.now()};
  }
  const keys=kind==='pairs'&&region.pairs?pairKeys(region.pairs):
    kind==='gaps'||kind==='replies'?region[kind]?.map(field=>field.answers):null;
  if(!keys||values.length!==keys.length)return null;
  const answers=values.map(value=>value.trim().slice(0,100));
  if(kind==='pairs'&&answers.some(value=>selection(value).some(key=>!/^\d+$/.test(key)||!region.pairs.right[Number(key)])||
    (!region.pairs.multi&&selection(value).length>1)))return null;
  if(action==='check'&&!answers.some(Boolean))return null;
  const checked=action==='check'&&keys.some(key=>key?.length);
  const matches=kind==='pairs'?matchingKey:fieldMatcher(region[kind]);
  const complete=answers.every((answer,i)=>answer&&(!keys[i]?.length||matches(answer,keys[i],i)));
  const done=action==='undo'?false:checked?complete:action==='finish'?answers.every(Boolean):Boolean(saved?.done&&complete);
  return {answers,checked,done,at:Date.now()};
}

function readMark(value){
  try{
    const mark=JSON.parse(value);
    const pointValid=point=>Array.isArray(point)&&point.length===2&&point.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
    if(mark.kind==='pair'&&pointValid(mark.start)&&pointValid(mark.end))return {kind:'pair',start:mark.start,end:mark.end};
    if(mark.kind==='blank'&&pointValid(mark.start)&&typeof mark.text==='string')return {kind:'blank',start:mark.start,text:mark.text.slice(0,100)};
  }catch{}
  return null;
}
const markPosition=point=>`--x:${point[0]*100}%;--y:${point[1]*100}%`;
function paperMark(mark,index){
  const data=esc(JSON.stringify(mark));
  if(mark.kind==='pair')return `<span data-paper-mark="${data}">
    <span class="workbook-paper-point" style="${markPosition(mark.start)}" aria-hidden="true">${index+1}</span>
    <span class="workbook-paper-point" style="${markPosition(mark.end)}" aria-hidden="true">${index+1}</span></span>`;
  return `<span data-paper-mark="${data}"><input type="text" lang="de" class="workbook-inline-gap workbook-paper-gap" style="${markPosition(mark.start)}"
    maxlength="100" spellcheck="false" autocomplete="off" aria-label="Ek boşluk ${index+1}" value="${esc(mark.text)}"></span>`;
}

export function paperExercise(id,saved,scan,initial='blank'){
  const marks=(saved?.answers||[]).map(readMark).filter(Boolean);
  const tools=`<div data-paper-layer>${marks.map(paperMark).join('')}<span class="workbook-paper-point" data-paper-first hidden aria-hidden="true">•</span></div>`;
  return `<form class="workbook-interactive workbook-paper" data-workbook-activity="paper" data-workbook-id="${esc(id)}" data-paper-mode="${initial}">
    <div class="workbook-paper-tools">
      <button class="button secondary slim" type="button" data-paper-mode-button="blank" aria-pressed="${initial==='blank'}">Boşluğa yaz</button>
      <button class="button secondary slim" type="button" data-paper-mode-button="pair" aria-pressed="${initial==='pair'}">Eşleştir</button>
      <button class="button ghost slim" type="button" data-paper-undo>Son işlemi geri al</button>
      <button class="button ghost slim" type="button" data-workbook-zoom aria-pressed="false">Yakınlaştır</button>
    </div>
    <p class="small muted" data-paper-status role="status">${initial==='pair'?'Eşleştireceğin iki öğeye sırayla dokun.':'Yazmak istediğin boşluğa dokun.'}</p>
    <div class="workbook-scan-scroll" data-paper-sheet>${scan(tools)}</div>
    ${controls(false,saved?.done)}
    ${feedback([],saved)}
  </form>`;
}

export function paperValues(form){
  return [...form.querySelectorAll('[data-paper-mark]')].map(element=>{
    const mark=readMark(element.dataset.paperMark);
    if(mark?.kind==='blank')mark.text=element.querySelector('input').value;
    return JSON.stringify(mark);
  });
}

export function paperClick(event){
  const form=event.target.closest('form[data-paper-mode]');
  if(!form)return false;
  const status=form.querySelector('[data-paper-status]');
  const first=form.querySelector('[data-paper-first]');
  const instruction=()=>form.dataset.paperMode==='pair'?'Eşleştireceğin iki öğeye sırayla dokun.':'Yazmak istediğin boşluğa dokun.';
  const reset=()=>{delete first.dataset.point;first.hidden=true;status.textContent=instruction();};
  const mode=event.target.closest('[data-paper-mode-button]');
  if(mode){
    form.dataset.paperMode=mode.dataset.paperModeButton;
    form.querySelectorAll('[data-paper-mode-button]').forEach(button=>button.setAttribute('aria-pressed',String(button===mode)));
    reset();
    return true;
  }
  if(event.target.closest('[data-paper-undo]')){
    if(first.hidden)[...form.querySelectorAll('[data-paper-mark]')].pop()?.remove();
    reset();
    return true;
  }
  const sheet=event.target.closest('[data-paper-sheet] .workbook-scan');
  if(!sheet||event.target.closest('input'))return false;
  const rect=sheet.getBoundingClientRect();
  const relative=(position,origin,length)=>Math.min(.998,Math.max(.002,(position-origin)/length));
  const point=[relative(event.clientX,rect.left,rect.width),relative(event.clientY,rect.top,rect.height)].map(n=>Number(n.toFixed(4)));
  const layer=sheet.querySelector('[data-paper-layer]');
  const index=layer.querySelectorAll('[data-paper-mark]').length;
  if(index>=60){status.textContent='Bu bölümde en fazla 60 işaret eklenebilir.';return true;}
  if(form.dataset.paperMode==='blank'){
    point[0]=Math.min(.84,point[0]);
    first.insertAdjacentHTML('beforebegin',paperMark({kind:'blank',start:point,text:''},index));
    first.previousElementSibling.querySelector('input').focus({preventScroll:true});
    return true;
  }
  if(first.hidden){
    first.dataset.point=JSON.stringify(point);
    first.style.cssText=markPosition(point);
    first.hidden=false;
    status.textContent='Şimdi karşılığına dokun.';
    return true;
  }
  first.insertAdjacentHTML('beforebegin',paperMark({kind:'pair',start:JSON.parse(first.dataset.point),end:point},index));
  reset();
  status.textContent='Eşleştirme yapıldı.';
  return true;
}
