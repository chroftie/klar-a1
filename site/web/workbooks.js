import {esc,icon,button,link,pill,track,option} from './ui.js';
import {formMatches} from './study.js';
import {exerciseKey,gapExercise,replyExercise,pairExercise,paperExercise} from './workbook-interactive.js';

const publisher = {
  'menschen-11-ab':['https://www.hueber.de/media/36/Loesungen_und_Verbliste_Menschen_A1.pdf','https://www.hueber.de/reihe/menschen/lernen'],
  'menschen-11-kb':['https://www.hueber.de/media/36/Loesungen_und_Verbliste_Menschen_A1.pdf','https://www.hueber.de/reihe/menschen/lernen'],
  'menschen-12-ab':['https://www.hueber.de/media/36/Loesungen_und_Verbliste_Menschen_A1.pdf','https://www.hueber.de/reihe/menschen/lernen'],
  'menschen-12-kb':['https://www.hueber.de/media/36/Loesungen_und_Verbliste_Menschen_A1.pdf','https://www.hueber.de/reihe/menschen/lernen'],
  'einfach-11':['https://www.telc.net/fileadmin/user_upload/Downloads_Verlag/Einfach_gut/Loesungen_Hoertexte/Einfach_gut_A1.1_Loesungen_Hoertexte_KB_AB.pdf','https://www.telc.net/lehrmaterialien/downloadbereich/'],
  'einfach-12':['https://www.telc.net/fileadmin/user_upload/Downloads_Verlag/Einfach_gut/Loesungen_Hoertexte/Einfach_gut_A1.2_Loesungen_Hoertexte_KB_AB.pdf','https://www.telc.net/lehrmaterialien/downloadbereich/'],
  fit:['','https://legacy.hueber.de/fit-fuer?login=true'],
};
const external=(label,url)=>`<a class="inline-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('arrow_forward')}</a>`;

export function workbookPages(source,ref){
  return Object.entries(source.worksheets||{}).filter(([page])=>Number(page)>=ref.page&&Number(page)<=ref.endPage)
    .map(([page,sheet])=>({page:Number(page),...sheet}));
}
export function workbookRegionId(source,page,index){return `${source.id}:${page}:${index}`;}
function regionDone(region,id,responses){
  const activities=['gaps','replies','pairs'].filter(kind=>region[kind]&&!(kind==='gaps'&&region.usePreparedLayout));
  return responses[id]?.done||responses[exerciseKey(id,'paper')]?.done||
    region.usePreparedLayout&&responses[exerciseKey(id,'gaps')]?.done||
    activities.length>0&&activities.every(kind=>responses[exerciseKey(id,kind)]?.done);
}
export function workbookProgress(source,pages,responses){
  return pages.reduce((result,sheet)=>{
    result.total+=sheet.regions.length;
    result.done+=sheet.regions.filter((region,i)=>regionDone(region,workbookRegionId(source,sheet.page,i),responses)).length;
    return result;
  },{done:0,total:0});
}
export function workbookPageUrl(chapterUrl,page){return chapterUrl+'/sayfa/'+page;}
export function workbookAudioUrl(source,track){
  if(!Number.isInteger(track)||track<1||track>source.trackCount)return '';
  const level=source.id==='einfach-11'?'11':source.id==='einfach-12'?'12':null;
  return level?`./assets/audio/telc-a${level}-${track}.mp3`:'';
}

export function workbookIndex(source,pages,responses,chapterUrl){
  if(!pages.length)return '';
  const {done,total}=workbookProgress(source,pages,responses);
  const next=pages.find(sheet=>workbookProgress(source,[sheet],responses).done<sheet.regions.length)||pages[0];
  return `<section class="card" aria-labelledby="workbook-title">
    <div class="section-head"><div><h2 id="workbook-title">Kitabın tüm alıştırmaları</h2><p>Bir sayfa aç, soruları sırayla çöz ve yanıtlarını burada sakla.</p></div>
    ${link(done?'Çalışmaya dön':'İlk sayfayı aç',workbookPageUrl(chapterUrl,next.page),'arrow_forward','secondary slim')}</div>
    <div class="book-detail-progress"><div class="goal-label"><span>Kitap çalışması</span><span>${done} / ${total} bölüm</span></div>${track(done,total,'Tamamlanan kitap bölümleri')}</div>
    <div class="workbook-index">${pages.map(sheet=>{
      const pageProgress=workbookProgress(source,[sheet],responses);
      return `<a class="list-item workbook-page-link" href="${esc(workbookPageUrl(chapterUrl,sheet.page))}"><span class="grow"><strong>Sayfa ${sheet.printed}</strong><p>${pageProgress.done} / ${pageProgress.total} bölüm</p></span>${icon(pageProgress.done===pageProgress.total?'check_circle':'chevron_right')}</a>`;
    }).join('')}</div></section>`;
}

function scan(source,descriptor,alt,box=descriptor.box||[0,0,1,1],overlay=''){
  const [left,top,right,bottom]=box;
  const width=right-left, height=bottom-top;
  const aspect=width/(descriptor.ratio*height);
  const path=`./assets/workbooks/${source.id}/${descriptor.page}.webp`;
  return `<div class="workbook-scan" style="--scan-aspect:${aspect};--scan-width:${100/width}%;--scan-left:${-100*left/width}%;--scan-top:${-100*top/height}%"><img src="${esc(path)}" alt="${esc(alt)}" loading="lazy" decoding="async">${overlay}</div>`;
}

function entryForm(region,id,saved){
  const checks=region.fields;
  const fields=checks?checks.map((field,index)=>{
    const value=saved?.answers?.[index]||'';
    const correct=saved?.checked&&formMatches(value,field.answers);
    const control=field.options?`<select name="answer" lang="de" aria-label="${esc(field.label)}">${option('','Seç',!value)}${field.options.map(item=>option(item,item,item===value)).join('')}</select>`:
      `<input name="answer" lang="de" maxlength="100" value="${esc(value)}" autocomplete="off" aria-label="${esc(field.label)}">`;
    const [before,after]=field.label.split(/_{2,}/);
    return `<label class="field">${after!==undefined?`<span class="workbook-sentence" lang="de">${esc(before)}${control}${esc(field.label.slice(before.length).replace(/^_+/,''))}</span>`:
      `<span lang="de">${esc(field.label)}</span>${control}`}
      ${saved?.checked?`<span class="small ${correct?'workbook-correct':'workbook-error'}">${correct?'Doğru':`Doğru cevap · ${esc(field.answers[0])}`}</span>`:''}</label>`;
  }).join(''):`<label class="field">Yanıtın<textarea name="answer" rows="3" maxlength="450" lang="de" placeholder="Örn. 1a, 2b veya cümlen">${esc(saved?.answers?.[0]||'')}</textarea></label>`;
  const status=saved?.done?'Tamamlandı':saved?.checked?'Cevaplarını yeniden deneyebilirsin.':saved?'Kaydedildi':'';
  return `<form class="workbook-form" data-workbook-region="${esc(id)}">
    ${fields}
    <div class="actions">
      ${checks?`<button type="submit" class="button slim" name="action" value="check">${icon('check')} Cevabı kontrol et</button>`:
      `<button type="submit" class="button secondary slim" name="action" value="save">Taslağı kaydet</button><button type="submit" class="button slim" name="action" value="${saved?.done?'undo':'finish'}">${icon(saved?.done?'refresh':'check')} ${saved?.done?'Yeniden aç':'Tamamlandı olarak işaretle'}</button>`}
      ${status?`<span class="small muted" role="status">${status}</span>`:''}
    </div>
  </form>`;
}
function audioPanel(source,sheet){
  if(!source.trackCount)return '';
  const matching=sheet.tracks||[];
  const first=matching.length===1?matching[0]:0;
  const all=Array.from({length:source.trackCount},(_,index)=>index+1);
  return `<details class="card workbook-audio" ${matching.length?'open':''}><summary>Kitabın ses kayıtları</summary>
    <div class="row wrap workbook-player"><label class="field">Kitaptaki kayıt numarası<select data-workbook-track>
      ${option('','Kayıt seç',!first)}${matching.length?`<optgroup label="Bu sayfada">${matching.map(track=>option(track,`Kayıt ${track}`,first===track)).join('')}</optgroup>`:''}
      <optgroup label="Kitabın diğer kayıtları">${all.filter(track=>!matching.includes(track)).map(track=>option(track,`Kayıt ${track}`,false)).join('')}</optgroup>
    </select></label><audio data-workbook-player controls preload="none" ${first?`src="${esc(workbookAudioUrl(source,first))}"`:'hidden'} aria-label="Kitap kaydı"></audio></div>
  </details>`;
}

export function workbookSheet(source,pages,selected,responses,chapterUrl,practice,expanded){
  const index=pages.findIndex(sheet=>sheet.page===selected);
  if(index<0)return '';
  const sheet=pages[index];
  const {done,total}=workbookProgress(source,[sheet],responses);
  const [solutionUrl,audioUrl]=publisher[source.id]||[];
  const nextIncomplete=sheet.regions.findIndex((region,i)=>!regionDone(region,workbookRegionId(source,sheet.page,i),responses));
  return `${link('Kitap bölümü',chapterUrl,'arrow_back','ghost slim')}
  <section class="card workbook-heading">
    <p class="small muted">${esc(source.title)}</p><h1>Kitap sayfası ${sheet.printed}</h1>
    <div class="row wrap between"><p class="small muted">${done} / ${total} bölüm tamamlandı</p>
      <nav class="row wrap" aria-label="Kitap sayfaları">${index>0?link('Önceki sayfa',workbookPageUrl(chapterUrl,pages[index-1].page),'chevron_left','ghost slim'):''}
      ${index+1<pages.length?link('Sonraki sayfa',workbookPageUrl(chapterUrl,pages[index+1].page),'chevron_right','secondary slim'):''}</nav></div>
  </section>
  <div class="stack workbook-work">${audioPanel(source,sheet)}
    ${sheet.regions.map((region,i)=>{
      const id=workbookRegionId(source,sheet.page,i);
      const saved=responses[id];
      const done=regionDone(region,id,responses);
      const showGaps=region.gaps&&!region.usePreparedLayout;
      const savedGaps=responses[exerciseKey(id,'gaps')];
      const answerKey=region.fields||showGaps&&region.gaps.some(gap=>gap.answers?.length)||region.replies?.some(field=>field.answers?.length)||region.pairs?.answers?.some(key=>key?.length);
      const open=expanded?.startsWith(`${source.id}:${sheet.page}:`)?expanded===id:i===Math.max(0,nextIncomplete);
      const cropped=(overlay='')=>scan(source,sheet,`Kitap sayfası ${sheet.printed}, bölüm ${i+1}`,[0,region.top,1,region.bottom],overlay);
      const oldMarks=responses[exerciseKey(id,'paper')];
      const interactive=region.gaps||region.pairs||region.replies;
      return `<details class="card workbook-region" data-region="${esc(id)}" name="workbook-exercise" ${open?'open':''}>
        <summary><span><small>Bölüm ${i+1}</small><strong lang="${region.title.startsWith('Sayfa')?'tr':'de'}">${esc(region.title)}</strong></span>${done?pill('Tamamlandı','check'):answerKey?pill('Otomatik kontrol'):icon('chevron_right')}</summary>
        ${region.audio&&audioUrl&&!source.trackCount?`<p class="small">${external('Yayınevinin ses kayıtları',audioUrl)}</p>`:''}
        ${showGaps?gapExercise(id,region.gaps,savedGaps,cropped):''}
        ${!showGaps&&(region.replies||region.pairs)?cropped():''}
        ${region.replies?replyExercise(id,region.replies,responses[exerciseKey(id,'replies')]):''}
        ${region.pairs?pairExercise(id,region.pairs,responses[exerciseKey(id,'pairs')]):''}
        ${region.usePreparedLayout&&region.gaps&&savedGaps?`<details class="workbook-paper-details"><summary>Önceden kaydedilen boşluk yanıtları</summary>${gapExercise(id,region.gaps,savedGaps,cropped)}</details>`:''}
        ${oldMarks?`<details class="workbook-paper-details"><summary>Önceden eklediğin sayfa notları</summary>${paperExercise(id,oldMarks,cropped,region.mode==='pairs'?'pair':'blank')}</details>`:''}
        ${!interactive?`<div class="workbook-activity">
          ${cropped()}
          <div class="workbook-answer">
            ${entryForm(region,id,saved)}
          </div>
        </div>`:saved||region.fields&&!region.legacyCovered?`<details class="workbook-paper-details"><summary>${region.fields?'Diğer cevap alanları':'Önceden kaydedilen yanıt'}</summary>${entryForm(region,id,saved)}</details>`:''}
      </details>`;
    }).join('')}
    ${sheet.solutions?.length?`<details class="card workbook-original"><summary>Kitabın cevap anahtarı</summary>
      <div class="workbook-solutions">${sheet.solutions.map((entry,i)=>scan(source,entry,`Cevap anahtarı, bölüm ${i+1}`)).join('')}</div></details>`:''}
    <details class="card workbook-original"><summary>Sayfanın tamamını gör</summary>${scan(source,sheet,`Kitap sayfası ${sheet.printed}`)}</details>
    ${practice.length?`<details class="card workbook-original"><summary>Bu sayfanın otomatik alıştırmaları</summary>
      <div class="actions">${practice.map(task=>button(task.stem,'one-task',task.id,'play_arrow','secondary slim')).join('')}</div></details>`:''}
    <div class="row wrap between workbook-publisher">${solutionUrl?external('Yayınevinin cevap anahtarı',solutionUrl):''}${index+1<pages.length?link('Sonraki sayfa',workbookPageUrl(chapterUrl,pages[index+1].page),'chevron_right','secondary slim'):''}</div>
  </div>`;
}

export function workbookResult(region,previous,values,action){
  const answers=values.map(value=>value.trim().slice(0,region.fields?100:450));
  if(action==='undo')return {answers,checked:false,done:false,at:Date.now()};
  if(action==='check'&&region.fields&&answers.some(Boolean)){
    return {answers,checked:true,done:region.fields.every((field,i)=>formMatches(answers[i],field.answers)),at:Date.now()};
  }
  if(!region.fields&&['save','finish'].includes(action)&&(answers.some(Boolean)||action==='finish')){
    return {answers,checked:false,done:action==='finish'||Boolean(previous?.done),at:Date.now()};
  }
  return null;
}
