(()=>{
 const by=s=>document.querySelector(s)
 const nav=by('#menu'), toggle=by('#menu-toggle'), lang=by('.language')
 const show=open=>{
    nav.classList.toggle('open',open)
    toggle.setAttribute('aria-expanded',String(open))
 }
 toggle.onclick=()=>show(!nav.classList.contains('open'))
 document.addEventListener('click',e=>{if(!toggle.contains(e.target))show(false)})
 document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && nav.classList.contains('open')){show(false);toggle.focus()}
 })
 document.addEventListener('focusin',e=>{if(!nav.contains(e.target)&&!toggle.contains(e.target))show(false)})
 const syncLang=()=>{lang.hash=location.hash}
 syncLang()
 window.addEventListener('hashchange',syncLang)
 let timeout
 document.querySelectorAll('[data-copy]').forEach(btn=>btn.onclick=async()=>{
    const zh=document.documentElement.lang.startsWith('zh')
    const url=location.href
    try {await navigator.clipboard.writeText(url)}
    catch {window.prompt(zh?'复制此链接':'Copy this link',url);return}
    const msg=by('.toast')
    msg.textContent=zh?'链接已复制':'Link copied'
    clearTimeout(timeout)
    timeout=setTimeout(()=>msg.textContent='',2200)
 })
})()
