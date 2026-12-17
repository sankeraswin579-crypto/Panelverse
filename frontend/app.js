const state={characters:[],comics:[],paths:[],adaptations:[],movies:[],storylines:[],shelf:[],discoveries:[],query:'',universe:'All',format:'All formats',comicUniverse:'All',shelfMode:'all'};
let currentOwner='local';

const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials=n=>n.split(/\s+/).map(w=>w[0]).slice(0,2).join('');

const THEME_KEY='panelverse-theme';
const themeButton=$('#theme-toggle');
function applyTheme(theme){
  const light=theme==='light';
  document.documentElement.dataset.theme=light?'light':'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',light?'#f4f5fa':'#0c1018');
  if(themeButton){
    themeButton.textContent=light?'☾':'☼';
    themeButton.setAttribute('aria-label',light?'Switch to dark theme':'Switch to light theme');
    themeButton.title=light?'Switch to dark theme':'Switch to light theme';
  }
}
applyTheme(localStorage.getItem(THEME_KEY)==='light'?'light':'dark');
themeButton?.addEventListener('click',()=>{
  const next=document.documentElement.dataset.theme==='light'?'dark':'light';
  localStorage.setItem(THEME_KEY,next);
  applyTheme(next);
});

async function api(url,options={}){
  const headers=new Headers(options.headers||{});

  if(options.body!=null&&!headers.has('Content-Type')){
    headers.set('Content-Type','application/json');
  }

  if(!headers.has('Accept')){
    headers.set('Accept','application/json');
  }

  const response=await fetch(url,{
    ...options,
    headers,
    credentials:options.credentials||'same-origin'
  });

  const raw=await response.text();
  let payload={};

  if(raw){
    try{
      payload=JSON.parse(raw);
    }catch{
      payload={
        error:raw.slice(0,240)||'The server returned an unreadable response.'
      };
    }
  }

  if(!response.ok){
    throw Error(payload.error||`Request failed (${response.status})`);
  }

  return payload;
}

const matches=x=>!state.query||JSON.stringify(x).toLowerCase().includes(state.query.toLowerCase());

function card(p){
  const saved=state.shelf.some(x=>x.itemType==='character'&&x.itemId===p.id);

  return `<article class="character-card" data-person="${esc(p.id)}">
    <div class="portrait" data-universe="${esc(p.universe)}">
      ${p.imageUrl?`<img class="character-art" src="${esc(p.imageUrl)}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}
      <strong class="portrait-mark">${esc(initials(p.name))}</strong>
      <button class="save-button" data-save-type="character" data-save-id="${esc(p.id)}" aria-label="${saved?'Remove':'Save'} ${esc(p.name)}">${saved?'▣':'＋'}</button>
    </div>
    <div class="card-copy">
      <small class="card-kicker">${esc(p.universe.toUpperCase())} · ${esc(p.kind.toUpperCase())}</small>
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.summary)}</p>
      <div class="tag-row">${p.powers.slice(0,2).map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</div>
    </div>
  </article>`;
}

function comicCard(c){
  const saved=state.shelf.some(x=>x.itemType==='comic'&&x.itemId===c.id);

  return `<article class="comic-card">
    <div class="cover" data-u="${esc(c.universe)}" style="position:relative;overflow:hidden;isolation:isolate">
      ${c.coverUrl ? `<img class="comic-cover-image" src="${esc(c.coverUrl)}" alt="${esc(c.title)} cover" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none">` : ""}
      <span style="position:relative;z-index:1">${esc(c.title)}</span>
    </div>
    <div class="comic-copy">
      <small>${esc(c.universe.toUpperCase())} · ${esc(c.format.toUpperCase())}</small>
      ${c.coverSourceUrl&&c.coverCredit?'<small class="art-credit"><a href="'+esc(c.coverSourceUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(c.coverCredit)+' · Artwork source</a></small>':''}
      <h3>${esc(c.title)}</h3>
      <p class="creators">${esc(c.creators)}</p>
      <p>${esc(c.description)}</p>
      <div class="comic-actions">
        <a class="publisher-link" href="${esc(c.publisherUrl)}" target="_blank" rel="noreferrer">Publisher info ↗</a>
        <button class="save-inline" data-save-type="comic" data-save-id="${esc(c.id)}">${saved?'▣ Saved':'＋ Save'}</button>
      </div>
    </div>
  </article>`;
}

function renderCharacters(){
  const people=state.characters.filter(p=>
    (state.universe==='All'||p.universe===state.universe)&&matches(p)
  );

  $('#character-grid').innerHTML=people.length
    ?people.map(card).join('')
    :'<div class="loading">No characters match this search.</div>';

  $('#featured-grid').innerHTML=state.characters.slice(0,3).map(card).join('');
}

function renderComics(){
  const rows=state.comics.filter(c=>
    (state.comicUniverse==='All'||c.universe===state.comicUniverse)&&
    (state.format==='All formats'||c.format===state.format)&&matches(c)
  );

  $('#comic-grid').innerHTML=rows.length
    ?rows.map(comicCard).join('')
    :'<div class="loading">No comics match this search.</div>';
}

function pathCard(p,i,short=false){
  return `<article class="path-card">
    <div class="path-number">${String(i+1).padStart(2,'0')}</div>
    <small>${esc(p.level.toUpperCase())} · ${p.items.length} STORIES</small>
    <h3>${esc(p.title)}</h3>
    <p>${esc(p.description)}</p>
    <ol>${p.items.slice(0,short?2:undefined).map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
  </article>`;
}

function renderPaths(){
  const rows=state.paths.filter(matches);

  $('#path-grid').innerHTML=rows.length
    ?rows.map((p,i)=>pathCard(p,i)).join('')
    :'<div class="loading">No reading paths match this search.</div>';

  $('#featured-paths').innerHTML=rows.slice(0,3).map((p,i)=>pathCard(p,i,true)).join('');
}

function renderAdaptations(){
  const rows=state.adaptations.filter(matches);

  $('#adaptation-grid').innerHTML=rows.length
    ?rows.map(a=>`<article class="adaptation-card">
      <span class="adapt-icon">▣</span>
      <small>${esc(a.universe.toUpperCase())} · ${esc(a.medium.toUpperCase())}</small>
      <h3>${esc(a.title)}</h3>
      <p>${esc(a.description)}</p>
      <a href="${esc(a.publisherUrl)}" target="_blank" rel="noreferrer">Explore publisher info ↗</a>
    </article>`).join('')
    :'<div class="loading">No adaptations match this search.</div>';
}

function renderShelf(){
  const pids=new Set(state.shelf.filter(x=>x.itemType==='character').map(x=>x.itemId));
  const cids=new Set(state.shelf.filter(x=>x.itemType==='comic').map(x=>x.itemId));

  const people=state.characters.filter(p=>pids.has(p.id)&&matches(p));
  const comics=state.comics.filter(c=>cids.has(c.id)&&matches(c));

  $('#shelf-characters').innerHTML=state.shelfMode==='comic'?'':people.map(card).join('');
  $('#shelf-comics').innerHTML=state.shelfMode==='character'?'':comics.map(comicCard).join('');

  $('#shelf-empty').hidden=state.shelf.length>0;
  $('#shelf-count').textContent=state.shelf.length;
  $('#stat-saved').textContent=state.shelf.length;
}

function renderAll(){
  renderCharacters();
  renderComics();
  renderPaths();
  renderAdaptations();
  renderShelf();
}

function showPage(id){
  document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${id}`));
  document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.page===id));

  $('#breadcrumb-current').textContent=({
    overview:'Overview',
    knowledge:'Universal discovery',
    content:'Content details',
    dashboard:'Reading insights',
    characters:'Characters',
    comics:'Comics library',
    paths:'Reading paths',
    screen:'On screen',
    shelf:'My shelf'
  })[id]||'Overview';

  window.scrollTo({top:0,behavior:'smooth'});
}

let universalPage=1;
let universalQuery='';
async function searchUniversal(reset=true){
  const input=$('#universal-search-input');
  const status=$('#universal-search-status');
  const results=$('#universal-search-results');
  if(!input||input.value.trim().length<2){status.textContent='Enter at least two characters.';return;}
  if(reset){universalPage=1;universalQuery=input.value.trim();results.innerHTML='';}
  try{const history=JSON.parse(localStorage.getItem('panelverse-search-history')||'[]');const next=[universalQuery,...history.filter(item=>item!==universalQuery)].slice(0,10);localStorage.setItem('panelverse-search-history',JSON.stringify(next));}catch{}
  status.textContent='Searching the PanelVerse catalog…';
  try{
    const params=new URLSearchParams({q:universalQuery,page:String(universalPage),limit:'20',type:$('#universal-type-filter').value,universe:$('#universal-universe-filter').value});
    const response=await api('/api/search?'+params);
    const html=response.data.map(item=>`<button class="universal-result" type="button" data-content-id="${esc(item.id)}"><span class="result-type">${esc(item.universe)} · ${esc(item.type)} · ${esc(item.continuity)}</span><strong>${esc(item.title)}</strong><span>${esc(item.summary)}</span></button>`).join('');
    results.insertAdjacentHTML('beforeend',html);
    status.textContent=`${response.total} catalog results${response.total?' · showing '+Math.min(universalPage*response.pageSize,response.total):''}.`;
    $('#universal-search-more').hidden=universalPage*response.pageSize>=response.total;
    if(!response.total&&universalPage===1)results.innerHTML='<p class="empty-state">No catalog matches. Try a broader search.</p>';
  }catch(error){status.textContent='Search is unavailable: '+error.message;}
}
$('#universal-search-form')?.addEventListener('submit',event=>{event.preventDefault();searchUniversal(true);});
$('#universal-search-more')?.addEventListener('click',()=>{universalPage++;searchUniversal(false);});
$('#universal-search-results')?.addEventListener('click',async event=>{
  const button=event.target.closest('[data-content-id]');if(!button)return;
  const detail=$('#universal-content-detail');detail.innerHTML='<p class="loading">Loading catalog details…</p>';showPage('content');
  try{
    const response=await api('/api/content?id='+encodeURIComponent(button.dataset.contentId));const item=response.data;
    detail.innerHTML=`<div class="page-heading"><div><span class="eyebrow">${esc(item.universe)} · ${esc(item.contentType)} · ${esc(item.continuity)}</span><h1>${esc(item.name||item.title)}</h1><p>${esc(item.summary||item.description||'No summary is available in the catalog.')}</p></div></div><section class="detail-source"><h2>Connected content</h2><div class="universal-results">${item.related.map(row=>`<button class="universal-result" type="button" data-related-id="${esc(row.id)}"><span class="result-type">${esc(row.universe)} · ${esc(row.type)}</span><strong>${esc(row.title)}</strong><span>${esc(row.summary)}</span></button>`).join('')||'<p>No catalog relationships are recorded yet.</p>'}</div></section><section class="detail-source"><h2>Sources</h2>${item.sourceReferences.length?item.sourceReferences.map(ref=>`<a href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">${esc(ref.provider||'Source reference')} ↗</a>`).join(' · '):'<p>No source references are recorded for this item.</p>'}${item.updatedAt?`<small> Catalog record updated ${esc(item.updatedAt)}</small>`:''}</section>`;
    const platform=window.panelverseDesktop?'windows':matchMedia('(display-mode: standalone)').matches?'pwa':'web';
    const rights=(await api('/api/content-access?id='+encodeURIComponent(item.id)+'&platform='+platform)).data;
    const accessLink=rights.allowed&&rights.authorizedUrl?`<a href="${esc(rights.authorizedUrl)}" target="_blank" rel="noopener noreferrer">Open authorized provider ↗</a>`:'';
    const evidence=rights.licenseEvidenceUrl?`<a href="${esc(rights.licenseEvidenceUrl)}" target="_blank" rel="noopener noreferrer">License evidence ↗</a>`:'';
    detail.insertAdjacentHTML('beforeend',`<section class="detail-source access-status"><h2>Reading and viewing access</h2><p><strong>${esc(rights.accessModel.replaceAll('-',' '))}</strong> · ${esc(rights.reason||'Verified access record')}</p>${rights.copyrightOwner?`<p>Rights holder: ${esc(rights.copyrightOwner)}</p>`:''}${rights.attribution?`<p>${esc(rights.attribution)}</p>`:''}${rights.licenseExpiresAt?`<p>License expiry: ${esc(new Date(rights.licenseExpiresAt).toLocaleDateString())}</p>`:''}<p>${accessLink||'No authorized reading or viewing link is currently listed. PanelVerse provides information only for this item.'} ${evidence}</p></section>`);
  }catch(error){detail.innerHTML=`<p role="alert">Could not load this catalog entry: ${esc(error.message)}</p>`;}
});
$('#universal-content-detail')?.addEventListener('click',event=>{const button=event.target.closest('[data-related-id]');if(button){$('#universal-search-input').value=button.dataset.relatedId;$('#universal-search-results').innerHTML='';document.querySelector('[data-page="knowledge"]')?.click();universalQuery=button.dataset.relatedId;searchUniversal(true);}});

function toast(message){
  const box=$('#toast');
  box.textContent=message;
  box.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer=setTimeout(()=>box.classList.remove('show'),2300);
}

async function toggleSaved(type,id){
  const exists=state.shelf.some(x=>x.itemType===type&&x.itemId===id);

  try{
    state.shelf=(await api('/api/shelf',{
      method:exists?'DELETE':'POST',
      body:JSON.stringify({itemType:type,itemId:id})
    })).data;

    renderAll();
    toast(exists?'Removed from your shelf':'Saved to your shelf');
  }catch(error){
    if(error.message.toLowerCase().includes('sign in')){
      toast('Create a free account or sign in to save your collection.');
      setTimeout(()=>location.href='/login',900);
      return;
    }
    throw error;
  }
}

function openCharacter(id){
  const p=(state.characterVersions||[]).find(x=>x.id===id)||state.characters.find(x=>x.id===id);
  if(!p)return;

  $('#detail-universe').textContent=p.universe.toUpperCase();
  $('#detail-monogram').textContent=initials(p.name);
  const detailArt=$('#detail-art-image');
  const detailImage=p.imageUrl||p.imageReference?.url||p.imageAsset?.url||'';
  if(detailArt){detailArt.src=detailImage;detailArt.hidden=!detailImage;}
  $('#detail-meta').textContent=`${p.universe.toUpperCase()} · ${p.kind.toUpperCase()}`;
  $('#detail-name').textContent=p.name;
  $('#detail-identity').textContent=p.identity;
  $('#detail-summary').textContent=p.summary;

  const record=p;
  const powers=record.powers||[];
  $('#detail-powers').innerHTML=powers.map(x=>`<span class="tag">${esc(x)}</span>`).join('')||'<span class="tracker-hint">No ability data recorded.</span>';
  $('#detail-facts').innerHTML=[['Publisher',record.publisher||record.universe],['Occupation',record.occupation||'Not recorded'],['Species',record.species||'Not recorded'],['Personality',record.personality||'Not recorded']].map(([label,value])=>`<div class="profile-fact"><small>${esc(label)}</small><span>${esc(value)}</span></div>`).join('');
  $('#detail-power-breakdown').innerHTML=(record.attributes||[]).map(attribute=>`<div class="power-meter"><span>${esc(attribute.label)}</span><b>${attribute.rating===null?'Unverified':esc(String(attribute.rating))}</b><small>${esc(attribute.note||'No sourced rating available.')}</small></div>`).join('')||'<div class="power-empty">Attribute ratings have not been verified for this continuity.</div>';
  $('#detail-power-breakdown').insertAdjacentHTML('afterbegin',window.PanelVerseCharacterIntelligence.renderRadar(record.attributes||[]));
  if(record.abilities?.length){$('#detail-power-breakdown').insertAdjacentHTML('beforeend',`<div class="ability-card-grid">${record.abilities.map(ability=>`<article class="ability-card"><small>ABILITY</small><b>${esc(ability)}</b><span>Descriptive catalog entry · no numerical rating assigned</span></article>`).join('')}</div>`);}
  $('#detail-strengths').innerHTML=[['Strengths',record.strengths||[]],['Weaknesses',record.weaknesses||[]],['Equipment',record.equipment||[]]].map(([label,items])=>`<div class="profile-fact"><small>${esc(label)}</small><span>${items.length?items.map(esc).join(' · '):'Not recorded'}</span></div>`).join('');
  const relationships=record.relationships||[];
  $('#detail-connections').innerHTML=relationships.map(link=>{
    const target=state.characters.find(character=>character.id===link.characterId||character.name.toLowerCase()===String(link.name).toLowerCase());
    return `<button class="relationship-chip" ${target?`data-open-character="${esc(target.id)}"`:''} ${target?'':'disabled'}><small>${esc(link.type||'Connection')}</small><b>${esc(link.name)}</b>${link.continuity?`<span>${esc(link.continuity)}</span>`:''}</button>`;
  }).join('')||`<div class="chip-row">${(record.connections||[]).map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</div>`;
  const baseRecord=state.characters.find(character=>character.id===(record.baseId||record.id))||record;
  $('#detail-versions').innerHTML=(baseRecord.versions||[]).map(version=>`<article class="version-card"><div><small>${esc(version.medium||'Version')} · ${esc(version.continuity||'Continuity not specified')}</small><h3>${esc(version.name)}</h3><p>${esc(version.summary||'Version-specific details have not been added.')}</p></div>${version.actor?`<span>${esc(version.actorLabel||'Portrayed by')}: ${esc(version.actor)}</span>`:''}<button class="save-inline" data-open-character="${esc(version.id)}">Open version</button></article>`).join('')||'<div class="power-empty">Separate continuity records have not been added for this character.</div>';
  const appearanceItems=[...(record.appearances||[]),...characterAppearances(record).map(item=>({type:item.category,title:item.title,year:item.year,role:'Linked from catalog appearance data',continuity:item.continuity,imageUrl:item.posterUrl||item.coverUrl,sourceUrl:item.publisherUrl}))];
  const seenAppearances=new Set();
  $('#detail-appearances').innerHTML=appearanceItems.filter(item=>{const key=`${item.type}:${item.title}:${item.year||''}`;if(seenAppearances.has(key))return false;seenAppearances.add(key);return true;}).map(item=>{
    const href=item.sourceUrl||item.publisherUrl;
    const image=item.imageUrl?`<img src="${esc(item.imageUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:'';
    const body=`${image}<small>${esc(item.type||'Appearance')} · ${esc(String(item.year||'Year unknown'))}${item.continuity?` · ${esc(item.continuity)}`:''}</small><b>${esc(item.title)}</b>${item.role?`<span>${esc(item.role)}</span>`:''}`;
    return href?`<a class="appearance-card" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${body}<em>Open source ↗</em></a>`:`<article class="appearance-card">${body}</article>`;
  }).join('')||'<div class="power-empty">Linked appearance records are not available yet.</div>';
  const sourceRefs=record.sourceReferences||[];
  if(sourceRefs.length){$('#detail-facts').insertAdjacentHTML('beforeend',`<div class="profile-source-list"><small>DATA SOURCES</small>${sourceRefs.map(source=>`<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.provider||'Source reference')} ↗</a>`).join('')}<span>${esc(record.dataProvenance?.verificationStatus||'source-linked')} · last verified ${esc(record.dataProvenance?.lastVerified||'not recorded')}</span></div>`);}
  document.querySelectorAll('[data-profile-tab]').forEach(tab=>tab.classList.toggle('active',tab.dataset.profileTab==='overview'));
  document.querySelectorAll('[data-profile-panel]').forEach(panel=>panel.classList.toggle('active',panel.dataset.profilePanel==='overview'));
  $('#detail-groups').innerHTML=(record.groupAffiliations||[]).map(x=>`<span class="tag">${esc(x)}</span>`).join('');

  $('#detail-first').textContent=record.firstAppearance||'Not recorded';
  const publisherLink=$('#detail-link');
  publisherLink.href=record.publisherUrl||'#';
  publisherLink.hidden=!record.publisherUrl;

  const saved=state.shelf.some(x=>x.itemType==='character'&&x.itemId===(p.baseId||p.id));

  $('#detail-save').textContent=saved?'▣ Saved to shelf':'＋ Save to shelf';
  $('#detail-save').dataset.person=p.baseId||p.id;
  $('#character-dialog').showModal();
}

document.addEventListener('click',event=>{
  const tab=event.target.closest('[data-profile-tab]');
  if(tab){
    document.querySelectorAll('[data-profile-tab]').forEach(item=>item.classList.toggle('active',item===tab));
    document.querySelectorAll('[data-profile-panel]').forEach(panel=>panel.classList.toggle('active',panel.dataset.profilePanel===tab.dataset.profileTab));
    return;
  }
  const relationship=event.target.closest('[data-open-character]');
  const expand=event.target.closest('[data-graph-expand]');
  if(expand){
    event.preventDefault();
    event.stopPropagation();
    $('#graph-root').value=expand.dataset.graphExpand;
    renderUniverseGraph();
    return;
  }
  if(relationship?.dataset.openCharacter)openCharacter(relationship.dataset.openCharacter);
});

async function askGuide(question){
  const q=question.trim();
  if(!q)return;

  const messages=$('#guide-messages');
  const user=document.createElement('p');

  user.className='guide-user';
  user.textContent=q;
  messages.append(user);

  $('#guide-input').value='';

  const pending=document.createElement('p');
  pending.className='guide-answer';
  pending.textContent='Looking through the catalog…';
  messages.append(pending);

  messages.scrollTop=messages.scrollHeight;

  try{
    const r=await api('/api/guide',{
      method:'POST',
      body:JSON.stringify({question:q})
    });

    pending.textContent=`${r.answer} (${r.mode})`;
  }catch{
    pending.textContent='The guide is unavailable right now. Please try again.';
  }

  messages.scrollTop=messages.scrollHeight;
}

function openGuide(){
  $('#guide-dialog').showModal();
  $('#guide-input').focus();
}

async function init(){
  try{
    const [a,b,c,d,e,f]=await Promise.all([
      api('/api/characters'),
      api('/api/comics'),
      api('/api/reading-paths'),
      api('/api/adaptations'),
      api('/api/shelf?owner='+encodeURIComponent(currentOwner)),
      api('/api/discovery-saves')
    ]);

    state.characters=a.data;
    state.characterVersions=a.versions||[];
    state.comics=b.data;
    state.paths=c.data;
    state.adaptations=d.data;
    state.shelf=e.data;
    state.discoveries=f.data;
    populateCharacterFilters();

    $('#character-count').textContent=state.characters.length;
    $('#stat-characters').textContent=state.characters.length;
    $('#stat-comics').textContent=state.comics.length;
    $('#stat-paths').textContent=state.paths.length;

    renderAll();
    setupCharacterCompare();
    renderUniverseGraph();

    const names=state.characters.map(p=>p.name).filter(Boolean);
    api('/api/character-art?names='+encodeURIComponent(names.join('|')))
      .then(artwork=>{
        state.characters=state.characters.map(p=>({
          ...p,
          imageUrl:artwork.data?.[p.name.toLowerCase()]||p.imageUrl||null
        }));
        renderCharacters();
        $('#featured-grid').innerHTML=state.characters
          .filter(p=>p.kind==='Hero')
          .slice(0,3)
          .map(card)
          .join('');
      })
      .catch(artError=>console.warn('Character artwork unavailable:',artError.message));
  }catch(error){
    document.querySelectorAll('.card-grid,.comic-grid').forEach(el=>{
      el.innerHTML=`<div class="error-state">${esc(error.message)} · Start the server with <b>npm start</b>.</div>`;
    });
  }
}

function openArtworkViewer(image){
  const dialog=$('#artwork-viewer');
  const viewerImage=$('#artwork-viewer-image');
  const source=image.closest('.comic-card,.screen-card,.discovery-card')
    ?.querySelector('.art-credit a,.discovery-links a');

  viewerImage.src=image.currentSrc||image.src;
  viewerImage.alt=image.alt||'Artwork preview';
  $('#artwork-viewer-title').textContent=image.alt||'Artwork preview';
  const sourceLink=$('#artwork-viewer-source');
  if(source){
    sourceLink.href=source.href;
    sourceLink.textContent=source.textContent;
    sourceLink.hidden=false;
  }else{
    sourceLink.href=image.src;
    sourceLink.textContent='Open image file ↗';
    sourceLink.hidden=false;
  }
  if(!dialog.open)dialog.showModal();
}

function prepareArtworkViewers(){
  document.querySelectorAll('.character-art,.comic-cover-image,.screen-poster-image,.discovery-art-image').forEach(image=>{
    image.classList.add('zoomable-art');
    image.tabIndex=0;
    image.setAttribute('role','button');
    image.setAttribute('aria-label','View '+(image.alt||'artwork')+' larger');
  });
}

prepareArtworkViewers();
new MutationObserver(prepareArtworkViewers).observe(document.body,{childList:true,subtree:true});

document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('.zoomable-art')){
    e.preventDefault();
    openArtworkViewer(e.target);
  }
});

document.addEventListener('click',async e=>{
  const artwork=e.target.closest('.zoomable-art');
  if(artwork){
    e.preventDefault();
    openArtworkViewer(artwork);
    return;
  }

  if(e.target.closest('[data-artwork-close]')){
    $('#artwork-viewer').close();
    return;
  }
  if(e.target.id==='artwork-viewer'){
    $('#artwork-viewer').close();
    return;
  }

  const nav=e.target.closest('[data-page],[data-go]');

  if(nav){
    e.preventDefault();
    showPage(nav.dataset.page||nav.dataset.go);
    return;
  }

  if(e.target.closest('[data-close]')){
    $('#character-dialog').close();
    return;
  }

  if(e.target.closest('[data-guide-close]')){
    $('#guide-dialog').close();
    return;
  }

  const save=e.target.closest('[data-save-id]');

  if(save){
    e.stopPropagation();
    try{
      await toggleSaved(save.dataset.saveType,save.dataset.saveId);
    }catch(err){
      toast(err.message);
    }
    return;
  }

  const char=e.target.closest('[data-person]');

  if(char&&!e.target.closest('button')){
    openCharacter(char.dataset.person);
  }

  const prompt=e.target.closest('[data-prompt]');
  if(prompt)askGuide(prompt.dataset.prompt);

  if(e.target.closest('#open-guide,#guide-shortcut'))openGuide();
});

$('#detail-save').addEventListener('click',async e=>{
  const id=e.currentTarget.dataset.person;

  try{
    await toggleSaved('character',id);

    e.currentTarget.textContent=state.shelf.some(x=>x.itemType==='character'&&x.itemId===id)
      ?'▣ Saved to shelf'
      :'＋ Save to shelf';
  }catch(err){
    toast(err.message);
  }
});

$('#universe-filter').addEventListener('change',e=>{
  state.universe=e.target.value;
  renderCharacters();
});

$('#format-filter').addEventListener('change',e=>{
  state.format=e.target.value;
  renderComics();
});

// ============================================
// PANELVERSE 3.0 — GLOBAL SEARCH PROTECTION
// ============================================

const globalSearchInput=$('#global-search');

const isEmailAddress=value=>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value||'').trim());

function clearEmailFromGlobalSearch(){
  if(!globalSearchInput||!isEmailAddress(globalSearchInput.value)){
    return false;
  }

  globalSearchInput.value='';
  state.query='';
  renderAll();

  return true;
}

if(globalSearchInput){
  globalSearchInput.setAttribute('name','panelverse-search-query');
  globalSearchInput.setAttribute('autocomplete','off');
  globalSearchInput.setAttribute('autocapitalize','off');
  globalSearchInput.setAttribute('spellcheck','false');

  globalSearchInput.addEventListener('input',event=>{
    if(isEmailAddress(event.target.value)){
      event.target.value='';
      state.query='';
      renderAll();
      toast('Search for heroes, comics and stories.');
      return;
    }

    state.query=event.target.value;
    renderAll();
  });

  globalSearchInput.addEventListener('keydown',event=>{
    if(event.key!=='Enter')return;
    const query=globalSearchInput.value.trim();
    if(query.length<2)return;
    event.preventDefault();
    const discoveryInput=$('#comic-discovery-input');
    const discoveryType=$('#comic-discovery-type');
    const discoveryForm=$('#comic-discovery-form');
    if(!discoveryInput||!discoveryType||!discoveryForm)return;
    discoveryInput.value=query;
    discoveryType.value='all';
    document.querySelector('[data-page="discover"]')?.click();
    discoveryForm.requestSubmit();
  });

  globalSearchInput.addEventListener('change',clearEmailFromGlobalSearch);
  globalSearchInput.addEventListener('blur',clearEmailFromGlobalSearch);
  globalSearchInput.addEventListener('focus',clearEmailFromGlobalSearch);

  window.addEventListener('pageshow',clearEmailFromGlobalSearch);
  window.addEventListener('focus',clearEmailFromGlobalSearch);

  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){
      clearEmailFromGlobalSearch();
    }
  });

  clearEmailFromGlobalSearch();
}

document.querySelectorAll('.shelf-tab').forEach(t=>{
  t.addEventListener('click',()=>{
    document.querySelectorAll('.shelf-tab').forEach(x=>x.classList.toggle('active',x===t));
    state.shelfMode=t.dataset.shelf;
    renderShelf();
  });
});

$('#guide-form').addEventListener('submit',e=>{
  e.preventDefault();
  askGuide($('#guide-input').value);
});

document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();
    $('#global-search').focus();
  }

  if(e.key==='Escape'){
    document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  }
});

init();

let installPrompt=null;
const installButton=document.querySelector('#install-app');

window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  installPrompt=event;
  installButton.classList.add('ready');
});

window.addEventListener('appinstalled',()=>{
  installPrompt=null;
  installButton.classList.remove('ready');
  installButton.hidden=true;
  toast('Panelverse installed');
});

installButton.addEventListener('click',async()=>{
  if(installPrompt){
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt=null;
    installButton.classList.remove('ready');
    return;
  }

  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);

  toast(ios
    ?'In Safari, tap Share, then Add to Home Screen.'
    :'Use your browser menu and choose Install app or Add to Home screen.'
  );
});

if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
  navigator.serviceWorker.register('/service-worker.js').catch(()=>{});
}

// ============================================
// PANELVERSE 3.0 — READING PROGRESS TRACKER
// ============================================

state.progress=[];

const WEEKLY_GOAL_KEY='panelverse-weekly-goal';

function renderReadingInsights(){
  if(!$('#page-dashboard'))return;
  const records=state.progress||[];
  const completed=records.filter(item=>item.status==='completed');
  const active=records.filter(item=>item.status==='reading');
  const goalSelect=$('#weekly-goal');
  const savedGoal=Number(localStorage.getItem(WEEKLY_GOAL_KEY));
  const goal=[1,2,3,5,7,10].includes(savedGoal)?savedGoal:3;
  if(goalSelect&&goalSelect.value!==String(goal))goalSelect.value=String(goal);

  const today=new Date();
  const midnight=new Date(today.getFullYear(),today.getMonth(),today.getDate());
  const monday=new Date(midnight);
  monday.setDate(midnight.getDate()-(midnight.getDay()+6)%7);
  const itemDate=item=>new Date(item.updatedAt||item.createdAt||item.completedAt||0);
  const weekCount=completed.filter(item=>{const date=itemDate(item);return !Number.isNaN(date.getTime())&&date>=monday&&date<new Date(monday.getTime()+7*86400000)}).length;

  $('#insight-completed').textContent=completed.length;
  $('#insight-reading').textContent=active.length;
  $('#insight-saved').textContent=state.shelf.length;
  $('#insight-completion-rate').textContent=`${records.length?Math.round(completed.length/records.length*100):0}% of your tracker`;
  const average=active.length?Math.round(active.reduce((sum,item)=>sum+(Number(item.progress)||0),0)/active.length):0;
  $('#insight-pages').textContent=`${average}% average progress`;
  const universes=new Set(state.shelf.map(item=>item.universe).filter(Boolean));
  $('#insight-universes').textContent=universes.size?`${universes.size} ${universes.size===1?'universe':'universes'} explored`:'Explore your collection';
  $('#goal-target').textContent=`/ ${goal} ${goal===1?'comic':'comics'}`;
  $('#goal-complete').textContent=weekCount;
  $('#goal-bar').style.width=`${Math.min(100,weekCount/goal*100)}%`;
  const bar=$('.goal-track');
  bar.setAttribute('aria-valuemax',String(goal));
  bar.setAttribute('aria-valuenow',String(Math.min(goal,weekCount)));
  $('#goal-caption').textContent=weekCount>=goal?'Weekly goal complete — great work!':weekCount?`${goal-weekCount} ${goal-weekCount===1?'more comic':'more comics'} to reach this week’s goal.`:'Finish a comic this week to start your streak.';

  const todayIndex=(midnight.getDay()+6)%7;
  $('#reading-week-chart').innerHTML=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((label,index)=>{
    const date=new Date(monday);date.setDate(monday.getDate()+index);
    const count=completed.filter(item=>{const d=itemDate(item);return !Number.isNaN(d.getTime())&&d.getFullYear()===date.getFullYear()&&d.getMonth()===date.getMonth()&&d.getDate()===date.getDate()}).length;
    const height=count?Math.min(100,Math.max(12,count*27)):5;
    return `<div class="reading-day${index===todayIndex?' is-today':''}" aria-label="${label}: ${count} ${count===1?'comic':'comics'}"><span class="reading-day-count">${count||''}</span><div class="reading-day-track"><span style="height:${height}%"></span></div><small>${label}</small></div>`;
  }).join('');

  const next=$('#insight-next');
  const item=active[0]||records.find(entry=>entry.status==='want-to-read');
  const comic=item&&state.comics.find(entry=>entry.id===item.comicId);
  next.innerHTML=comic?`<div class="next-read-card"><span class="next-read-icon">▤</span><div><small>${item.status==='reading'?'PICK UP WHERE YOU LEFT OFF':'UP NEXT'}</small><strong>${esc(comic.title)}</strong><span>${item.status==='reading'?`${Number(item.progress)||0}% complete · `:''}${esc(comic.universe||'Comic library')}</span></div></div><button class="button secondary" data-go="shelf">Continue your reading →</button>`:'<div class="insight-empty"><span>✧</span><strong>Your next great story is waiting</strong><p>Track a comic from the library and it will appear here.</p><button class="text-button" data-go="comics">Browse comics →</button></div>';
}

$('#weekly-goal')?.addEventListener('change',event=>{
  localStorage.setItem(WEEKLY_GOAL_KEY,String(event.target.value));
  renderReadingInsights();
});

function progressRecord(id){
  return state.progress.find(x=>x.comicId===id);
}

function progressCard(item,compact=false){
  const comic=state.comics.find(x=>x.id===item.comicId);
  if(!comic)return '';

  const pct=item.status==='completed'?100:Number(item.progress)||0;

  const label={
    'want-to-read':'Want to read',
    'reading':'Reading',
    'completed':'Completed'
  }[item.status]||'Want to read';

  return `<article class="progress-card">
    <div class="progress-card-head">
      <div>
        <small>${esc(comic.universe.toUpperCase())} · ${esc(comic.format.toUpperCase())}</small>
        <h3>${esc(comic.title)}</h3>
      </div>
      <span class="progress-badge ${esc(item.status)}">${label}</span>
    </div>

    <div class="progress-meter">
      <span style="width:${pct}%"></span>
    </div>

    <div class="progress-controls">
      <span>${pct}% complete</span>
      ${compact
        ?`<button class="text-button" data-go="shelf">Update progress →</button>`
        :`<label>Status
          <select data-progress-status="${esc(comic.id)}">
            <option value="want-to-read" ${item.status==='want-to-read'?'selected':''}>Want to read</option>
            <option value="reading" ${item.status==='reading'?'selected':''}>Reading</option>
            <option value="completed" ${item.status==='completed'?'selected':''}>Completed</option>
          </select>
        </label>
        <label class="progress-range">Progress
          <input type="range" min="0" max="99" value="${Math.min(99,pct)}" data-progress-value="${esc(comic.id)}" ${item.status!=='reading'?'disabled':''}>
        </label>`
      }
    </div>
  </article>`;
}

function renderTracker(){
  const rows=state.progress
    .map(p=>({...p,comic:state.comics.find(c=>c.id===p.comicId)}))
    .filter(x=>x.comic&&matches(x.comic));

  const active=rows.filter(x=>x.status==='reading');

  $('#progress-grid').innerHTML=rows.length
    ?rows.map(x=>progressCard(x)).join('')
    :'<div class="tracker-empty">Your reading tracker is empty. Open Comics Library and add a title to get started.</div>';

  $('#continue-grid').innerHTML=active.length
    ?active.slice(0,3).map(x=>progressCard(x,true)).join('')
    :'<div class="tracker-empty">No active reads yet. Add a comic to your tracker and your progress will appear here.</div>';
}

async function refreshProgress(){
  const r=await api('/api/progress?owner='+encodeURIComponent(currentOwner));
  state.progress=r.data;
  renderTracker();
  renderReadingInsights();
}

async function saveProgress(comicId,status,progress){
  const r=await api('/api/progress',{
    method:'POST',
    body:JSON.stringify({comicId,status,progress,owner:currentOwner})
  });

  state.progress=r.data;
  renderAll();
  renderReadingInsights();
}

const previousComicCard=comicCard;

comicCard=function(c){
  const base=previousComicCard(c);
  const record=progressRecord(c.id);

  const action=record
    ?`${({'want-to-read':'Want to read','reading':'Reading','completed':'Completed'})[record.status]} · ${record.progress}%`
    :'＋ Track reading';

  return base.replace(
    '</div></div></article>',
    `<button class="track-button" data-track="${esc(c.id)}">${esc(action)}</button></div></div></article>`
  );
};

const previousRenderShelf=renderShelf;

renderShelf=function(){
  previousRenderShelf();
  renderTracker();
};

const previousRenderAll=renderAll;

renderAll=function(){
  previousRenderAll();
  renderTracker();
};

document.addEventListener('click',async e=>{
  const track=e.target.closest('[data-track]');

  if(track){
    e.stopPropagation();

    const id=track.dataset.track;
    const current=progressRecord(id);

    const next=current
      ?({'want-to-read':'reading','reading':'completed','completed':'want-to-read'})[current.status]
      :'want-to-read';

    try{
      await saveProgress(id,next,next==='completed'?100:next==='reading'?1:0);

      toast(next==='completed'
        ?'Marked complete'
        :`Added to ${next.replaceAll('-',' ')}`
      );
    }catch(error){
      toast(error.message);
    }
  }
});

document.addEventListener('change',async e=>{
  const status=e.target.closest('[data-progress-status]');

  if(status){
    const current=progressRecord(status.dataset.progressStatus);
    const next=status.value;

    try{
      await saveProgress(
        status.dataset.progressStatus,
        next,
        next==='completed'?100:next==='reading'?(current?.progress||1):0
      );
    }catch(error){
      toast(error.message);
    }

    return;
  }

  const range=e.target.closest('[data-progress-value]');

  if(range){
    const current=progressRecord(range.dataset.progressValue);

    try{
      await saveProgress(
        range.dataset.progressValue,
        current?.status||'reading',
        Number(range.value)
      );
    }catch(error){
      toast(error.message);
    }
  }
});

refreshProgress().catch(()=>{});

// ============================================
// PANELVERSE 3.0 — PERSONALIZED DISCOVERY
// ============================================

function renderRecommendations(){
  const completed=new Set(
    state.progress.filter(x=>x.status==='completed').map(x=>x.comicId)
  );

  const saved=new Set(
    state.shelf.filter(x=>x.itemType==='comic').map(x=>x.itemId)
  );

  const affinity={};

  for(const entry of state.shelf){
    if(entry.itemType==='character'){
      const p=state.characters.find(x=>x.id===entry.itemId);
      if(p){
        affinity[p.universe]=(affinity[p.universe]||0)+2;
      }
    }else{
      const c=state.comics.find(x=>x.id===entry.itemId);
      if(c){
        affinity[c.universe]=(affinity[c.universe]||0)+1;
      }
    }
  }

  for(const record of state.progress){
    const c=state.comics.find(x=>x.id===record.comicId);

    if(c&&record.status==='reading'){
      affinity[c.universe]=(affinity[c.universe]||0)+2;
    }
  }

  const favorite=Object.entries(affinity).sort((a,b)=>b[1]-a[1])[0]?.[0];

  const rows=state.comics
    .filter(c=>!completed.has(c.id)&&!saved.has(c.id))
    .map(c=>{
      const match=favorite&&c.universe===favorite;

      const reason=match
        ?`Matches your interest in ${favorite}`
        :c.format==='Complete story'
          ?'A self-contained place to start'
          :c.format==='Origin issue'
            ?'A compact origin story'
            :'A curated entry in the collection';

      const score=(match?4:0)+(c.format==='Complete story'?2:c.format==='Origin issue'?1:0);

      return {...c,reason,score};
    })
    .sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title))
    .slice(0,3);

  $('#recommendation-basis').textContent=favorite
    ?`Based on your ${favorite} shelf and reading activity`
    :'A few approachable picks to get you started';

  $('#recommendation-grid').innerHTML=rows.length
    ?rows.map(c=>`<div class="recommendation-item">
      <span class="recommendation-reason">✧ ${esc(c.reason)}</span>
      ${comicCard(c)}
    </div>`).join('')
    :'<div class="tracker-empty">You have explored every comic in this starter catalog. More recommendations will appear as the catalog grows.</div>';
}

const trackerWithRecommendations=renderTracker;

renderTracker=function(){
  trackerWithRecommendations();
  renderRecommendations();
};

const allWithRecommendations=renderAll;

renderAll=function(){
  allWithRecommendations();
  renderRecommendations();
};

renderRecommendations();

// ============================================
// PANELVERSE 3.0 — CONNECTED CATALOG
// ============================================

state.characterKind='All types';
state.characterSort='name';
state.characterPower='';
state.characterTeam='';
state.characterMedia='';
state.characterContinuity='';
state.characterVersion='';
state.screenUniverse='All';
state.screenMedium='All formats';
state.screenSort='newest';
state.storylineUniverse='All';
state.storylineSort='chronological';

function renderCharacterDirectory(){
  let rows=state.characters.filter(p=>
    (state.universe==='All'||p.universe===state.universe)&&
    (state.characterKind==='All types'||p.kind===state.characterKind)&&
    (!state.characterPower||characterHasPowerCategory(p,state.characterPower))&&
    (!state.characterTeam||(p.groupAffiliations||[]).includes(state.characterTeam))&&
    (!state.characterMedia||characterAppearances(p).some(item=>item.category===state.characterMedia))&&
    (!state.characterContinuity||(p.versions||[]).some(version=>version.continuity===state.characterContinuity))&&
    (!state.characterVersion||(p.versions||[]).some(version=>version.id===state.characterVersion))&&matches(p)
  );

  rows.sort((a,b)=>
    state.characterSort==='universe'
      ?a.universe.localeCompare(b.universe)||a.name.localeCompare(b.name)
      :a.name.localeCompare(b.name)
  );

  $('#character-grid').innerHTML=rows.length
    ?rows.map(card).join('')
    :'<div class="loading">No characters match these filters.</div>';

  $('#featured-grid').innerHTML=state.characters
    .filter(p=>p.kind==='Hero')
    .slice(0,3)
    .map(card)
    .join('');
}

function characterAppearances(person){
  const id=person.baseId||person.id;
  if(person.baseId){
    return (person.appearances||[]).map(item=>({...item,category:item.format||item.type||'Appearance'}));
  }
  const comics=state.comics.filter(item=>(item.characters||[]).includes(id)).map(item=>({...item,category:'Comic'}));
  const screens=state.movies.filter(item=>(item.characters||[]).includes(id)).map(item=>({...item,category:(item.genres||[]).includes('Animation')?'Animation':item.medium==='Series'?'Series':'Film'}));
  return [...comics,...screens];
}

function characterHasPowerCategory(person,category){
  const text=[...(person.powers||[]),...(person.abilities||[])].join(' ').toLowerCase();
  const terms={Strength:['strength','strong','physical power'],Speed:['speed','fast','agility','movement'],Durability:['durability','healing','resilience','invulnerable'],Intelligence:['intelligence','science','engineering','genius','tactical'],Combat:['combat','martial','fighting','weapon'], 'Energy projection':['energy','blast','beam','lightning','repulsor'],Agility:['agility','acrobat','reflex','mobility'],Stamina:['stamina','endurance'],Defense:['defense','shield','armor','force field'],Technology:['technology','armor','gadget','engineering','ring'],Magic:['magic','sorcery','mystic','spell'],Leadership:['leadership','leader','strategy']};
  return (terms[category]||[category.toLowerCase()]).some(term=>text.includes(term));
}

function populateCharacterFilters(){
  const powerOptions=['Strength','Speed','Durability','Intelligence','Combat','Energy projection','Agility','Stamina','Defense','Technology','Magic','Leadership'];
  const teams=[...new Set(state.characters.flatMap(person=>person.groupAffiliations||[]))].sort();
  const continuities=[...new Set(state.characters.flatMap(person=>(person.versions||[]).map(version=>version.continuity)).filter(Boolean))].sort();
  const versions=state.characterVersions||[];
  $('#power-filter').innerHTML='<option value="">All powers</option>'+powerOptions.map(value=>`<option>${esc(value)}</option>`).join('');
  $('#team-filter').innerHTML='<option value="">All teams</option>'+teams.map(value=>`<option>${esc(value)}</option>`).join('');
  $('#continuity-filter').innerHTML='<option value="">All continuities</option>'+continuities.map(value=>`<option>${esc(value)}</option>`).join('');
  $('#version-filter').innerHTML='<option value="">All versions</option>'+versions.map(value=>`<option value="${esc(value.id)}">${esc(value.name)} · ${esc(value.continuity)}</option>`).join('');
}

function screenCard(m){
  const saved=state.shelf.some(x=>x.itemType==='screen'&&x.itemId===m.id);

  const chars=(m.characters||[])
    .map(id=>state.characters.find(p=>p.id===id))
    .filter(Boolean);

  const comic=state.comics.find(c=>c.id===m.relatedComicId);

  return `<article class="screen-card">
    <div class="screen-card-art" data-u="${esc(m.universe)}" style="position:relative;overflow:hidden;isolation:isolate">
      ${m.posterUrl || m.backdropUrl ? `<img class="screen-poster-image" src="${esc(m.posterUrl || m.backdropUrl)}" alt="${esc(m.title)} poster" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none">` : ""}
      <span style="position:relative;z-index:1">${esc(m.medium.toUpperCase())}</span>
      <b style="position:relative;z-index:1">${esc(String(m.year))}</b>
      <i style="position:relative;z-index:1">${esc(m.universe.toUpperCase())}</i>
    </div>

    <div class="screen-card-body">
      <div class="screen-meta">
        <span>${esc(m.continuity)}</span>
        <span>${esc(m.genres.join(' · '))}</span>
      </div>

      <h3>${esc(m.title)}</h3>
      ${m.posterSourceUrl && m.posterCredit ? `<small class="art-credit"><a href="${esc(m.posterSourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(m.posterCredit)} · Source</a></small>` : ''}
      <p>${esc(m.summary)}</p>

      <div class="screen-credits">
        <small>CAST</small>
        <span>${esc(m.cast.join(' · '))}</span>
      </div>

      <div class="screen-links">
        <div class="chip-row">
          ${chars.map(p=>`<button class="tag chip-button" data-open-person="${esc(p.id)}">${esc(p.name)}</button>`).join('')}
          ${comic?`<a class="tag" href="${esc(comic.publisherUrl)}" target="_blank" rel="noreferrer">Comic: ${esc(comic.title)} ↗</a>`:''}
        </div>

        <div class="screen-actions">
          <a href="${esc(m.publisherUrl)}" target="_blank" rel="noreferrer">Official details ↗</a>
          <button data-save-type="screen" data-save-id="${esc(m.id)}">${saved?'▣ Watchlist':'＋ Watchlist'}</button>
        </div>
      </div>
    </div>
  </article>`;
}

function renderScreen(){
  let rows=state.movies.filter(m=>
    (state.screenUniverse==='All'||m.universe===state.screenUniverse)&&
    (state.screenMedium==='All formats'||m.medium===state.screenMedium)&&matches(m)
  );

  rows.sort((a,b)=>
    state.screenSort==='title'
      ?a.title.localeCompare(b.title)
      :state.screenSort==='oldest'
        ?a.year-b.year
        :b.year-a.year
  );

  const films=state.movies.filter(x=>x.medium==='Film').length;
  const series=state.movies.filter(x=>x.medium==='Series').length;

  $('#screen-stats').innerHTML=
    `<span><b>${state.movies.length}</b> titles</span>
     <span><b>${films}</b> films</span>
     <span><b>${series}</b> series</span>`;

  $('#screen-grid').innerHTML=rows.length
    ?rows.map(screenCard).join('')
    :'<div class="loading">No titles match these filters.</div>';
}

function renderAnimation(){
  const universe=$('#animation-universe-filter')?.value||'All';
  const medium=$('#animation-medium-filter')?.value||'All formats';
  const rows=state.movies.filter(item=>(item.animated===true||item.medium==='Animation'||(item.genres||[]).includes('Animation'))&&
    (universe==='All'||item.universe===universe)&&
    (medium==='All formats'||item.medium===medium)&&matches(item));
  $('#animation-grid').innerHTML=rows.length
    ?rows.map(screenCard).join('')
    :'<div class="loading">No animated superhero productions match these filters yet.</div>';
}

function storylineCard(item){
  const characters=(item.characters||[])
    .map(id=>state.characters.find(p=>p.id===id))
    .filter(Boolean);

  const links=(item.screenIds||[])
    .map(id=>state.movies.find(m=>m.id===id))
    .filter(Boolean);

  return `<article class="timeline-item">
    <div class="timeline-date">
      <b>${esc(item.year)}</b>
      <span>${esc(item.universe)}</span>
    </div>

    <div class="timeline-card">
      <div class="timeline-top">
        <span>${esc(item.type.toUpperCase())}</span>
        <span>${esc(item.difficulty)}</span>
      </div>

      <h3>${esc(item.title)}</h3>
      <p>${esc(item.description)}</p>

      <div class="timeline-detail">
        <small>READING ORDER</small>
        <ol>${item.readingOrder.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
      </div>

      <div class="chip-row">
        ${characters.map(p=>`<button class="tag chip-button" data-open-person="${esc(p.id)}">${esc(p.name)}</button>`).join('')}
        ${links.map(m=>`<button class="tag chip-button" data-screen-jump="${esc(m.id)}">${esc(m.title)} · ${esc(m.year)}</button>`).join('')}
      </div>
    </div>
  </article>`;
}

function renderStorylines(){
  let rows=state.storylines.filter(x=>
    (state.storylineUniverse==='All'||x.universe===state.storylineUniverse)&&matches(x)
  );

  rows.sort((a,b)=>
    state.storylineSort==='name'
      ?a.title.localeCompare(b.title)
      :a.year-b.year
  );

  $('#storyline-grid').innerHTML=rows.length
    ?rows.map(storylineCard).join('')
    :'<div class="loading">No storylines match these filters.</div>';
}

async function loadConnectedCatalog(){
  try{
    const [m,s]=await Promise.all([
      api('/api/movies'),
      api('/api/storylines')
    ]);

    state.movies=m.data;
    state.storylines=s.data;

    renderScreen();
    renderStorylines();
    renderMediaShelf();
    renderRecommendations();
    populateCharacterFilters();
    renderUniverseGraph();
    populateCharacterFilters();
    renderUniverseGraph();
  }catch(error){
    $('#screen-grid').innerHTML=
      `<div class="error-state">${esc(error.message)} · Restart the server to load the expanded catalog.</div>`;
  }
}

const oldDirectory=renderCharacters;
renderCharacters=renderCharacterDirectory;

const oldOpenCharacter=openCharacter;

openCharacter=function(id){
  oldOpenCharacter(id);
  const p=state.characters.find(x=>x.id===id);

  $('#detail-groups').innerHTML=(p?.groupAffiliations||[])
    .map(x=>`<span class="tag">${esc(x)}</span>`)
    .join('');
};

const oldPage=showPage;

showPage=function(id){
  oldPage(id);
  if(id==='dashboard')renderReadingInsights();

  if(id==='screen')renderScreen();
  if(id==='animation')renderAnimation();
  if(id==='storylines')renderStorylines();

  const labels={
    screen:'Live-action adaptations',
    animation:'Animation explorer',
    storylines:'Storyline explorer'
  };

  if(labels[id]){
    $('#breadcrumb-current').textContent=labels[id];
  }
};

function renderMediaShelf(){
  const wanted=new Set(
    state.shelf.filter(x=>x.itemType==='screen').map(x=>x.itemId)
  );

  const rows=state.movies.filter(x=>wanted.has(x.id));

  $('#shelf-screen').innerHTML=rows.map(screenCard).join('');

  const mode=state.shelfMode;

  if(mode==='screen'){
    $('#shelf-characters').innerHTML='';
    $('#shelf-comics').innerHTML='';
  }else if(mode==='character'){
    $('#shelf-comics').innerHTML='';
    $('#shelf-screen').innerHTML='';
  }else if(mode==='comic'){
    $('#shelf-characters').innerHTML='';
    $('#shelf-screen').innerHTML='';
  }

  $('#shelf-empty').hidden=state.shelf.length>0;
}

const shelfWithMedia=renderShelf;

renderShelf=function(){
  shelfWithMedia();
  renderMediaShelf();
};

const allWithCatalog=renderAll;

renderAll=function(){
  allWithCatalog();
  renderScreen();
  renderStorylines();
  renderMediaShelf();
};

$('#kind-filter').addEventListener('change',e=>{
  state.characterKind=e.target.value;
  renderCharacterDirectory();
});

for(const [id,key] of [['power-filter','characterPower'],['team-filter','characterTeam'],['media-filter','characterMedia'],['continuity-filter','characterContinuity'],['version-filter','characterVersion']]){
  document.querySelector(`#${id}`).addEventListener('change',event=>{
    state[key]=event.target.value;
    renderCharacterDirectory();
  });
}

for(const id of ['graph-root','graph-type','graph-universe','graph-continuity']){
  document.querySelector(`#${id}`).addEventListener('change',renderUniverseGraph);
}
$('#graph-search').addEventListener('input',renderUniverseGraph);
$('#graph-toggle-connections').addEventListener('click',event=>{
  const expanded=event.currentTarget.getAttribute('aria-pressed')==='true';
  event.currentTarget.setAttribute('aria-pressed',String(!expanded));
  event.currentTarget.textContent=expanded?'Expand connections':'Collapse connections';
  renderUniverseGraph();
});

$('#character-sort').addEventListener('change',e=>{
  state.characterSort=e.target.value;
  renderCharacterDirectory();
});

$('#screen-universe-filter').addEventListener('change',e=>{
  state.screenUniverse=e.target.value;
  renderScreen();
});

$('#screen-medium-filter').addEventListener('change',e=>{
  state.screenMedium=e.target.value;
  renderScreen();
});

$('#screen-sort').addEventListener('change',e=>{
  state.screenSort=e.target.value;
  renderScreen();
});

$('#animation-universe-filter')?.addEventListener('change',renderAnimation);
$('#animation-medium-filter')?.addEventListener('change',renderAnimation);

$('#storyline-universe-filter').addEventListener('change',e=>{
  state.storylineUniverse=e.target.value;
  renderStorylines();
});

$('#storyline-sort').addEventListener('change',e=>{
  state.storylineSort=e.target.value;
  renderStorylines();
});

document.addEventListener('click',async e=>{
  const open=e.target.closest('[data-open-person]');

  if(open){
    openCharacter(open.dataset.openPerson);
    return;
  }

  const jump=e.target.closest('[data-screen-jump]');

  if(jump){
    showPage('screen');

    const m=state.movies.find(x=>x.id===jump.dataset.screenJump);

    $('#global-search').value=m?.title||'';
    state.query=m?.title||'';

    renderScreen();
  }
});

loadConnectedCatalog();

renderAdaptations=function(){};

// ============================================
// PANELVERSE 3.0 — TEAMS, WORLDS & EVENTS
// ============================================

state.teams=[];
state.worlds=[];
state.events=[];

function savedButton(type,id){
  const yes=state.shelf.some(x=>x.itemType===type&&x.itemId===id);

  return `<button class="catalog-save" data-save-type="${type}" data-save-id="${esc(id)}">${yes?'▣ Saved':'＋ Save'}</button>`;
}

function teamCard(t){
  const members=(t.members||[])
    .map(id=>state.characters.find(p=>p.id===id))
    .filter(Boolean);

  return `<article class="atlas-card">
    <div class="atlas-card-top">
      <span>${esc(t.universe.toUpperCase())} · ${esc(t.kind.toUpperCase())}</span>
      ${savedButton('team',t.id)}
    </div>

    <h3>${esc(t.name)}</h3>
    <p>${esc(t.summary)}</p>

    <div class="atlas-fact">
      <small>BASE</small>
      <b>${esc(t.base)}</b>
    </div>

    <div class="chip-row">
      ${members.map(p=>`<button class="tag chip-button" data-open-person="${esc(p.id)}">${esc(p.name)}</button>`).join('')}
    </div>

    <a class="atlas-link" target="_blank" rel="noreferrer" href="${esc(t.publisherUrl)}">Official team info ↗</a>
  </article>`;
}

function worldCard(w){
  const people=(w.featuredCharacters||[])
    .map(id=>state.characters.find(p=>p.id===id))
    .filter(Boolean);

  const teams=(w.featuredTeams||[])
    .map(id=>state.teams.find(t=>t.id===id))
    .filter(Boolean);

  const events=(w.keyEvents||[])
    .map(id=>state.events.find(x=>x.id===id))
    .filter(Boolean);

  return `<article class="world-card" data-u="${esc(w.universe)}">
    <div class="world-card-top">
      <span>${esc(w.universe.toUpperCase())} · ${esc(w.continuity)}</span>
      ${savedButton('world',w.id)}
    </div>

    <h3>${esc(w.name)}</h3>
    <p>${esc(w.summary)}</p>

    <div class="world-links">
      <small>CHARACTERS</small>
      <div class="chip-row">
        ${people.map(p=>`<button class="tag chip-button" data-open-person="${esc(p.id)}">${esc(p.name)}</button>`).join('')}
      </div>
    </div>

    <div class="world-links">
      <small>TEAMS &amp; EVENTS</small>
      <div class="chip-row">
        ${teams.map(t=>`<span class="tag">${esc(t.name)}</span>`).join('')}
        ${events.map(x=>`<button class="tag chip-button" data-event-jump="${esc(x.id)}">${esc(x.title)}</button>`).join('')}
      </div>
    </div>

    <a class="atlas-link" target="_blank" rel="noreferrer" href="${esc(w.publisherUrl)}">Explore publisher universe ↗</a>
  </article>`;
}

function eventCard(x){
  const people=(x.participants||[])
    .map(id=>state.characters.find(p=>p.id===id))
    .filter(Boolean);

  const comics=(x.comicIds||[])
    .map(id=>state.comics.find(c=>c.id===id))
    .filter(Boolean);

  return `<article class="event-card">
    <div class="event-year">
      ${esc(x.year)}
      <span>${esc(x.universe)}</span>
    </div>

    <div class="event-copy">
      <div class="timeline-top">
        <span>${esc(x.type.toUpperCase())}</span>
        <span>EVENT</span>
      </div>

      <h3>${esc(x.title)}</h3>
      <p>${esc(x.summary)}</p>

      <div class="chip-row">
        ${people.map(p=>`<button class="tag chip-button" data-open-person="${esc(p.id)}">${esc(p.name)}</button>`).join('')}
        ${comics.map(c=>`<a class="tag" target="_blank" rel="noreferrer" href="${esc(c.publisherUrl)}">${esc(c.title)} ↗</a>`).join('')}
      </div>

      <div class="event-actions">
        <a target="_blank" rel="noreferrer" href="${esc(x.publisherUrl)}">Publisher reading info ↗</a>
        ${savedButton('event',x.id)}
      </div>
    </div>
  </article>`;
}

function renderEvents(){
  const rows=state.events
    .filter(x=>(state.storylineUniverse==='All'||x.universe===state.storylineUniverse)&&matches(x))
    .sort((a,b)=>a.year-b.year);

  $('#event-grid').innerHTML=rows.length
    ?rows.map(eventCard).join('')
    :'<div class="loading">No events match these filters.</div>';
}

function renderAtlas(){
  const u=$('#atlas-universe-filter').value;

  const teams=state.teams.filter(t=>
    (u==='All'||t.universe===u)&&matches(t)
  );

  const worlds=state.worlds.filter(w=>
    (u==='All'||w.universe===u)&&matches(w)
  );

  $('#team-grid').innerHTML=teams.map(teamCard).join('')
    ||'<div class="loading">No teams match this universe.</div>';

  $('#world-grid').innerHTML=worlds.map(worldCard).join('')
    ||'<div class="loading">No worlds match this universe.</div>';
  renderUniverseGraph();
}

function renderUniverseGraph(){
  const host=$('#universe-graph');
  if(!host||!window.PanelVerseCharacterIntelligence)return;
  const continuitySelect=$('#graph-continuity');
  const continuityValues=[...new Set([
      ...(state.characterVersions||[]).map(item=>item.continuity),
      ...state.characters.flatMap(person=>(person.relationships||[]).map(item=>item.continuity))
    ].filter(Boolean))].sort();
  const continuitySignature=continuityValues.join('|');
  if(continuitySelect.dataset.signature!==continuitySignature){
    const previous=continuitySelect.value;
    continuitySelect.innerHTML='<option>All continuities</option>'+continuityValues.map(value=>`<option>${esc(value)}</option>`).join('');
    continuitySelect.dataset.signature=continuitySignature;
    if(continuityValues.includes(previous))continuitySelect.value=previous;
  }
  const rootSelect=$('#graph-root');
  if(Number(rootSelect.dataset.count)!==state.characters.length){
    const previous=rootSelect.value;
    rootSelect.innerHTML=state.characters.map(person=>`<option value="${esc(person.id)}">${esc(person.name)} · ${esc(person.universe)}</option>`).join('');
    rootSelect.dataset.count=String(state.characters.length);
    rootSelect.value=state.characters.some(person=>person.id===previous)?previous:state.characters.some(person=>person.id==='batman')?'batman':state.characters[0]?.id||'';
  }
  const rootId=$('#graph-root').value||state.characters[0]?.id;
  const relationshipType=$('#graph-type').value;
  const universe=$('#graph-universe').value;
  const continuity=$('#graph-continuity').value;
  const query=$('#graph-search').value.trim();
  const collapsed=$('#graph-toggle-connections').getAttribute('aria-pressed')==='false';
  const html=collapsed?'<p class="graph-empty">Connections are collapsed. Expand them to explore linked records.</p>':window.PanelVerseCharacterIntelligence.renderGraph({
    characters:state.characters,
    comics:state.comics,
    movies:state.movies,
    teams:state.teams,
    rootId,
    relationshipType,
    universe,
    continuity,
    query
  });
  host.innerHTML=html;
  const reset=window.PanelVerseCharacterIntelligence.bindGraphPanZoom(host);
  $('#graph-reset').onclick=()=>{if(reset)reset();$('#graph-search').value='';$('#graph-type').selectedIndex=0;$('#graph-universe').selectedIndex=0;$('#graph-continuity').selectedIndex=0;renderUniverseGraph();};
  $('#graph-status').textContent=`${state.characters.length} character profiles · relationships are continuity-labelled where recorded.`;
}

async function loadAtlasCatalog(){
  try{
    const [t,w,e]=await Promise.all([
      api('/api/teams'),
      api('/api/worlds'),
      api('/api/events')
    ]);

    state.teams=t.data;
    state.worlds=w.data;
    state.events=e.data;

    renderAtlas();
    renderEvents();
    renderSavedUniverse();
  }catch(error){
    $('#team-grid').innerHTML=`<div class="error-state">${esc(error.message)}</div>`;
  }
}

function renderSavedUniverse(){
  const types=['team','world','event'];
  const mode=state.shelfMode;
  let entries=[];

  for(const type of types){
    if(mode!=='all'&&mode!==type)continue;

    for(const row of state.shelf.filter(x=>x.itemType===type)){
      const source=type==='team'
        ?state.teams
        :type==='world'
          ?state.worlds
          :state.events;

      const item=source.find(y=>y.id===row.itemId);

      if(item){
        entries.push({type,item});
      }
    }
  }

  $('#shelf-universe-items').innerHTML=entries
    .map(({type,item})=>`<article class="saved-universe-card">
      <small>${esc(type.toUpperCase())} · ${esc(item.universe.toUpperCase())}</small>
      <h3>${esc(item.name||item.title)}</h3>
      <p>${esc(item.summary||item.description)}</p>
      ${savedButton(type,item.id)}
    </article>`)
    .join('');

  if(['team','world','event'].includes(mode)){
    $('#shelf-screen').innerHTML='';
    $('#shelf-characters').innerHTML='';
    $('#shelf-comics').innerHTML='';
  }

  if(mode==='all'||mode==='team'||mode==='world'||mode==='event'){
    $('#shelf-empty').hidden=state.shelf.length>0;
  }
}

const renderAllBeforeAtlas=renderAll;

renderAll=function(){
  renderAllBeforeAtlas();
  renderAtlas();
  renderEvents();
  renderSavedUniverse();
};

const pageBeforeAtlas=showPage;

showPage=function(id){
  pageBeforeAtlas(id);

  if(id==='atlas')renderAtlas();

  if(id==='storylines'){
    renderStorylines();
    renderEvents();
  }

  const titles={
    atlas:'Teams & worlds',
    storylines:'Storylines & events'
  };

  if(titles[id]){
    $('#breadcrumb-current').textContent=titles[id];
  }
};

$('#atlas-universe-filter').addEventListener('change',renderAtlas);

document.querySelectorAll('[data-story-tab]').forEach(button=>{
  button.addEventListener('click',()=>{
    document.querySelectorAll('[data-story-tab]').forEach(x=>x.classList.toggle('active',x===button));

    const events=button.dataset.storyTab==='events';

    $('#storyline-grid').hidden=events;
    $('#event-grid').hidden=!events;

    if(events)renderEvents();
  });
});

document.addEventListener('click',e=>{
  const eventButton=e.target.closest('[data-event-jump]');

  if(eventButton){
    showPage('storylines');
    document.querySelector('[data-story-tab="events"]').click();

    const record=state.events.find(x=>x.id===eventButton.dataset.eventJump);

    $('#global-search').value=record?.title||'';
    state.query=record?.title||'';

    renderEvents();
  }
});

loadAtlasCatalog();

const shelfBeforeUniverse=renderShelf;

renderShelf=function(){
  shelfBeforeUniverse();
  renderSavedUniverse();

  const count=state.shelf.filter(x=>
    state.shelfMode==='all'||x.itemType===state.shelfMode
  ).length;

  $('#shelf-empty').hidden=count>0;
};

// ============================================
// PANELVERSE 3.0 — READER IDENTITY
// ============================================

function updateReaderIdentity(reader){
  const displayName=reader?.name?.trim()||'Guest reader';

  const nameNode=document.querySelector('.profile b');
  const statusNode=document.querySelector('.profile small');
  const avatarNode=document.querySelector('.profile .avatar');
  const signInLink=document.querySelector('.top-actions a[href="/login"]');

  if(nameNode)nameNode.textContent=displayName;
  if(statusNode)statusNode.textContent=reader?'PanelVerse account':'Guest browsing';
  if(avatarNode)avatarNode.textContent=reader?initials(displayName):'G';

  if(signInLink)signInLink.hidden=Boolean(reader);
}

async function loadReaderProfiles(){
  try{
    const r=await api('/api/profiles');
    const select=$('#profile-select');

    if(!Array.isArray(r.data)||!r.data.length){
      select.innerHTML='<option value="guest">Guest browsing</option>';
      select.value='guest';
      currentOwner='guest';

      updateReaderIdentity(null);

      ['#export-library','#import-library','#sign-out'].forEach(selector=>{
        const el=$(selector);
        if(el)el.hidden=true;
      });

      return;
    }

    const reader=r.data[0];

    select.innerHTML=r.data
      .map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`)
      .join('');

    currentOwner='local';
    select.value=currentOwner;

    updateReaderIdentity(reader);

    ['#export-library','#import-library','#sign-out'].forEach(selector=>{
      const el=$(selector);
      if(el)el.hidden=false;
    });
  }catch(error){
    toast('Reader profiles could not be loaded');
  }
}

async function switchReaderProfile(id){
  currentOwner=id;
  localStorage.setItem('panelverse-profile',id);

  try{
    const [s,p]=await Promise.all([
      api('/api/shelf?owner='+encodeURIComponent(id)),
      api('/api/progress?owner='+encodeURIComponent(id))
    ]);

    state.shelf=s.data;
    state.progress=p.data;

    renderAll();
    renderReadingInsights();
    toast('Reader profile switched');
  }catch(error){
    toast(error.message);
  }
}

$('#profile-select').addEventListener('change',()=>{
  switchReaderProfile('local');
});

$('#export-library').addEventListener('click',async()=>{
  try{
    const backup=await api('/api/backup?owner='+encodeURIComponent(currentOwner));

    const blob=new Blob(
      [JSON.stringify(backup,null,2)],
      {type:'application/json'}
    );

    const link=document.createElement('a');
    const url=URL.createObjectURL(blob);

    link.href=url;
    link.download=`panelverse-${currentOwner}-backup.json`;
    link.click();

    URL.revokeObjectURL(url);

    toast('Library backup downloaded');
  }catch(error){
    toast(error.message);
  }
});

$('#import-library').addEventListener('click',()=>{
  $('#import-file').click();
});

$('#import-file').addEventListener('change',async e=>{
  const file=e.target.files?.[0];
  if(!file)return;

  try{
    const backup=JSON.parse(await file.text());

    const result=await api('/api/backup',{
      method:'POST',
      body:JSON.stringify({...backup,owner:currentOwner})
    });

    await switchReaderProfile(currentOwner);

    toast(`Imported ${result.shelfCount} saved items and ${result.progressCount} reading records`);
  }catch(error){
    toast(error.message||'This backup could not be imported');
  }finally{
    e.target.value='';
  }
});

function setupCharacterCompare(){
  const left=$('#compare-left');
  const right=$('#compare-right');

  if(!left||!right)return;

  const compareRecords=[...state.characters,...(state.characterVersions||[])];
  const options=compareRecords
    .map(p=>`<option value="${esc(p.id)}">${esc(p.name)} · ${esc(p.continuity||p.universe)}</option>`)
    .join('');

  left.innerHTML=options;
  right.innerHTML=options;

  left.value=compareRecords.some(p=>p.id==='spider-man')
    ?'spider-man'
    :state.characters[0]?.id||'';

  right.value=compareRecords.some(p=>p.id==='batman')
    ?'batman'
    :state.characters[1]?.id||'';

  left.addEventListener('change',renderCharacterCompare);
  right.addEventListener('change',renderCharacterCompare);

  renderCharacterCompare();
}

function renderCharacterCompare(){
  const records=[...state.characters,...(state.characterVersions||[])];
  const a=records.find(p=>p.id===$('#compare-left').value);
  const b=records.find(p=>p.id===$('#compare-right').value);

  if(!a||!b)return;

  const fields=[
    ['Universe',p=>p.universe],
    ['Role',p=>p.kind],
    ['Identity',p=>p.identity],
    ['First appearance',p=>p.firstAppearance],
    ['Continuity',p=>p.continuity||'Primary catalog record'],
    ['Affiliations',p=>(p.groupAffiliations||[]).join(' · ')||'Not recorded'],
    ['Powers & skills',p=>(p.powers||[]).join(' · ')||'Not recorded'],
    ['Strengths',p=>(p.strengths||[]).join(' · ')||'Not recorded'],
    ['Weaknesses',p=>(p.weaknesses||[]).join(' · ')||'Not recorded'],
    ['Equipment',p=>(p.equipment||[]).join(' · ')||'Not recorded'],
    ['Appearances',p=>(p.appearances||[]).map(x=>x.title).join(' · ')||'Not linked']
  ];

  const shared=(a.powers||[]).filter(x=>(b.powers||[]).includes(x));

  $('#compare-result').innerHTML=`
    <div class="compare-shared">
      <small>SHARED ABILITIES</small>
      <span>${shared.length?shared.map(x=>esc(x)).join(' · '):'No shared listed abilities. Comparison does not determine a canon winner.'}</span>
    </div>
    <div class="compare-table">
      <div class="compare-header">
        <span>PROFILE</span>
        <b>${esc(a.name)}</b>
        <b>${esc(b.name)}</b>
      </div>
      ${fields.map(([label,get])=>`
        <div class="compare-row">
          <small>${esc(label.toUpperCase())}</small>
          <span>${esc(get(a))}</span>
          <span>${esc(get(b))}</span>
        </div>
      `).join('')}
    </div>`;
}

loadReaderProfiles();

const shelfBeforeFinalFilters=renderShelf;

renderShelf=function(){
  shelfBeforeFinalFilters();

  if(['team','world','event'].includes(state.shelfMode)){
    $('#shelf-screen').innerHTML='';
    $('#shelf-characters').innerHTML='';
    $('#shelf-comics').innerHTML='';
  }

  const visible=state.shelf.filter(x=>
    state.shelfMode==='all'||x.itemType===state.shelfMode
  ).length;

  $('#shelf-empty').hidden=visible>0;
};

const signOutButton=document.querySelector('#sign-out');

if(signOutButton){
  signOutButton.addEventListener('click',async()=>{
    try{
      await api('/api/logout',{method:'POST'});
      localStorage.removeItem('panelverse-profile');
      location.replace('/login');
    }catch(error){
      toast(error.message);
    }
  });
}

// ============================================
// PANELVERSE 3.0 — TMDB MOVIE DISCOVERY
// ============================================

const tmdbForm=document.querySelector('#tmdb-search-form');

if(tmdbForm){
  tmdbForm.addEventListener('submit',async event=>{
    event.preventDefault();

    const query=document.querySelector('#tmdb-search-input').value.trim();
    const status=document.querySelector('#tmdb-search-status');
    const results=document.querySelector('#tmdb-results');

    if(query.length<2){
      status.textContent='Enter at least two characters.';
      return;
    }

    status.textContent='Searching the live movie and TV catalog…';
    results.innerHTML='';

    try{
      const response=await api('/api/discover/tmdb?q='+encodeURIComponent(query));

      if(!response.configured){
        status.textContent=response.authRejected
          ? 'TMDB rejected the server credentials. Update TMDB_API_KEY or TMDB_READ_ACCESS_TOKEN in the deployed server environment; other artwork sources will continue to work.'
          : 'Live movie search is ready to configure. Add TMDB_API_KEY or TMDB_READ_ACCESS_TOKEN to the server environment.';
        return;
      }

      status.textContent=`${response.results.length} results · Metadata provided by TMDB`;

      results.innerHTML=response.results.map(item=>`
        <article class="screen-card">
          <div class="screen-card-art" style="${item.posterUrl?`background-image:linear-gradient(180deg,transparent,#101018),url('${esc(item.posterUrl)}');background-size:cover;background-position:center`:''}">
            <span>${esc(item.mediaType.toUpperCase())}</span>
            <b>${esc(item.year||'')}</b>
          </div>
          <div class="screen-card-body">
            <h3>${esc(item.title)}</h3>
            <p>${esc(item.overview||'No description available.')}</p>
            <a class="publisher-link" href="${esc(item.tmdbUrl)}" target="_blank" rel="noreferrer">View source ↗</a>
          </div>
        </article>
      `).join('')||'<p>No matching titles found.</p>';
    }catch(error){
      status.textContent=error.message||'Live search is unavailable.';
    }
  });
}

function renderSavedDiscoveries(){
  const container=$('#shelf-discoveries');
  if(!container)return;

  const rows=state.discoveries.filter(row=>
    state.shelfMode==='all'||state.shelfMode==='discovery'
  );
  container.innerHTML=rows.map(row=>{
    const item=row.payload||{};
    const links=(Array.isArray(item.sourceLinks)?item.sourceLinks:[])
      .filter(link=>typeof link.url==='string'&&link.url.startsWith('https://'))
      .map(link=>`<a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.label||'Open source')} ↗</a>`)
      .join('');
    const image=typeof item.imageUrl==='string'&&item.imageUrl.startsWith('https://')
      ?`<img src="${esc(item.imageUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:'';
    return `<article class="saved-discovery-card"><div class="saved-discovery-art">${image}<span>${esc(item.type||'discovery')}</span></div><div class="saved-discovery-copy"><small>${esc(item.source||'Public source')}</small><h3>${esc(item.title||'Saved discovery')}</h3><p>${esc(item.summary||'Open the original source for more information.')}</p><div class="discovery-links">${links}</div><button class="save-inline" data-remove-discovery="${esc(row.discoveryId)}">Remove from shelf</button></div></article>`;
  }).join('');
}

const renderShelfBeforeWebDiscoveries=renderShelf;
renderShelf=function(){
  renderShelfBeforeWebDiscoveries();
  renderSavedDiscoveries();

  if(state.shelfMode==='discovery'){
    $('#shelf-universe-items').innerHTML='';
    $('#shelf-screen').innerHTML='';
    $('#shelf-characters').innerHTML='';
    $('#shelf-comics').innerHTML='';
  }

  const visible=state.shelfMode==='discovery'
    ?state.discoveries.length
    :state.shelfMode==='all'
      ?state.shelf.length+state.discoveries.length
      :state.shelf.filter(row=>row.itemType===state.shelfMode).length;
  $('#shelf-empty').hidden=visible>0;
  if(state.shelfMode==='discovery'){
    $('#shelf-empty h3').textContent='No web discoveries saved yet';
    $('#shelf-empty p').textContent='Search public sources and save useful results here.';
  }else{
    $('#shelf-empty h3').textContent='Your shelf is ready';
    $('#shelf-empty p').textContent='Save something to your shelf to see it here.';
  }
};

document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-remove-discovery]');
  if(!button)return;

  const row=state.discoveries.find(item=>item.discoveryId===button.dataset.removeDiscovery);
  if(!row)return;
  button.disabled=true;
  try{
    state.discoveries=(await api('/api/discovery-saves',{
      method:'DELETE',
      body:JSON.stringify({item:row.payload})
    })).data;
    renderAll();
    window.dispatchEvent(new Event('panelverse:discoveries-updated'));
    toast('Removed web discovery from your shelf');
  }catch(error){
    button.disabled=false;
    toast(error.message);
  }
});
