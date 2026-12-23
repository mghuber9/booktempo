'use strict';
const C=window.BOOKSCROLL_CATALOG;
const main=document.querySelector('#main'), nav=document.querySelector('#nav'), navToggle=document.querySelector('#nav-toggle');
const approved=C.books.filter(b=>b.status==='approved'), review=C.books.filter(b=>b.status==='review'), PAGE=24;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=encodeURIComponent, fmt=n=>Number(n).toLocaleString('en-US');
const txt=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const brief=(s,n=175)=>s.length>n?s.slice(0,n).replace(/\s+\S*$/,'')+'…':s;
const bookRoute=b=>'#book/'+enc(b.key);
const catRoute=(k,v,scope='library')=>'#'+scope+'?'+k+'='+enc(v);
const countLabel=(n,word='book')=>n+' '+word+(n===1?'':'s');
const allValues=(books,key)=>[...new Set(books.flatMap(b=>key==='author'?[b.author]:b.categories))].sort((a,b)=>a.localeCompare(b));
function cover(b){const style=b.status==='review'?(b.author==='Adam Smith'?'blue':'warm'):'';return '<div class="cover '+style+'" aria-hidden="true"><strong>'+esc(b.title)+'</strong><span>'+esc(b.author)+'</span></div>';}
function download(b){return '<a class="btn secondary" href="'+esc(b.path)+'" download>Download HTML</a>';}
function read(b){return '<a class="btn" href="'+esc(b.path)+'" target="_blank" rel="noopener">Open reader (new tab)</a>';}
function editions(b){return b.editions.map(e=>'<span class="chip">'+esc(e.type==='reading'?e.minutes+' min':e.type==='full'?'Full text':'Study guide')+'</span>').join('');}
function card(b){return '<article class="book-card"><div class="book-top">'+cover(b)+'<div><h3><a href="'+bookRoute(b)+'">'+esc(b.title)+'</a></h3><p>'+esc(b.author)+(b.year?' · '+esc(b.year):'')+'</p>'+(b.status==='review'?'<span class="status">Provisional</span>':'')+'</div></div><div class="book-body"><p>'+esc(brief(b.description))+'</p><div class="edition-list">'+editions(b)+'</div><div class="actions">'+read(b)+'<a class="btn secondary" href="'+bookRoute(b)+'">Book details</a></div></div></article>';}
function heading(title,desc){return '<div class="page-head"><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div>';}
function sectionTitle(title,link,linkText){return '<div class="section-head"><h2>'+esc(title)+'</h2>'+(link?'<a href="'+link+'">'+esc(linkText)+'</a>':'')+'</div>';}
function browseCard(title,sub,href){return '<a class="browse-card" href="'+href+'"><h3>'+esc(title)+'</h3><p>'+esc(sub)+'</p></a>';}
function collectionCard(c){return browseCard(c.title,c.description+' · '+countLabel(c.keys.length),'#collection/'+enc(c.id));}
function home(){
 const featured=approved[0];
 main.innerHTML='<section class="hero"><div class="hero-copy"><h1>Great books.<br>At your own pace.</h1><p>Discover classic literature through thoughtfully shortened editions and study guides, with complete original texts where available.</p><div class="actions"><a class="btn" href="#library">Explore the library</a><a class="btn secondary" href="#collections">Browse collections</a></div></div>'+(featured?'<div class="hero-feature">'+cover(featured)+'<div class="eyebrow">Featured read</div><h2>'+esc(featured.title)+'</h2><p>'+esc(featured.author)+'</p><a class="btn" href="'+bookRoute(featured)+'">Choose your edition</a></div>':'')+'</section><section class="section">'+sectionTitle('Approved library','#library','View all '+countLabel(approved.length))+'<div class="cards">'+approved.slice(0,3).map(card).join('')+'</div></section><section class="section">'+sectionTitle('Browse by category','#categories','All categories')+'<div class="browse-grid">'+allValues(approved,'category').slice(0,6).map(v=>browseCard(v,countLabel(approved.filter(b=>b.categories.includes(v)).length),catRoute('category',v))).join('')+'</div></section><section class="section">'+sectionTitle('Reading collections','#collections','All collections')+'<div class="browse-grid">'+C.collections.filter(c=>c.status==='approved').slice(0,6).map(collectionCard).join('')+'</div></section>';
}
function listPage(scope,params){
 const list=scope==='review'?review:approved;
 const coll=params.get('collection');const collection=C.collections.find(c=>c.id===coll&&c.status===(scope==='review'?'review':'approved'));
 const title=collection?collection.title:scope==='review'?'Provisional review library':'Complete library';
 let currentPage=1;
 main.innerHTML=heading(title,collection?collection.description:scope==='review'?'Editorial review copies. These books are not approved for publication.':'Browse the approved collection by title, author, category or reading edition.')+(scope==='review'?'<div class="notice"><strong>Review only.</strong> These readers are preserved as supplied. Editorial and production checks are not implied by website integration.</div>':'')+'<div class="filters"><label class="field" for="search">Search books<input id="search" type="search" placeholder="Title, author, keyword or edition" value="'+esc(params.get('q')||'')+'"></label><label class="field" for="category">Category<select id="category"><option value="">All categories</option>'+allValues(list,'category').map(v=>'<option>'+esc(v)+'</option>').join('')+'</select></label><label class="field" for="author">Author<select id="author"><option value="">All authors</option>'+allValues(list,'author').map(v=>'<option>'+esc(v)+'</option>').join('')+'</select></label></div><div class="result-line"><div id="count" role="status" aria-live="polite"></div><button class="link-button" id="reset">Clear filters</button></div><div id="results" class="cards"></div><div id="pagination" class="pagination"></div>';
 const search=document.querySelector('#search'),category=document.querySelector('#category'),author=document.querySelector('#author'),results=document.querySelector('#results'),pagination=document.querySelector('#pagination');
 category.value=params.get('category')||'';author.value=params.get('author')||'';
 const indexed=list.map(b=>[b,txt([b.title,b.author,b.year,b.description,b.categories.join(' '),b.genres.join(' '),...b.editions.map(e=>e.name+' '+(e.minutes?e.minutes+' minute':''))].join(' '))]);
 function render(reset=false){
  if(reset)currentPage=1;
  const words=txt(search.value.trim()).split(/\s+/).filter(Boolean);
  const matching=indexed.filter(([b,s])=>(!collection||collection.keys.includes(b.key))&&(!category.value||b.categories.includes(category.value))&&(!author.value||b.author===author.value)&&words.every(w=>s.includes(w))).map(([b])=>b).sort((a,b)=>collection?collection.keys.indexOf(a.key)-collection.keys.indexOf(b.key):a.title.localeCompare(b.title));
  const pages=Math.max(1,Math.ceil(matching.length/PAGE));currentPage=Math.min(currentPage,pages);
  document.querySelector('#count').textContent=countLabel(matching.length)+' found'+(pages>1?' · page '+currentPage+' of '+pages:'');
  results.innerHTML=matching.length?matching.slice((currentPage-1)*PAGE,currentPage*PAGE).map(card).join(''):'<div class="empty" style="grid-column:1/-1">No matching books. Try a different search or clear the filters.</div>';
  pagination.innerHTML=pages>1?'<button id="previous" '+(currentPage===1?'disabled':'')+'>Previous</button><span>Page '+currentPage+' of '+pages+'</span><button id="next" '+(currentPage===pages?'disabled':'')+'>Next</button>':'';
  pagination.querySelector('#previous')?.addEventListener('click',()=>{currentPage--;render();results.scrollIntoView({block:'start'});});
  pagination.querySelector('#next')?.addEventListener('click',()=>{currentPage++;render();results.scrollIntoView({block:'start'});});
  const p=new URLSearchParams();if(coll)p.set('collection',coll);if(search.value)p.set('q',search.value);if(category.value)p.set('category',category.value);if(author.value)p.set('author',author.value);
  const url=collection?'#collection/'+enc(collection.id)+(p.size?'?'+p:''):'#'+scope+(p.size?'?'+p:'');if(location.hash!==url){try{history.replaceState(null,'',url)}catch(e){}}
 }
 search.addEventListener('input',()=>render(true));category.addEventListener('change',()=>render(true));author.addEventListener('change',()=>render(true));document.querySelector('#reset').addEventListener('click',()=>{search.value='';category.value='';author.value='';render(true);search.focus();});render();
}
function browse(key){
 const title=key==='author'?'Browse by author':'Browse by category';
 main.innerHTML=heading(title,'Find an approved book by '+key+'.')+'<div class="browse-grid">'+allValues(approved,key).map(v=>browseCard(v,countLabel(approved.filter(b=>key==='author'?b.author===v:b.categories.includes(v)).length),catRoute(key,v))).join('')+'</div>';
}
function collections(){
 main.innerHTML=heading('Reading collections','Explore themed selections from the approved library.')+'<div class="browse-grid">'+C.collections.filter(c=>c.status==='approved').map(collectionCard).join('')+'</div>'+(C.preview&&C.collections.some(c=>c.status==='review')?'<section class="section">'+sectionTitle('Provisional collections','#review','Review area')+'<div class="browse-grid">'+C.collections.filter(c=>c.status==='review').map(collectionCard).join('')+'</div></section>':'');
}
function detail(b){
 main.innerHTML='<p><a href="#'+(b.status==='review'?'review':'library')+'">← Back to '+(b.status==='review'?'review library':'library')+'</a></p>'+(b.status==='review'?'<div class="notice"><strong>Provisional reader.</strong> Not approved for publication.</div>':'')+'<article class="detail">'+cover(b)+'<div><h1>'+esc(b.title)+'</h1><p class="byline">'+esc(b.author)+(b.year?' · '+esc(b.year):'')+'</p><div class="edition-list">'+b.categories.map(c=>'<a class="chip" href="'+catRoute('category',c,b.status==='review'?'review':'library')+'">'+esc(c)+'</a>').join('')+'</div><p class="description">'+esc(b.description)+'</p><p class="muted">'+esc(b.rights)+' · '+(b.size/1024/1024).toFixed(2)+' MB HTML</p><div class="actions">'+read(b)+download(b)+'</div><h2 style="margin-top:27px">Available editions</h2><div class="edition-table">'+b.editions.map(e=>'<div class="edition-row"><span>'+esc(e.type==='reading'?e.minutes+'-minute '+e.name:e.name)+'</span><span>'+fmt(e.words)+' words</span></div>').join('')+'</div><p class="muted">Open the reader in a new tab to choose an edition. Close that tab or switch back to return to the library. Download the HTML to read offline in a browser. Bookmarks are saved locally when browser storage is available.</p></div></article>';
}
function about(){
 main.innerHTML='<article class="about">'+heading('About BookScroll','Read the book in less time, rather than read about the book.')+'<p>BookScroll is a digital library of standalone reading editions. Choose an edition that fits your time and interest, then enjoy the work in a distraction-free reader.</p><h2>Reading your way</h2><p>Depending on the book’s length and availability, choose a 5-, 15-, 30-, 45- or 60-minute edition, a study guide, or the complete original text. Shorter books may not need every reading length.</p><h2>Offline and accessible</h2><p>Each book is a portable HTML file. Open it in a browser, adjust font size and appearance, switch between page and continuous scrolling modes, and use the built-in navigation. Local bookmarks depend on your browser; they do not sync between devices.</p><h2>Editorial standards</h2><p>Only approved books appear in the public library. BookScroll aims to retain the voice and meaning of the original, while clearly separating study material from the reading experience.</p></article>';
}
function route(){
 const hash=(location.hash||'#home').slice(1), [part,query='']=hash.split('?'), [page,id]=part.split('/');let active=page;
 if(page==='home'||!page)home();
 else if(page==='library'||(page==='review'&&C.preview))listPage(page,new URLSearchParams(query));
 else if(page==='categories')browse('category');
 else if(page==='authors')browse('author');
 else if(page==='collections')collections();
 else if(page==='about')about();
 else if(page==='book'){let decoded;try{decoded=decodeURIComponent(id||'')}catch(e){decoded=''}const b=C.books.find(x=>x.key===decoded);if(b){detail(b);active=b.status==='review'?'review':'library';}else notFound();}
 else if(page==='collection'){const c=C.collections.find(x=>enc(x.id)===id);if(c){listPage(c.status==='review'?'review':'library',new URLSearchParams(query+'&collection='+enc(c.id)));active='collections';}else notFound();}
 else notFound();
 nav.querySelectorAll('a').forEach(a=>a.getAttribute('href')==='#'+active?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 nav.classList.remove('open');navToggle.setAttribute('aria-expanded','false');window.scrollTo(0,0);main.focus({preventScroll:true});
}
function notFound(){main.innerHTML=heading('Page not found','This entry is not available in this version of the library.')+'<a class="btn" href="#library">Back to library</a>';}
function theme(v){document.documentElement.dataset.theme=v;document.querySelector('#theme').setAttribute('aria-label','Switch to '+(v==='dark'?'light':'dark')+' mode');try{localStorage.setItem('bookscroll-site-theme',v)}catch(e){}}
let initial;try{initial=localStorage.getItem('bookscroll-site-theme')}catch(e){}theme(initial||((matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'));document.querySelector('#theme').addEventListener('click',()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
navToggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');navToggle.setAttribute('aria-expanded',String(open));});
document.querySelector('#review-link').hidden=!C.preview;document.querySelector('#preview-banner').hidden=!C.preview;
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView({block:'start'});});
window.addEventListener('hashchange',route);route();
