const now=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
const current=now.slice(0,7)
function shift(m,n){
  const [y,k]=m.split('-').map(Number)
  return new Date(Date.UTC(y,k-1+n,1)).toISOString().slice(0,7)
}
const lastDay=m=>new Date(Date.parse(shift(m,1)+'-01')-86400000).toISOString().slice(0,10)
const chart={
  1001:['库存现金','资产'],1002:['银行存款','资产'],1122:['应收账款','资产'],1221:['其他应收款','资产'],
  1405:['库存商品','资产'],1601:['固定资产','资产'],1602:['累计折旧','资产'],
  2001:['短期借款','负债'],2202:['应付账款','负债'],2211:['应付职工薪酬','负债'],2221:['应交税费','负债'],
  4001:['实收资本','权益'],4103:['本年利润','权益'],4104:['利润分配','权益'],
  6001:['主营业务收入','收入'],6051:['其他业务收入','收入'],6301:['营业外收入','收入'],
  6401:['主营业务成本','费用'],6601:['销售费用','费用'],6602:['管理费用','费用'],6603:['财务费用','费用'],6711:['营业外支出','费用'],6801:['所得税费用','费用']
}
const empty=name=>({name,subjects:structuredClone(chart),drafts:[],entries:[],assets:[],closed:[],contacts:[]})
const total=a=>a.reduce((x,y)=>x+y,0)
const amount=v=>total(v.lines.map(l=>Math.max(0,l.cents)))
function post(b,date,memo,lines,kind='普通'){
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!memo.trim())throw Error('请填写日期和摘要')
  if(b.closed.some(m=>m>=date.slice(0,7)))throw Error('该期间已结账')
  if(lines.length<2||lines.some(l=>!b.subjects[l.code]||!Number.isSafeInteger(l.cents)||!l.cents||Math.abs(l.cents)>1e13))throw Error('请检查科目和借贷金额')
  if(total(lines.map(l=>l.cents)))throw Error('借贷金额必须相等')
  const month=date.slice(0,7)
  const no=b.entries.filter(v=>v.date.startsWith(month)).length+1
  b.entries.push({date,memo,lines,kind,no})
}
function pair(b,d,text,dr,cr,cents,kind,contact=''){
  post(b,d,text,[{code:dr,cents,contact},{code:cr,cents:-cents,contact}],kind)
}
function sums(b,m,cumulative=false,skipClose=false,contact=''){
  const a=Object.fromEntries(Object.keys(b.subjects).map(k=>[k,[0,0]]))
  for(const v of b.entries){
    if((cumulative?v.date.slice(0,7)>m:!v.date.startsWith(m))||(skipClose&&v.kind==='结转'))continue
    for(const l of v.lines)if(!contact||l.contact===contact)a[l.code][l.cents>0?0:1]+=Math.abs(l.cents)
  }
  return Object.fromEntries(Object.entries(a).map(([k,[d,c]])=>[k,[d,c,d-c]]))
}
const byType=(b,s,t)=>total(Object.keys(s).filter(k=>b.subjects[k][1]===t).map(k=>s[k][2]))
function stats(b,m){
  const s=sums(b,m,false,true),all=sums(b,m,true)
  const revenue=-byType(b,s,'收入')||0,expense=byType(b,s,'费用')
  return [revenue,expense,revenue-expense,all[1001][2]+all[1002][2]]
}
function depreciation(a,m){
  const [y,k]=m.split('-'),[y0,k0]=a.date.split('-')
  const n=(y-y0)*12+(k-k0)
  if(n<1||n>a.life||a.periods.includes(m))return 0
  const base=a.cost-a.residual
  return Math.round(base*(n/a.life))-Math.round(base*((n-1)/a.life))
}
function depreciate(b,m){
  for(const a of b.assets){
    const value=depreciation(a,m)
    if(!value)continue
    pair(b,lastDay(m),'计提折旧 · '+a.name,'6602','1602',value,'折旧')
    a.periods.push(m)
    a.used+=value
  }
}
function closeMonth(b,m){
  const first=b.entries.map(v=>v.date.slice(0,7)).sort()[0]
  const next=b.closed.length?shift(b.closed.at(-1),1):first
  if(!next||next!==m)throw Error(next?'请从 '+next+' 按月结账':'请先录入凭证')
  if(b.assets.some(a=>depreciation(a,m)))throw Error('请先完成本月折旧')
  const s=sums(b,m)
  const lines=Object.keys(s).filter(k=>['收入','费用'].includes(b.subjects[k][1])&&s[k][2]).map(code=>({code,cents:-s[code][2]}))
  const result=-total(lines.map(l=>l.cents))
  if(result)lines.push({code:'4103',cents:result})
  if(lines.length)post(b,lastDay(m),'结转期间损益',lines,'结转')
  b.closed.push(m)
}
function demo(){
  const b=empty('旅人教育 · 演示账套')
  b.contacts=['星河设计有限公司','远山科技有限公司','青禾商贸有限公司']
  const income=[62000,80500,66300,91000,84600,102000,85600,126000,102400,152000,136800,168500]
  const expense=[35200,48500,42200,56200,44600,62200,37600,68000,51300,86700,75600,82400]
  pair(b,shift(current,-11)+'-01','收到股东投资款','1002','4001',10000000)
  income.forEach((v,i)=>{
    const m=shift(current,i-11)
    const day=n=>m+'-'+String(i===11?Math.min(n,Number(now.slice(8))):n).padStart(2,'0')
    pair(b,day(2),'支付办公室租金','6602','1002',1250000)
    pair(b,day(6),'收到技术服务款','1002','6001',(v-42500)*100,'普通',b.contacts[0])
    pair(b,day(10),'支付项目外包费用','6401','1002',(expense[i]-18100)*100,'普通',b.contacts[1])
    pair(b,day(13),'确认软件销售收入','1122','6001',4250000,'普通',b.contacts[2])
    pair(b,day(16),'采购办公用品','6602','1002',80000)
    pair(b,day(18),'支付市场推广费','6601','1002',480000)
    pair(b,day(20),'收到客户回款','1002','1122',3200000,'普通',b.contacts[2])
    if(i<11)closeMonth(b,m)
  })
  return b
}
const cashCodes=['1001','1002']
const flowTypes=['经营活动','投资活动','筹资活动']
function flows(b,m){
  const rows=flowTypes.map(()=>[0,0])
  for(const v of b.entries.filter(v=>v.date.startsWith(m))){
    const net=total(v.lines.filter(l=>cashCodes.includes(l.code)).map(l=>l.cents))
    const group=v.flow??(v.kind==='购置'?1:v.lines.some(l=>l.code==='4001')?2:0)
    rows[group][net<0?1:0]+=Math.abs(net)
  }
  return rows
}
