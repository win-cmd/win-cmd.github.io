const paths={
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15m6-12v15',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 flask:'M9 3h6m-5 0v7l-7 10q0 1 2 1h14q2 0 2-1l-7-10V3M7 15h10',
 library:'M4 4v16M8 4v16M12 6v14M16 4l5 15',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 mark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
 right:'M4 12h16m-6-6 6 6-6 6',left:'M20 12H4m6-6-6 6 6 6',next:'m9 5 7 7-7 7',back:'m15 5-7 7 7 7',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',close:'M6 6l12 12M6 18 18 6',
 play:'M7 4v16l13-8z',pause:'M6 5h3v14H6zm9 0h3v14h-3z',reset:'M4 5v6h6M4 11a8 8 0 1 1 1 6',
 graph:'M9 3h6v5H9zm-6 13h6v5H3zm12 0h6v5h-6zM12 8v4m-6 4v-4h12v4',
 layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',check:'m4 12 5 5L20 6',
 link:'M5 6h6M5 6v13h13v-6M14 4h6v6m0-6-10 10',
 bulb:'M9 17h6m-5 4h4m-5-4C9 14 5 13 5 9a7 7 0 1 1 14 0c0 4-4 5-4 8',
 code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',list:'M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1',
 route:'M5 9a3 3 0 1 1 .01 0H16a2 2 0 1 1 0 4H7a3 3 0 0 0 0 6h9m6 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
}
function icon(key,size=19){return '<svg class="icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(key)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'}
const colors=['#44e5d1','#7daeff','#aa92ff','#ffc16c','#ff8f9c','#72d6ff','#91dfa7','#ff7579']
const group=(x,y,body,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`
const path=(d,stroke,width=1,more='')=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" ${more}/>`
const rect=(x,y,w,h,fill,more='',r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`
const dot=(x,y,r,fill,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`
const txt=(x,y,t,size=15,fill='#deeafb',weight=500)=>`<text text-anchor="middle" x="${x}" y="${y}" font-weight="${weight}" font-size="${size}" fill="${fill}">${t}</text>`
function box(w,h,c,top='#294363',body='#172940'){
 const a=w/2,b=w/4
 return `<g stroke="${c}" stroke-width="1.45" stroke-linejoin="round"><path fill="${body}" d="M${-a} 0v${h}L0 ${b+h} ${a} ${h}V0Z"/><path fill="#020b1d" opacity=".32" stroke="none" d="M0 ${b}v${h}l${a} ${-b}v${-h}Z"/><path fill="${top}" d="M0 ${-b} ${a} 0 0 ${b} ${-a} 0Z"/><path d="M0 ${b}v${h}"/></g>`
}
function device(type,c){
 const led=(x,y)=>dot(x,y,2,c,'filter="url(#shine)"')+dot(x,y,1.25,'white')
 if(type===0)return group(0,-4,`<g stroke-linejoin="round" stroke="${c}" stroke-width="1.8"><path fill="#1a4161" d="M-55 3 0-24 55 4V9L0 36-55 8Z"/><path fill="#28718b" d="M-55 3 0-24 55 4 0 31Z"/><path fill="#153b57" d="M-55 3l-6-51 56-28 5 52Z"/><path fill="#081a29" d="M-51 -4l-5-41 47-23 4 40Z"/></g>
 <g transform="matrix(1 -.5 .1 1 -47 -37)">${path('m0 0 6 5-6 5m9 0h10',c,2.8)}${path('M0 17h30M0 23h20',c,1.5,'opacity=".7"')}</g>
 <g transform="matrix(1 -.5 1 .5 -45 4)">${rect(0,0,46,24,'#102840')}${path('M3 5h40M3 10h40M3 15h40M3 20h40',c,1.3,'stroke-dasharray="3 2"')}${rect(15,28,17,10,'#163956')}</g>`)
 if(type===1)return group(0,1,box(110,15,c,'#194f72')+group(0,-16,box(110,11,c,'#296795','#15436a')+
 path('M-24 -4l32 16m-12 0h12v-6M24 4-8-12m12 0H-8v6','#cefcff',2.8))+
 [0,1,2,3,4].map(i=>led(-46+i*7,13+i*3.5)).join('')+path('M8 31l40-20',c,3,'stroke-dasharray="3 3"'))
 if(type===2)return [-1,-18,-35].map(y=>group(0,y,box(88,14,c,'#393b79','#232855')+path('M-38 10l19 9.5',c,2.4)+led(-11,24)+led(-6,26.5)+path('M7 26l31-15.5',c,4,'stroke-dasharray="2 3" opacity=".7"'))).join('')+group(0,-35,box(30,4,c,'#7364bd','#42347a'))
 if(type===3)return [4,-15,-34].map(y=>group(0,y,`<g stroke="${c}" stroke-width="1.4"><path d="M-42 0v16a42 16 0 0 0 84 0V0" fill="url(#drum)"/><ellipse rx="42" ry="16" fill="#256161"/><ellipse rx="31" ry="10" fill="#1d5159" opacity=".5"/></g>`+led(-26,19)+led(-19,21))).join('')
 return box(90,13,c,'#765532','#473131')+group(0,-12,box(90,9,c,'#795a37','#674431'))+path('M4 -31l-18 21 13-1-4 7 21-16-14 1z','#ffe7ad',2,'style="fill:#ffca78"')
}
function architecture(st,mode){
 const nodes=[[93,202,0,0,'客户端'],[270,202,1,5,'负载均衡'],[467,82,2,2,'服务 A'],[467,202,2,2,'服务 B'],[467,322,2,2,'服务 C'],[712,136,3,0,'数据库集群'],[712,272,4,3,'缓存']]
 const links=['M123 202H228','M306 202H329L402 82H446','M306 202H429','M306 202H329L402 322H446','M505 82H550L660 136H686','M505 202H565L662 136H686','M505 202H565L662 272H686','M505 322H565L660 272H686','M712 165V248','M505 322H550L645 136H686','M505 82H559L651 272H680']
 const failed=mode===2&&st.fail
 const selected=st.nodes
 let svg=`<defs><filter id="shine" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="3"/></filter>
 <linearGradient id="drum"><stop stop-color="#163841"/><stop offset=".36" stop-color="#286c70"/><stop offset="1" stop-color="#112935"/></linearGradient>
 <pattern id="iso" width="80" height="40" patternUnits="userSpaceOnUse"><path d="M0 20 40 0 80 20 40 40Z" fill="none" stroke="#497d99" stroke-width=".65" opacity=".22"/></pattern>
 <radialGradient id="fade"><stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
 <mask id="floor"><ellipse cx="406" cy="215" rx="514" ry="255" fill="url(#fade)"/></mask></defs>
 <rect width="810" height="400" mask="url(#floor)" fill="url(#iso)"/>`
 svg+=rect(380,8,174,378,'#977aff06','stroke="#9d92ff5c" stroke-dasharray="5 6"',22)
 links.forEach((d,i)=>{
 const on=st.links.includes(i)
 if(i>7&&!on)return
 let col=failed&&i===2?'#ff7474':'#43efda'
 svg+=path(d,'#172e43',5)+path(d,on?col:'#54748d',on?2.3:1.5,'stroke-dasharray="'+(on?'7 4':'4 5')+'"')
 if(on)svg+=path(d,col,4,'filter="url(#shine)" opacity=".55"')+`<g><animateMotion dur="1.9s" path="${d}" repeatCount="indefinite" ${(st.reverse||st.back?.includes(i))?'keyPoints="1;0" keyTimes="0;1" calcMode="linear"':''}/>${dot(0,0,8,col,'filter="url(#shine)"')}${dot(0,0,3.4,'white')}</g>`
 })
 nodes.forEach(([x,y,t,h,l],i)=>{
 const active=selected.includes(i),broken=failed&&i===3,c=broken?colors[7]:colors[h]
 const w=t===2?116:141
 const plate=group(0,8,box(w,5,c+'85','#102237','#0e1e34')+group(0,-1,box(w-12,1,c+'42',c+'12','none')))
 const tag=txt(0,t===2?53:69,l+(broken?' · 离线':''),16,broken?c:active?'#80fff2':'#deebff',600)
 svg+=`<g transform="translate(${x} ${y})">${active?group(0,8,box(w+14,4,c,c+'15',c+'25')):''}${plate}${group(0,0,device(t,c),t===2?.92:1)}${tag}</g>`
 })
 return `<svg class="network" viewBox="0 0 810 400" role="img" aria-label="客户端通过负载均衡访问三个服务实例，服务调用缓存与数据库">${svg}</svg>`
}
function art(i){
 const c=colors[i],cube=(x,y,w)=>group(x,y,box(w,w*.43,c,c+'65',c+'22'))
 let s=[
 path('M23 65 60 83 97 65V38L60 19 23 38Z M23 65l37-21 37 21M60 44V19',c,1.5,'stroke-dasharray="4 3"')+cube(60,18,36)+cube(21,57,33)+cube(99,57,33)+cube(60,77,24),
 [60,41,22].map(y=>group(60,y,box(88,13,c,c+'55',c+'22')+path('M-35 11l22 11',c,2.5)+dot(-7,25,2,c))).join(''),
 group(60,51,[0,60,120].map(r=>`<ellipse rx="54" ry="19" transform="rotate(${r})" stroke="${c}" stroke-width="1.5" fill="${c}09"/>${dot(53*Math.cos(r*Math.PI/180),53*Math.sin(r*Math.PI/180),4,c)}`).join('')+group(0,-6,box(34,14,c,c+'77',c+'33'))),
 [0,1,2,3,4,5,6,7,8].map(n=>cube(60+(n%3-Math.floor(n/3))*19,18+(n%3+Math.floor(n/3))*11,33)).join(''),
 path('M20 46l40-22 40 22v25L60 91 20 71z M20 46l40 21 40-21M60 67v24',c,2)+cube(60,33,46)+cube(20,57,24)+cube(100,57,24),
 [70,49,28].map(y=>group(60,y,box(91,5,c,c+'38',c+'22'))).join(''),
 path('M60 7 101 24v26Q98 77 60 95 22 77 19 50V24Z',c,2,'style="fill:'+c+'15"')+path('m42 47 11 12 24-24',c,4)
 ][i]
 return `<svg class="art" viewBox="0 -4 120 108" aria-hidden="true">${s}</svg>`
}
