import {paymentAccountNotice,Quotation,quoteTotals,quoteLineAmount,paymentSummary,scheduleText,quoteServiceName,hasWebsiteServices,standardQuotePrices,selectedBrandWorks,brandTerms} from './quotation'
function scopeTables(q:Quotation){
 const service=[['관리 대상','홈페이지 '+q.websites+'개'],...(q.ai||q.naver?[['검색어·AI 질문',q.queries+'개'],['측정 주기',q.frequency||'협의'],['측정 채널',q.channels.join(', ')||'협의']]:[]),['보고 주기',q.reportFrequency||'협의'],['상담',q.consultation||'협의'],['서비스 시작일',q.startDate||'협의'],['정기 관리 기간',q.months+'개월']]
 const table=(title:string,headers:string[],rows:string[][])=>'[[계약표]]'+JSON.stringify({title,headers,rows})
 const result=[table('서비스 제공 범위 및 일정',['구분','제공 내용'],service)]
 if(q.websiteBuild){
 const names=['일반 추가 페이지','맞춤 디자인 추가 페이지','고급 인터랙션 추가 페이지','일반 게시판 추가','맞춤 신청·접수 기능']
 result.push(table('기업형 홈페이지 기본 제작 범위 (15페이지)',['구분','제공 수량'],[['메인 페이지','1페이지'],['회사 소개','4페이지'],['사업 영역','4페이지'],['사업 실적','1페이지'],['고객지원','3페이지'],['정책 및 약관','2페이지'],['기본 제공 합계','15페이지'],['계약에 포함된 추가 제작 페이지',q.lines.filter(l=>names.slice(0,3).includes(l.name)).reduce((n,l)=>n+l.quantity,0)+'페이지']]),'기본 구성은 고객과 협의하여 변경할 수 있습니다. PC·모바일 반응형 화면은 동일 페이지이며 동일 게시판의 개별 게시물은 별도 산정하지 않습니다. 채용공고·간편 지원 및 다국어 등 별도 상품에 포함된 화면은 기본 및 추가 페이지 산정에서 제외합니다.',table('초과 페이지 및 추가 기능 기준 단가',['추가 제작 항목','단위','공급 단가'],names.map((n,i)=>[n,i<3?'페이지':i===3?'개':'기능',standardQuotePrices[n].toLocaleString('ko-KR')+'원'+([2,4].includes(i)?'~':'')])),'위 기준 단가는 부가세 별도이며 현재 계약 총액에 별도로 합산하지 않습니다. 합의된 범위를 초과하는 작업은 고객의 사전 승인 및 별도 견적 합의 후 진행하며 중복 청구하지 않습니다.')
 }
 const brands=selectedBrandWorks(q)
 if(brands.length)result.push(table('브랜드 디자인 제공 범위',['상품','기본 제공 범위'],brands.map(w=>[w.name,w.detail])),brandTerms)
 return result
}
export function contractText(q:Quotation){
 const d=q.contractDraft!,t=quoteTotals(q),money=(n:number)=>new Intl.NumberFormat('ko-KR').format(n)+'원'
 return [hasWebsiteServices(q)?quoteServiceName(q)+' 계약서':'담다 디스커버리 서비스 계약서',`기준 견적: ${q.number} / 작성일 ${q.date}`,`제공자: 주식회사 더담다 / 대표 김봉근`, `고객: ${q.customer} (${d.customerType==='corporate'?'법인':'개인사업자'}) / 사업자등록번호 ${d.businessNumber}`,`대표자: ${d.representative} / 서명자: ${d.signer} / 직책: ${d.position||'대표자'}`,`서명 권한: ${d.authority==='representative'?'대표자 직접 서명':d.authorityEvidence}`,
 '1. 제공 업무와 관리 범위',...scopeTables(q),q.scope,`홈페이지 ${q.websites}개`+(q.ai||q.naver?` / 질문·검색어 ${q.queries}개 / 채널 ${q.channels.join(', ')}`:''),`${q.ai||q.naver?'측정 '+q.frequency+' / ':''}보고 ${q.reportFrequency||'제공 범위에 따름'} / 상담 ${q.consultation}`,q.billing?`제작기간 ${q.billing.buildDays}일 / 관리 시작 ${q.startDate||'협의'} / 관리기간 ${q.months}개월${q.billing.freeMonths?` (무상 ${q.billing.freeMonths}개월)`:''}`:`시작 ${q.startDate} / 계약 기간 ${q.months}개월`,
 scheduleText(q)?'제작 스케줄 (착수일 기준)\n'+scheduleText(q)+'\n필수 자료 수령 및 첫 제작비 납부 후 착수하며 고객 검수 지연 시 협의합니다.':'',
 '2. 비용 및 결제',...q.lines.map(l=>`${l.name} / ${l.kind==='monthly'?'매월':l.kind==='initial'?'초기':'일회성'} / 수량 ${l.quantity} × 단가 ${money(l.price)}${l.discountPercent?` / 할인 ${l.discountPercent}% / 적용 금액 ${money(quoteLineAmount(l))}`:''}`),`기간 합계 ${money(t.grand)} (${q.vat?'부가세 포함':'부가세 미가산'}) / ${paymentSummary(q)}`,q.payment,paymentAccountNotice,
 '3. 고객 협조 및 사실 확인',q.cooperation,
 '4. 콘텐츠 사용과 매체 운영',...(d.publishing?[d.media,d.usage,d.revenue,d.afterEnd]:['더담다 소유 매체 게시·수익화는 이 계약에 포함하지 않습니다. 별도 합의 후 진행합니다.']),
 '5. 종료·정산·자료 인계',d.termination,
 '6. 결과 확인 기준',q.ai||q.naver?'합의한 질문과 채널로 측정하고 결과 및 개선 작업을 보고합니다. 검색 순위·AI 추천·매출 자체를 보장하지 않습니다. 변경 작업 적용 담당과 검수 기준은 제공 범위에 명시합니다.':'제공 범위에 명시한 페이지·기능·작동 여부와 검수 기준으로 완료를 확인합니다. 제작 일정, 고객 자료 제공, 수정 횟수, 유지관리 횟수와 제외 업무는 제공 범위에 따릅니다. 채용 기능은 공고 및 지원 접수를 위한 기능이며 실제 채용·지원자 응대는 별도 합의한 담당자가 수행합니다.',
 '7. 전자적 체결 및 서명자 확인','당사자는 이 확정 문서에 전자적으로 동의·서명하는 방식을 선택합니다. 더담다는 직원 승인 기록과 함께 이 문서를 발송하고, 고객은 계약 내용·서명 권한을 확인해 서명합니다. 문자 인증은 수신 번호의 사용 확인이며 명의 본인 확인 또는 법인 계약 권한의 증명이 아닙니다. 서명된 문서와 제출 시각·확인 항목·문서 식별값을 보관합니다.',q.notes?'추가 합의 사항\n'+q.notes:''].filter(Boolean).join('\n\n')
}
