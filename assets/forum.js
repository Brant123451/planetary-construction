(()=>{
'use strict'
const zh=document.documentElement.lang.startsWith('zh')
const t=(en,cn)=>zh?cn:en
const $=id=>document.getElementById(id)
const openingTitle=document.title,service=document.body.dataset.service
const editorial=document.body.dataset.thread||'opening'
const base=(location.hostname==='localhost'||location.hostname==='127.0.0.1'||location.origin===service?'':service)+'/api/'
const anon=t('Anonymous','匿名')
const idRe=/^post\/([a-f0-9-]{36})(\/comments)?$/
function make(tag,txt,cls){
 const el=document.createElement(tag)
 if(txt!=null)el.textContent=txt
 if(cls)el.className=cls
 return el
}
function storage(key,val){
 try{
  if(val===null)localStorage.removeItem('planetary:'+key)
  else if(val!==undefined)localStorage.setItem('planetary:'+key,val)
  else return localStorage.getItem('planetary:'+key)
 }catch{}
}
let session=new Map(),current=editorial,view=0,afterPost='',conversation=editorial
const explain=err=>({
 limited:t('Duplicate or too many submissions. Please wait a minute.','内容重复或发送过快，请稍后再试。'),
 invalid:t('Check the text and try again.','请检查标题和正文，不能只填空格。'),
 missing:t('This article or comment is no longer available.','这篇文章或评论已不存在。'),
 forbidden:t('This browser does not hold the author key.','此浏览器没有对应的撤回凭证。'),
 large:t('This text is too long.','内容太长，请缩短后再试。')
}[err.message]||t('Cannot reach the discussion service. Please try again.','暂时无法连接讨论区，请重试。'))
async function api(path,data){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),18000)
 try{
  const resp=await fetch(base+path,{method:data?'POST':'GET',credentials:'omit',cache:'no-store',
    signal:ctrl.signal,...(data?{body:JSON.stringify(data),headers:{'Content-Type':'text/plain;charset=UTF-8'}}:{})})
  const result=await resp.json()
  if(!resp.ok)throw Error(result.error)
  return result
 }finally{clearTimeout(timer)}
}
function notice(msg){
 $('notice').textContent=msg
 $('notice').hidden=!msg
}
function fail(el,err,reload){
 const p=make('div',explain(err)+' ','error')
 const retry=make('button',t('Retry','重试'),'text')
 retry.onclick=reload
 p.append(retry)
 el.append(p)
}
const date=ts=>new Date(ts).toLocaleString(zh?'zh-CN':'en-US',{dateStyle:'medium',timeStyle:'short'})
function credit(row,ownable=true){
 const el=make('div',null,'meta')
 const name=make('bdi',row.name||anon)
 el.append(name,make('span','·'),make('time',date(row.created)))
 const key=session.get(row.id)||storage('owner:'+row.id)
 if(ownable&&key){
  const del=make('button',t('Remove','撤回'),'text')
  del.onclick=async()=>{
   if(!confirm(row.title?t('Remove your article and its comments permanently?','确定撤回文章吗？文章和下方的评论都会删除。'):t('Remove your comment?','确定撤回这条评论吗？')))return
   del.disabled=true
   try{
    await api('remove',{id:row.id,secret:key})
    storage('owner:'+row.id,null)
    session.delete(row.id)
    if(row.title){location.hash='articles'}else route(false)
   }catch(e){del.disabled=false;window.alert(explain(e))}
  }
  el.append(del)
 }
 return el
}
function composeComment(row){
 const card=make('div',null,'reply')
 card.append(credit(row),make('p',row.body,'plain'))
 return card
}
function articleCard(row){
 const a=make('a',null,'item')
 a.href='#post/'+row.id
 const meta=credit(row,false)
 meta.append(make('span','·'),make('span',zh?row.count+' 条评论':row.count+' '+(row.count===1?'comment':'comments')))
 a.append(meta,make('h2',row.title),make('p',row.excerpt,'excerpt'))
 return a
}
async function list(ticket,before=0){
 const el=$('entries'),more=$('more-posts')
 if(!before)el.replaceChildren()
 more.hidden=true
 const loading=make('div',t('Loading…','正在加载……'),'help')
 el.append(loading)
 try{
  const data=await api('articles'+(before?'?before='+before:''))
  if(ticket!==view)return
  el.append(...data.items.map(articleCard))
  more.hidden=!data.more
  more.onclick=()=>list(ticket,data.items.at(-1).seq)
 }catch(e){
  if(ticket===view)fail(el,e,()=>route(false))
 }finally{loading.remove()}
}
async function thread(ticket,id,focus,before=0){
 const el=$('replies'),more=$('more-replies'),story=$('story')
 more.hidden=true
 if(!before){
  $('count').textContent=''
  el.replaceChildren()
  if(id!==editorial)story.replaceChildren(make('div',t('Loading…','正在加载……'),'help'))
 }
 try{
  const data=await api('thread?id='+id+(before?'&before='+before:''))
  if(ticket!==view)return
  if(!before&&data.post){
   const row=data.post
   document.title=row.title+' · Planetary Construction'
   story.replaceChildren(credit(row),make('h1',row.title),make('p',row.body,'plain'))
  }
  $('comments').hidden=false
  $('count').textContent=data.count
  el.append(...data.items.map(composeComment))
  if(!data.count)el.append(make('div',t('No comments yet.','还没有评论。'),'empty'))
  more.hidden=!data.more
  more.onclick=()=>thread(ticket,id,false,data.items.at(-1).seq)
  if(focus)goToComments()
 }catch(e){
  if(ticket!==view)return
  const box=id!==editorial&&!before?story:el
  if(box===story)box.replaceChildren()
  fail(box,e,()=>route(false))
 }
}
function goToComments(){
 $('comments').scrollIntoView({block:'start'})
 $('comment-body').focus({preventScroll:true})
}
function route(scroll=true){
 const ticket=++view,hash=location.hash.slice(1),match=hash.match(idRe)
 current=match?match[1]:editorial
 const archive=hash==='articles',editing=hash==='write',reading=!(archive||editing)
 const anchor=current===editorial?'#comments':'#post/'+current+'/comments'
 const commenting=hash==='comments'||Boolean(match?.[2])
 document.querySelector('.discussion-link').href=anchor
 document.querySelector('.lang').hash=hash
 document.title=archive?t('Articles','全部文章')+' · Planetary Construction':editing?t('Write','写文章')+' · Planetary Construction':openingTitle
 $('archive').hidden=!archive
 $('editor').hidden=!editing
 $('reading').hidden=!reading
 $('opening').hidden=current!==editorial
 $('story').hidden=current===editorial
 $('comments').hidden=current!==editorial
 notice(afterPost)
 afterPost=''
 const question=/^q\d{2}$/.test(hash)&&$(hash)
 if(question)question.scrollIntoView({block:'start'})
 else if(scroll&&!commenting)window.scrollTo(0,0)
 if(archive)return list(ticket)
 if(editing)return
 if(conversation!==current){
  $('comment-form').reset()
  $('comment-form').querySelector('.message').textContent=''
  conversation=current
 }
 if(commenting&&current===editorial)goToComments()
 return thread(ticket,current,commenting&&current!==editorial)
}
function attach(form,article){
 const submit=form.querySelector('button[type=submit]'),status=form.querySelector('.message')
 let pending
 form.onsubmit=async event=>{
  event.preventDefault()
  if(submit.disabled)return
  const data=Object.fromEntries(new FormData(form))
  const ownerId=current
  data.parent=article?'':ownerId
  if(!data.body.trim()||(article&&!data.title.trim())){status.textContent=explain(new Error('invalid'));return}
  const fingerprint=JSON.stringify(data)
  if(pending?.fingerprint!==fingerprint)pending={fingerprint,secret:crypto.randomUUID()}
  data.secret=pending.secret
  submit.disabled=true
  status.textContent=t('Publishing…','正在发布……')
  try{
   const {id}=await api('publish',data)
   storage('owner:'+id,data.secret)
   session.set(id,data.secret)
   pending=null
   form.reset()
   if(article){
    status.textContent=''
    afterPost=t('Article published.','文章已发布。')
    location.hash='post/'+id
   }else if(ownerId===current&&!$('reading').hidden){
    status.textContent=t('Comment posted.','评论已发布。')
    const ticket=++view
    await thread(ticket,current,false)
    $('comments').scrollIntoView({block:'start'})
   }
  }catch(err){status.textContent=explain(err)}
  finally{submit.disabled=false}
 }
 form.addEventListener('input',()=>{if(!submit.disabled)status.textContent=''})
}
attach($('article-form'),true)
attach($('comment-form'),false)
window.addEventListener('hashchange',()=>route())
document.querySelector('.discussion-link').onclick=e=>{
 if(e.currentTarget.hash===location.hash){e.preventDefault();goToComments()}
}
window.addEventListener('pageshow',e=>{if(e.persisted)route(false)})
route()
})()
