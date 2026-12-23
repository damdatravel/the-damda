export const paymentAccountNotice='입금 계좌: 국민은행 196201-04-334597 / 예금주: 주식회사 더담다'
export const quoteStatuses={draft:'초안',sent:'전달',negotiating:'협의 중',accepted:'수락',closed:'종료'}
export type QuoteLine={name:string;kind:'initial'|'monthly'|'extra';quantity:number;price:number;discountPercent?:number}
export type ContractDraft={customerType:'individual'|'corporate';businessNumber:string;representative:string;signer:string;position:string;authority:'representative'|'delegate';authorityEvidence:string;publishing:boolean;media:string;usage:string;revenue:string;afterEnd:string;termination:string;authentication:'basic'|'identity';sealPreview:boolean}
export type ConceptImage={src:string;title:string;description:string}
export type Quotation={conceptImages?:ConceptImage[];schedule?:{name:string;start:number;end:number}[];billing?:{mode?:'staged'|'once'|'installment';installmentMonths?:number;depositPercent:number;middlePercent:number;freeMonths:number;buildDays:number};websiteBuild?:boolean;recruitment?:boolean;maintenance?:boolean;contractDraft?:ContractDraft;number:string;date:string;validUntil:string;customer:string;contact:string;phone:string;email:string;website:string;ai:boolean;naver:boolean;situation:string;priorities:string;purpose:string;websites:number;queries:number;channels:string[];frequency:string;reportFrequency:string;consultation:string;startDate:string;months:number;scope:string;cooperation:string;payment:string;notes:string;vat:boolean;status:keyof typeof quoteStatuses;lines:QuoteLine[]}
export const quotationChannels=['네이버 AI 브리핑 화면 확인','네이버 쇼핑 AI 화면 확인','네이버 웹문서','네이버 블로그','네이버 카페','네이버 지역','네이버 쇼핑','네이버 검색어 트렌드','Gemini API','OpenAI API','Perplexity API','Claude API','Meta Model API','Meta AI 화면 확인','ChatGPT 수동 확인','구글 검색 수동 확인']
export function channelAllowed(channel:string,scope:{ai:boolean;naver:boolean}){return quotationChannels.includes(channel)&&(channel.startsWith('네이버')?scope.naver:scope.ai)}
export function changeQuoteServices(q:Quotation,ai:boolean,naver:boolean):Quotation{
 const narrowed=q.ai&&!ai||q.naver&&!naver
 return {...q,ai,naver,channels:q.channels.filter(c=>channelAllowed(c,{ai,naver})),...(narrowed?{situation:'',priorities:''}:{}),scope:`홈페이지 점검, ${ai&&naver?'네이버 검색어·AI 질문':naver?'네이버 검색어':'AI 질문'} 선정, 선택 채널 측정, 결과 분석, 개선안 제안 및 재측정.\n홈페이지 수정·콘텐츠 제작·게시·개발 작업은 별도 견적이며, 포함하는 작업은 본 견적에 명시합니다.`}
}
export function hasWebsiteServices(q:Pick<Quotation,'websiteBuild'|'recruitment'|'maintenance'>){return q.websiteBuild===true||q.recruitment===true||q.maintenance===true}
export function quoteServiceName(q:Quotation){return [q.websiteBuild&&'홈페이지 제작',q.recruitment&&'채용 기능',q.maintenance&&'홈페이지 유지관리',q.ai&&'AI 검색 관리',q.naver&&'네이버 검색 관리',selectedBrandWorks(q).length>0&&'브랜드 디자인'].filter(Boolean).join(' · ')}
export function quoteContractTitle(q:Quotation){return hasWebsiteServices(q)?quoteServiceName(q)+' 계약서':'검색·AI 발견 관리 서비스 계약서'}
export function quoteLineAmount(l:QuoteLine){return Math.round(l.quantity*l.price*(100-(l.discountPercent??0))/100)}
export function quotePaidMonths(q:Quotation){return Math.max(0,q.months-(q.billing?.freeMonths??0))}
export function productionSchedule(q:Quotation){
 if(!q.websiteBuild&&!q.recruitment)return []
 const days=q.billing?.buildDays??21
 return q.schedule??[{name:'자료 수집 및 기획',s:0,e:.14},{name:'디자인 시안',s:.1,e:.24},{name:'홈페이지 개발',s:.19,e:.48},...(q.recruitment?[{name:'채용 기능 개발',s:.33,e:.57}]:[]),...(q.lines.some(l=>l.name==='다국어 페이지·채용 안내')?[{name:'다국어 개발',s:.38,e:.62}]:[]),{name:'검색 최적화 설정',s:.48,e:.67},{name:'고객 검수 및 수정',s:.67,e:.9},{name:'최종 테스트 및 배포',s:.9,e:1}].map(t=>({name:t.name,start:Math.floor(t.s*days)+1,end:Math.ceil(t.e*days)}))
}
export function scheduleText(q:Quotation){return productionSchedule(q).map(t=>t.name+' : '+t.start+'~'+t.end+'일차').join('\n')}
export function quoteTotals(q:Quotation){
 const initial=q.lines.filter(x=>x.kind!=='monthly').reduce((s,x)=>s+quoteLineAmount(x),0)
 const monthly=q.lines.filter(x=>x.kind==='monthly').reduce((s,x)=>s+quoteLineAmount(x),0)
 const total=initial+monthly*quotePaidMonths(q), tax=(n:number)=>q.vat?Math.round(n*.1):0
 const gross=initial+tax(initial),deposit=q.billing?Math.round(gross*q.billing.depositPercent/100):gross,middle=q.billing?Math.round(gross*q.billing.middlePercent/100):0
 const installmentMonths=q.billing?.mode==='installment'?Math.max(1,q.billing.installmentMonths??12):0
 const installment=installmentMonths?Math.floor(gross/installmentMonths):0,lastInstallment=installmentMonths?gross-installment*(installmentMonths-1):0
 return {installmentMonths,installment,lastInstallment,initial,monthly,total,vat:tax(total),grand:total+tax(total),first:installmentMonths?installment:q.billing?.mode==='once'?gross:q.billing?deposit:initial+monthly+tax(initial+monthly),recurring:monthly+tax(monthly),deposit,middle,balance:gross-deposit-middle}
}
export function paymentSummary(q:Quotation){
 const t=quoteTotals(q),m=(n:number)=>new Intl.NumberFormat('ko-KR').format(n)+'원'
 if(t.installmentMonths)return '초기·추가 제작비 '+t.installmentMonths+'개월 분납 / 매월 '+m(t.installment)+' (마지막 회차 '+m(t.lastInstallment)+') / 월 관리비 별도 '+m(t.recurring)+' / '+(q.billing?.freeMonths?'유상 관리 ':'정기 관리 ')+quotePaidMonths(q)+'개월. 제작비 분납은 착수월부터 매월 납부하며 중도 종료 시 미납 제작비 정산 조건은 별도 합의합니다.'
 if(q.billing?.mode==='once')return '초기·추가 비용 일시불 '+m(t.first)+' / 월 관리비 '+m(t.recurring)+' / '+(q.billing?.freeMonths?'유상 관리 ':'정기 관리 ')+quotePaidMonths(q)+'개월'
 return q.billing?'계약금 '+m(t.deposit)+' / 중도금 '+m(t.middle)+' / 잔금 '+m(t.balance)+' / 월 관리비 '+m(t.recurring)+' / '+(q.billing?.freeMonths?'유상 관리 ':'정기 관리 ')+quotePaidMonths(q)+'개월':'첫 결제 '+m(t.first)+' / 이후 월 '+m(t.recurring)
}
export function quoteServicesConsistent(q:Quotation){return q.channels.every(c=>channelAllowed(c,q))}
export function validateQuotation(value:unknown):value is Quotation{
 if(!value||typeof value!=='object')return false
 const q=value as Quotation
 if(q.conceptImages!==undefined&&(!Array.isArray(q.conceptImages)||q.conceptImages.length>5||q.conceptImages.some(x=>!x||typeof x.src!=='string'||x.src.length>450000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(x.src)||typeof x.title!=='string'||x.title.length>200||typeof x.description!=='string'||x.description.length>1000)))return false
 const strings=['number','date','validUntil','customer','contact','phone','email','website','situation','priorities','purpose','frequency','reportFrequency','consultation','startDate','scope','cooperation','payment','notes'] as const
 if(strings.some(k=>typeof q[k]!=='string'||q[k].length>10000)||!q.customer.trim()||!q.number.trim())return false
 if(typeof q.ai!=='boolean'||typeof q.naver!=='boolean'||(!q.ai&&!q.naver&&!hasWebsiteServices(q))||typeof q.vat!=='boolean'||!Object.hasOwn(quoteStatuses,q.status))return false
 if(['websiteBuild','recruitment','maintenance'].some(k=>(q as any)[k]!==undefined&&typeof (q as any)[k]!=='boolean'))return false
 if(![q.websites,q.queries,q.months].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=1000))return false
 if(!Array.isArray(q.channels)||q.channels.length>20||q.channels.some(x=>typeof x!=='string'||x.length>100))return false
 if(q.contractDraft){const d=q.contractDraft;if(typeof d!=='object'||!['individual','corporate'].includes(d.customerType)||!['representative','delegate'].includes(d.authority)||!['basic','identity'].includes(d.authentication)||typeof d.publishing!=='boolean'||typeof d.sealPreview!=='boolean'||['businessNumber','representative','signer','position','authorityEvidence','media','usage','revenue','afterEnd','termination'].some(k=>typeof (d as any)[k]!=='string'||(d as any)[k].length>10000))return false}
 if(q.billing){const b=q.billing;if(![b.depositPercent,b.middlePercent,b.freeMonths,b.buildDays].every(Number.isSafeInteger)||b.depositPercent<0||b.middlePercent<0||b.depositPercent+b.middlePercent>100||b.freeMonths<0||b.freeMonths>q.months||b.buildDays<1||b.buildDays>1000)return false}
 if(q.billing?.mode!==undefined&&!['once','staged','installment'].includes(q.billing.mode))return false
 if(q.billing?.mode==='installment'&&(!Number.isSafeInteger(q.billing.installmentMonths)||q.billing.installmentMonths!<2||q.billing.installmentMonths!>120))return false
 if(q.schedule!==undefined&&(!Array.isArray(q.schedule)||q.schedule.length>30||q.schedule.some(t=>!t||typeof t.name!=='string'||!t.name.trim()||t.name.length>200||!Number.isSafeInteger(t.start)||!Number.isSafeInteger(t.end)||t.start<1||t.end<t.start||t.end>(q.billing?.buildDays??21))))return false
 if(!Array.isArray(q.lines)||!q.lines.length||q.lines.length>30)return false
 return q.lines.every(x=>x&&typeof x.name==='string'&&x.name.trim().length>0&&x.name.length<=200&&['initial','monthly','extra'].includes(x.kind)&&Number.isSafeInteger(x.quantity)&&x.quantity>=1&&x.quantity<=1000&&Number.isSafeInteger(x.price)&&x.price>=0&&x.price<=100000000&&(x.discountPercent===undefined||Number.isSafeInteger(x.discountPercent)&&x.discountPercent>=0&&x.discountPercent<=100))
}

export const standardQuotePrices:Record<string,number>={"로고 디자인":500000,"CI 제작":1500000,"BI 제작":1500000,"CI·BI 리뉴얼":1000000,"브랜드 네이밍":500000,"브랜드 슬로건":300000,"브랜드 응용 디자인":150000,"브랜드 종합 패키지":3000000,'홈페이지 신규 제작':5000000,'채용 공고·간편 지원 기능':1000000,'다국어 페이지·채용 안내':1000000,'홈페이지 월 유지관리':200000,'AI 검색 관리비':100000,'네이버 검색 관리비':100000,'일반 추가 페이지':150000,'맞춤 디자인 추가 페이지':300000,'고급 인터랙션 추가 페이지':500000,'일반 게시판 추가':200000,'맞춤 신청·접수 기능':500000}
export const websitePagePolicy='기본 15페이지 포함: 메인 1, 회사 소개 4, 사업 영역 4, 실적 1, 고객지원 3, 정책 2. 고객과 협의하여 구성을 변경할 수 있습니다. PC·모바일 반응형 화면은 동일 페이지이며 동일 게시판의 개별 게시물은 별도 제작 페이지로 산정하지 않습니다. 추가 페이지는 유형별 수량과 단가로 별도 산정합니다.'

export const brandWorks=[{"name":"로고 디자인","price":500000,"detail":"시안 3종, 최종 1종, 수정 2회","kind":"extra"},{"name":"CI 제작","price":1500000,"detail":"기업 심볼·로고타입·전용 색상·기본 가이드","kind":"extra"},{"name":"BI 제작","price":1500000,"detail":"브랜드 로고·색상·서체·기본 가이드","kind":"extra"},{"name":"CI·BI 리뉴얼","price":1000000,"detail":"기존 디자인 분석 및 개선","kind":"extra"},{"name":"브랜드 네이밍","price":500000,"detail":"명칭 후보 및 콘셉트 제안","kind":"extra"},{"name":"브랜드 슬로건","price":300000,"detail":"슬로건 및 핵심 메시지 제안","kind":"extra"},{"name":"브랜드 응용 디자인","price":150000,"detail":"명함·봉투·레터헤드 등 종류별 디자인","kind":"extra"},{"name":"브랜드 종합 패키지","price":3000000,"detail":"네이밍·CI 또는 BI·슬로건·응용 디자인","kind":"extra"}] as const
export const brandTerms='최종 시안, 수정 횟수 및 원본 파일(AI·SVG·PDF·PNG 등) 제공 범위는 합의한 업무 범위에 따릅니다. 잔금 완납 후 최종 디자인의 권리 이전 또는 이용권 범위를 별도 명시하며 미채택 시안은 제공자에게 귀속됩니다. 상표 출원·등록 및 외부 유료 서체·이미지 라이선스 비용은 별도 협의합니다. AI 활용 여부와 권리 보호 가능 범위를 사전 안내하며 상표 등록 가능성을 보장하지 않습니다. 패키지에 포함된 작업은 중복 청구하지 않습니다.'
export function selectedBrandWorks(q:Quotation){return brandWorks.filter(w=>q.lines.some(l=>l.name===w.name))}
