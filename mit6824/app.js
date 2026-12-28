const $=q=>document.querySelector(q),app=$('#app'),modal=$('#modal')
const pad=n=>String(n).padStart(2,'0')
const find=id=>topics.find(t=>t.id===id)
const load=k=>{try{return new Set(JSON.parse(localStorage.getItem('ds.'+k)||'[]'))}catch{return new Set()}}
let done=load('done'),saved=load('saved'),mode=0,step=0,timer,section,lesson,year='26',category='MIT',size=5,offline=new Set([4])
const persist=(k,set)=>{try{localStorage.setItem('ds.'+k,JSON.stringify([...set]))}catch{}}
const toggle=(k,set,id)=>{set.has(id)?set.delete(id):set.add(id);persist(k,set)}
const nav=[['home','map','学习地图'],['courses','book','课程目录'],['labs','flask','实验室'],['library','library','资料库']]
const btn=(act,key,label,disabled=false)=>`<button data-act="${act}" title="${label}" aria-label="${label}" ${disabled?'disabled':''}>${icon(key)}</button>`
const tabs=(labels,active,cmd)=>`<div class="tabs">${labels.map((l,i)=>`<button data-${cmd}="${i}" class="${i===active?'on':''}" aria-pressed="${i===active}">${l}</button>`).join('')}</div>`
const go=(id,text)=>`<a class="jump" href="#learn/${id}">${text||find(id).name} ${icon('right',16)}</a>`
const published=document.documentElement.dataset.edition==='public'
function sourceUrl(url){
 if(url.startsWith('http'))return url
 if(!published)return 'materials/'+url
 const y=url.slice(0,4)
 return (y==='2026'?'https://pdos.csail.mit.edu/6.824/':'http://nil.csail.mit.edu/6.824/'+y+'/')+url.slice(5)
}
const ext=(url,title)=>`<a class="ref" href="${sourceUrl(url)}" target="_blank" rel="noopener">${title} ${icon('link',14)}</a>`
const progress=(n,total)=>`<div class="track"><i style="width:${n/total*100}%"></i></div>`
const head=(name,desc,side='')=>`<div class="intro"><div><h1>${name}</h1><p>${desc}</p></div>${side}</div>`
const overall=()=>`<a class="overall" href="#courses"><div>${icon('layers',17)} 学习进度 <strong>${done.size}<small> / ${topics.length}</small></strong></div>${progress(done.size,topics.length)}</a>`
const cases=[
[
['客户端发起写入请求','用户提交一笔订单，客户端将订单数据打包，发送到系统的统一入口。请求携带唯一编号，方便服务端在网络超时重试时识别同一笔订单。','PUT /orders/42','{ "item": "book", "qty": 1 }','rpc',[0,1],[0]],
['负载均衡分配请求','负载均衡器根据健康状态和当前负载，从三个服务实例中选出 B。它不保管订单内容，因此即使下一次请求被分配给另一台机器，也要能查到同一笔订单。','route(order:42)','→ service B  ·  healthy','system',[1,3],[2]],
['服务实例处理业务','B 校验商品和数量，向数据库提交带版本条件的写入。版本检查防止并发请求覆盖彼此，订单号作为业务键可以帮助判定重复写入。','PutIfAbsent("order:42")','→ database  ·  pending','occ',[3,5],[5]],
['数据库复制并提交','假设数据库使用三副本 Raft。领导者把当前任期的写入复制到多数节点，提交并应用后才返回结果。图中的一个数据库图标代表整个副本组。','replicated = 2 / 3','commitIndex → 12','raft',[5,3],[5],true],
['失效缓存并返回结果','服务提交后删除旧缓存，收到确认再向客户端回复成功。读者随后会按需回源。若失效消息丢失，还需可靠重试或版本校验，以免继续读到旧值。','DEL cache:order:42','201 Created  ·  order 42','cache',[3,6,0],[6,2,0],false,false,[2,0]]
],
[
['客户端查询订单','客户端按订单编号发起查询。这个例子允许短时间读取旧数据，适合展示旁路缓存。对强一致的查询，必须额外验证版本或走权威读取路径。','GET /orders/42','→ request 009','linear',[0,1],[0]],
['选择可用服务','入口把查询分配给服务 B。因为订单保存在共享数据库中，B 无需依赖上一次写入请求所在机器的内存。','upstream = B','status = ready','system',[1,3],[2]],
['先查缓存','服务尝试在内存里读取订单。命中时可以直接响应，省去访问数据库的开销。本次没有命中，缓存向填充者发放一个短期令牌。','GET cache:order:42','MISS  ·  lease 7','cache',[3,6],[6]],
['向数据库回源','B 发起数据库读取。若要求线性一致性，数据库需要确认读取位置足够新，不能随意选择一个可能落后的副本。','Get("order:42")','version = 12','linear',[3,5],[5]],
['回填缓存并响应','在令牌仍有效时把结果填入缓存，同时将订单返回客户端。若读取期间发生并发更新，旧令牌应失效，避免旧数据再次污染缓存。','SET IF LEASE = 7','200 OK  ·  version 12','cache',[3,6,0],[6,2,0],false,false,[2,0]]
],
[
['服务 B 突然失联','入口把请求发给服务 B，但迟迟没有收到响应。可能是进程崩溃、网络分区，也可能只是响应太慢。此时无法确定写入是否已经完成。','request → B','deadline exceeded','system',[1,3],[2],false,true],
['探测与暂时摘除','健康探测连续失败后，负载均衡器暂时停止给 B 分配新请求。摘除只改变入口路由，不能撤回已发出的请求，也不能证明 B 已经停止运行。','health(B) = unavailable','active = [A, C]','debug',[1,2,4],[1,3],false,true],
['携带原编号重试','客户端按退避策略重试，入口选择服务 A。请求使用相同订单号。如果每次重试都创建新订单，迟到的旧请求就可能导致重复购买。','retry · order:42','→ service A','rpc',[0,1,2],[0,1],false,true],
['从共享状态核对结果','A 在数据库中通过原订单号检查执行结果。若 B 的事务已提交，A 直接复用已保存的结果。若尚未提交，则利用原子条件写来竞争同一个键。','Get("order:42")','found  ·  already committed','linear',[2,5],[4],false,true],
['恢复对外服务','A 返回之前记录的成功结果。B 通过连续健康检查后重新加入。这里演示无状态服务故障，数据库领导者失联时还需要多数派选举。','200 OK  ·  replayed','healthy = [A, B, C]','election',[0,1,2],[0,1],true]
]
]
function home(){
 app.innerHTML=head('分布式系统学习地图','从一次请求出发，理解分布式系统各组件如何协同工作。',overall())+`
 <section class="demo panel"><div class="scene"><div class="bar">${tabs(['写入请求','读取请求','节点故障'],mode,'mode')}${btn('expand','expand','放大演示')}</div>
 <div id="picture"></div><div id="controls"></div></div><aside id="explain"></aside></section>
 <div class="sectionTitle"><h2>学习路径</h2><a href="#courses">全部课程 ${icon('right',17)}</a></div>
 <div class="grid">${modules.map((m,i)=>{
 const list=topics.filter(t=>t.m===i),n=list.filter(t=>done.has(t.id)).length
 return `<a class="module panel" style="--tone:${colors[i]}" href="#courses/${i}">${art(i)}<b>MODULE ${pad(i+1)}</b><h3>${m}</h3><span>${list.length} 节课程</span>${progress(n,list.length)}</a>`
 }).join('')}</div>`
 draw()
}
function sequence(t){
 const xs=[92,334,576]
 let body=t.roles.map((r,i)=>path('M'+xs[i]+' 66V355','#40536e',1.6,'stroke-dasharray="5 6"')+rect(xs[i]-87,8,174,55,'#162a41','stroke="'+colors[i]+'80"',10)+txt(xs[i],42,r,19,colors[i],600)).join('')
 t.steps.forEach(({from,to,label},i)=>{
  const y=140+i*94,a=xs[from],b=xs[to],sgn=Math.sign(b-a),col=i===step?'#55ebd4':'#a5b9d9'
  body+=`<g opacity="${i>step?.57:1}">${rect((a+b)/2-115,y-46,230,37,'#0d192b')}${txt((a+b)/2,y-21,label,17,col,600)}${path('M'+a+' '+y+'H'+b,col,2.5)}${path('M'+(b-12*sgn)+' '+(y-8)+'L'+b+' '+y+'l'+(-12*sgn)+' 8',col,3)}${dot(a,y,7,col)}${i===step?`<circle r="6" fill="#fff"><animateMotion dur="2.4s" repeatCount="indefinite" path="M${a} ${y}H${b}"/></circle>`:''}</g>`
 })
 const state=snapshots[t.id].split('|')[step].split(',')
 body+=xs.map((x,i)=>rect(x-88,355,176,47,'#142b3c','stroke="'+colors[i]+'55"',9)+txt(x,385,state[i],18,colors[i],600)).join('')
 return `<svg class="sequence" viewBox="0 0 668 412" role="img" aria-label="${t.name}消息时序图，底部为本步结束后的状态">${body}</svg>`
}
function draw(){
 const list=lesson?lesson.steps:cases[mode],l=list.length,entry=list[step]
 const [title,body,code,result,id,nodes,links,reverse,fail,back]=lesson?[entry.label,entry.body]:entry
 $('#picture').innerHTML=lesson?sequence(lesson):architecture({nodes,links,reverse,fail,back},mode)
 $('#controls').innerHTML=btn('play',timer?'pause':'play',timer?'暂停':'播放演示')+btn('reset','reset','从头开始')+
 `<div class="rail">${list.map((a,i)=>`<button class="${i<=step?'lit':''} ${i===step?'current':''}" data-step="${i}" aria-label="第 ${i+1} 步"><i></i></button>`).join('')}</div><span>${pad(step+1)} / ${pad(l)}</span>`
 $('#explain').innerHTML=`<div class="kicker"><i></i> STEP ${pad(step+1)} <em>/ ${pad(l)}</em></div>
 <div aria-live="polite"><h2>${title}</h2><p>${body}</p></div>
 ${lesson?`<div class="stageList">${list.map((s,i)=>`<button data-step="${i}" class="${i===step?'selected':''}">${pad(i+1)}　${s.label}</button>`).join('')}</div>`:`<div class="code"><code>${code}</code><code>${result}</code></div>${go(id,'深入学习 · '+find(id).name)}`}
 <div class="stepBtns"><button data-act="prev" ${step===0?'disabled':''}>${icon('back',16)} 上一步</button><button class="primary" data-act="${step===l-1?'reset':'next'}">${step===l-1?'重新演示':'下一步'} ${icon(step===l-1?'reset':'next',16)}</button></div>`
}
function stop(){clearInterval(timer);timer=null}
function play(){
 if(timer)stop()
 else{
 const last=lesson?2:cases[mode].length-1
 if(step===last)step=0
 timer=setInterval(()=>{if(++step>=last)stop();draw()},6500)
 }
 draw()
}
function rows(list){
 return list.map(t=>`<a class="row" href="#learn/${t.id}"><i class="num ${done.has(t.id)?'complete':''}">${done.has(t.id)?icon('check',16):pad(topics.indexOf(t)+1)}</i><div><h3>${t.name}</h3><p>${t.intro}</p></div>${saved.has(t.id)?icon('mark',16):''}${icon('next',18)}</a>`).join('')
}
function courses(m){
 const valid=!!modules[m]
 app.innerHTML=head('课程目录','按主题重排 MIT 三个学期的内容，每节包括时序图、原理、自测与原始资料。',overall())+
 `<div class="courseWrap"><div class="side panel"><a href="#courses" class="${!valid?'active':''}">全部课程 <span>${topics.length}</span></a>${modules.map((s,i)=>`<a href="#courses/${i}" class="${i===m?'active':''}">${s}<span>${topics.filter(t=>t.m===i).length}</span></a>`).join('')}</div>
 <div class="courseRows">${modules.map((s,i)=>valid&&m!==i?'':`<div class="panel block"><h2 style="color:${colors[i]}">${pad(i+1)}　${s}</h2>${rows(topics.filter(t=>t.m===i))}</div>`).join('')}${valid&&modules[m+1]?`<a class="jump" href="#courses/${m+1}">下一模块 · ${modules[m+1]} ${icon('right')}</a>`:''}</div></div>`
}
function refs(key,includeLesson=false){
 const [y,l]=key.split('.'),[title,items]=catalog[key]
 return `<div class="source"><h3><b>20${y} · L${pad(l)}</b> ${title}</h3><div class="links">${items.map(([n,h])=>ext(h,n)).join('')}${includeLesson?topics.filter(t=>t.refs.includes(key)).map(t=>go(t.id)).join(''):''}${key==='22.17'?'原视频页失效，可看 2020 L17':''}</div></div>`
}
function learn(t){
 lesson=t
 const idx=topics.indexOf(t)
 app.innerHTML=`<div class="crumb"><a href="#courses">课程目录</a> / <a href="#courses/${t.m}">${modules[t.m]}</a> / ${pad(idx+1)}</div>`+
 head(t.name,t.intro,'<button id="star" data-act="star"></button>')+`
 <section class="demo panel"><div class="scene"><div class="bar"><strong>${icon('route')} 消息时序图</strong>${btn('expand','expand','放大演示')}</div><div id="picture"></div><div id="controls"></div></div><aside id="explain"></aside></section>
 <div class="reading"><div><div class="block panel"><h2>${icon('bulb')} 原理与边界</h2><p>${t.deep}</p></div>
 <div class="block panel quiz"><h2>随堂自测</h2><p>${t.q}</p>${(idx%3===0?[t.no,t.yes]:[t.yes,t.no]).map(v=>`<button data-answer="${v===t.yes}">${v}</button>`).join('')}<div id="feedback" aria-live="polite"></div></div></div>
 <div class="block panel"><h2>对应课程资料</h2>${t.refs.map(r=>refs(r)).join('')}</div></div>
 <div class="end"><button data-act="done" class="primary"></button>${idx+1<topics.length?go(topics[idx+1].id,'下一课 · '+topics[idx+1].name):'<a href="#courses">返回目录</a>'}</div>`
 updateLesson();draw()
}
function updateLesson(){
 $('#star').innerHTML=icon('mark')+(saved.has(lesson.id)?'已收藏':'收藏')
 $('#star').classList.toggle('selected',saved.has(lesson.id))
 $('[data-act="done"]').innerHTML=icon('check')+(done.has(lesson.id)?'已学完 · 撤销':'标记为已学完')
}
const labs=[
 ['MapReduce','mr','mr','划分输入 → 分桶 → 汇总','先用单进程词频统计作基准，再启动多个 Worker。记录每个任务的轮次和完成状态，重派后拒绝迟到的旧结果。','让一个 Worker 在写完临时文件后退出。确认协调器能重派，最终结果与基准相同。'],
 ['单机键值服务','kvsrv1','rpc','读版本 → 条件写 → 处理重试','以键的版本为条件执行 Put。首次版本冲突与超时重发后的版本冲突含义不同，重发时第一次更新可能已经成功。','让两个客户端同时基于版本 3 写入，再丢弃赢家的回复。区分 ErrVersion 与 ErrMaybe。'],
 ['Raft 共识','raft1','raft','选举 → 日志复制 → 持久化 → 快照','依次检查同任期只有一个领导者、同索引应用的值一致、崩溃后不重复投票、快照边界正确。每次修改后同时运行前序测试。','断开旧领导者，让多数派选出新领导者并提交新命令，再恢复连接。观察未提交的冲突后缀如何被替换。'],
 ['复制的键值服务','kvraft1','snapshot','提交命令 → 应用状态机 → 保存快照','把请求交给复制状态机，确认应用的请求标识与等待者相同，再返回结果。将键值、版本等恢复所需状态写入快照。','在提议之后立刻切换领导者。旧索引可能被新命令占用，检查旧等待者不会得到别人的成功回复。'],
 ['分片键值服务','shard1','shard','冻结 → 安装 → 清理与更新配置','用配置号约束跨组迁移。先保证无故障迁移，再让控制器能恢复未完成的迁移，并处理并发配置变更。','在安装后、清理前暂停控制器，再重复同一次迁移。检查没有两个组能同时写该分片，且新值没有被旧副本覆盖。']
]
function labPage(){
 app.innerHTML=head('实验室','先用节点模拟器验证直觉，再按 MIT 2026 年的五个 Go 实验逐步实现。')+
 `<section class="block panel"><h2>Raft 多数派模拟</h2><p>点击副本切换在线状态。假设在线节点彼此连通、日志相同，并为同一候选者投票。</p><div id="sim"></div></section>
 ${labs.map(([title,slug,id,flow,desc,test],i)=>`<section class="panel block lab"><b>LAB 0${i+1}</b><h2>${title}</h2><div class="flow">${flow.split(' → ').map(v=>'<span>'+v+'</span>').join(icon('right'))}</div><p>${desc}</p><p><strong>故障测试　</strong>${test}</p><div class="links">${go(id,'图解 · '+find(id).name)}${ext('2026/labs/lab-'+slug+'.html','MIT 实验说明')}${ext('2026/labs/guidance.html','实验指导')}</div></section>`).join('')}`
 simulate()
}
function simulate(){
 const n=size-offline.size,q=Math.floor(size/2)+1
 $('#sim').innerHTML=tabs(['3 节点','5 节点','7 节点'],(size-3)/2,'size')+
 `<div class="nodes">${Array.from({length:size},(_,i)=>`<button data-node="${i}" class="${offline.has(i)?'off':''}">${icon('layers',26)} ${String.fromCharCode(65+i)} · ${offline.has(i)?'离线':'在线'}</button>`).join('')}</div>
 <strong class="${n>=q?'selected':'bad'}">${n} / ${size} 在线　·　${n>=q?'可以形成多数派':'无法形成多数派'}</strong><p>需要 ⌊${size} ÷ 2⌋ + 1 = ${q} 票。${n>=q?'还能再失去 '+(n-q)+' 个节点。达到门槛后仍需完成选举和本任期日志复制。':'至少恢复 '+(q-n)+' 个节点才能继续。少数派不能独立提交，已提交的记录仍受保护。'}</p>`
}
const categories=['MIT','YouTube','哔哩哔哩','知乎','Google','中文笔记']
function library(){
 app.innerHTML=head('课程资料库',published?'按原始讲次浏览三版 MIT 课程。讲义、论文、实验与视频均链接到原站。':'三版 MIT 课程按原始讲次排列。讲义、论文与实验可离线阅读，视频及社区文章需联网。')+
 `<div class="libbar">${tabs(categories, categories.indexOf(category),'category')}</div><div id="sources"></div>`
 const years=['26','20','22']
 let html=''
 if(category==='MIT'){
 html=tabs(['2026 · 6.5840','2020 · 6.824','2022 · 6.824'],years.indexOf(year),'year')+
 `<div class="panel block"><h2>20${year} 春季学期</h2><div class="links">${ext('20'+year+'/schedule.html','官方课表')}${ext('20'+year+'/general.html','课程要求')}${ext('20'+year+'/project.html','期末项目')}${ext('2026/quizzes.html','历年试题与答案')}${year==='26'?ext('2026/questions.html','论文思考题'):''}${ext(year==='26'?'https://pdos.csail.mit.edu/6.824/':'http://nil.csail.mit.edu/6.824/20'+year+'/','MIT 官网')}</div>
 <div class="links">${(year==='26'?labs.map(l=>l[1]):['mr','raft','kvraft','shard']).map((file,i)=>ext('20'+year+'/labs/lab-'+file+'.html','Lab '+(i+1))).join('')}</div>
 ${Object.keys(catalog).filter(k=>k.startsWith(year)).map(k=>refs(k,true)).join('')}</div>`
 }else{
 html=extra.filter(v=>v[0]===category).map(([,title,url,body])=>`<div class="panel block"><h2>${title}</h2><p>${body}</p>${ext(url,'打开原文或视频')}</div>`).join('')
 if(['YouTube','哔哩哔哩'].includes(category))html+='<div class="block panel"><h2>2020 春季 · 分集索引</h2>'+Object.keys(catalog).filter(k=>k.startsWith('20.')).map(k=>{let [name,links]=catalog[k],v=links.find(x=>x[0]===category);return v?'<div class="source">'+ext(v[1],'L'+pad(k.split('.')[1])+'　'+name)+'</div>':''}).join('')+'</div>'
 }
 $('#sources').innerHTML=html
}
function popup(isSaved){
 modal.innerHTML=`<div class="bar"><h2>${isSaved?'我的收藏':'搜索课程'}</h2>${btn('close','close','关闭')}</div>${isSaved?'':'<input type="search" placeholder="搜索术语、课程或知识点…" aria-label="搜索关键词">'}<div id="result"></div>`
 modal.showModal()
 function filter(){
 const q=($('dialog input')?.value||'').trim().toLowerCase()
 const list=topics.filter(t=>isSaved?saved.has(t.id):JSON.stringify(t).toLowerCase().includes(q)||modules[t.m].includes(q))
 $('#result').innerHTML=rows(list)||'<p>'+(isSaved?'暂无收藏。打开课程，点击「收藏」即可加入。':'没有匹配的课程，请换一个关键词。')+'</p>'
 }
 if(!isSaved){$('dialog input').oninput=filter;$('dialog input').focus()}
 filter()
}
function render(){
 stop();modal.close();document.body.classList.remove('large');lesson=null;step=0
 let [page,id]=location.hash.slice(1).split('/')
 section=page==='learn'&&find(id)?'courses':nav.some(v=>v[0]===page)?page:'home'
 $('nav').innerHTML=nav.map(([url,key,label])=>`<a href="#${url}" class="${url===section?'active':''}">${icon(key,18)}${label}</a>`).join('')
 if(page==='learn'&&find(id))learn(find(id))
 else if(section==='courses')courses(Number(id))
 else if(section==='library')library()
 else if(section==='labs')labPage()
 else home()
 document.title=(lesson?.name||nav.find(v=>v[0]===section)[2])+' · MIT 6.824 分布式系统'
 window.scrollTo(0,0)
}
function expand(){
 const large=document.body.classList.toggle('large')
 const b=$('[data-act="expand"]')
 b.innerHTML=icon(large?'close':'expand')
 b.title=large?'退出放大':'放大演示';b.setAttribute('aria-label',b.title)
}
document.addEventListener('click',e=>{
 if(e.target===modal||e.target.closest('dialog a'))modal.close()
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset,a=d.act
 if(d.mode!=null){stop();mode=+d.mode;step=0;home();if(document.body.classList.contains('large')){document.body.classList.remove('large');expand()}}
 if(d.step!=null||['prev','next','reset'].includes(a)){stop();step=d.step!=null?+d.step:a==='reset'?0:step+(a==='prev'?-1:1);draw()}
 if(a==='play')play()
 if(a==='expand')expand()
 if(a==='close')modal.close()
 if(a==='star'||a==='done'){a==='star'?toggle('saved',saved,lesson.id):toggle('done',done,lesson.id);updateLesson()}
 if(d.answer!=null){
 const ok=d.answer==='true'
 $('#feedback').innerHTML='<p class="'+(ok?'selected':'bad')+'">'+(ok?'回答正确。':'再想一想。')+lesson.why+'</p>'
 }
 if(d.size!=null){size=3+2*Number(d.size);offline.clear();simulate()}
 if(d.node!=null){const i=+d.node;offline.has(i)?offline.delete(i):offline.add(i);simulate()}
 if(d.year!=null){year=['26','20','22'][+d.year];library()}
 if(d.category!=null){category=categories[d.category];library()}
})
$('#search').innerHTML=icon('search',17)+'<span>搜索课程</span><kbd>Ctrl K</kbd>'
$('#saved').innerHTML=icon('mark',21)
$('#search').onclick=()=>popup(false);$('#saved').onclick=()=>popup(true)
window.addEventListener('hashchange',render)
window.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!modal.open)popup(false)}
 if(modal.open)return
 if(e.key==='Escape'&&document.body.classList.contains('large'))expand()
 if(e.key==='ArrowRight')$('[data-act="next"]')?.click()
 if(e.key==='ArrowLeft')$('[data-act="prev"]')?.click()
})
render()
