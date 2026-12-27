(()=>{
const el=id=>document.getElementById(id)
const zh=document.documentElement.lang.startsWith('zh')
const t=(en,cn)=>zh?cn:en
const fmt=(x,k=2)=>x.toLocaleString('en-US',{maximumFractionDigits:k})
const pct=x=>x>0 && x<0.00005?'<0.01%':x<1-1e-12 && x>.99995?'>99.99%':fmt(100*x)+'%'
const mt=t(' Mt',' 百万吨'), ton=t(' t',' 吨'), mn=t('M CNY',' 百万元'),yr=t(' yr',' 年')
const bcn=x=>zh?fmt(x*10)+' 亿元':fmt(x)+'B CNY'
const bar=(name,val,f,hot=false)=>`<div class="bar ${hot?'hot':''}"><div class="btitle"><span>${name}</span><b>${val}</b></div><div class="track"><span style="width:${Math.min(100,Math.max(0,f*100))}%"></span></div></div>`
const top=(name,val)=>`<div class="key-result">${name}<div class="num">${val}</div></div>`
const note=str=>`<p>${str}</p>`
function fleet({repair,n=20,hours=3000,interval=2000,years=1}){
 const s=Math.exp(-hours*years*(1-repair/100)/interval), N=5*n
 const fixed=(s**n+n*(1-s)*s**(n-1))**5
 let shared=0, count=1
 for(let i=0;i<=5;i++){
   shared+=count*(1-s)**i*s**(N-i)
   count*= (N-i)/(i+1)
 }
 return {all:s**N,shared:Math.min(1,shared),fixed,N}
}
const compare=({fixed,shared})=>bar(t('One spare per trade','每个工种一台专用备机'),pct(fixed),fixed)+bar(t('Five shared spares','五台通用备机共享'),pct(shared),shared,true)
if(el('success')){
 const demo=()=>{
   const repair=+el('success').value
   el('rate').textContent=repair+'%'
   el('comparison').innerHTML=compare(fleet({repair}))
   el('fleet-link').hash='fleet?repair='+repair
 }
 el('success').oninput=demo
 demo()
 return
}
const discount=t('Discount rate','折现率')
const models={
 fleet:{
 title:t('Who can cover a breakdown?','一台设备坏了，谁能顶上？'),
 question:t('Each of five trades needs all but one of its machines. Compare the chance that every trade meets its target at the end of the mission.','五个工种各允许少一台机。比较任务结束时，五个工种同时达到最低产能的概率。'),
 fields:[
 ['repair',t('Repair success rate','单次维修成功率'),90,100,.1,99,'%'],
 ['n',t('Machines per trade, including spare','每个工种的设备数，含备机'),2,100,1,20,t('',' 台')],
 ['hours',t('Hours per machine per year','单台年运行时间'),100,8700,100,3000,' h'],
 ['interval',t('Mean time between failures','平均故障间隔'),100,10000,100,2000,' h'],
 ['years',t('Mission length','任务周期'),1,10,1,1,yr]],
 results:v=>{
   const a=fleet(v)
   return top(t('All trades covered with shared spares','共享备机时全场达标概率'),pct(a.shared))+compare(a)+bar(t('No permanent losses','全场无永久损失'),pct(a.all),a.all)+note(t(`${a.N} machines, of which ${a.N-5} are needed. Each trade needs ${v.n-1}.`,`共 ${a.N} 台设备，最低需要 ${a.N-5} 台，每个工种需要 ${v.n-1} 台。`))
 },
 method:t('For any machine, survival s = exp(−hours × years × (1 − repair probability) / mean time between failures). With n machines per trade, dedicated coverage is [sⁿ + n(1 − s)sⁿ⁻¹]⁵. With perfectly interchangeable spares, at most five losses in 5n trials are allowed. Failures are independent Poisson events. All machines see equal use. Successful repairs are immediate. Shared faults, downtime and parts limits are excluded.','单台存活率 s = exp(−年运行小时 × 年数 × (1 − 维修成功率) ÷ 平均故障间隔)。每个工种有 n 台设备，专用备机方案达标概率为 [sⁿ + n(1 − s)sⁿ⁻¹]⁵。若完全通用，则按二项分布计算 5n 台中最多损失五台的概率。各机工时相同，故障服从独立泊松过程，成功修复立刻复工。未计共同失效、维修耗时和零件短缺。'),
 link:['five-spares',t('Who repairs the robots?','机器人坏了，谁来修？')]
 },
 power:{
 title:t('How heavy is a lunar night?','度过一次月夜要带多重的电池？'),
 question:t('Compare continuous work with a schedule that switches to standby for part of the shadow period.','在无光照期间，比较全天作业、间歇作业和全程休眠的电池需求。'),
 fields:[
 ['shadow',t('Time without sunlight','连续无光时间'),1,720,1,354,' h'],
 ['running',t('Working load','作业功耗'),5,100,1,20,' kW'],
 ['sleep',t('Standby load','休眠功耗'),.1,5,.1,.5,' kW'],
 ['share',t('Time spent working','作业时长占比'),0,100,1,20,'%'],
 ['density',t('Usable specific energy','系统可用比能量'),20,400,5,100,' Wh/kg']],
 results:({shadow:h,running:w,sleep:s,share:f,density:d})=>{
   const a=s+(w-s)*f/100
   return top(t('Storage mass for this schedule','当前排班所需储能质量'),fmt(a*h/d,3)+ton)+
   [ [t('Continuous work','全程作业'),w],[t('Your schedule','当前排班'),a],[t('Standby only','全程休眠'),s] ].map(([label,v],i)=>bar(label,fmt(v*h/d,3)+ton,v/w,i===1)).join('')+
   note(t(`${fmt(h*f/100)} working hours require a total of ${fmt(a*h)} kWh including standby.`,`作业 ${fmt(h*f/100)} 小时，计入休眠后共用电 ${fmt(a*h)} kWh。`))
 },
 method:t('Energy in kWh equals the time-weighted mean load times the hours of darkness. Divide by usable Wh/kg to get tonnes. The 354-hour case is illustrative. Actual darkness depends on terrain and location. Assume no generation, no reserve and a system rating that already includes losses. Thermal survival needs separate validation.','电量（kWh）等于两种状态的加权平均功耗乘以无光小时数。除以系统可用比能量（Wh/kg）即得质量（吨）。354 小时是示例，实际阴影长度取决于地点和地形。假设期间没有发电，不留备用量，系统可用比能量已计入损耗。能否维持安全温度还需单独验证。'),
 link:['long-shadow',t('354 hours without sunlight','没有阳光的 354 小时')]
 },
 site:{
 title:t('Can both sides agree on a price?','什么运价下双方能谈成？'),
 question:t('Compare the yearly fee a contractor needs with what a customer saves. Freight is a scenario input, not a quoted rate.','将承包商的最低年收费与客户能省下的钱对照。运费为情景假设，未采用商业报价。'),
 fields:[
 ['freight',t('Freight to the surface','月面交付运价'),.1,50,.1,10,t('M USD/t',' 百万美元/吨')],
 ['saved',t('Freight avoided each year','客户每年少运'),0,50,.5,10,ton],
 ['budget',t('Customer’s yearly budget','客户年预算'),50,3000,10,600,mn],
 ['cargo',t('Initial payload','首次交付质量'),1,50,.5,10,ton],
 ['resupply',t('Yearly resupply','年补给量'),0,5,.1,.5,ton],
 ['life',t('Service life','运营寿命'),1,20,1,5,yr],
 ['rate',discount,0,30,1,10,'%']],
 results:({freight,saved,budget,cargo,resupply,life,rate})=>{
   const p=freight*7,c=800+cargo*p,r=rate/100,pv=r?(1-(1+r)**(-life))/r:life
   const floor=c/pv+100+resupply*p,cap=Math.min(budget,p*saved),m=Math.max(floor,cap),gap=cap-floor
   return top(gap>=0?t('Room to negotiate per year','每年可议价空间'):t('Annual shortfall','每年交易缺口'),fmt(Math.abs(gap))+mn)+
   bar(t('Contractor’s minimum','最低年收费'),fmt(floor)+mn,floor/m,true)+bar(t('Customer’s maximum','客户年支付上限'),fmt(cap)+mn,cap/m)+
   note(t(`At the customer’s ceiling, net present value is ${fmt(gap*pv)}M CNY. Initial cost is ${fmt(c)}M CNY.`,`按客户上限收费，项目净现值为 ${fmt(gap*pv)} 百万元。初始支出 ${fmt(c)} 百万元。`))
 },
 method:t('All cash flows in millions of CNY. Assume 7 CNY per USD. Initial investment is 800 plus freight. Operations cost 100 a year plus resupply freight. Divide initial investment by the present value of a unit annuity and add annual costs. The customer ceiling is the smaller of avoided freight and budget. Annual fees arrive at year end. No residual value or early shutdown is assumed.','金额单位为百万元人民币，假定 1 美元折 7 元。初始支出为 800 加首批运费，每年运营开销为 100 加补给运费。初始支出除以普通年金现值系数，再加运营开销，得到最低年收费。客户上限取预算与节省运费中的较小值。年末收款，不计残值和提前停工。'),
 link:['price-of-a-site',t('What would a lunar contractor charge?','月球施工队该收多少钱？')]
 },
 growth:{
 title:t('How fast must capacity grow?','产能每年要增加多少？'),
 question:t('Set a cumulative earthworks target. Compare it with the accepted tonnes a growing worksite can deliver.','设定累计土方目标，看看逐年扩建的工地能否按期交付。只计算已通过验收的作业量。'),
 fields:[
 ['first',t('First-year output','首年作业量'),10000,1000000,10000,100000,ton],
 ['growth',t('Net annual growth','年净增长率'),0,50,.5,30,'%'],
 ['years',t('Production period','施工周期'),2,30,1,20,yr],
 ['target',t('Cumulative target','累计目标'),1,300,1,100,mt]],
 results:({first,growth,years,target})=>{
   const total=(g,n=years)=>first/1e6*(g?Math.expm1(n*Math.log1p(g))/g:n)
   const v=total(growth/100), max=Math.max(target,v)
   let lo=0,hi=1
   while(total(hi)<target)hi*=2
   for(let i=0;i<70;i++){const mid=(hi+lo)/2;if(total(mid)<target)lo=mid;else hi=mid}
   const rate=total(0)>=target?0:hi
   const path=Array.from({length:years+1},(_,i)=>[8+i*414/years,145-total(growth/100,i)/max*129].join(',')).join(' ')
   const y=145-target/max*129
   return top(t('Cumulative output','累计交付量'),fmt(v,3)+mt)+`<div class="chart"><span>${t('Target','目标')} ${target}${mt}</span><svg aria-hidden="true" viewBox="0 0 430 155"><path d="M8 6V145H422" stroke="#aaa99f" fill="none"/><path d="M8 ${y}H422" stroke="#485f62" stroke-width="2" stroke-dasharray="6 4"/><polyline points="${path}" fill="none" stroke="#bf5028" stroke-linejoin="round" stroke-width="3.2"/></svg><div>0<span>${years}${yr}</span></div></div>`+
    note(t(`${fmt(v/target*100,1)}% of target. Minimum annual growth needed is ${fmt(rate*100)}%.`,`完成目标的 ${fmt(v/target*100,1)}%。达到目标至少需要年净增长 ${fmt(rate*100)}%。`))
 },
 method:t('Sum first-year output × (1 + growth)ⁱ for i from 0 to years − 1. Solve for the smallest nonnegative growth rate that meets the target. Assumes constant net growth after wear, unconstrained by power, supplies or demand. The calculation does not establish that equipment can reproduce itself.','第 i 年作业量等于首年作业量乘以 (1 + 年净增长率) 的 i−1 次方。逐年累加后，以二分法求达标的最低非负增速。假设扣除磨损后增速恒定，供电、补给和需求均无限制。该结果无法证明设备具备自我复制能力。'),
 link:['growing-a-site',t('When can a worksite grow on its own?','工地何时能靠自身扩大产能？')]
 },
 capital:{
 title:t('What would justify a 100 billion yuan investment?','投入一千亿元，年收入要做到多少？'),
 question:t('Work backwards from a five-year investment programme to the annual revenue needed to break even in present value.','假设资金分五年投入，反算项目净现值达到零所需的成熟期年收入。'),
 fields:[
 ['investment',t('Total investment','总投资'),1,300,1,100,bcn],
 ['margin',t('Free cash flow margin','自由现金流率'),5,60,1,20,'%'],
 ['rate',discount,0,30,1,10,'%'],
 ['delay',t('Additional wait after construction','建成后额外等待'),0,10,1,0,yr],
 ['life',t('Operating period','运营周期'),3,30,1,15,yr]],
 results:({investment,margin,rate,delay,life})=>{
    let cost=0,pv=0
    for(let i=1;i<=5;i++)cost+=investment/5/(1+rate/100)**i
    for(let i=1;i<=life;i++)pv+=Math.min(1,(i+1)/4)/(1+rate/100)**(5+i+delay)
    const revenue=cost/pv/(margin/100)
    return top(t('Required annual revenue at maturity','成熟期所需年收入'),bcn(revenue))+[.5,.75,1].map((x,i)=>bar([t('First operating year','运营首年'),t('Second year','运营第二年'),t('Third year onward','第三年起')][i],bcn(revenue*x),x,i===2)).join('')+
    note(t(`Annual free cash flow at maturity must reach ${bcn(cost/pv)}. Sales start in project year ${6+delay}.`,`成熟期每年需产生 ${bcn(cost/pv)} 自由现金流。项目第 ${6+delay} 年开始产生收入。`))
 },
 method:t('Equal investments at the end of years 1–5. After any delay, revenue rises from 50% to 75% and then 100% of the mature level. Multiply annual sales by the cash flow margin, discount to year zero and match the present value of investment. No terminal value, subsidies or interim cash flows. This is a break-even test, not a demand forecast.','前五年每年末等额投资，经过等待期后，前三个运营年的收入分别达到成熟水平的 50%、75%、100%，此后保持不变。年收入乘自由现金流率，再折现至期初，使现金流现值等于投资现值。忽略残值、补贴和等待期现金流。结果仅表示回本门槛，市场需求仍须另行验证。'),
 link:['price-of-a-site',t('What would a lunar contractor charge?','月球施工队该收多少钱？')]
 },
}
function route(){
 const [key,params]=location.hash.slice(1).split('?')
 const name=Object.hasOwn(models,key)?key:'fleet'
 const model=models[name],query=new URLSearchParams(params)
 document.querySelectorAll('[data-lab]').forEach(a=>{
    if(a.dataset.lab===name)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
 })
 el('model-name').textContent=model.title
 el('hypothesis').textContent=model.question
 el('method').textContent=model.method
 el('related').href=model.link[0]+'.html'
 el('related').textContent=t('Read the essay · ','相关阅读 · ')+model.link[1]
 const values={}
 const inputs=el('inputs')
 inputs.replaceChildren()
 const save=()=>{
   const p=new URLSearchParams()
   for(const [id,,,,,base] of model.fields)if(values[id]!==base)p.set(id,values[id])
   const hash='#'+name+(p.toString()?'?'+p.toString():'')
   history.replaceState(null,'',hash)
   document.querySelector('.language').hash=hash
 }
 const refresh=()=>el('outputs').innerHTML=model.results(values)
 for(const [id,label,min,max,step,base,unit] of model.fields){
    const div=document.createElement('div'),l=document.createElement('label'),out=document.createElement('output'),r=document.createElement('input')
    r.type='range'
    r.id=l.htmlFor='v-'+id
    out.htmlFor.add(r.id)
    Object.assign(r,{min,max,step})
    const x=Number.parseFloat(query.get(id))
    r.value=Number.isFinite(x)&&x>=min&&x<=max?x:base
    l.className='m-label'
    l.append(label,out)
    div.append(l,r)
    inputs.append(div)
    const sync=()=>{
      values[id]=+r.value
      out.textContent=typeof unit==='function'?unit(values[id]):fmt(values[id])+unit
      r.setAttribute('aria-valuetext',out.textContent)
    }
    sync()
    r.oninput=()=>{sync();refresh();save()}
 }
 refresh()
 el('reset').onclick=()=>{
    history.replaceState(null,'','#'+name)
    document.querySelector('.language').hash=name
    route()
 }
}
route()
window.addEventListener('hashchange',route)
})()
