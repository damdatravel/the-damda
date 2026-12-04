import {Quotation,validateQuotation,standardQuotePrices,websitePagePolicy} from './quotation'
export type StaffQuoteServices={ai:boolean;naver:boolean;websiteBuild:boolean;recruitment:boolean;maintenance:boolean}
export type StaffQuoteCustomer={id:number;company_name:string;contact_name?:string|null;phone?:string|null;email?:string|null;website_url?:string|null}
export function validStaffQuoteServices(value:unknown):value is StaffQuoteServices{
 if(!value||typeof value!=='object')return false
 const s=value as StaffQuoteServices
 return ['ai','naver','websiteBuild','recruitment','maintenance'].every(k=>typeof s[k as keyof StaffQuoteServices]==='boolean')&&['ai','naver','websiteBuild','recruitment','maintenance'].some(k=>s[k as keyof StaffQuoteServices]===true)
}
export function staffQuotationDraft(customer:StaffQuoteCustomer,services:StaffQuoteServices,now=new Date()):Quotation{
 const day=(d:Date)=>d.toLocaleDateString('en-CA',{timeZone:'Asia/Seoul'}),today=day(now),search=services.ai||services.naver
 const lines:Quotation['lines']=[]
 if(services.websiteBuild)lines.push({name:'홈페이지 신규 제작',kind:'initial',quantity:1,price:standardQuotePrices['홈페이지 신규 제작']})
 if(services.recruitment)lines.push({name:'채용 공고·간편 지원 기능',kind:'initial',quantity:1,price:standardQuotePrices['채용 공고·간편 지원 기능']})
 if(services.maintenance)lines.push({name:'홈페이지 월 유지관리',kind:'monthly',quantity:1,price:standardQuotePrices['홈페이지 월 유지관리']})
 if(services.ai)lines.push({name:'AI 검색 관리비',kind:'monthly',quantity:1,price:standardQuotePrices['AI 검색 관리비']})
 if(services.naver)lines.push({name:'네이버 검색 관리비',kind:'monthly',quantity:1,price:standardQuotePrices['네이버 검색 관리비']})
 const scope=[services.websiteBuild&&('홈페이지 제작: '+websitePagePolicy+' 반응형 디자인, 기본 관리자 기능, 기본 SEO, 일반 도메인 최초 1년 및 초기 서버 구축 포함.'),services.recruitment&&'채용 기능: 공고 분류, 근무조건, 관리자 기능, 지원 항목, 알림·접수 담당, 지원 정보 보관·삭제 기준을 작성하세요. 다국어와 외부 채용사이트 게재 포함 여부를 명시하세요.',services.maintenance&&'월 유지관리: 점검 횟수, 공고 수정·등록 건수, 문구·이미지 변경 횟수, 보고 주기와 초과 작업 비용을 작성하세요.',search&&'검색 관리: 질문·검색어, 채널, 측정·보고 주기, 개선 작업의 포함 범위를 작성하세요.'].filter(Boolean).join('\n\n')
 const q:Quotation={...services,number:`DD-${today.replace(/-/g,'')}-${customer.id}`,date:today,validUntil:day(new Date(now.getTime()+14*86400000)),customer:customer.company_name,contact:customer.contact_name||'',phone:customer.phone||'',email:customer.email||'',website:customer.website_url||'',situation:'',priorities:'',purpose:'',websites:1,queries:10,channels:[],frequency:search?'월 1회':'',reportFrequency:'협의 후 작성',consultation:'협의 후 작성',startDate:'',months:services.maintenance||search?12:1,billing:{mode:'staged',depositPercent:50,middlePercent:0,freeMonths:0,buildDays:21},scope,cooperation:'고객 자료 제공 담당자·제공 일정과 검수 담당을 입력하세요.',payment:'착수금·잔금의 금액과 납부 시점, 월 관리비의 시작 시점·결제일을 입력하세요.',notes:services.websiteBuild?'정식 오픈 후 12개월 제작상 하자 무상보수. 추가 기능 및 외부 유료 솔루션은 사전 협의 후 별도 견적.':'',vat:true,status:'draft',lines}
 if(!validateQuotation(q))throw Error('견적 초안 생성 정보를 확인해 주세요.')
 return q
}
