// Article navigation and source selection follow the course catalogue.
function readingSources(t){
 const items=[]
 if(t.id!=='shard'){
  const key=t.id==='raft'?'26.7':t.refs[0]
  const [year,no]=key.split('.'),refs=catalog[key][1]
  items.push(['MIT 20'+year+' · L'+pad(no)+' 讲义',refs[0][1]])
  if(t.id!=='system')items.push(...refs.filter(([name])=>/^(论文|6.033|Ethereum White)/.test(name)))
 }
 const video=t.refs.find(k=>k.startsWith('20.'))
 if(video)items.push(...catalog[video][1].filter(([n])=>['YouTube','哔哩哔哩'].includes(n)).map(([n,u])=>[n+' · L'+pad(video.split('.')[1]),u]))
 return items.concat(principles[t.id].links)
}
function articleMatches(t,q=''){
 const a=principles[t.id]
 return [t.name,a.lead,...a.sections.flat(),...a.diagram.flat(2)].join(' ').toLowerCase().includes(q.trim().toLowerCase())
}
function readingResults(q){
 if(!q)return ''
 return topics.filter(t=>articleMatches(t,q)).map(t=>`<a class="row" href="#principles/${t.id}"><i class="num">${icon('bulb')}</i><div><h3>原理详解 · ${t.name}</h3><p>${principles[t.id].sections.find(s=>s.join(' ').toLowerCase().includes(q))?.[0]||principles[t.id].diagram[0]}</p></div>${icon('next',18)}</a>`).join('')
}
function readingTrace(view){
 const [,a,b,c,note]=view
 return `<div class="prFlow">${[a,b,c].map((v,i)=>`<strong><small>0${i+1}</small>${v}</strong>`).join(icon('right',21))}</div><p>${note}</p>`
}
function principlePage(t){
 const i=topics.indexOf(t),article=principles[t.id], [caption,views]=article.diagram
 const link=(x,label)=>x?`<a class="jump" href="#principles/${x.id}">${label} · ${x.name}</a>`:''
 app.innerHTML=`<div class="prLayout">
 <aside class="panel prSide">
 <h2>${icon('bulb',21)} 原理详解 <small id="prCount">${topics.length} 篇</small></h2>
 <label>${icon('search',16)}<input type="search" id="prFilter" aria-label="搜索原理详解" placeholder="搜索课名或正文"></label>
 <div id="prList"></div></aside>
 <article class="prArticle">
 <div class="prMobile"><label for="prSelect">原理详解</label><select id="prSelect">${topics.map((x,j)=>`<option value="${x.id}" ${i===j?'selected':''}>${pad(j+1)} · ${x.name}</option>`).join('')}</select></div>
 <div class="prMeta"><span>${pad(i+1)} / ${topics.length}　·　${modules[t.m]}</span>${go(t.id,'课程演示')}</div>
 <h1>${t.name}</h1><p class="prLead">${article.lead}</p>
 <figure class="panel prFigure">
 <figcaption>${icon('route',21)}${caption}</figcaption>
 <div class="prOptions">${views.map(([name],v)=>`<button data-view="${v}" aria-pressed="${!v}">${name}</button>`).join('')}</div>
 <div id="prTrace" aria-live="polite">${readingTrace(views[0])}</div>
 </figure>
 ${article.sections.map(([h,...paras],j)=>`<section class="prSection"><h2><span>${pad(j+1)}</span>${h}</h2>${paras.map(p=>`<p>${p}</p>`).join('')}</section>`).join('')}
 <section class="prSources"><h2>本课参考资料</h2><div class="links">${readingSources(t).map(([n,u])=>ext(u,n)).join('')}</div></section>
 <div class="end">${link(topics[i-1],'上一篇')}${link(topics[i+1],'下一篇')||'<a class="jump" href="#principles">回到第一篇</a>'}</div>
 </article></div>`
 const input=$('#prFilter'),list=$('#prList')
 function filter(){
  const hits=topics.filter(x=>articleMatches(x,input.value))
  $('#prCount').textContent=hits.length+' 篇'
  list.innerHTML=hits.map(x=>`<a href="#principles/${x.id}" ${t===x?'aria-current="page"':''}><small>${pad(topics.indexOf(x)+1)}</small>${x.name}</a>`).join('')||'<p>未找到文章，请换个关键词。</p>'
  const item=list.querySelector?.('[aria-current]')
  list.scrollTop=item?Math.max(0,item.offsetTop-list.clientHeight/2):0
 }
 input.oninput=filter
 filter()
 $('#prSelect').onchange=e=>{location.hash='principles/'+e.target.value}
 $('.prOptions').onclick=e=>{
  const button=e.target.closest('[data-view]')
  if(!button)return
  for(const b of e.currentTarget.children)b.setAttribute('aria-pressed',String(b===button))
  $('#prTrace').innerHTML=readingTrace(views[+button.dataset.view])
 }
}
