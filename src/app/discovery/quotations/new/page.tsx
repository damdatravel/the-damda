import Link from 'next/link'
import {requireStaff} from '../../../../lib/requireStaff'
import {contractDb} from '../../../../lib/discovery/contracts'
import StaffQuotationForm from './StaffQuotationForm'
export const dynamic='force-dynamic'
export default async function NewStaffQuotation(){
 await requireStaff()
 let customers:{id:number;company_name:string;contact_name:string;hasQuote:boolean}[]=[],error=false
 try{const s=contractDb();const [inquiries,quotes]=await Promise.all([s.from('discovery_inquiries').select('id,company_name,contact_name').order('created_at',{ascending:false}).limit(300),s.from('discovery_quotations').select('inquiry_id')]);if(inquiries.error||quotes.error)error=true;else{const ids=new Set((quotes.data||[]).map(q=>q.inquiry_id));customers=(inquiries.data||[]).map(c=>({...c,hasQuote:ids.has(c.id)}))}}catch{error=true}
 return <main className="min-h-screen bg-[#F4F7F6] px-5 pb-16 pt-24 text-gray-900 md:px-8 md:pt-28"><div className="mx-auto max-w-4xl"><Link href="/discovery" className="text-sm font-bold text-emerald-700">← 회사 대시보드</Link><h1 className="mt-5 text-3xl font-extrabold">직원용 견적 작성</h1><p className="mt-3 text-sm leading-6 text-gray-600">전화·대면 상담 중 바로 견적 초안을 작성하세요. 고객 온라인 접수와 연락처 인증 없이 시작할 수 있습니다. 기존 업체는 최근 등록 300건에서 선택할 수 있습니다.</p><StaffQuotationForm customers={customers} error={error}/></div></main>
}
