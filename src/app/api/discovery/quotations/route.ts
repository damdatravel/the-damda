import {NextResponse} from 'next/server'
import {contractDb,contractStaff} from '../../../../lib/discovery/contracts'
import {staffQuotationDraft,validStaffQuoteServices} from '../../../../lib/staffQuotation'

export async function POST(req:Request){
 try{
  const user=await contractStaff();if(!user)return NextResponse.json({error:'직원 로그인이 필요합니다.'},{status:401})
  const b=await req.json().catch(()=>null)
  if(!b||typeof b.company!=='string'||!b.company.trim()||b.company.length>200||!validStaffQuoteServices(b.services))return NextResponse.json({error:'업체명과 견적 서비스를 확인해 주세요.'},{status:400})
  if(['contact','phone','email','website'].some(k=>typeof b[k]!=='string'||b[k].length>2000))return NextResponse.json({error:'고객 정보를 확인해 주세요.'},{status:400})
  const phone=b.phone.replace(/[\s-]/g,''),email=b.email.trim()
  if((phone&&!/^0\d{8,10}$/.test(phone))||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))return NextResponse.json({error:'연락처·이메일 형식을 확인해 주세요.'},{status:400})
  let website=''
  if(b.website.trim()){try{const u=new URL(/^https?:\/\//i.test(b.website.trim())?b.website.trim():'https://'+b.website.trim());if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error();website=u.href}catch{return NextResponse.json({error:'홈페이지 주소를 확인해 주세요.'},{status:400})}}
  const s=contractDb()
  // Reuse the customer linkage store without requiring a public consultation submission.
  const customer=await s.from('discovery_inquiries').insert({company_name:b.company.trim(),contact_name:b.contact.trim(),website_url:website,phone:phone||null,email:email||null,concerns:[],privacy_agreed:false,status:'quote_drafting',internal_notes:'직원용 견적 직접 작성 · 고객 온라인 접수 및 휴대전화 인증 없음'}).select('id,company_name,contact_name,website_url,phone,email').single()
  if(customer.error)return NextResponse.json({error:'견적 고객 정보를 등록하지 못했습니다.'},{status:500})
  const q=staffQuotationDraft(customer.data,b.services)
  const saved=await s.from('discovery_quotations').insert({inquiry_id:customer.data.id,document:q,updated_at:new Date().toISOString()})
  if(saved.error){
   // A just-created customer is retained if rollback is blocked; return its ID for recovery.
   const rollback=await s.from('discovery_inquiries').delete().eq('id',customer.data.id).is('project_id',null)
   return NextResponse.json({error:'견적 초안 저장에 실패했습니다.'+(rollback.error?' 생성된 업체에서 다시 작성해 주세요.':''),...(rollback.error?{inquiryId:customer.data.id}:{})},{status:500})
  }
  return NextResponse.json({id:customer.data.id},{status:201})
 }catch{return NextResponse.json({error:'견적 초안을 만들지 못했습니다. 목록에서 생성 여부를 확인한 뒤 다시 시도해 주세요.'},{status:500})}
}
