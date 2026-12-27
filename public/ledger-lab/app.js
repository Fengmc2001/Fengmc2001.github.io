const $=s=>document.querySelector(s)
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const icon=(k,n=18)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icons[k]}</svg>`
const money=n=>((n||0)/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
const amt=n=>`<span class="num">${money(n)}</span>`
const btn=(text,fn,ic='',cl='')=>`<button type="button" class="${cl}" onclick="${fn}">${ic?icon(ic):''}${text}</button>`
const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')||'<tr><td class="empty" colspan="'+heads.length+'">本期暂无记录</td></tr>'}</tbody></table></div>`
const input=(label,field)=>'<label>'+label+field+'</label>'
const options=(xs,val)=>xs.map((x,i)=>`<option value="${i}" ${i===val?'selected':''}>${esc(x)}</option>`).join('')
const modal=$('#modal')
const nav=['财务首页','凭证管理','财务账簿','期末处理','财务报表','固定资产','基础设置']
const glyph=['LayoutDashboard','NotebookPen','BookOpenText','CalendarDays','ChartNoAxesCombined','Boxes','Settings']
let page=0,month=current,tab=0,account='',party='',timer,edit=-1
const key='tabito.simulation.v1'
let saved=sessionStorage.getItem(key)
let state=saved?JSON.parse(saved):{active:0,books:[demo(),empty('空白练习账套')]}
let b=state.books[state.active]
function tip(s){
  const n=modal.open?$('#error'):$('#notice')
  n.textContent=s
  clearTimeout(timer)
  timer=setTimeout(()=>n.textContent='',4000)
}
function save(action,msg='已保存'){
  const old=structuredClone(state)
  try{
    if(sessionStorage.getItem(key)!==saved)throw Error('练习已更新，请刷新页面')
    action()
    const data=JSON.stringify(state)
    sessionStorage.setItem(key,data)
    saved=data
  }catch(e){state=old;b=state.books[state.active];tip(e.message);return}
  modal.close()
  render()
  tip(msg)
}
function popup(title,html,submit,ok='确定'){
  modal.innerHTML=`<form><div class="row"><h2>${title}</h2>${btn('','modal.close()','X','link')}</div>${html}<div id="error"></div>${submit?`<footer>${btn('取消','modal.close()')}<button class="primary">${ok}</button></footer>`:''}</form>`
  $('form').onsubmit=e=>{e.preventDefault();try{submit?.(Object.fromEntries(new FormData(e.target)))}catch(err){tip(err.message)}}
  modal.showModal()
}
function go(p,t=0){page=p;tab=t;party='';account='';render();window.scrollTo(0,0)}
function changeMonth(m){if(/^\d{4}-\d\d$/.test(m)&&+m.slice(0,4)>1000){month=m;render()}}
const locked=()=>b.closed.some(c=>c>=month)
const monthEntries=()=>b.entries.map((v,i)=>({...v,i})).filter(v=>v.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date)||b.no-a.no)
const vno=v=>'记-'+String(v.no).padStart(3,'0')
function practice(){
  popup('练习指南',`<div class="practice"><p>这是公开的单人演示，数据不会同步给其他人。建议先切换到「空白练习账套」。</p>
  <ol><li>在「填制凭证」中录入一笔模拟服务收入。银行存款借方填 100，主营业务收入贷方填 100。</li>
  <li>先保存草稿，确认首页收入没有变化。再从凭证管理的草稿箱继续编辑，保存并记账。</li>
  <li>在「财务账簿」查看发生额，在「财务报表」核对利润表，再到「期末处理」检查结账条件。</li></ol>
  <p>刷新可以继续练习。关闭标签页可能清除本次记录。</p>
  <div class="bar">${btn('导出练习','backup()','Download')}${btn('重置练习','resetPractice()','','link')}</div></div>`)
}
function resetPractice(){
 popup('重置本次练习','<p>将清除当前标签页的全部练习记录，并恢复初始模拟账套。</p>',()=>{
   sessionStorage.removeItem(key)
   location.reload()
 },'确认重置')
}
function render(){
  const actions=[home,vouchers,ledger,closing,reports,assets,settings]
  $('#app').innerHTML=`<aside><button class="brand" aria-label="返回首页" onclick="go(0)"><img src="tabito-logo-brush-kai-20261021.png" alt="中国旅人教育集団株式会社"></button>
  <nav>${nav.map((n,i)=>btn(n,'go('+i+')',glyph[i],i===page?'active':'')).join('')}</nav>
  <div class="user"><b>${icon('UserRound')} 静态演示</b><small>模拟账套 · 当前标签页</small>${btn('导出练习','backup()','Download')}</div></aside>
  <main><div class="siminfo"><span>模拟练习仅保存在当前标签页，请勿录入真实数据。</span><button class="link" onclick="practice()">练习指南</button></div><div class="row top"><div class="bar">${icon('Building2',19)}<select aria-label="切换账套" onchange="switchBook(+this.value)">${options(state.books.map(x=>x.name),state.active)}</select></div>
  <div class="bar"><span class="tag ${locked()?'':'pending'}">${locked()?'已结账':'未结账'}</span><div class="period">${btn('',"changeMonth(shift(month,-1))",'ChevronLeft','link')}<input aria-label="会计期间" type="month" value="${month}" onchange="changeMonth(this.value)">${btn('',"changeMonth(shift(month,1))",'ChevronRight','link')}</div></div></div>
  ${actions[page]()}</main>`
}
function switchBook(i){save(()=>{state.active=i;b=state.books[i];month=current;page=tab=0;account=party=''},'已切换账套')}
const newBtn=()=>locked()?'':btn('填制凭证','voucher()','Plus','primary')
const header=(title,sub='',extra='')=>`<div class="row heading"><div><h1>${title}</h1><small>${sub}</small></div>${extra}</div>`
const tabs=names=>`<div class="tabs">${names.map((x,i)=>btn(x,'go('+page+','+i+')','',i===tab?'selected':'')).join('')}</div>`
function home(){
  const series=Array.from({length:6},(_,i)=>stats(b,shift(month,i-5)))
  const list=monthEntries()
  return `<section class="landing"><div class="intro row"><div><div class="eyebrow">财务管理系统</div><h1>${month.slice(0,4)} 年 ${+month.slice(5)} 月财务概览</h1></div>${newBtn()}</div>
  <div class="actions">${['填制凭证','财务账簿','期末处理'].map((n,i)=>`<button onclick="${i||locked()?'go('+(i+1)+')':'voucher()'}"><span>0${i+1}</span>${icon(glyph[i+1],23)}<strong>${!i&&locked()?'查看凭证':n}</strong><small>${[locked()?'查看本期已记账凭证':'录入会计分录，保存草稿或记账','查询科目余额、总账及明细账','检查账务、结转损益并结账'][i]}</small>${icon('ArrowRight',20)}</button>`).join('')}</div></section>
  <div class="metrics">${['本月收入','本月费用','本月利润','货币资金余额'].map((n,i)=>`<section><small>${n}</small><strong>¥ ${money(series[5][i])}</strong>${spark(series.map(r=>r[i]),i)}</section>`).join('')}</div>
  <section><div class="row"><h2>最近凭证</h2>${btn('查看全部','go(1)','ArrowRight','link more')}</div>${vtable(list.slice(0,5))}</section>`
}
function spark(vals,id){
  const lo=Math.min(...vals),hi=Math.max(...vals)
  const pts=vals.map((v,i)=>[i*48,35-(v-lo)/(hi-lo||1)*30])
  const color=['#4366b2','#ce9036','#328362','#7786ba'][id]
  const path=pts.map(([x,y],i)=>i?'C'+[x-24,pts[i-1][1],x-24,y,x,y]:'M'+[x,y]).join(' ')
  return `<svg viewBox="0 0 240 46" preserveAspectRatio="none"><title>近六个月 · ${vals.map(money).join(' / ')}</title><defs><linearGradient id="g${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".2"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${path}V46H0Z" fill="url(#g${id})"/><path d="${path}" fill="none" stroke="${color}" stroke-width="2.2"/></svg>`
}
function vtable(list){return table(['日期','凭证字号','摘要','凭证金额（元）','状态','操作'],list.map(v=>[v.date,vno(v),esc(v.memo),amt(amount(v)),'<span class="tag">'+(v.reversed?'已冲销':'已记账')+'</span>',btn('查看','view('+v.i+')','','link')]))}
function vouchers(){
  const drafts=b.drafts.map((v,i)=>({...v,i})).filter(v=>v.date.startsWith(month))
  return `<section>${header('凭证管理','按月编号，记账后保留原始凭证',newBtn())}${tabs(['已记账','草稿箱（'+drafts.length+'）'])}${tab?table(['日期','摘要','金额','操作'],drafts.map(v=>[v.date,esc(v.memo),amt(amount(v)),btn('继续编辑','voucher('+v.i+')','','link')])):vtable(monthEntries())}</section>`
}
function view(i){
  const v=b.entries[i]
  popup(vno(v)+'　'+v.date,`<p>${esc(v.memo)}</p>${table(['科目','往来单位','借方','贷方'],v.lines.map(l=>[l.code+' '+esc(b.subjects[l.code][0]),esc(l.contact),l.cents>0?amt(l.cents):'',l.cents<0?amt(-l.cents):'']))}`+(!locked()&&v.kind==='普通'&&!v.reversed?btn('冲销此凭证','reverse('+i+')'):''))
}
function reverse(i){
  const v=b.entries[i]
  popup('确认冲销','<p>将保留原凭证，并在原日期生成一张借贷方向相反的凭证。</p>',()=>save(()=>{
    if(v.reversed)throw Error('已冲销')
    post(b,v.date,'冲销 '+vno(v)+' · '+v.memo,v.lines.map(l=>({...l,cents:-l.cents})),'冲销')
    b.entries.at(-1).flow=v.flow
    v.reversed=true
  },'已生成冲销凭证'),'确认冲销')
}
const dateField=(date=month===current?now:month+'-01')=>input('业务日期',`<input type="date" name="date" required min="${month}-01" max="${lastDay(month)}" value="${date}">`)
const subjectOptions=code=>Object.entries(b.subjects).map(([k,[n]])=>`<option value="${k}" ${k===code?'selected':''}>${k} ${esc(n)}</option>`).join('')
function line(l={}){
  return `<div class="line"><select aria-label="科目">${subjectOptions(l.code)}</select><select aria-label="往来单位">${options(['无往来',...b.contacts],b.contacts.indexOf(l.contact)+1)}</select>${[1,-1].map(d=>`<input type="number" aria-label="${d===1?'借方':'贷方'}" step=".01" min="0" placeholder="${d===1?'借方':'贷方'}" value="${d*l.cents>0?Math.abs(l.cents)/100:''}">`).join('')}${btn('','this.parentNode.remove();balance()','Trash2','link')}</div>`
}
const cents=x=>Math.round(Number(x)*100)
function lines(){
  return [...document.querySelectorAll('.line')].map(r=>{
    const [s,c,d,k]=r.children
    if(+d.value&&+k.value)throw Error('同一行只能填借方或贷方')
    return {code:s.value,contact:b.contacts[c.value-1]||'',cents:cents(d.value)-cents(k.value)}
  })
}
function balance(){
  try{const ls=lines(),diff=total(ls.map(l=>l.cents))
  $('#balance').textContent='借 '+money(amount({lines:ls}))+'　贷 '+money(amount({lines:ls})-diff)+'　'+(diff?'差额 '+money(diff):'借贷平衡')
  }catch(e){$('#balance').textContent=e.message}
}
function voucher(i=-1){
  edit=i
  const v=b.drafts[i]||{lines:[{code:'1002'},{code:'6001'}]}
  popup('填制凭证',`<div class="grid">${dateField(v.date)}${input('摘要',`<input required name="memo" maxlength="100" placeholder="填写业务摘要" value="${esc(v.memo)}">`)}${input('现金流分类（有收付时）','<select name="flow">'+options(flowTypes,v.flow||0)+'</select>')}</div>
  <div class="linehead"><span>会计科目</span><span>往来单位</span><span>借方金额</span><span>贷方金额</span></div>
  <div id="lines" oninput="balance()">${v.lines.map(line).join('')}</div>
  <div class="row">${btn('添加分录',"addLine()",'Plus','link')}<b id="balance"></b></div>
  <div class="bar">${btn('保存草稿','draft()','Files')}${i>=0?btn('删除草稿','removeDraft()','Trash2'):''}</div>`,data=>save(()=>{
    if(lines().some(l=>['1601','1602'].includes(l.code)))throw Error('请从固定资产模块购入或计提，确保卡片与总账同步')
    post(b,data.date,data.memo,lines())
    b.entries.at(-1).flow=+data.flow
    if(edit>=0)b.drafts.splice(edit,1)
    if(page===1)tab=0
  },'已记账'),'保存并记账')
  balance()
}
function addLine(){$('#lines').insertAdjacentHTML('beforeend',line())}
function removeDraft(){popup('删除草稿','<p>删除后无法恢复。</p>',()=>save(()=>b.drafts.splice(edit,1),'已删除'))}
function draft(){
  const f=$('form')
  if(!f.reportValidity())return
  save(()=>{const v={...Object.fromEntries(new FormData(f)),lines:lines()};v.flow=+v.flow;b.drafts[edit<0?b.drafts.length:edit]=v;page=1;tab=1},'草稿已保存')
}
function detail(code){account=code;tab=1;render()}
function ledger(){
  const before=sums(b,shift(month,-1),true,false,party),s=sums(b,month,false,false,party)
  const head=header('财务账簿','金额单位：人民币元 · 借方余额为正，贷方为负',btn('导出表格','csv()','Download'))+tabs(['科目余额表','明细账','科目总账'])
  const filter=`<div class="filters"><select aria-label="往来筛选" onchange="party=b.contacts[this.value-1]||'';render()">${options(['全部往来',...b.contacts],b.contacts.indexOf(party)+1)}</select>${tab!==0?`<select aria-label="科目筛选" onchange="account=this.value;render()">${tab===1?'<option value="">全部科目</option>':''}${subjectOptions(account||(tab===2?'1002':''))}</select>`:''}</div>`
  const ks=Object.keys(s).filter(k=>s[k][0]||s[k][1]||before[k][2])
  const label=k=>btn(k+' '+esc(b.subjects[k][0]),'detail(this.dataset.code)','','link').replace('<button','<button data-code="'+k+'"')
  let body
  if(tab===1){
    const rows=[]
    for(const v of monthEntries().reverse())for(const l of v.lines){
      if((account&&l.code!==account)||(party&&l.contact!==party))continue
      rows.push([v.date,btn(vno(v),'view('+v.i+')','','link'),esc(b.subjects[l.code][0]),esc(v.memo),esc(l.contact),l.cents>0?amt(l.cents):'',l.cents<0?amt(-l.cents):''])
    }
    body=table(['日期','字号','科目','摘要','往来单位','借方','贷方'],rows)
  }else if(tab===2){
    const code=account||'1002',rows=[]
    let opening=sums(b,shift(month,-Number(month.slice(5))),true,false,party)[code][2]
    for(let i=1;i<=Number(month.slice(5));i++){
      const m=month.slice(0,5)+String(i).padStart(2,'0')
      const [d,c,net]=sums(b,m,false,false,party)[code]
      rows.push([btn(m,"changeMonth('"+m+"');detail('"+code+"')",'','link'),...([opening,d,c,opening+net].map(amt))])
      opening+=net
    }
    body=table(['期间','期初余额','借方发生','贷方发生','期末余额'],rows)
  }else{
    const rows=ks.map(k=>[label(k),...[before[k][2],s[k][0],s[k][1],before[k][2]+s[k][2]].map(amt)])
    if(rows.length)rows.push(['合计',...([k=>before[k][2],k=>s[k][0],k=>s[k][1],k=>before[k][2]+s[k][2]]).map(f=>amt(total(ks.map(f))))])
    body=table(['科目','期初余额','借方发生','贷方发生','期末余额'],rows)
  }
  return '<section>'+head+filter+body+'</section>'
}
function reports(){
  const s=sums(b,month,true),t=k=>byType(b,s,k)
  const [income,expense,profit,cash]=stats(b,month)
  const rows=[]
  function group(type,sign){
    for(const k in s)if(b.subjects[k][1]===type&&s[k][2])rows.push([esc(b.subjects[k][0]),amt(s[k][2]*sign)])
    rows.push(['<b>'+type+'合计</b>',amt(t(type)*sign)])
  }
  if(!tab){
    group('资产',1);group('负债',-1)
    rows.push(['权益类科目余额',amt(-t('权益'))],['未结转损益',amt(-t('收入')-t('费用'))],['<b>负债和所有者权益合计</b>',amt(-t('负债')-t('权益')-t('收入')-t('费用'))])
  }else if(tab===1){
    rows.push(['收入合计',amt(income)],['减：成本费用合计',amt(expense)],['<b>本月利润</b>',amt(profit)])
  }else{
    const flow=flows(b,month)
    const initial=stats(b,shift(month,-1))[3]
    rows.push(['期初货币资金',amt(initial)])
    flow.forEach(([d,c],i)=>rows.push([flowTypes[i]+'净额',amt(d-c)]))
    rows.push(['净增加额',amt(cash-initial)],['<b>期末货币资金</b>',amt(cash)])
  }
  return '<section>'+header('财务报表','简表 · 人民币元 · 仅供流程验证',btn('导出表格','csv()','Download'))+tabs(['资产负债表','利润表','现金流量表'])+table(['项目',month+(tab?' 本期金额':' 期末余额')],rows)+'</section>'
}
function assetBalances(){
  const cards=b.assets.filter(a=>a.date.slice(0,7)<=month)
  return [total(cards.map(a=>a.cost)),total(cards.map(usedAtMonth))]
}
function usedAtMonth(a){
  return total(a.periods.filter(m=>m<=month).map(m=>depreciation({...a,periods:[]},m)))
}
function closing(){
  const pending=b.assets.filter(a=>depreciation(a,month)).length
  const drafts=b.drafts.filter(v=>v.date.slice(0,7)<=month).length
  const s=sums(b,month,true),diff=total(Object.values(s).map(a=>a[2]))
  const [cost,used]=assetBalances()
  const reconciled=s[1601][2]===cost&&-s[1602][2]===used
  const next=b.closed.length?shift(b.closed.at(-1),1):b.entries.map(v=>v.date.slice(0,7)).sort()[0]
  const rows=[['会计期间',next===month?'可结账':next?'下一个待结月份为 '+next:'请先填制凭证',next===month],['凭证检查',drafts?drafts+' 张草稿待处理':'无未记账凭证',!drafts],['固定资产折旧',pending?pending+' 张卡片待计提':'无待计提折旧',!pending],['资产与总账核对',reconciled?'原值和累计折旧一致':'请核对资产卡片和总账',reconciled],['试算平衡','借贷差额 '+money(diff),!diff]]
  const ready=rows.every(r=>r[2])
  return '<section>'+header('期末处理','本月利润　¥ '+money(stats(b,month)[2]))+(locked()?'<p>本月已结账，凭证和账表已锁定。</p>'+btn('查看报表','go(4)'):table(['检查项目','结果','状态'],rows.map(([n,r,ok],i)=>[n,r,ok?'<span class="tag">已通过</span>':btn('去处理','go('+[1,1,5,5,2][i]+','+(i===1?1:0)+')','','link')]))+`<footer><button class="primary" onclick="confirmClose()" ${ready?'':'disabled'}>结转损益并结账</button></footer>`)+'</section>'
}
function confirmClose(){
  popup('确认结账','<p>将 '+month+' 的损益转入本年利润，并锁定该月。体验版无法反结账，建议先备份。</p>',()=>save(()=>closeMonth(b,month),'已结账'),'确认锁定')
}
function assets(){
  const due=total(b.assets.map(a=>depreciation(a,month)))
  const rows=b.assets.filter(a=>a.date.slice(0,7)<=month).map(a=>{
    const used=usedAtMonth(a)
    return [esc(a.name),a.date,a.life,amt(a.cost),amt(a.residual),amt(used),amt(a.cost-used),amt(depreciation(a,month))]
  })
  return '<section>'+header('固定资产','银行购入 · 次月开始直线折旧 · 费用归入管理费用',locked()?'':btn('购入资产','buy()','Plus','primary'))+table(['资产卡片','购入日期','月数','原值','残值','累计折旧','净值','本月待提'],rows)+(due&&!locked()?'<footer>'+btn('计提折旧 ¥ '+money(due),'dep()','Calculator','primary')+'</footer>':'')+'</section>'
}
function buy(){
  popup('新增资产卡片','<p>将自动生成借固定资产、贷银行存款的凭证，请勿重复录入。</p><div class="grid">'+input('资产名称','<input name="name" required maxlength="40">')+dateField()+input('原值（元）','<input name="cost" type="number" min=".01" step=".01" required>')+input('预计残值（元）','<input name="residual" type="number" value="0" min="0" step=".01" required>')+input('使用月数','<input name="life" type="number" min="1" max="1200" value="60" required>')+'</div>',d=>save(()=>{
    const cost=cents(d.cost),residual=cents(d.residual)
    if(residual>=cost||!d.name.trim())throw Error('请检查名称及残值，残值须小于原值')
    pair(b,d.date,'购入 · '+d.name,'1601','1002',cost,'购置')
    b.assets.push({...d,cost,residual,life:+d.life,periods:[],used:0})
  },'已建卡并记账'),'建卡并记账')
}
function dep(){popup('确认计提折旧','<p>将按卡片生成 '+month+' 月末折旧凭证。</p>',()=>save(()=>depreciate(b,month),'已计提折旧'),'计提并记账')}
function settings(){
  return '<section>'+header('基础设置',esc(b.name)+' · 本位币 CNY',tab===2?'':btn(tab?'新增往来单位':'新增科目','addItem()','Plus','primary'))+tabs(['会计科目','往来单位','导出练习'])+(tab===2?'<p>导出两个账套的本地 JSON 快照。文件包含全部演示数据，请妥善保管。</p>'+btn('下载备份','backup()','Download'):tab?table(['单位名称'],b.contacts.map(x=>[esc(x)])):table(['科目编码','名称','类别'],Object.entries(b.subjects).map(([k,[n,t]])=>[k,esc(n),t])))+'</section>'
}
function addItem(){
  const types=['资产','负债','权益','收入','费用']
  popup(tab?'新增往来单位':'新增科目',input('名称','<input name="name" maxlength="40" required>')+(tab?'':input('科目编码','<input name="code" pattern="[1-9][0-9]{3,9}" placeholder="4 至 10 位数字" required>')+input('类别','<select name="type">'+options(types,0)+'</select>')),d=>save(()=>{
    const n=d.name.trim()
    if(!n)throw Error('请填写名称')
    if(tab){if(b.contacts.includes(n))throw Error('已存在该单位');b.contacts.push(n)}
    else{if(b.subjects[d.code])throw Error('编码已存在');b.subjects[d.code]=[n,types[d.type]]}
  }))
}
function download(name,data){
  const a=document.createElement('a')
  a.download=name
  a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function backup(){download('旅人财务备份-'+now+'.json',JSON.stringify(state,null,2))}
function csv(){
  const data=[...document.querySelectorAll('tr')].map(r=>[...r.cells].map(c=>{
    let v=c.innerText
    if(c.querySelector('.num'))v=v.replaceAll(',','')
    else if(/^[\s]*[=+@-]/.test(v))v="'"+v
    return '"'+v.replaceAll('"','""')+'"'
  }).join(',')).join('\r\n')
  download(b.name+month+$('.selected').innerText+'.csv','\ufeff'+data)
}
render()
