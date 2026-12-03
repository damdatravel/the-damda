'use client'
import ContractDraftEditor from './ContractDraftEditor'
import {useState,useEffect} from 'react'
import {useRouter} from 'next/navigation'
import {Quotation,quoteStatuses,quoteTotals,quoteLineAmount,quotePaidMonths,validateQuotation,quotationChannels,channelAllowed,quoteServicesConsistent,quoteServiceName} from '../../../../lib/quotation'
type WorkProposal={key:string;sourceId:number;taskId:string;service:'ai'|'naver';name:string;channel:string;quantity:number;unit:string;reason:string;deliverable:string;completion:string}
const optionalWorks=[
 {name:'블로그 원고 제작·게시',kind:'monthly',detail:'월 제작 건수와 게시 채널, 원고 길이, 사진 제공 여부, 수정 횟수, 게시 담당을 작성하세요.'},
 {name:'사례·FAQ·제품 콘텐츠 제작',kind:'extra',detail:'제작할 콘텐츠, 건수, 활용 채널, 고객 사실 확인과 수정 횟수를 작성하세요.'},
 {name:'매체 광고 운영비',kind:'monthly',detail:'운영 매체, 캠페인 수, 소재 제작 포함 여부, 보고 주기를 작성하세요. 실제 매체 집행비는 별도 항목입니다.'},
 {name:'매체 광고 집행비',kind:'monthly',detail:'매체명과 월 집행 예산을 작성하세요. 광고 운영비와 구분하며, 본 견적 합계에 포함된 예산입니다. 결제 주체·미집행 잔액 정산·부가세 처리는 결제 조건에 명시하세요.'},
 {name:'홈페이지 신규 제작',kind:'initial',detail:'제작 플랫폼, 페이지 수, 업종별 기능, 모바일 대응, 검색·AI 정보 구성, 제작 일정과 검수 기준을 작성하세요. 도메인·호스팅·유지보수·사진·영상·결제 연동의 포함 여부를 명시하세요.'},
 {name:'채용 공고·간편 지원 기능',kind:'initial',detail:'공고 분류(일반·시니어·외국인 지원 가능), 근무조건, 관리자 기능, 지원 항목·접수 알림·담당자, 지원 정보 보관·삭제 기준과 검수 기준을 작성하세요. 다국어·지원자 전화 응대·외부 채용사이트 게재의 포함 여부를 명시하세요.'},
 {name:'홈페이지 월 유지관리',kind:'monthly',detail:'월 점검 횟수, 공고 등록·수정 건수, 문구·이미지 변경 횟수, 보고 주기, 초과 작업 단가를 작성하세요. 호스팅·문자·번역·지원자 응대 포함 여부를 명시하세요.'},
 {name:'AI 검색 관리비',kind:'monthly',detail:'AI 질문·채널·측정 및 보고 범위를 작성하세요.'},
 {name:'네이버 검색 관리비',kind:'monthly',detail:'검색어·검색 영역·측정 및 보고 범위를 작성하세요.'},
 {name:'다국어 페이지·채용 안내',kind:'extra',detail:'언어, 대상 페이지·공고 수, 번역 제공자·검수 담당, 언어별 갱신 범위를 작성하세요.'},
 {name:'사진 촬영·영상 제작',kind:'extra',detail:'고객 제공 자료와 신규 촬영을 구분하고, 촬영 대상·시간·사진 수·영상 길이·편집·사용권 범위를 작성하세요.'}
] as const
const serviceWorks={websiteBuild:'홈페이지 신규 제작',recruitment:'채용 공고·간편 지원 기능',maintenance:'홈페이지 월 유지관리',ai:'AI 검색 관리비',naver:'네이버 검색 관리비'} as const
type ServiceKey=keyof typeof serviceWorks
const channels=quotationChannels
const money=(n:number)=>new Intl.NumberFormat('ko-KR').format(n)+'원'
const field='mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900'
export default function QuotationEditor({id,initial,storageReady,initiallyOpen=false}:{id:number;initial:Quotation;storageReady:boolean;initiallyOpen?:boolean}){
 const router=useRouter()
 const [q,setQ]=useState(initial),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[dirty,setDirty]=useState(false),[open,setOpen]=useState(initiallyOpen)
 const [removed,setRemoved]=useState<Record<string,Quotation['lines'][number]>>({})
 const [proposals,setProposals]=useState<WorkProposal[]>([]),[prices,setPrices]=useState<Record<string,string>>({}),[proposalError,setProposalError]=useState('')
 useEffect(()=>{if(open)fetch(`/api/discovery/inquiries/${id}/work-proposals`,{cache:'no-store'}).then(async r=>{const j=await r.json();if(!r.ok)throw Error(j.error);setProposals(j.proposals||[])}).catch(e=>setProposalError(e.message))},[open,id])
 function addWork(p:WorkProposal){const price=Number(prices[p.key]);if(!Number.isSafeInteger(price)||price<=0||price>100000000){setProposalError('추가 작업 단가를 1원 이상 정수로 입력해 주세요.');return}if(q.lines.length>=30){setProposalError('비용 항목은 최대 30개입니다.');return}const tag=`[작업 제안 ${p.key}]`;if(q.notes.includes(tag)){setProposalError('이미 이 견적에 추가한 작업입니다.');return}setQ(old=>({...old,lines:[...old.lines,{name:p.name.slice(0,200),kind:'extra',quantity:p.quantity,price}],scope:(old.scope+'\n\n'+p.name+' · '+p.channel+' · '+p.quantity+p.unit+'\n작업물: '+p.deliverable+'\n완료 기준: '+p.completion).slice(0,10000),notes:(old.notes+'\n'+tag+' 분석 #'+p.sourceId+' · 선택 이유: '+p.reason+' · 기존 계약 포함 여부 확인 및 고객 승인 후 실행').slice(0,10000)}));setDirty(true);setProposalError('');setMessage('견적 초안에 추가했습니다. 기존 계약 포함 여부와 비용·범위를 검토하고 저장하세요.')}
 function addOptional(work:typeof optionalWorks[number]){
  const existing=q.lines.find(l=>l.name===work.name)
  const key=(Object.keys(serviceWorks) as ServiceKey[]).find(k=>serviceWorks[k]===work.name)
  const checked=!existing
  if(!checked&&q.lines.length===1){setMessage('최소 한 개의 비용 항목을 유지해야 합니다.');return}
  if(checked&&q.lines.length>=30){setMessage('비용 항목은 최대 30개입니다.');return}
  if(key&&(key==='ai'||key==='naver')&&q.lines.some(l=>l.name==='월 검색 관리비')){setMessage('기존 통합 월 검색 관리비가 있습니다. 중복 청구 방지를 위해 해당 항목을 먼저 정리해 주세요.');return}
  if(existing)setRemoved(old=>({...old,[work.name]:existing}))
  const next={...q,lines:checked?[...q.lines,removed[work.name]??{name:work.name,kind:work.kind,quantity:1,price:0}]:q.lines.filter(l=>l.name!==work.name),...(key?{[key]:checked}:{})}
  const detail=work.name+'\n'+work.detail
  next.scope=checked?(next.scope.includes(detail)?next.scope:(next.scope+'\n\n'+detail).slice(0,10000)):next.scope.replace(detail,'').trim()
  next.channels=next.channels.filter(c=>channelAllowed(c,next))
  setQ(next);setDirty(true);setMessage(checked?'항목을 선택했습니다.':'항목을 해제했습니다. 직접 작성한 업무 범위도 확인해 주세요.')
 }
 function removeLine(i:number){
  const line=q.lines[i],work=optionalWorks.find(w=>w.name===line.name)
  if(work){addOptional(work);return}
  update('lines',q.lines.filter((_,j)=>j!==i))
 }
 const totals=quoteTotals(q),service=quoteServiceName(q),search=q.ai||q.naver
 function update<K extends keyof Quotation>(key:K,value:Quotation[K]){setQ(old=>({...old,[key]:value}));setDirty(true);setMessage('')}
 const text=(key:keyof Quotation,label:string,multiline=false,type='text')=><label className="block text-sm font-semibold text-gray-600">{label}{multiline?<textarea rows={3} className={field} value={String(q[key])} onChange={e=>update(key,e.target.value as never)}/>:<input type={type} className={field} value={String(q[key])} onChange={e=>update(key,e.target.value as never)}/>}</label>
 const num=(key:'websites'|'queries'|'months',label:string)=><label className="block text-sm font-semibold text-gray-600">{label}<input type="number" min="1" max="1000" className={field} value={q[key]} onChange={e=>update(key,Number(e.target.value))}/></label>
 function serviceToggle(key:ServiceKey,checked:boolean){
  const work=optionalWorks.find(w=>w.name===serviceWorks[key])!
  const exists=q.lines.some(l=>l.name===work.name)
  if((key==='ai'||key==='naver')&&q.lines.some(l=>l.name==='월 검색 관리비')){
   const next={...q,[key]:checked};setQ({...next,channels:next.channels.filter(c=>channelAllowed(c,next))});setDirty(true);setMessage('기존 통합 검색 관리비는 유지됩니다. 비용 범위를 확인하세요.');return
  }
  if(exists!==checked){addOptional(work);return}
  const next={...q,[key]:checked};setQ({...next,channels:next.channels.filter(c=>channelAllowed(c,next))});setDirty(true)
 }
 function websiteDraft(){
  if(!window.confirm('홈페이지 제작용 초안으로 전환합니다. 서비스 선택·목적·제공 범위·결제 안내를 바꾸고 검색 채널을 비웁니다. 기존 입력 금액은 유지하니 비용 항목도 확인하세요.'))return
  const lines=q.lines.filter(l=>!(l.price===0&&['초기 진단·설정비','월 검색 관리비'].includes(l.name)))
  if(!lines.some(l=>l.name==='홈페이지 신규 제작')&&lines.length<30)lines.push({name:'홈페이지 신규 제작',kind:'initial',quantity:1,price:0})
  setQ({...q,websiteBuild:true,ai:false,naver:false,channels:[],lines,purpose:'회사와 주요 서비스를 소개하고 제휴·고객 문의를 접수할 수 있는 기업 홈페이지 제작',scope:'페이지 구성·수량:\n주요 기능 및 모바일 대응:\n자료·사진·영상 제공 담당:\n제작 일정·수정 횟수·검수 기준:\n도메인·호스팅·운영 계정 및 자료 인계:\n채용 기능·다국어·월 유지관리 포함 여부 및 별도 비용:',payment:'착수금·중도금·잔금의 금액과 납부 시점, 월 유지관리 시작 시점·결제일을 합의해 입력하세요.'})
  setDirty(true);setMessage('제작용 초안입니다. 협의한 제작비·범위·일정·조건을 입력하고, 기존 검색 관리 문구와 비용이 남아 있는지 검토하세요.')
 }
 async function save(){
  if(!validateQuotation(q)||!quoteServicesConsistent(q)){setMessage('고객명·견적번호·서비스와 수량을 확인해 주세요. 금액은 0원 이상 정수로 입력하세요.');return}
  setBusy(true);setMessage('')
  try{const r=await fetch(`/api/discovery/inquiries/${id}/quote`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(q)});const data=await r.json();if(!r.ok)throw new Error(data.error||'저장 실패');setDirty(false);setMessage('견적서를 저장했습니다.');router.refresh()}catch(e){setMessage(e instanceof Error?e.message:'저장에 실패했습니다.')}finally{setBusy(false)}
 }
 const billing=q.billing??{depositPercent:50,middlePercent:0,freeMonths:0,buildDays:30}
 const setBilling=(key:keyof typeof billing,value:number)=>update('billing',{...billing,[key]:value})
 const block=(title:string,content:string)=><div className="mt-5"><h4 className="font-bold">{title}</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">{content||'협의 후 작성'}</p></div>
 return <section id="quotation" className="my-6 rounded-2xl border border-gray-200 bg-white p-5 md:p-7">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold tracking-widest text-emerald-700">QUOTATION</p><h2 className="mt-1 text-xl font-extrabold">견적서 작성</h2><p className="mt-2 text-sm text-gray-500">상담 자료를 바탕으로 제공 범위와 비용을 정리하세요.</p></div><button onClick={()=>setOpen(!open)} className="rounded-xl bg-[#0A0F1E] px-5 py-3 text-sm font-bold text-white">{open?'작성 화면 접기':'견적서 작성·미리보기 →'}</button></div>
  {open&&<>
  {!storageReady&&<p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">견적 저장 테이블이 아직 준비되지 않았습니다. 작성과 미리보기는 가능하며, 저장하려면 Supabase에 discovery_quotations.sql을 실행해야 합니다.</p>}
  {!quoteServicesConsistent(q)&&<p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">이전 견적에 선택 서비스와 맞지 않는 채널이 있습니다. <button onClick={()=>{update('channels',q.channels.filter(c=>channelAllowed(c,q)))}} className="font-bold underline">채널 정리</button> 후 저장해 주세요.</p>}
  <div className="mt-6 grid items-start gap-7 xl:grid-cols-2">
   <div className="space-y-6">
    <fieldset disabled={busy} className="space-y-6 disabled:opacity-60">
    <div><h3 className="mb-3 font-bold">1. 고객 및 견적 정보</h3><div className="grid gap-3 sm:grid-cols-2">{text('number','견적번호')}<label className="text-sm font-semibold text-gray-600">견적 상태<select className={field} value={q.status} onChange={e=>update('status',e.target.value as Quotation['status'])}>{Object.entries(quoteStatuses).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>{text('date','작성일',false,'date')}{text('validUntil','유효기간',false,'date')}{text('customer','고객 업체명')}{text('contact','담당자')}{text('phone','연락처')}{text('email','이메일')}{text('website','홈페이지')}</div></div>
    <div><h3 className="mb-3 font-bold">2. 견적 서비스와 요청 내용</h3><button type="button" onClick={websiteDraft} className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">홈페이지 제작용 초안으로 전환</button><p className="mb-3 text-xs leading-5 text-gray-500">제작·채용·유지관리와 검색 관리를 필요한 만큼 선택하세요. 가격은 자동 결정하지 않습니다. 채용·다국어 기능은 아래 선택 작업에서 비용 항목을 추가하고 실제 제공 범위를 작성하세요.</p><div className="mb-4 flex flex-wrap gap-5">{([['websiteBuild','홈페이지 제작'],['recruitment','채용 기능'],['maintenance','홈페이지 유지관리'],['naver','네이버 검색 관리'],['ai','AI 검색 관리']] as const).map(([key,label])=><label key={key} className="text-sm"><input type="checkbox" checked={!!q[key]} onChange={e=>serviceToggle(key,e.target.checked)}/> {label}</label>)}</div><div className="space-y-3">{text('situation','현재 상황',true)}{text('priorities',search?'우선 개선 사항':'제작 요구사항·우선 작업',true)}{text('purpose','제작·관리 목적',true)}</div></div>
    <div><h3 className="mb-3 font-bold">3. 관리 범위와 일정</h3><div className="grid gap-3 sm:grid-cols-2">{num('websites','홈페이지 수')}{search&&<>{num('queries','관리 검색어·질문 수')}{text('frequency','측정 주기')}</>}{text('reportFrequency','보고 주기')}{text('consultation','상담 횟수·방법')}{text('startDate','제작·관리 시작일',false,'date')}{num('months','정기 관리 기간 (개월)')}</div>{search&&<><p className="mt-4 text-sm font-semibold text-gray-600">측정 채널·검색 영역</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{channels.filter(c=>channelAllowed(c,q)).map(c=><label key={c} className="text-xs text-gray-600"><input type="checkbox" checked={q.channels.includes(c)} onChange={e=>update('channels',e.target.checked?[...q.channels,c]:q.channels.filter(x=>x!==c))}/> {c}</label>)}</div></>}<div className="mt-4">{text('scope','제공 업무·실행 작업 포함 범위',true)}</div></div>
    <div><h3 className="mb-3 font-bold">4. 비용</h3><div className="mb-4 rounded-xl border border-gray-200 p-4"><h4 className="text-sm font-bold">선택 작업 추가</h4><p className="mt-2 text-xs leading-5 text-gray-500">항목을 눌러 선택하거나 해제하세요. 선택된 항목은 녹색으로 표시되며, 같은 화면에서 재선택하면 기존 금액을 복원합니다. 신규 항목은 0원으로 추가되며 수량·단가·제공 범위를 입력해야 합니다. 월 항목은 매월 반복 계산됩니다. 일회성 광고 예산은 ‘추가 작업’으로 변경하세요.</p><div className="mt-3 grid gap-2 sm:grid-cols-2">{optionalWorks.map(work=><button key={work.name} type="button" aria-pressed={q.lines.some(line=>line.name===work.name)} disabled={q.lines.length>=30&&!q.lines.some(line=>line.name===work.name)} onClick={()=>addOptional(work)} className={'rounded-lg border px-3 py-2 text-left text-xs font-bold disabled:opacity-40 '+(q.lines.some(line=>line.name===work.name)?'border-emerald-500 bg-emerald-50 text-emerald-800':'bg-gray-50')}>{q.lines.some(line=>line.name===work.name)?'✓ 선택됨 · ':'+ '}{work.name}</button>)}</div><p className="mt-3 text-xs leading-5 text-gray-500">광고 집행비를 추가하면 합계에 포함됩니다. 고객이 매체에 직접 결제한다면 비용 항목에 중복 합산하지 않고 제공 범위·결제 조건에 별도 예산으로 기재하세요.</p></div>{search&&<div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4"><h4 className="font-bold text-sm">진단에서 연결된 추가 작업 후보</h4><p className="mt-2 text-xs leading-5">자동 검토에서 작업 제안이 가능하고 내부 승인된 과제만 표시합니다. 관리비 포함 여부를 확인한 뒤 별도 비용을 제안하세요. 추가해도 고객에게 자동 전달되거나 실행되지 않습니다.</p>{proposalError&&<p role="alert" className="mt-2 text-sm text-red-700">{proposalError}</p>}{proposals.filter(p=>p.service==='naver'?q.naver:q.ai).map(p=><div key={p.key} className="mt-3 rounded-lg bg-white p-3 text-sm"><b>{p.name} · {p.quantity}{p.unit}</b><p className="mt-2 text-xs leading-5">근거: {p.reason}</p><p className="mt-1 text-xs leading-5">작업물: {p.deliverable}<br/>완료 기준: {p.completion}</p><label className="mt-2 block text-xs">{p.unit}당 단가 (원)<input type="number" min="1" max="100000000" value={prices[p.key]||''} onChange={e=>setPrices(old=>({...old,[p.key]:e.target.value}))} className={field}/></label><button disabled={busy||q.notes.includes('[작업 제안 '+p.key+']')} onClick={()=>addWork(p)} className="mt-2 rounded border px-3 py-2 text-xs disabled:opacity-40">견적 초안에 추가</button></div>)}{!proposals.some(p=>p.service==='naver'?q.naver:q.ai)&&<p className="mt-2 text-xs text-gray-500">선택한 서비스의 추가 작업 후보가 없습니다. 개선 과제에서 근거·수정안을 준비하면 연결됩니다.</p>}</div>}<p className="mb-3 text-xs text-gray-500">월 관리비는 수량 × 단가 × 견적 기간으로 계산됩니다. 초기·추가 작업비는 1회 비용입니다.</p><div className="space-y-3">{q.lines.map((line,i)=><div key={i} className="rounded-xl bg-gray-50 p-3"><div className="flex gap-2"><input aria-label="비용 항목명" className={field} value={line.name} onChange={e=>update('lines',q.lines.map((x,j)=>j===i?{...x,name:e.target.value}:x))}/><button aria-label="비용 항목 삭제" disabled={q.lines.length===1} onClick={()=>removeLine(i)} className="px-2 text-xs text-red-600 disabled:opacity-30">삭제</button></div><div className="mt-2 grid grid-cols-3 gap-2"><label className="text-xs">구분<select className={field} value={line.kind} onChange={e=>update('lines',q.lines.map((x,j)=>j===i?{...x,kind:e.target.value as typeof x.kind}:x))}><option value="initial">제작·초기 비용</option><option value="monthly">월 관리</option><option value="extra">추가 작업</option></select></label><label className="text-xs">수량<input type="number" min="1" max="1000" className={field} value={line.quantity} onChange={e=>update('lines',q.lines.map((x,j)=>j===i?{...x,quantity:Number(e.target.value)}:x))}/></label><label className="text-xs">단가 (원)<input type="number" min="0" step="1000" className={field} value={line.price} onChange={e=>update('lines',q.lines.map((x,j)=>j===i?{...x,price:Number(e.target.value)}:x))}/></label></div><label className="mt-2 block text-xs">할인율 (%)<input type="number" min="0" max="100" className={field} value={line.discountPercent??0} onChange={e=>update('lines',q.lines.map((x,j)=>j===i?{...x,discountPercent:Number(e.target.value)}:x))}/></label><p className="mt-1 text-xs">할인 적용 금액: {money(quoteLineAmount(line))}</p></div>)}</div><button disabled={q.lines.length>=30} onClick={()=>update('lines',[...q.lines,{name:'추가 작업',kind:'extra',quantity:1,price:0}])} className="mt-3 text-sm font-bold text-emerald-700">+ 비용 항목 추가</button><label className="mt-4 block text-sm"><input type="checkbox" checked={q.vat} onChange={e=>update('vat',e.target.checked)}/> 부가세 10% 별도 계산</label><p className="mt-2 text-xs text-gray-500">가격은 협의 전이므로 0원으로 시작합니다. 실제 제안 금액을 입력하세요.</p></div>
    <div><h3 className="mb-3 font-bold">분할 결제 및 제작 일정</h3><label className="text-sm"><input type="checkbox" checked={!!q.billing} onChange={e=>update('billing',e.target.checked?billing:undefined)}/> 분할 결제 적용</label>{q.billing&&<div className="mt-3 grid grid-cols-2 gap-3">{([['depositPercent','계약금 (%)'],['middlePercent','중도금 (%)'],['buildDays','제작기간 (일)'],['freeMonths','최초 무상 관리 (개월)']] as const).map(([key,label])=><label key={key} className="text-xs">{label}<input type="number" min={key==='buildDays'?1:0} className={field} value={billing[key]} onChange={e=>setBilling(key,Number(e.target.value))}/></label>)}<p className="text-sm">잔금 {100-billing.depositPercent-billing.middlePercent}%</p></div>}</div>
    <ContractDraftEditor inquiryId={id} dirty={dirty} quote={q} onChange={draft=>update('contractDraft',draft)}/>
    <div><h3 className="mb-3 font-bold">5. 조건과 안내</h3><div className="space-y-3">{text('cooperation','고객 협조 사항',true)}{text('payment','결제 조건',true)}{text('notes','추가 안내',true)}</div></div>
    </fieldset>
    <div className="flex flex-wrap items-center gap-3"><button disabled={busy} onClick={save} className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy?'저장 중…':'견적서 저장'}</button><span className="text-xs text-gray-500">{dirty?'저장하지 않은 변경 사항이 있습니다.':'현재 견적을 확인하고 저장하세요.'}</span></div>{message&&<p role="status" className="rounded-lg bg-gray-50 p-3 text-sm">{message}</p>}
   </div>
   <div className="xl:sticky xl:top-24"><div className="mb-3 flex items-center justify-between"><h3 className="font-bold">고객용 미리보기</h3><button onClick={()=>window.print()} className="rounded-lg border px-4 py-2 text-sm font-bold">인쇄 / PDF 저장</button></div><p className="mb-3 text-xs text-gray-500">미리보기에는 현재 입력값이 반영됩니다. 전달·수락 상태는 직접 기록하며 계약 전환은 별도로 진행합니다.</p>
   <article id="quotation-print" className="rounded-xl border border-gray-200 bg-white p-6 text-gray-900 md:p-8">
    <header className="border-b-2 border-gray-900 pb-5"><p className="text-xs font-bold tracking-widest text-emerald-700">담다 디스커버리</p><h3 className="mt-2 text-3xl font-extrabold">견적서</h3><p className="mt-2 text-sm">{service}</p><div className="mt-4 grid grid-cols-2 gap-2 text-xs text-gray-500"><span>견적번호 {q.number}</span><span>작성일 {q.date}</span><span>유효기간 {q.validUntil||'협의'}</span><span>공급자 주식회사 더담다</span></div></header>
    <div className="mt-5 rounded-lg bg-gray-50 p-4"><p className="text-lg font-bold">{q.customer||'고객 업체명'} 귀중</p><p className="mt-1 text-sm">{[q.contact,q.phone,q.email].filter(Boolean).join(' · ')}</p><p className="mt-1 break-all text-xs text-gray-500">{q.website}</p></div>
    {block('현재 상황',q.situation)}{block('우선 개선 사항',q.priorities)}{block('관리 목적',q.purpose)}
    <div className="mt-5"><h4 className="font-bold">제공 범위 및 일정</h4><dl className="mt-2 grid grid-cols-2 gap-2 text-sm"><dt className="text-gray-500">관리 대상</dt><dd>홈페이지 {q.websites}개{search&&` · 검색어·질문 ${q.queries}개`}</dd><dt className="text-gray-500">{search?'측정 / 보고':'진행 보고'}</dt><dd>{search&&`${q.frequency||'협의'} / `}{q.reportFrequency||'협의'}</dd><dt className="text-gray-500">상담</dt><dd>{q.consultation||'협의'}</dd><dt className="text-gray-500">제작·관리 기간</dt><dd>{q.startDate||'시작일 협의'} · {q.months}개월</dd>{search&&<><dt className="text-gray-500">채널·검색 영역</dt><dd>{q.channels.join(', ')||'협의 후 선정'}</dd></>}</dl><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-600">{q.scope}</p></div>
    <div className="mt-6 overflow-x-auto"><table className="w-full text-left text-xs"><thead className="border-y bg-gray-50"><tr><th className="py-3">비용 항목</th><th>수량</th><th className="text-right">단가</th><th className="text-right">기간 합계</th></tr></thead><tbody>{q.lines.map((x,i)=><tr key={i} className="border-b"><td className="py-3">{x.name}<span className="block text-gray-400">{x.kind==='monthly'?`월 비용 · ${q.months}개월`:'1회 비용'}</span></td><td>{x.quantity}</td><td className="text-right">{money(x.price)}{(x.discountPercent??0)>0&&<span className="block">{x.discountPercent}% 할인</span>}</td><td className="text-right">{money(quoteLineAmount(x)*(x.kind==='monthly'?quotePaidMonths(q):1))}</td></tr>)}</tbody></table></div>
    <dl className="mt-4 grid grid-cols-2 gap-2 text-sm"><dt>공급가액</dt><dd className="text-right">{money(totals.total)}</dd><dt>부가세{q.vat?' (10%)':''}</dt><dd className="text-right">{money(totals.vat)}</dd><dt className="font-bold">견적 기간 총액</dt><dd className="text-right font-bold">{money(totals.grand)}</dd></dl><div className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm"><div className="flex justify-between"><span>{q.billing?'계약금':'첫 결제 금액'}</span><strong>{money(totals.first)}</strong></div>{q.billing&&<><div className="mt-2 flex justify-between"><span>중도금</span><strong>{money(totals.middle)}</strong></div><div className="mt-2 flex justify-between"><span>잔금</span><strong>{money(totals.balance)}</strong></div><p>제작기간 {q.billing.buildDays}일 / 유상 관리 {quotePaidMonths(q)}개월</p></>}<div className="mt-2 flex justify-between"><span>이후 월 결제 금액</span><strong>{money(totals.recurring)}</strong></div><p className="mt-2 text-xs text-gray-500">{q.vat?'부가세 포함. ':''}{q.billing?'제작비 분할 결제 및 월 관리비 별도.':'초기·추가 작업비는 첫 결제에 합산됩니다.'} 실제 납부 일정은 결제 조건에 따릅니다.</p></div>
    {q.contractDraft?.publishing&&block('더담다 운영 매체 게시·이용 조건',q.contractDraft.media+'\n'+q.contractDraft.usage+'\n'+q.contractDraft.revenue+'\n'+q.contractDraft.afterEnd)}
    {block('고객 협조 사항',q.cooperation)}{block('결제 조건',q.payment)}{q.notes&&block('추가 안내',q.notes)}<footer className="mt-8 border-t pt-4 text-xs text-gray-500">주식회사 더담다 · 담다 디스커버리 · www.the-damda.co.kr</footer>
   </article></div>
  </div>
  <style jsx global>{`@media print { body * { visibility: hidden !important; } #quotation-print, #quotation-print * { visibility: visible !important; } #quotation-print { position: absolute; left: 0; top: 0; width: 100%; border: none; padding: 12mm; background: white; } #quotation-print tr { break-inside: avoid; } @page { size: A4; margin: 10mm; } }`}</style>
  </>}
 </section>
}
