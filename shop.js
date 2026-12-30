const cartKey='mdSalonCart'
function readCart(){
 try{return new Map(JSON.parse(localStorage.getItem(cartKey)||'[]').filter(([id,n])=>Number.isSafeInteger(n)&&n>0&&n<=999))}catch{return new Map()}
}
let cart=readCart()
for(const [old,id] of [['pdf-122','3'],['pdf-291','11'],['pdf-7','pdf-6']]){
 if(cart.has(old)){cart.set(id,Math.min(999,(cart.get(id)||0)+cart.get(old)));cart.delete(old)}
}
function cartRows(){
 const indexed=new Map(products.map(x=>[x.id,x]))
 return [...cart].map(([id,count])=>({x:indexed.get(id),count})).filter(row=>row.x)
}

function modelKey(x){return x.modelId||JSON.stringify([seriesName(x),x.n,x.c,x.k])}
function models(rows){const seen=new Set();return rows.filter(x=>{const key=modelKey(x);if(seen.has(key))return false;seen.add(key);return true})}
function variants(x){return products.filter(t=>modelKey(t)===modelKey(x))}
function optionName(x){
 const label=x.variant||x.d?.split(' из коллекции')[0]?.slice(0,70)||types[x.c].single
 return label+(x.s?' · '+x.s.split(' ').join(' × ')+' см':'')
}

function enableHorizontalScroll(strip){
 strip.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return
  const x=strip.scrollLeft
  strip.scrollLeft+=e.deltaY*(e.deltaMode===1?16:1)
  if(strip.scrollLeft!==x)e.preventDefault()
 },{passive:false})
 let start=null,offset=0,drag=false
 strip.onpointerdown=e=>{
  drag=false
  if(e.pointerType!=='mouse'||e.button!==0)return
  start=e.clientX;offset=strip.scrollLeft
 }
 strip.onpointermove=e=>{
  if(start===null||!(e.buttons&1))return
  const dx=e.clientX-start
  if(!drag&&Math.abs(dx)<5)return
  drag=true
  strip.setPointerCapture(e.pointerId)
  strip.classList.add('dragging')
  strip.scrollLeft=offset-dx
 }
 strip.onpointerup=strip.onpointercancel=strip.onlostpointercapture=()=>{start=null;strip.classList.remove('dragging')}
 strip.addEventListener('click',e=>{if(drag&&e.detail){e.preventDefault();e.stopPropagation()}drag=false},true)
}

const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const url=encodeURIComponent,seriesName=x=>x.collection?.trim()||x.n.trim(),link=n=>'#series/'+url(n),product=x=>'#product/'+url(x.id)
let previewKeys=new Set()
function preview(k){
 if(previewKeys.has(k))return 'thumb-'+k.replace(/-(jpeg|jpg|png)\.webp$/,'.$1').replace('.','-')+'.webp'
 return /^clean-(w0|w1|m80|g641)-png\.webp$/.test(k)?k.replace('-png.webp','-1600.webp'):k
}
const img=(k,alt='',priority=false,defer=false)=>`<img draggable="false" ${priority?'fetchpriority="high"':'loading="lazy" decoding="async"'} ${defer?'data-lazy':'src'}="./img/${url(k)}" alt="${esc(alt)}">`
const deferredMedia=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting)continue
  deferredMedia.unobserve(target)
  if(target.dataset.lazy)target.src=target.dataset.lazy
  if(target.dataset.interior)target.style.setProperty('--interior','url("'+target.dataset.interior+'")')
  target.removeAttribute('data-lazy')
  target.removeAttribute('data-interior')
 }
},{rootMargin:'450px 340px',scrollMargin:'0px 340px'})
function loadNearby(root){
 root.querySelectorAll('[data-lazy],[data-interior]').forEach(el=>deferredMedia.observe(el))
}
const photos=x=>x.k.startsWith('mdl-')?x.photos:[...x.photos].sort((a,b)=>+b.includes('studio')-+a.includes('studio'))
const name=x=>types[x.c].single+' '+x.n
const icon=(d)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
function heroPhoto(n){
 const key=cover(n)
 if(!/^clean-(w0|w1|m80|g641)-png\.webp$/.test(key))return img(key,n,true)
 const base='./img/'+key.slice(0,-9)
 return '<picture><source type="image/webp" srcset="'+base+'-800.webp 800w, '+base+'-1600.webp 1600w" sizes="(max-width:760px) 140vh, 100vw">'+img(key,n,true)+'</picture>'
}
const button=(act,label,content=label)=>`<button data-do="${act}" aria-label="${esc(label)}">${content}</button>`
const closeBtn=button('close','Закрыть','×'),bar=`<div class="strip">${Array.from({length:6},(_,i)=>`<span ${i?'aria-hidden="true"':''}>Мебель из Турции　 ·　 Подбор мебели, доставка и сборка</span>`).join('')}</div>`
const view=$('#view'),mast=$('#mast'),layer=$('#layer'),msg=$('#message'),foot=$('#foot')
const motion=matchMedia('(prefers-reduced-motion: reduce)'),smooth=()=>motion.matches?'instant':'smooth'
let db,products=[],types,series,groups,active=0,timer,menuTimer,zoomIndex=0,frames=[],quantity=1,selected,route='',search='',order='',lastFocus
const find=id=>products.find(x=>x.id===id)
const bySeries=n=>products.filter(x=>seriesName(x)===n)
const roomTypes=[['Гостиная',[0,1,2,6,8,9,13,14,15,16,18]],['Столовая',[3,4,7,10,11,17,19,20,21]],['Спальня',[5,12,22]]]
const room=n=>scenes.find(s=>s[0]===n)
const cover=n=>room(n)?slideOverrides[room(n)[1]]||'clean-'+room(n)[1]+'-png.webp':db.galleries?.[n]?.[0]||(bySeries(n).find(x=>!x.k.includes('studio'))||bySeries(n)[0])?.k
const price=(x,label='Узнать цену')=>button('price:'+x.id,label)
const filter=q=>products.filter(x=>[name(x),seriesName(x),types[x.c].title,x.variant].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
const categoryLinks=()=>types.map((t,i)=>groups[i].length?`<a href="#catalog/${i}">${esc(t.title)}</a>`:'').join('')
const pages='<a href="#about">О компании</a><a href="#services">Услуги</a><a href="#contacts">Контакты</a>'
const menuBars='<svg class="menuBars" viewBox="0 0 20 20" aria-hidden="true"><path d="M1 10H19"/><path d="M1 10H19"/><path d="M1 10H19"/></svg>'
function shell(){
 mast.insertAdjacentHTML('afterbegin',button('menu','Меню',menuBars))
 const previews=[0,3,5].filter(i=>groups[i]?.length).map(i=>`<a href="#catalog?room=${[0,3,5].indexOf(i)}">${img(preview(groups[i].find(x=>!x.k.includes('studio'))?.k||groups[i][0].k))}<span>${['Гостиная','Столовая','Спальня'][[0,3,5].indexOf(i)]}</span></a>`).join('')
 $('nav').innerHTML=`<div><a href="#collections" aria-expanded="false">Коллекции ˅</a><section class="mega">${previews}</section></div>
 <div><a href="#catalog" aria-expanded="false">Товары ˅</a><section> <a href="#catalog">Все товары</a>${categoryLinks()}</section></div>${pages}`
 $('#tools').innerHTML=button('search','Поиск',icon('M20 20L15 15M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0'))+button('cart','Корзина',icon('M4 8H20L21 21H3ZM9 10V6a3 3 0 1 1 6 0v4')+'<b></b>')
 all('nav>div').forEach(el=>{
  const open=()=>{clearTimeout(menuTimer);hideNav();el.classList.add('open');el.firstChild.ariaExpanded='true'}
  el.onmouseenter=open;el.onfocusin=open
  el.onmouseleave=()=>menuTimer=setTimeout(hideNav,200)
  el.onfocusout=e=>{if(!el.contains(e.relatedTarget))hideNav()}
 })
 foot.innerHTML=`<div>${$('.logo').outerHTML}</div><div><strong>Главное меню</strong><a href="#collections">Коллекции</a><a href="#catalog">Каталог</a>${button('cart','Корзина')}</div><div><strong>Покупателям</strong>${pages}${['Как узнать цену','Доставка и сборка','Оплата и гарантия'].map((t,i)=>button('faq:'+i,t)).join('')}</div><div class="policyLinks"><strong>Политика</strong><a href="./privacy.html">Политика обработки персональных данных</a><a href="./cookies.html">Использование cookie и метрики</a><a href="./terms.html">Пользовательское соглашение</a><a href="./requisites.html">Сведения о продавце</a></div><div><strong>Контакты</strong>${db.phone?' <a href="tel:+'+esc(db.phone)+'">+'+esc(db.phone)+'</a>':''}${button('contact','WhatsApp')}</div>
 <div class="legalLinks">© MD lux 2026</div><small>Цены, наличие и сроки поставки уточняйте у менеджера. Запрос стоимости не оформляет заказ и не обязывает к покупке.</small>`
 all('#foot>div>strong').forEach((heading,i)=>{
  const panel=document.createElement('div'),toggle=document.createElement('button')
  panel.id='footer-group-'+i
  panel.className='footerPanel'
  const links=document.createElement('div')
  links.className='footerItems'
  while(heading.nextSibling)links.append(heading.nextSibling)
  panel.append(links)
  toggle.type='button'
  toggle.className='footerToggle'
  toggle.textContent=heading.textContent
  toggle.setAttribute('aria-controls',panel.id)
  toggle.setAttribute('aria-expanded','false')
  toggle.onclick=()=>{
   const opening=toggle.getAttribute('aria-expanded')!=='true'
   for(const other of foot.querySelectorAll('.footerToggle'))
    other.setAttribute('aria-expanded',String(other===toggle&&opening))
  }
  heading.after(toggle,panel)
 })
 let clicks=0,reset
 $('#foot .logo').onclick=e=>{clearTimeout(reset);reset=setTimeout(()=>clicks=0,4000);if(++clicks===3){e.preventDefault();return}}
 count()
}
function hideNav(){all('nav .open').forEach(el=>{el.classList.remove('open');el.firstChild.ariaExpanded='false'})}
function card(x){
 const list=photos(x).slice(0,8)
 return `<article data-id="${esc(x.id)}"><a href="${product(x)}"><div class="tile">${img(preview(list[0]),'',false,true)}${list.length>1?'<div class="segments">'+list.map(()=>'<i></i>').join('')+'</div>':''}</div><span>${esc(name(x))}</span></a><div class="quick">${button('add:'+x.id,'В корзину — '+name(x),'+')}</div></article>`
}
view.addEventListener('pointermove',e=>{
 const tile=e.target.closest('.tile')
 if(!tile||e.pointerType!=='mouse'||!tile.lastElementChild.matches('.segments'))return
 const list=photos(find(tile.closest('article').dataset.id)).slice(0,8)
 const i=Math.max(0,Math.min(list.length-1,Math.floor((e.clientX-tile.getBoundingClientRect().left)/tile.clientWidth*list.length)))
 if(tile.dataset.i===String(i))return
 const show=j=>{tile.dataset.i=j;tile.firstChild.removeAttribute('data-lazy');tile.firstChild.src='./img/'+url(preview(list[j]));[...tile.lastChild.children].forEach((v,k)=>v.classList.toggle('on',j===k))}
 show(i);tile.onpointerleave=()=>show(0)
})
const grid=rows=>`<div class="grid">${models(rows).map(card).join('')||'<p>Ничего не найдено. Попробуйте другое название.</p>'}</div>`
const crumb=title=>`<div class="crumb"><a href="#top">Главная</a> / ${esc(title)}</div>`
const heading=t=>`<h1 class="heading">${esc(t)}</h1>`
function listing(arg){
 const roomId=new URLSearchParams(location.hash.split('?')[1]).get('room')
 const zone=roomTypes.find((_,i)=>String(i)===roomId)
 const title=search?'Поиск «'+search+'»':zone?.[0]||types[arg]?.title||'Все товары'
 let rows=models(search?filter(search):zone?products.filter(x=>zone[1].includes(x.c)):groups[arg]||products)
 if(order)rows.sort((a,b)=>name(a).localeCompare(name(b),'ru')*(order==='az'?1:-1))
 return `<section class="wrap">${crumb(title)}${heading(title)}<div class="filters"><select id="sort" aria-label="Сортировка"><option value="">По умолчанию</option><option value="az">По названию А–Я</option><option value="za">По названию Я–А</option></select><select id="category" aria-label="Категория"><option value="">Все товары</option>${types.map((t,i)=>`<option value="${i}">${esc(t.title)}</option>`).join('')}</select></div>${grid(rows)}</section>`
}
function collections(){
 return `<section class="wrap">${crumb('Коллекции')}${heading('Коллекции')}<div class="grid rooms">${series.map(n=>`<a href="${link(n)}">${img(preview(cover(n)),n,false,true)}<span>${esc(n)} · ${models(bySeries(n)).length}</span></a>`).join('')}</div></section>`
}
const arrows=()=>button('prev','Предыдущее',icon('M15 5l-7 7 7 7'))+button('next','Следующее',icon('M9 5l7 7-7 7'))
function gallery(keys,title,wide=false){
 frames=[...new Set(keys)]
 zoomIndex=0
 return `<div class="gallery ${wide?'wide':''} ${frames.length===1?'solo':''}"><div class="track" tabindex="0" aria-label="Фото, листайте стрелками">${frames.map((k,i)=>`<button data-do="zoom:${i}" aria-label="Увеличить фото ${i+1}">${img(k,title,!i,i>1)}<em>⤢</em></button>`).join('')}</div>${frames.length>1?`<div class="photoPosition" aria-hidden="true" style="--total:${frames.length}"></div>`:''}${wide&&frames.length>1?'<div class="pager">'+arrows()+'</div>':''}</div>`
}
const dimension=x=>x.s?x.s.trim().split(/\s+/).join(' × ')+' см':''
const sectionArt={
 'Размеры':'M2 16.5 16.5 2 22 7.5 7.5 22Z M6 12.5l2 2 M9 9.5l3 3 M12 6.5l2 2 M15 3.5l3 3',
 'Информация о товаре':'M5 10V7a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v3 M7 14v-2a2.5 2.5 0 0 0-5 0v4a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-4a2.5 2.5 0 0 0-5 0v2Z M5 19v2 M19 19v2 M9 8h.1 M15 8h.1',
 'Доставка':'M4 17H2V5h12v12H8 M14 8h4l4 5v4h-2 M14 17h2 M17 8v5h5 M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M5 9h6 M5 12h3',
 'Сборка':'M21 6a5.5 5.5 0 0 1-7 7L6.5 20.5a2.5 2.5 0 0 1-3.5-3.5l7.5-7.5a5.5 5.5 0 0 1 7-7L14 6l3.5 3.5Z M5.3 18.3l.2-.2',
 'Оплата и гарантия':'M10 17H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3 M2 8h18 M5 13h3 M17 10l5 2v3c0 3-2 5-5 7-3-2-5-4-5-7v-3Z M15 15.5l1.5 1.5 3-3',
 'Состав коллекции':'M3 3h7v7H3Z M14 3h7v7h-7Z M3 14h7v7H3Z M14 14h7v7h-7Z'
}
const accordion=(t,body)=>`<details><summary>${icon(sectionArt[t.split(' · ')[0]])}${t}</summary>${body}</details>`
const serviceRows=()=>services.slice(1).map(([t,d],i)=>accordion(t,'<p>'+esc(d)+'</p>'+button('service:'+(i+1),'Уточнить условия'))).join('')
const related=(t,rows)=>rows.length?`<section class="wrap related"><div class="row"><h2>${t}</h2><a href="#catalog">Весь каталог</a></div>${grid(rows)}</section>`:''
function collection(n){
 const rows=models(bySeries(n))
 if(!rows.length)return collections()
 const pics=[db.galleries?.[n]?.[0]||cover(n),...(db.galleries?.[n]||[]).filter(k=>!k.includes('studio')), ...rows.map(x=>x.k).filter(k=>!k.includes('studio'))].filter(k=>n!=='Calista'||k!=='mdl-88bfdab49d7a38923c5a82-jpeg.webp')
 return `<div class="wrap spread productSpread">${gallery(pics,n,true)}<section class="spec"><h1>Коллекция ${esc(n)}</h1>${button('set','Узнать цену комплекта')}${button('addCollection','Добавить коллекцию в корзину')}${accordion('Состав коллекции · '+rows.length,'<div class="collectionItems">'+rows.map(x=>`<a href="${product(x)}">${esc(name(x))} ${esc(dimension(x))}</a>`).join('')+'</div>')}${serviceRows()}</section></div>${bar}${related('Предметы коллекции',rows)}`
}
let specObserver
function fitProductSections(){
 const spec=$('.productSpread .spec')
 if(!spec)return
 const sections=[...spec.querySelectorAll('details')]
 sections.forEach(section=>section.name='product-info')
 let width=0
 function measure(){
  if(!spec.isConnected)return
  width=spec.getBoundingClientRect().width
  const probe=spec.cloneNode(true)
  probe.style.cssText='position:absolute;inset:0 auto auto 0;visibility:hidden;pointer-events:none;min-height:0;width:'+width+'px'
  probe.inert=true
  const copies=[...probe.querySelectorAll('details')]
  copies.forEach(d=>{d.removeAttribute('name');d.open=false})
  spec.after(probe)
  const base=probe.getBoundingClientRect().height
  const closed=copies.map(d=>d.getBoundingClientRect().height)
  copies.forEach(d=>d.open=true)
  const extra=Math.max(0,...copies.map((d,i)=>d.getBoundingClientRect().height-closed[i]))
  probe.remove()
  spec.style.minHeight=Math.ceil(base+extra)+'px'
 }
 measure()
 specObserver=new ResizeObserver(()=>{if(spec.getBoundingClientRect().width!==width)measure()})
 specObserver.observe(spec)
 document.fonts.ready.then(measure)
}
function detail(x){
 selected=x
 const n=seriesName(x),opts=variants(x),same=models(bySeries(n)).filter(y=>modelKey(y)!==modelKey(x))
 const dimensions=x.s?x.s.trim().split(/\s+/).map((v,i)=>`<div><dt>${['Ширина','Глубина','Высота'][i]||'Размер'}</dt><dd>${esc(v)} см</dd></div>`).join(''):''
 return `<div class="wrap spread productSpread">${gallery(photos(x),name(x))}<section class="spec">
 <h1>${esc(name(x))}</h1><div class="path">Коллекция: <a href="${link(n)}">${esc(n)}</a></div>
 ${opts.length>1?`<label>Исполнение<select id="variant">${opts.map(v=>`<option value="${esc(v.id)}" ${v===x?'selected':''}>${esc(optionName(v))}</option>`).join('')}</select></label>`:esc(x.variant)}
 ${price(x)}
 <div class="buy"><div class="counter">${button('minus','Уменьшить','−')}<output>${quantity}</output>${button('plus','Увеличить','+')}</div>${button('buy','В корзину')}</div>
 ${dimensions?accordion('Размеры','<dl class="dimensions">'+dimensions+'</dl>'):''}
 ${x.d?accordion('Информация о товаре','<p>'+esc(name(x))+' · '+esc(n)+'</p><p>'+esc(x.d)+'</p>'):''}${serviceRows()}${accordion('Оплата и гарантия','<p>До заказа уточните у менеджера способы оплаты, размер предоплаты, гарантийный срок и порядок возврата для выбранной модели.</p>')}
 </section></div>${bar}${related('Дополните коллекцию',same.length?same:models(groups[x.c]).filter(y=>y!==x).slice(0,4))}`
}


const collectionNotes={
 Revora:'Винный бархат, кремовая обивка и тёмное дерево. Плавные изгибы спинок повторяются в силуэтах диванов и кресел.',
 Puffin:'Светлая фактурная обивка и округлые формы. Широкие секции дивана образуют мягкую волну.',
 Vento:'Глубокие коричневые тона, тонкий металл и выразительная прострочка. Чёткие линии объединяют диван и низкие столики.',
 Calista:'Тёплые молочные оттенки и мягкие контуры. Изгибы дивана подчёркивает тонкая линия основания.',
 Litho:'Песочная обивка, шоколадные подушки и тонкие тёмные опоры. Лёгкий силуэт сочетается с широкими сиденьями.',
 Natura:'Терракотовая обивка с тонким рельефом и глубокие природные оттенки. Цвет и фактура задают ритм интерьеру.',
 Hug:'Светлая ткань с зернистой фактурой и объёмные подлокотники. Округлая спинка плавно огибает сиденье.'
}
const serviceCopy=[
 'Пришлите план комнаты с размерами и фотографии интерьера. Мы подберём мебель, проверим, хватит ли места для проходов, и предложим сочетания тканей и отделки.',
 'Сообщите адрес и этаж, уточните, есть ли в доме грузовой лифт. Мы проверим габариты мебели, рассчитаем стоимость доставки и согласуем удобное время приезда.',
 'Пришлите названия выбранных моделей и адрес. Мы уточним, какие предметы нужно собрать, рассчитаем стоимость работ и согласуем удобное время для сборки.'
]
let shelfNames=[],featured=[],interior=0,railIndex=0,piece=0
const sceneText=['Классические силуэты и тёплые оттенки для гостиной. Соберите интерьер из предметов одной серии.','Глубокие тона и выразительные фактуры. Выберите мебель для спокойного вечера дома.','Мягкие формы и светлая обивка. Подберите сочетание для просторной гостиной.','Мебель для гостиной и столовой. Отдельные предметы и готовые сочетания.']
function home(){
 shelfNames=['Anka','Vento','Hanedan','Mahzen'].filter(n=>series.includes(n))
 if(!shelfNames.length)shelfNames=featured.map(([n])=>n)
 railIndex%=shelfNames.length
 const tabs=act=>featured.map(([n],i)=>button(act+':'+i,n,esc(n))).join('')
 return `<section class="hero" aria-label="Избранные коллекции" tabindex="0"><div id="scene"></div><div class="sceneNav">${tabs('scene')}</div></section>${bar}
 <section class="wrap focusRoom"><div class="tabs">${tabs('interior')}</div><div id="interior"></div></section>
 <section class="banner story">
 <div class="storyFilm" aria-hidden="true">${img(preview(cover(featured[2%featured.length][0])),'',false,true)}${img('catalog-aeb921945d38e0c7-detail.webp','',false,true)}</div>
 <div class="storyCopy">
 ${$('.logo img').outerHTML}
 <h2>Дом, где хочется быть вместе</h2>
 <p>У каждого дома свой ритм. По утрам за обеденным столом пьют кофе вдвоём, а по выходным придвигают ещё пару стульев для друзей. Вечером на диване собирается вся семья, и у каждого уже есть любимое место.</p>
 <p>Мы подбираем мебель из Турции под привычки вашей семьи и планировку дома. По плану комнаты проверим, хватит ли места вокруг стола и как встанет угловой диван. Поможем сочетать оттенки дерева, фактуру обивки и детали отделки с тем, что у вас уже есть.</p>
 <a href="#about">О компании</a>
 </div></section>
 <section class="wrap shelf"><div class="row"><h2>Предметы из коллекций</h2><a href="#catalog">Все товары</a><div>${arrows()}</div></div><div class="tabs">${shelfNames.map((n,i)=>button('rail:'+i,n,esc(n))).join('')}</div><div id="rail"></div></section>
 <section class="banner values" id="services">
 <div class="serviceViews" aria-hidden="true">${['Anka','Mahzen','Hanedan'].map((n,i)=>img(db.galleries?.[n]?.[0]||cover(featured[i%featured.length][0]),'',false,true)).join('')}</div>
 <div class="serviceList">${services.map(([t],i)=>`<div><h2>${t}</h2><p>${serviceCopy[i]}</p>${button('service:'+i,'Обсудить с менеджером')}</div>`).join('')}</div>
 </section>
 <section class="wrap interiors"><div class="row"><h2>Интерьеры</h2><a href="#collections">Все коллекции</a><div>${arrows()}</div></div>
 <div id="looks">${featured.map(([n])=>`<a href="${link(n)}">${img(preview(cover(n)),n,false,true)}<span>${esc(n)}</span></a>`).join('')}</div><progress aria-label="Положение в ленте" max="1"></progress></section>
 <section class="wrap showcase"><div class="row"><h2>Коллекции</h2><a href="#collections">Смотреть все</a></div><div class="fold">${series.slice(0,7).map((n,i)=>`<a href="${link(n)}" class="${i?'':'chosen'}">${img(preview(cover(n)),'',false,true)}<span class="foldTitle">${esc(n)}</span><span class="foldInfo"><span>${esc(collectionNotes[n]||bySeries(n)[0]?.d?.split('. ')[0]||n)}</span><span class="foldLink">Смотреть коллекцию</span></span></a>`).join('')}</div></section>
 <section class="banner" id="about">${img(preview(cover(featured[3%featured.length][0])),'',false,true)}<div class="aboutCopy">
 ${$('.logo img').outerHTML}
 <h2>О компании</h2>
 <p>MD lux — салон мебели из Турции. У нас можно выбрать кресло для любимого уголка у окна, собрать обеденную группу для большой семьи или обставить весь дом. Мы поможем сочетать предметы из разных коллекций с мебелью, которая у вас уже есть.</p>
 <p>Расскажите, как вы хотите обустроить дом, и пришлите план комнаты или несколько фотографий. Мы предложим варианты расстановки, сверим размеры и подберём оттенки обивки и отделки. Перед заказом согласуем с вами каждую позицию и рассчитаем стоимость. По запросу организуем доставку и сборку.</p>
 <a href="#catalog">Смотреть каталог</a></div></section>
 <section id="contacts">
 <h2>${['Istanbul','Revora','Calista'].map((n,i)=>`<span ${i?'aria-hidden="true"':''} data-interior="./img/${url(preview(cover(n)))}">Связаться с нами</span>`).join('')}</h2>
 <p>Пришлите название модели или список из корзины. Менеджер уточнит стоимость, наличие и сроки поставки.</p><div class="contactActions">${db.phone?`<a href="tel:+${esc(db.phone)}">+${esc(db.phone)}</a>`:''}${button('contact','Написать в WhatsApp')}</div></section>`
}
function stopSlide(){
 if(timer){timer.onfinish=null;timer.cancel();timer=null}
}
function schedule(){
 const hero=$('.hero')
 if(!hero||!timer)return
 const running=!document.hidden&&!layer.open&&!sideMenu.open&&!msg.open&&hero.getBoundingClientRect().bottom>0&&!hero.matches('.hoverPause')&&!motion.matches
 if(running&&timer.playState==='paused')timer.play()
 if(!running&&timer.playState==='running')timer.pause()
}
function startSlide(box){
 stopSlide()
 $('.sceneNav .slideMeter')?.remove()
 const meter=document.createElement('span')
 meter.className='slideMeter'
 meter.ariaHidden='true'
 $('.sceneNav .on').append(meter)
 if(motion.matches)return
 const clock=meter.animate([{transform:'scaleX(.04)'},{transform:'scaleX(1)'}],{duration:7000,fill:'both'})
 timer=clock
 clock.onfinish=()=>{if(timer===clock&&box.isConnected)slide(active+1)}
 schedule()
}
motion.addEventListener('change',()=>{if($('#scene'))startSlide($('#scene'))})
function slide(i){
 active=(i+featured.length)%featured.length
 const [n,k]=featured[active],box=$('#scene')
 const prev=box.lastElementChild
 box.insertAdjacentHTML('beforeend',`<div class="scene${prev?' incoming':''}">${heroPhoto(n)}<div><h1>${esc(n)}</h1><p>${sceneText[scenes.findIndex(s=>s[1]===k)]||'Мебель из Турции'}</p><a href="${link(n)}">Смотреть коллекцию</a></div></div>`)
 if(prev){
  prev.inert=true
  prev.setAttribute('aria-hidden','true')
  prev.classList.add('outgoing')
  setTimeout(()=>prev.remove(),motion.matches?0:1050)
 }
 all('.sceneNav button').forEach((el,j)=>{el.classList.toggle('on',j===active);el.ariaPressed=String(j===active)})
 startSlide(box)
}
// Coordinates are percentages of each original MD lux room photograph.
const roomScenes={
 Revora:{copy:'Светлая обивка, глубокий винный оттенок и тёмное дерево. Два дивана и кресло образуют уютный круг вокруг журнального стола.',pins:[['pdf-54',27,59],['0',66,55],['7',88,75],['pdf-57',54,72],['pdf-58',6,69]]},
 Vento:{copy:'Низкий диван из тёмной кожи и строгая геометрия столиков. Тёплое дерево смягчает графичные линии гостиной.',pins:[['2',34,31],['pdf-246',57,62]]},
 Calista:{copy:'Мягкие линии дивана, светлая ткань и тонкие металлические опоры. В этой гостиной остаётся много света и воздуха.',pins:[['3',57,70],['pdf-125',23,77]]},
 Istanbul:{copy:'Два дивана и пара кресел у панорамных окон. Между ними — низкий журнальный стол с тонким металлическим каркасом.',pins:[['pdf-65',32,80],['8',68,61],['pdf-69',54,69],['pdf-70',69,81]]}
}
let roomItems=[],roomObserver,photoObserver
function positionPins(){
 const image=$('.roomShot img')
 if(!image?.naturalWidth)return
 const w=image.clientWidth,h=image.clientHeight
 const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)
 for(const pin of all('.pin')){
  const left=w/2+(pin.dataset.x/100-.5)*scale*image.naturalWidth
  const top=h/2+(pin.dataset.y/100-.5)*scale*image.naturalHeight
  pin.hidden=left<6||left>w-6||top<6||top>h-6
  pin.style.left=left+'px';pin.style.top=top+'px'
 }
}
function selectPiece(index,direction=0){
 const target=(index+roomItems.length)%roomItems.length
 const stage=$('.pieceStage'),old=stage.lastElementChild
 if(old&&piece===target)return
 const delta=direction||Math.sign(target-piece)||1
 piece=target
 const item=roomItems[piece]
 if(old){
  stage.querySelectorAll('.out').forEach(frame=>frame.remove())
  const current=getComputedStyle(old)
  old.style.setProperty('--from',current.transform)
  old.style.setProperty('--alpha',current.opacity)
  old.inert=true
  old.style.setProperty('--shift',-delta*90+'%')
  old.classList.add('out')
  setTimeout(()=>old.remove(),540)
 }
 stage.insertAdjacentHTML('beforeend',`<div class="pieceFrame"><a href="${product(item)}">${img(preview(photos(item)[0]),name(item))}<span>${esc(name(item))}</span></a>${button('add:'+item.id,'В корзину — '+name(item),'+')}</div>`)
 stage.lastElementChild.style.setProperty('--shift',delta*90+'%')
 const progress=$('.pieceProgress')
 progress.style.setProperty('--count',roomItems.length)
 progress.style.setProperty('--step',piece)
 markPin()
}
function markPin(){
 for(const pin of all('.pin'))pin.ariaPressed=String(+pin.dataset.i===piece)
}
function renderInterior(){
 const n=featured[interior][0],rows=models(bySeries(n))
 const [title,ids]=roomTypes[0],list=rows.filter(x=>ids.includes(x.c)),scene=roomScenes[n]
 const key=scene?cover(n):(list.find(x=>!x.k.includes('studio'))||list[0])?.k||cover(n)
 const pins=scene&&!slideOverrides[room(n)[1]]?scene.pins.filter(([id])=>list.some(x=>x.id===id)):[]
 roomItems=[...new Set([...pins.map(([id])=>find(id)),...list])]
 const copy=scene?.copy||'Подберите предметы одной серии для вашей комнаты. Сравните формы, материалы и размеры в карточках моделей.'
 const label=title.toUpperCase()
 const word=`<svg viewBox="0 0 640 96" aria-hidden="true"><text y="82" font-size="100" font-weight="800" textLength="636" lengthAdjust="spacingAndGlyphs" fill="#795f49">${esc(label)}</text></svg>`
 $('#interior').innerHTML=`<section class="roomIntro"><h2>${title} ${esc(n)}</h2>
 <p>${copy} ${pins.length?'Выберите точку на фото, чтобы рассмотреть предмет.':''}</p></section>
 <section class="roomVisual"><div class="roomWord">${word}</div><div class="roomShot"><a href="${link(n)}">${img(preview(key),title+' '+n)}</a>${pins.map(([id,x,y],i)=>`<button class="pin" data-i="${i}" data-x="${x}" data-y="${y}" aria-label="${esc(name(find(id)))}" hidden></button>`).join('')}</div></section>
 <section class="pieceBox"><div class="pieceStage" aria-live="polite"></div><div class="pieceControls" ${roomItems.length<2?'hidden':''}><div class="pieceProgress"></div>${arrows()}</div></section>`
 all('.pin').forEach(pin=>{
  pin.onclick=()=>selectPiece(+pin.dataset.i)
  pin.onpointerenter=e=>{if(e.pointerType==='mouse')pin.click()}
  pin.onfocus=()=>selectPiece(+pin.dataset.i)
 })
 photoObserver?.disconnect()
 photoObserver=new ResizeObserver(positionPins)
 photoObserver.observe($('.roomShot img'))
 const photo=$('.roomShot img'),visual=$('.roomVisual'),letters=$('.roomWord')
 const ready=async()=>{
  if(!visual.isConnected||visual.classList.contains('ready'))return
  positionPins()
  visual.classList.add('ready')
  if(!photo.naturalWidth)return
  await document.fonts.ready
  if(!visual.isConnected)return
  // Paint from the loaded photo instead of referencing an SVG pattern in Safari.
  const canvas=document.createElement('canvas')
  canvas.width=1920;canvas.height=288
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  ctx.scale(3,3)
  ctx.font='800 100px '+getComputedStyle(letters).fontFamily
  ctx.save()
  ctx.scale(636/ctx.measureText(label).width,1)
  ctx.fillText(label,0,82)
  ctx.restore()
  ctx.globalCompositeOperation='source-in'
  const scale=Math.max(640/photo.naturalWidth,96/photo.naturalHeight)
  const w=photo.naturalWidth*scale,h=photo.naturalHeight*scale
  ctx.drawImage(photo,(640-w)/2,(96-h)/2,w,h)
  letters.replaceChildren(canvas)
 }
 photo.onload=photo.onerror=ready
 if(photo.complete)ready()
 if(roomItems.length)selectPiece(piece)
 swipe($('.pieceStage'),d=>selectPiece(piece+d,d))
 mark('interior',interior)
}
function revealRoom(){
 const block=$('.focusRoom')
 roomObserver?.disconnect()
 roomObserver=new IntersectionObserver(entries=>{
  if(block.isConnected&&entries.some(entry=>entry.isIntersecting)){block.classList.add('entered');roomObserver.disconnect()}
 },{rootMargin:'0px 0px -8% 0px'})
 roomObserver.observe(block)
}

function mark(type,i){all('[data-do^="'+type+':"]').forEach((b,j)=>b.ariaPressed=String(i===j))}
function renderRail(){
 const order=[0,1,6,3,4]
 const rows=models(bySeries(shelfNames[railIndex]))
 const first=order.map(c=>rows.find(x=>+x.c===c)).filter(Boolean)
 $('#rail').innerHTML=grid([...first,...rows.filter(x=>!first.includes(x))])
 loadNearby($('#rail'));enableHorizontalScroll($('#rail .grid'));mark('rail',railIndex)
}
function swipe(el,cb){
 let x,y
 el.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
 el.ontouchend=e=>{const t=e.changedTouches[0],d=x-t.clientX;if(Math.abs(d)>Math.max(45,Math.abs(y-t.clientY)))cb(Math.sign(d))}
}
function initHome(){
 slide(active);renderInterior();revealRoom();renderRail()
 const looks=$('#looks')
 enableHorizontalScroll(looks)
 looks.onscroll=()=>$('.interiors progress').value=(looks.scrollLeft+looks.clientWidth)/looks.scrollWidth
 looks.onscroll()
 const nav=$('.sceneNav')
 const hero=nav.closest('.hero')
 const cache=document.createElement('div')
 cache.hidden=true
 cache.innerHTML=featured.map(([n],i)=>i===active?'':heroPhoto(n).replace('fetchpriority="high"','fetchpriority="low"')).join('')
 hero.append(cache)
 nav.onpointerenter=e=>{if(e.pointerType==='mouse'){hero.classList.add('hoverPause');schedule()}}
 nav.onpointerleave=nav.onpointercancel=()=>{hero.classList.remove('hoverPause');schedule()}
 all('.sceneNav button').forEach((b,i)=>b.onpointerenter=e=>{if(e.pointerType==='mouse'&&i!==active)slide(i)})
 swipe($('.hero'),d=>slide(active+d))
 const cards=all('.fold a'),mobileFold=matchMedia('(max-width:650px)')
 function openCard(index){
  const first=Math.max(0,Math.min(index-1,cards.length-3))
  $('.fold').style.setProperty('--first',first)
  cards.forEach((card,i)=>{
   card.classList.toggle('outsideTrio',i<first||i>=first+3)
   card.classList.toggle('chosen',i===index)
  })
 }
 openCard(0)
 swipe($('.fold'),dir=>{
  if(mobileFold.matches)openCard((cards.findIndex(a=>a.matches('.chosen'))+dir+cards.length)%cards.length)
 })
 cards.forEach((el,index)=>{
  const expand=()=>openCard(index)
  el.ontransitionend=e=>{
   if(mobileFold.matches||e.target!==el||!el.matches('.chosen')||!['flex-grow','min-width'].includes(e.propertyName))return
   const strip=el.parentElement
   if(strip.scrollWidth>strip.clientWidth)strip.scrollTo({left:el.getBoundingClientRect().left-strip.getBoundingClientRect().left+strip.scrollLeft-(strip.clientWidth-el.clientWidth)/2,behavior:smooth()})
  }
  el.onpointerenter=e=>{if(e.pointerType==='mouse')expand()}
  el.onfocus=()=>{if(el.matches(':focus-visible'))expand()}
  el.onclick=e=>{if(!el.matches('.chosen')){e.preventDefault();expand()}}
 })
}
function count(){
 const n=cartRows().reduce((s,r)=>s+r.count,0)
 for(const badge of all('#tools b,.sideHead b')){
  badge.textContent=n||''
  badge.parentElement.ariaLabel='Корзина, предметов '+n
 }
}
function change(id,n){
 if(n>999)return
 if(n>0)cart.set(id,n);else cart.delete(id)
 saveCart()
}
function saveCart(){
 try{localStorage.setItem(cartKey,JSON.stringify([...cart]))}catch{}
 count()
}
const sideMenu=document.createElement('dialog')
sideMenu.className='menu'
sideMenu.ariaLabel='Меню'
layer.before(sideMenu)
function show(mode,html){
 hideNav();layer.className=mode;layer.innerHTML=html;layer.ariaLabel=({basket:'Корзина',menu:'Меню',search:'Поиск',zoom:'Просмотр фото',faq:'Информация'})[mode]
 if(!layer.open)layer.showModal();else layer.querySelector("button")?.focus({preventScroll:true})
 layer.scrollTop=0;schedule()
}
function basket(){
 const rows=cartRows(),pos=layer.querySelector('.basketItems')?.scrollTop||0
 show('basket',`<div class="basketLayout"><div class="basketItems"><div class="row"><h2>Корзина</h2>${closeBtn}</div>${rows.map(({x,count:n})=>`<div class="entry">${img(preview(photos(x)[0]))}<div><a href="${product(x)}">${esc(name(x))}</a><small>${esc(optionName(x))}</small><div class="entryControls"><div class="counter">${button('dec:'+x.id,'Уменьшить','−')}${n}${button('inc:'+x.id,'Увеличить','+')}</div>${button('remove:'+x.id,'Удалить из корзины — '+name(x),icon('M3 6h18 M9 6V3h6v3 M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14 M10 10v7 M14 10v7'))}</div></div></div>`).join('')}
 ${rows.length?'':'<p class="emptyBasket">Корзина пока пуста</p>'}</div><div class="basketSummary">${rows.length?'<p>Всего предметов · '+$('#tools b').textContent+'</p>'+button('quote','Узнать стоимость'):''}<div class="basketReturn"><a class="continueShopping" href="#catalog">Продолжить выбор</a>${rows.length?button('clearCart','Очистить корзину'):''}</div></div></div>`)
 layer.querySelector('.basketItems').scrollTop=pos
}
function contact(t='Помогите подобрать мебель для дома.'){
 const body='Здравствуйте! '+t
 if(db.phone)return window.open('https://wa.me/'+db.phone+'?text='+url(body),'_blank','noopener')
 msg.innerHTML=closeBtn+'<h2>Запрос цены</h2><p>Номер WhatsApp пока не подключён. Можно скопировать запрос.</p><textarea readonly>'+esc(body)+'</textarea>'+button('copy','Скопировать запрос')
 msg.showModal();schedule()
}
function suggestions(){
 const q=$('#query').value
 $('#hits').innerHTML=!q.trim()?'Введите название модели или коллекции':models(filter(q)).slice(0,6).map(x=>`<a href="${product(x)}">${img(preview(photos(x)[0]))}${esc(name(x))}</a>`).join('')||'Ничего не найдено'
}
function openSearch(){
 show('search',`<form><button aria-label="Искать">${icon('M20 20L15 15M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0')}</button><input id="query" type="search" aria-label="Поиск мебели" placeholder="Поиск по каталогу" maxlength="100"></form>${closeBtn}<div id="hits" aria-live="polite"></div>`)
 $('#query').focus();$('#query').oninput=suggestions;suggestions()
 $('.search form').onsubmit=e=>{e.preventDefault();location.hash='catalog?q='+url($('#query').value.trim());layer.close()}
}
function zoom(i){
 zoomIndex=(i+frames.length)%frames.length
 show('zoom',closeBtn+button('magnify','Увеличить',img(frames[zoomIndex],'Фото '+(zoomIndex+1),true))+(frames.length>1?arrows():''))
 swipe(layer,d=>zoom(zoomIndex+d))
}
function movePhoto(i){
 const track=$('.track')
 if(!track)return
 zoomIndex=Math.min(frames.length-1,Math.max(0,i))
 track.scrollTo({left:track.children[zoomIndex].offsetLeft,behavior:smooth()})
}
function setupGallery(){
 const track=$('.track')
 if(!track||frames.length<2)return
 enableHorizontalScroll(track)
 track.onscroll=()=>{
  if(!track.isConnected)return
  const step=track.children[1].offsetLeft
  zoomIndex=Math.max(0,Math.min(frames.length-1,Math.round(track.scrollLeft/step)))
  track.nextElementSibling.style.setProperty('--photo',zoomIndex)
  if(!$('.pager'))return
  $('.pager button').hidden=!zoomIndex
  $('.pager button:nth-child(2)').hidden=zoomIndex===frames.length-1
 }
 track.onscroll()
}


function menu(){
 const names=featured.slice(0,4).map(([n])=>n)
 const group=(title,links)=>`<details name="menuSection"><summary>${title}</summary><div>${links}</div></details>`
 const cards=names.map(n=>`<a href="${link(n)}">${img(preview(cover(n)))}<span>${esc(n)}</span></a>`).join('')
 const collections=series.map(n=>`<a href="${link(n)}">${esc(n)}</a>`).join('')
 sideMenu.innerHTML=`<div class="sidePanel">
  <div class="sideHead" style="height:${mast.offsetHeight}px">${button('close','Закрыть',menuBars)}${$('#mast .logo').outerHTML}
   <div>${$('#tools').innerHTML}</div>
  </div>
  <div class="sideBody">
  <div class="sideLabel">Коллекции</div>
  <div class="sideCards">${cards}</div>
  <div class="sideLinks">
   ${group('Коллекции','<a href="#collections">Все коллекции</a>'+collections)}
   ${group('Товары','<a href="#catalog">Все товары</a>'+categoryLinks())}
   ${pages}
  </div>
  <div class="sideBottom">
   ${button('contact','Связаться с нами')}
   <div class="sideLinks">${group('Политика',$('#foot .policyLinks .footerItems').innerHTML)}</div>
  </div>
 </div></div>`
 sideMenu.showModal()
 sideMenu.scrollTop=0
 schedule()
 enableHorizontalScroll($('.sideCards'))
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]'),a=e.target.closest('a')
 if(!e.target.closest('nav'))hideNav()
 if(a&&!e.defaultPrevented){
  hideNav();sideMenu.close();layer.close()
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return
  savePosition()
  if(sectionHashes.includes(a.hash)){
   e.preventDefault()
   if(location.hash!==a.hash)history.pushState({hash:a.hash,previous:true,y:0},'',a.hash)
   if(!document.body.classList.contains('home')){render(false,true);return}
   previousHash=a.hash
   route=a.hash.slice(1)
   view.focus({preventScroll:true})
   jumpToSection(smooth())
   position()
   return
  }
  if(a.hash===location.hash&&a.hash){history.replaceState({...history.state,y:0},'');render()}
  return
 }
 if(!b)return
 const [act,id]=b.dataset.do.split(':'),x=find(id)
 switch(act){
 case 'menu':menu();break
 case 'search':sideMenu.close();openSearch();break
 case 'close':b.closest('dialog').close();break
 case 'cart':basket();break
 case 'addCollection':{
  const rows=models(bySeries(routeValue()))
  if(!rows.length)break
  if(rows.some(item=>cart.get(item.id)>=999)){
   alert('Коллекция не добавлена. Максимум 999 предметов одной модели.')
   break
  }
  for(const item of rows)cart.set(item.id,(cart.get(item.id)||0)+1)
  saveCart()
  b.disabled=true
  b.textContent='Добавлено в корзину · '+rows.length+' шт.'
  b.setAttribute('aria-label',b.textContent)
  setTimeout(()=>{
   b.disabled=false
   b.textContent='Добавить коллекцию в корзину'
   b.setAttribute('aria-label',b.textContent)
  },1800)
  break
 }
 case 'add':case 'buy':{
  const k=x?.id??selected.id,n=(cart.get(k)||0)+(act==='buy'?quantity:1)
  if(n>999){alert('Максимум 999 предметов одной модели');break}
  change(k,n);break
 }
 case 'clearCart':
  if(!confirm('Удалить все товары из корзины?'))break
  cart.clear()
  saveCart()
  basket()
  layer.querySelector('.continueShopping').focus()
  break
 case 'remove':case 'inc':case 'dec':{
  const n=cart.get(id)
  change(id,act==='remove'?0:Math.min(999,Math.max(1,n+(act==='inc'?1:-1))))
  basket();all('.entry button').find(el=>el.dataset.do===b.dataset.do)?.focus();if(act==="remove")layer.querySelector("button").focus();if(!cartRows().length)$('#layer a').focus();break
 }
 case 'plus':case 'minus':quantity=Math.max(1,Math.min(999,quantity+(act==='plus'?1:-1)));$('.buy output').value=quantity;break
 case 'price':contact('Подскажите стоимость модели '+name(x)+' ('+optionName(x)+').');break
 case 'quote':contact('Подскажите цену каждой позиции и общую стоимость:\n'+cartRows().map(({x,count})=>name(x)+' · '+optionName(x)+' — '+count+' шт.').join('\n'));break
 case 'service':contact('Хочу '+services[id][2]+'.');break
 case 'contact':contact();break
 case 'set':contact('Хочу узнать стоимость комплекта '+routeValue()+'.');break
 case 'copy':try{await navigator.clipboard.writeText($('#message textarea').value);b.textContent='Скопировано'}catch{$('#message textarea').select();b.textContent='Выделено для копирования'}break
 case 'faq':show('faq',closeBtn+'<h2>'+esc(b.textContent)+'</h2><p>'+['Добавьте предметы в корзину, выберите количество и отправьте список менеджеру в WhatsApp.',services[1][1]+' '+services[2][1],'До заказа уточните у менеджера способы оплаты, размер предоплаты, гарантийный срок и порядок возврата для выбранной модели.'][id]+'</p>'+button('contact','Написать в WhatsApp'));break
 case 'scene':if(active!==+id)slide(+id);else location.hash=link(featured[active][0]);break
 case 'interior':if(interior===+id)break;interior=+id;piece=0;renderInterior();break
 case 'rail':railIndex=+id;renderRail();break
 case 'zoom':zoom(+id);break
 case 'magnify':layer.classList.toggle('magnified');break
 case 'next':case 'prev':{
  const d=act==='next'?1:-1
  if(layer.open){zoom(zoomIndex+d);layer.querySelector('[data-do="'+act+'"]').focus()}
  else if(b.closest('.gallery'))movePhoto(zoomIndex+d)
  else if(b.closest('#interior'))selectPiece(piece+d,d)
  else if(b.closest('.interiors')){
   const looks=$('#looks'),idx=[...looks.children].reduce((best,el,i)=>Math.abs(el.offsetLeft-looks.scrollLeft)<Math.abs(looks.children[best].offsetLeft-looks.scrollLeft)?i:best,0)
   looks.scrollTo({left:looks.children[Math.min(looks.children.length-1,Math.max(0,idx+d))].offsetLeft,behavior:smooth()})
  }
  else {
   const rail=$('#rail .grid'),end=rail.scrollWidth-rail.clientWidth
   const step=rail.children[1]?.offsetLeft-rail.children[0].offsetLeft||rail.clientWidth
   if(end<2||d>0&&rail.scrollLeft>=end-2||d<0&&rail.scrollLeft<=2){
    railIndex=(railIndex+d+shelfNames.length)%shelfNames.length
    renderRail()
    const next=$('#rail .grid')
    if(d<0)next.scrollLeft=next.scrollWidth
   }else rail.scrollBy({left:d*step,behavior:smooth()})
  }
 }
 }
})
for(const el of [layer,msg,sideMenu]){
 
 el.addEventListener('click',e=>{const r=el.getBoundingClientRect();if(e.target===el&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))el.close()})
 el.onclose=()=>{if(el.classList.contains('zoom')){movePhoto(zoomIndex);$('.track')?.children[zoomIndex]?.focus({preventScroll:true})}el.ontouchstart=el.ontouchend=null;schedule()}
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('nav .open')){$('nav .open a').focus();hideNav()}
 const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
 if(!d)return
 if(layer.open&&layer.classList.contains('zoom'))zoom(zoomIndex+d)
 else if(e.target.closest('.gallery'))movePhoto(zoomIndex+d)
 else if(e.target.closest('.pieceBox'))selectPiece(piece+d,d)
 else if(e.target.closest('.hero'))slide(active+d)
 else return
 e.preventDefault()
})
const routeValue=()=>{try{return decodeURIComponent(location.hash.slice(1).split('?')[0].split('/')[1]||'')}catch{return ''}}
history.scrollRestoration='manual'
let previousHash='',inScene=false
const sectionHashes=['#about','#services','#contacts']
let saveTimer
function savePosition(){
 clearTimeout(saveTimer)
 const state=history.state
 if(state&&state.hash===location.hash&&previousHash===(location.hash||'#top')&&state.y!==scrollY)
  history.replaceState({...state,y:scrollY,atTop:scrollY===0},'')
}
function jumpToSection(behavior='instant'){
 const target=document.getElementById(route)
 if(!target)return
 const offset=matchMedia('(max-width:820px)').matches?mast.offsetHeight:76
 scrollTo({top:scrollY+target.getBoundingClientRect().top-offset,behavior})
}
function updateSection(){
 if(!document.body.classList.contains('home'))return
 const line=mast.offsetHeight+(innerHeight-mast.offsetHeight)*.25
 const bottom=scrollY+innerHeight>=document.documentElement.scrollHeight-2
 for(const hash of sectionHashes){
  const link=$('#mast nav>a[href="'+hash+'"]'),rect=$(hash)?.getBoundingClientRect()
  if(!link||!rect)continue
  const active=bottom?hash==='#contacts':rect.top<=line&&rect.bottom>line
  if(active)link.setAttribute('aria-current','location')
  else link.removeAttribute('aria-current')
 }
}
function position(){
 const hero=$('.hero'),inside=!!hero&&hero.getBoundingClientRect().bottom>0
 if(inside!==inScene){inScene=inside;schedule()}
 mast.classList.toggle('compact',scrollY>45)
 $('#up').hidden=scrollY<350
 updateSection()
 clearTimeout(saveTimer)
 saveTimer=setTimeout(savePosition,180)
}
function render(keep=false,animateSection=false){
 deferredMedia.disconnect();specObserver?.disconnect();roomObserver?.disconnect();photoObserver?.disconnect()
 stopSlide();hideNav();sideMenu.close();layer.close();msg.close()
 const hash=location.hash,arg=routeValue(),params=new URLSearchParams(hash.split('?')[1])
 route=hash.slice(1).split(/[/?]/)[0]
 const state=history.state?.hash===hash?history.state:{hash,previous:!!previousHash,y:0}
 history.replaceState(state,'');previousHash=hash||'#top'
 search=params.get('q')||'';order=params.get('sort')||''
 const x=route==='product'&&find(arg)
 if(!keep)quantity=1
 all('nav a').forEach(el=>{const current=el.hash===hash||el.hash==='#catalog'&&['catalog','product'].includes(route)||el.hash==='#collections'&&route==='series';if(current)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')})
 const isHome=!['catalog','product','collections','series'].includes(route)
 document.body.classList.toggle('home',isHome)
 view.innerHTML=isHome?home():route==='catalog'?listing(/^\d+$/.test(arg)?arg:''):route==='collections'?collections():route==='series'?collection(arg):x?detail(x):'<section class="wrap"><h1>Товар недоступен</h1><a href="#catalog">Каталог</a></section>'
 loadNearby(view)
 if(isHome)initHome()
 if($('.track'))setupGallery()
 if(route==='product'||route==='series')fitProductSections()
 if($('#sort')){
  $('#sort').value=order;$('#category').value=arg
  $('#sort').onchange=e=>{params.set('sort',e.target.value);location.hash=hash.split('?')[0]+'?'+params}
  $('#category').onchange=e=>location.hash='catalog/'+e.target.value
 }
 if($('#variant'))$('#variant').onchange=e=>{const hash=product(find(e.target.value));history.replaceState({...history.state,hash},'',hash);render(true);$('#variant').focus({preventScroll:true})}
 document.title=($('h1')?.textContent||'Мебель для дома')+' · MD lux'
 view.focus({preventScroll:true})
 if(sectionHashes.includes(hash)&&state.y===0&&!state.atTop)jumpToSection(animateSection?smooth():'instant')
 else scrollTo(0,state.y||0)
 position()
}
const fetchCatalog=()=>fetch('./catalog.json?v=1ef3ab188c5ded9d',{cache:'force-cache'})
async function start(){
 try{
 const response=await fetchCatalog()
 if(!response.ok)throw Error()
 db=await response.json()
 }catch{view.innerHTML='<p role="alert">Каталог временно недоступен. <button>Попробовать снова</button></p>';$('#view button').onclick=start;return}
 previewKeys=new Set(db.previews||[])
 products=db.items;types=db.groups;groups=types.map((_,i)=>products.filter(x=>x.c===i))
 series=[...new Set(products.map(seriesName).filter(Boolean))]
 featured=scenes.filter(([n])=>series.includes(n))
 if(!featured.length)featured=series.slice(0,4).map(n=>[n,''])
 if(!featured.length){view.innerHTML='<h1>Каталог пока пуст</h1>';return}
 shell();render()
 window.onhashchange=()=>render()
 window.onscroll=position
 window.addEventListener('resize',updateSection)
 $('#up').onclick=()=>scrollTo({top:0,behavior:smooth()})
 document.onvisibilitychange=schedule
 let checking=false
 window.onfocus=async()=>{
  if(checking||layer.open||sideMenu.open||msg.open)return
  checking=true
  try{
   const r=await fetchCatalog()
   if(r.ok&&JSON.stringify(await r.json())!==JSON.stringify(db))location.reload()
  }catch{}finally{checking=false}
 }
 window.onstorage=e=>{if(e.key===cartKey){cart=readCart();count();if(layer.open&&layer.className==='basket')basket()}}
}
start()



