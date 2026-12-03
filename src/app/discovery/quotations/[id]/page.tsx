import Link from 'next/link'
import {notFound} from 'next/navigation'
import {requireStaff} from '../../../../lib/requireStaff'
import {contractDb} from '../../../../lib/discovery/contracts'
import {staffQuotationDraft} from '../../../../lib/staffQuotation'
import {validateQuotation} from '../../../../lib/quotation'
import {consultationScope} from '../../../../lib/consultationScope'
import QuotationEditor from '../../inquiries/[id]/QuotationEditor'
export const dynamic='force-dynamic'
export default async function StaffQuotationPage({params}:{params:{id:string}}){
 await requireStaff()
 const id=Number(params.id);if(!Number.isSafeInteger(id)||id<1)notFound()
 const s=contractDb()
 const [customer,saved]=await Promise.all([s.from('discovery_inquiries').select('id,company_name,contact_name,phone,email,website_url,project_id,internal_notes,concerns').eq('id',id).maybeSingle(),s.from('discovery_quotations').select('document').eq('inquiry_id',id).maybeSingle()])
 if(customer.error||saved.error)return <main className="px-6 pb-12 pt-28"><Link href="/discovery">← 회사 대시보드</Link><p role="alert" className="mt-6 text-amber-800">견적 자료를 불러오지 못했습니다. 저장 테이블과 연결 상태를 확인해 주세요. 기존 견적은 변경하지 않았습니다.</p></main>
 if(!customer.data)notFound()
 if(saved.data&&!validateQuotation(saved.data.document))return <main className="px-6 pt-28"><p role="alert">기존 견적의 형식을 확인해 주세요. 기존 내용을 보호하기 위해 새 초안으로 대체하지 않았습니다.</p><Link href="/discovery">회사 대시보드로 돌아가기</Link></main>
 const internal=customer.data.internal_notes?.startsWith('직원용 견적 직접 작성')
 const search=internal?{ai:false,naver:false}:consultationScope(null,customer.data.concerns)
 const initial=saved.data?.document||staffQuotationDraft(customer.data,{...search,websiteBuild:!!internal,recruitment:false,maintenance:false})
 return <main className="min-h-screen bg-[#F4F7F6] px-5 pb-16 pt-24 text-gray-900 md:px-8 md:pt-28"><div className="mx-auto max-w-7xl"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold tracking-widest text-emerald-700">STAFF QUOTATION</p><h1 className="mt-2 text-3xl font-extrabold">{customer.data.company_name} · 견적 작성</h1><p className="mt-3 text-sm text-gray-500">작업 범위와 금액을 정리하고 저장하세요. 견적·계약은 기존 업체 기록과 연결됩니다.</p></div><nav className="flex flex-wrap gap-2"><Link className="rounded-xl border bg-white px-4 py-3 text-sm font-bold" href="/discovery">회사 대시보드</Link><Link className="rounded-xl border bg-white px-4 py-3 text-sm font-bold" href="/discovery/quotations/new">다른 업체 견적</Link><Link className="rounded-xl border bg-white px-4 py-3 text-sm font-bold" href={`/discovery/inquiries/${id}`}>상담·계약 전환</Link>{customer.data.project_id&&<Link className="rounded-xl border bg-white px-4 py-3 text-sm font-bold" href={`/discovery/projects/${customer.data.project_id}`}>프로젝트</Link>}</nav></div><QuotationEditor id={id} initial={initial} storageReady initiallyOpen/></div></main>
}
