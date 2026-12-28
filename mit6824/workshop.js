// The timelines describe representative executions, not full protocol implementations.
// Each diagram and its explanation use the same scenario and frame.
let labIndex=0, variant=0, frame=0
const frames=[
 [
 ['分给两个 Map','文件 0 有两个 cat，文件 1 有一个。每台工作机先处理自己的输入，不共享计数器。'],
 ['按词选择目标桶','同色线代表同一个词。沿绿色线看，两个 Map 的 cat 都要交给同一个 Reduce。'],
 [['两份输入都已就绪','两个 Map 分别交来 2 个和 1 个 cat。下游只需把两份贡献相加。'],['第一台机器没有回报','10 秒后协调器重派任务 0。旧轮次稍后也交回了 2 个 cat，不能多收一次。'],['故意收下两份输出','错误示范。协调器没有区分同一输入的两个轮次，它把两份 2 都交给了下游。']],
 [['得到标准答案','每份数据只参与一次。cat 一共 3 个，dog 一共 2 个。'],['选择一个完整轮次','虽然任务 0 计算了两遍，结果仍为 3 和 2。多花了计算时间，没有改变答案。'],['计数被放大','文件 0 重复贡献了两个 cat 和一个 dog。把场景切到“工作机超时”，比较同一步的结果。']]
 ],
 [
 ['读库存，留下依据','A 取得库存 10 和版本 3，准备把库存改为 9。版本号表示这次判断所依据的状态。'],
 [['比较并写入','A 的请求送达。服务在同一个临界区核对版本并写入，新记录为 9@4。'],['服务已执行','A 的写入已生效，库存是 9，版本为 4。此时客户端仍在等待回复。'],['服务没有收到请求','A 的请求丢在途中。另一个客户端 B 可以趁这段时间用版本 3 写入 8。']],
 [['收到明确的 OK','服务回复成功。客户端和服务端都知道发生了什么。'],['OK 在途中丢失','服务已经写完，A 却只看见超时。A 保留期望版本 3，准备重试。'],['B 抢先写成 8','服务端现在是 8@4。A 对 B 的写入毫不知情，它同样只看见超时。']],
 [['无需重发','对照两条丢包路径。客户端知道操作成功，需要收到足以证明结果的消息。'],['冲突不能证明失败','A 重发后得到 ErrVersion。第一次其实成功了，但 Clerk 无法确定，向 A 报告 ErrMaybe。'],['同样的 ErrMaybe','A 第一次实际没有执行，重试却同样遭到版本拒绝。切换到“回复丢失”，对照两次客户端看到的证据。']]
 ],
 [
 [['三台共享相同前缀','任期 4，A 是领导者。三个副本都执行到了位置 2。框内用字母代表命令。'],['分区前的共同历史','前两格已提交。随后 A 与 B、C 之间断网，A 还不知道自己将失去领导权。'],['跟随者落后','A 和 B 已经提交到 5。C 只保存了第 1 条。这里用五格日志缩小演示快照边界。']],
 [['A 先在本地追加 X','当前任期的 X 只有一份。客户端必须等待，若此刻 A 失联，这一格可能改变。'],['孤立的 A 写入 X','A 只有自己的一份，不能提交。B 和 C 可在任期 5 选出 B，但无需保留从未收到的 X。'],['压缩前三条命令','A 把应用到位置 3 的状态保存成快照，释放前三条日志。C 需要的第 2 条已无法单独发送。']],
 [['多数派已持久化','A 收到 B 的确认后，可以提交当前任期的 X。B 已保存条目，还在等待提交位置通知。'],['B 和 C 认可 Y','B 在第 3 格提出任期 5 的 Y，收到 C 确认后提交。A 上的 X 仍未提交，业务层从未执行它。'],['先补整份状态','C 安装覆盖位置 1 到 3 的快照，采用快照的末尾索引与任期。现在可以从第 4 条开始核对。']],
 [['提交位置传播到全组','C 补齐 X，各副本获知提交位置后按次序应用。客户端不需要等最慢的 C 才能得到回复。'],['修复冲突后缀','网络恢复后，A 看见新任期退为跟随者，核对前两格，用 Y 替换 X，最后应用 Y。'],['再补第 4、5 条','C 重新得到完整的业务状态。A 和 C 使用快照表示前缀，B 仍可保留原日志。']]
 ],
 [
 [['P 等待写入','P 希望把 5@2 写成 8@3。RPC 协程发起提议，状态机此时还没有修改键值。'],['P 等待写入','P 交给旧领导者。接下来观察为什么仅跟踪索引会把别人的结果交给 P。'],['保存边界 12','本地已经执行完 P，将当前值 8 和版本 3 一起保存进位置 12 的快照。']],
 [['Start 返回索引 12','P 暂存在第 12 格。返回索引只说明它在本地排过队，不能据此向客户端报告成功。'],['旧领导者失去多数','P 只排在旧领导者的本地日志。新的领导者将在相同位置提出 Q，目标值为 6。'],['重启后装载快照','业务表从快照恢复到 8@3，下一条待处理的是 13。恢复不能让旧的等待协程重新出现。']],
 [['applyCh 送来 P','P 被多数确认并提交，读取协程执行 DoOp。业务表变为 8@3，等待者还要核对标识。'],['第 12 格实际是 Q','重连后旧节点收到已提交的 Q 并执行，业务值变成 6。日志位置对得上，命令身份对不上。'],['重放第 13 条','这条已提交命令以版本 3 为前提，将值写为 9，版本变成 4。第 12 条无需重复执行。']],
 [['匹配后才通知','应用消息中的 P 等于等待者的 P。把命令执行得到的 OK 发给它，随后清理等待记录。'],['拒绝误发成功','P 不等于 Q。P 的等待者得到 ErrWrongLeader，Q 的执行结果仍被保留。'],['恢复完成','现在读取到 9@4。用旧版本 3 重试不会再次修改数据。']]
 ],
 [
 ['配置 7 指向 G1','分片 S3 里只有一个价格键，初值 80。目标配置 8 希望把 S3 移给 G2。'],
 [['在日志里划定边界','先写 90，再冻结。冻结点之后 G1 拒绝 S3 的业务请求，交出去的数据含有 90。'],['记录目标并冻结','当前配置 7 和目标 8 已写入配置服务。G1 先完成价格 90 的写入，再导出冻结快照。'],['先复制，旧组仍可写','错误示范。控制器复制出价格 80，却没有阻止 G1 继续接受修改。']],
 [['确认新组安装','G2 在自己的 Raft 日志里安装 90。旧组仍被冻结。此处假设新组在配置公布后对外接管。'],['安装后控制器宕机','G2 已装好 90，确认却未送达。接手者看到目标配置 8 仍未完成，可以按同一代号重复安装。'],['旧组确认了新价格','G1 把价格改为 90 并回复成功。G2 安装的仍是之前复制的 80。']],
 [['切换到配置 8','G2 安装成功后可以清理 G1 的旧副本，公布配置 8。客户端刷新路由，读取到 90。'],['幂等接手','新控制器确认同代安装已完成，继续清理并发布。重复步骤不会把新组状态重置为更旧的内容。'],['一次成功写入消失','客户端已经收到写 90 成功，却在迁移后读到 80。对照安全迁移的第 2 步，找出缺少的边界。']]
 ]
]
const aqua='#59e6ce',sky='#85baff',violet='#b69bff',amber='#ffcb7d',rose='#ff8c9e',grey='#8ea3bf'
function tile(x,y,w,label,value,c=aqua){
 return group(x,y,rect(0,0,w,74,'#102139','stroke="'+c+'88"',11)+txt(w/2,25,label,17,grey)+txt(w/2,53,value,20,c,650))
}
function beam(x,y,u,v,c=aqua){
 const mx=(x+u)/2,dir=Math.sign(u-x)
 const d='M'+x+' '+y+' C'+mx+' '+y+' '+mx+' '+v+' '+u+' '+v
 return path(d,c,2.2)+path('M'+(u-8*dir)+' '+(v-6)+'l'+(8*dir)+' 6 '+(-8*dir)+' 6',c,2.2)+(c===grey?'':'<circle r="4" fill="'+c+'"><animateMotion path="'+d+'" dur="2.6s" repeatCount="indefinite"/></circle>')
}
function mrBoard(v,f){
 const bad=v===2&&f>=2,late=v>0&&f>=2
 const green=f?aqua:grey,blue=f?sky:grey
 return txt(87,32,'输入文件',18)+txt(320,32,'分桶 · Shuffle',18)+txt(551,32,'Reduce',18)+
 tile(5,65,165,'Map 0','cat dog cat',violet)+tile(5,187,165,'Map 1','dog cat',violet)+
 beam(170,84,245,87,green)+beam(170,120,245,210,blue)+beam(170,205,245,117,green)+beam(170,241,245,241,blue)+
 tile(245,65,150,'cat · 桶 0',!f?'—':bad?'2 + 2 + 1':'2 + 1',green)+tile(245,187,150,'dog · 桶 1',!f?'—':bad?'1 + 1 + 1':'1 + 1',blue)+
 beam(395,102,470,102,f===3?green:grey)+beam(395,224,470,224,f===3?blue:grey)+
 tile(470,65,162,'cat 总数',f<3?'待汇总':bad?'5　错误':'3',bad?rose:green)+tile(470,187,162,'dog 总数',f<3?'待汇总':bad?'3　错误':'2',bad?rose:blue)+
 txt(320,307,late?(bad?'Map 0 · 错误采用两轮输出':'Map 0 · 超时重派，只选第 2 轮'):'2 个输入 × 2 个桶 = 4 份中间数据',19,late?bad?rose:amber:grey)
}
function kvBoard(v,f){
 const opLost=v===2,replyLost=v===1,attempt=f>=1
 const val=!f?'10 @3':opLost?f===1?'10 @3':'8 @4':'9 @4'
 let s=tile(12,20,170,'客户端 A',f===3?v?'ErrMaybe':'OK':f===2?v?'超时':'OK':f?'等待回复':'读到 10 @3',v&&f>=2?amber:aqua)+tile(458,20,170,'库存记录',val,sky)
 for(const x of [97,543])s+=path('M'+x+' 94V309','#455a79',1.6,'stroke-dasharray="4 6"')
 function msg(y,left,label,lost,c){
  const a=left?97:543,b=lost?left?430:210:left?543:97
  return beam(a,y,b,y,lost?rose:c)+txt(320,y-12,label,18,lost?rose:c,600)+(lost?txt(b,y+8,'×',30,rose,700):'')
 }
 s+=attempt?msg(148,true,opLost?'Put(9, 3) 丢失':'Put(9, 3)',opLost,aqua):msg(148,false,'Get → 10，版本 3',false,sky)
 if(f>=2)s+=opLost?txt(320,195,'B 写入 8 成功，版本升到 4',18,amber):msg(200,false,replyLost?'回复 OK 丢失':'回复 OK',replyLost,sky)
 if(f===3&&v)s+=msg(252,true,'重发 Put(9, 3)',false,aqua)+msg(306,false,'ErrVersion',false,amber)
 return s
}
function raftBoard(v,f){
 let s='',split=v===1&&f>0&&f<3,compact=v===2
 for(let j=0;j<5;j++)s+=txt(188+j*98,27,'#'+(j+1),17,grey)
 for(let r=0;r<3;r++){
  const y=50+r*78,leader=v===1&&f>=2?1:0
  const note=split&&r===0?'已隔离':r===leader?'领导者':'跟随者'
  s+=txt(62,y+20,'ABC'[r],22,r===leader?aqua:sky,700)+txt(62,y+45,note,16,note==='已隔离'?rose:grey)
  const length=compact?(r!==2||f===3?5:f===2?3:1):2+(f>r||f===3||v===1&&f===2?1:0)
  const snap=compact&&(r===0&&f>0||r===2&&f>=2)
  for(let j=1;j<=5;j++){
   const x=144+(j-1)*98
   if(snap&&j<=3){
    if(j===1)s+=rect(x,y,284,56,'#2c2949','stroke="'+violet+'"',8)+txt(x+142,y+35,'快照 · 覆盖 1 到 3',19,violet)
    continue
   }
   const decided=j<=2||compact||f===3||f===2&&(v===0?r===0:r===1)
   const col=j>length?'#38506c':decided?aqua:amber
   const value=j>length?'·':compact||j<3?'abcde'[j-1]:v===1&&(r>0||f===3)?'Y':'X'
   s+=rect(x,y,88,56,col+'14','stroke="'+col+'99"',8)+txt(x+44,y+36,value,23,col,700)
  }
 }
 return s+txt(320,309,compact?'紫色为快照　绿色为已知提交':'绿色为已知提交　黄色为本地暂存',18,grey)
}
function rsmBoard(v,f){
 const swapped=v===1&&f>=2,snap=v===2,c=swapped?rose:aqua
 const waits=snap?['快照 12','恢复中','重放 13','恢复完成'][f]:f===3?swapped?'换领导者':'OK · P':'等待 P'
 const content=snap?f<2?'快照 #12':'#13 · 写 9':!f?'等待提议':swapped?'#12 · Q':'#12 · P'
 const value=snap?f<2?'8 @3':'9 @4':f<2?'5 @2':swapped?'6 @3':'8 @3'
 return tile(8,55,168,snap?'恢复流程':'RPC 等待者',waits,c)+beam(176,92,236,92,f?sky:grey)+tile(236,55,168,'Raft',content,sky)+beam(404,92,464,92,f>=2?violet:grey)+tile(464,55,168,'键值表 x',value,violet)+
 path('M548 129V234H92V129',f===3?c:grey,2,'stroke-dasharray="7 5"')+path('M84 140l8-10 8 10',f===3?c:grey,2)+
 tile(197,197,246,snap?'已应用边界':'核对请求身份',snap?f>=2?'13':'12':f<2?'尚未执行':swapped?'P ≠ Q':'P = P',f>=2?c:grey)+txt(320,30,snap?'启动 → 重放 → 可用':'提议 → 有序日志 → 执行',18,grey)+txt(320,310,snap?'恢复状态，不重建旧等待者':swapped?'不能把 Q 的结果交给 P':'执行完成后再唤醒等待者',18,c)
}
function shardBoard(v,f){
 const bad=v===2,down=v===1&&f===2
 return tile(187,8,266,'控制器',down?'中断 · 目标 8':f===3?'配置 8 · G2':'配置 7 · G1',down?rose:violet)+
 path('M320 82V111H112V149M320 111H528V149',grey,1.8,'stroke-dasharray="6 5"')+
 tile(9,149,206,'旧组 G1',f===3?'已清理':f&&!bad?'冻结 · 90':bad&&f>=2?'可写 · 90':'可写 · 80',f===3?grey:bad&&f>=2?rose:aqua)+
 tile(425,149,206,'新组 G2',f<2?'尚无数据':(f===3?'接管 · ':'安装 · ')+(bad?'80':'90'),f<2?grey:bad?rose:sky)+
 beam(215,187,425,187,!f?grey:bad?rose:amber)+txt(320,170,!f?'待迁移':bad?'复制 80':'交接 90',17,!f?grey:bad?rose:amber)+
 txt(320,271,f===3?bad?'写入 90 后却读到 80':'读取 S3 → 90':down?'确认丢失 · 等待接手':f&&!bad?'S3 暂停写入，其他分片照常服务':'请求仍发往 G1',19,bad&&f===3?rose:aqua,600)+txt(320,307,'分片 S3　·　配置 7 → 8',17,grey)
}
function labPage(id){
 labIndex=Number.isInteger(+id)&&guides[id-1]?id-1:0
 variant=frame=0
 const g=guides[labIndex]
 app.innerHTML=`<div class="labhead">${head('实验室','从任务调度到分片存储，逐步构建一个容错服务。')}<span>MIT 6.5840　·　2026 春季</span></div>
 <nav class="labtabs" aria-label="选择实验">${guides.map((item,i)=>`<a href="#labs/${i+1}" ${labIndex===i?'aria-current="page"':''}><small>LAB ${pad(i+1)}</small>${item.name}</a>`).join('')}</nav>
 <div class="labintro"><h2>${g.title}</h2><p>${g.intro}</p></div>
 <section class="labdemo panel"><div class="labscene"><div class="bar">${tabs(g.scenarios,variant,'scenario')}${btn('labreset','reset','重置演示')}</div><div id="labpic"></div><div id="framebar"></div></div><aside id="commentary"></aside></section>
 <div class="labbody">
 <aside class="chapterNav panel"><h3>${icon('list')} 本实验导读</h3>${g.chapters.map(([title],i)=>`<button data-chapter="part${i}">${pad(i+1)}　${title}</button>`).join('')}
 ${labIndex===2?'<button data-chapter="majority">多数派模拟器</button>':''}<button data-chapter="practice">实现与调试</button><button data-chapter="board">↑　回到演示</button></aside>
 <div class="prose">
 <section class="panel block"><h2>先读懂图里的术语</h2><dl>${g.terms.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></section>
 <article class="panel block">${g.chapters.map(([title,a,b,example],i)=>`<section id="part${i}"><b>原理 ${pad(i+1)}</b><h2>${title}</h2><p>${a}</p><p>${b}</p><pre>${example}</pre></section>`).join('')}</article>
 ${labIndex===2?`<section class="block panel" id="majority"><h2>多数派模拟器</h2><p>点击副本切换在线状态。假设在线节点彼此连通、日志相同，并为同一候选者投票。</p><div id="sim"></div></section>`:''}
 <section class="panel block" id="practice"><h2>实现与调试</h2><div class="flow">${g.flow.map(x=>'<span>'+x+'</span>').join(icon('right',16))}</div>
 ${g.checks.map(([file,desc])=>`<h3>${file}</h3><p>${desc}</p>`).join('')}
 <h3>如何验证</h3><p>下面的命令适用于已配置好 Go 和 Make 的 MIT 2026 实验仓库，在 src 目录执行。上面的推演可独立使用，不需要安装工具。</p><pre>${g.tests}</pre>
 <p><strong>故障测试　</strong>${g.fault}</p><details><summary>${g.question}</summary><p>${g.answer}</p></details>
 <div class="links">${go(g.topic,'关联课程 · '+find(g.topic).name)}${ext('2026/labs/lab-'+g.file+'.html','MIT 实验原文')}${ext('2026/labs/guidance.html','MIT 调试指南')}</div></section>
 <div class="end">${labIndex?'<a href="#labs/'+labIndex+'">← 上一个实验</a>':''}${labIndex<4?'<a class="jump" href="#labs/'+(labIndex+2)+'">下一个实验 · '+guides[labIndex+1].name+' →</a>':'<a class="jump" href="#courses">返回课程目录 →</a>'}</div>
 </div></div>`
 drawLab()
 if(labIndex===2)simulate()
}
function drawLab(){
 const g=guides[labIndex],data=frames[labIndex][frame]
 const [title,desc]=Array.isArray(data[0])?data[variant]:data
 const diagram=[mrBoard,kvBoard,raftBoard,rsmBoard,shardBoard][labIndex](variant,frame)
 $('#labpic').innerHTML=`<svg viewBox="0 0 640 334" role="img" aria-label="${g.name}，${g.scenarios[variant]}，${title}">${diagram}</svg>`
 $('#framebar').innerHTML=`<span>推演步骤</span>${frames[labIndex].map((_,i)=>`<button class="${i===frame?'now':''}" data-frame="${i}" aria-label="推演第 ${i+1} 步" aria-pressed="${i===frame}">${i+1}</button>`).join('')}`
 $('#commentary').innerHTML=`<div class="kicker"><i></i> STEP ${pad(frame+1)} / 04</div><div aria-live="polite"><h2>${title}</h2><p>${desc}</p></div>
 <div class="rule"><strong>判断依据</strong>${g.invariant}</div><div class="stepBtns"><button data-act="labprev" ${!frame?'disabled':''}>上一步</button><button class="primary" data-act="labnext">${frame===3?'重新推演':'下一步'} ${icon(frame===3?'reset':'next',16)}</button></div>`
}
function workshopAction(d,b){
 if(d.chapter){
  $(d.chapter==='board'?'.labdemo':'#'+d.chapter).scrollIntoView({block:'start'})
  return
 }
 if(d.scenario!=null){
  variant=+d.scenario
  document.querySelectorAll('[data-scenario]').forEach(el=>{
   el.classList.toggle('on',el===b)
   el.setAttribute('aria-pressed',el===b)
  })
 }else if(d.frame!=null)frame=+d.frame
 else if(d.act==='labprev')frame=Math.max(0,frame-1)
 else if(d.act==='labnext')frame=(frame+1)%4
 else if(d.act==='labreset')frame=0
 else return
 drawLab()
}
