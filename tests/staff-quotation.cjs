const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict')
function load(path,require=()=>{throw Error('unexpected import')}){const box={exports:{},require};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,box);return box.exports}
const quotation=load('src/lib/quotation.ts'),staff=load('src/lib/staffQuotation.ts',()=>quotation)
const services={ai:false,naver:false,websiteBuild:true,recruitment:true,maintenance:true}
const q=staff.staffQuotationDraft({id:8,company_name:'호텔 서비스'},services,new Date('2026-12-02T16:00:00Z'))
assert(quotation.validateQuotation(q));assert(quotation.quoteServicesConsistent(q));assert.equal(q.date,'2026-12-03');assert.equal(q.contact,'');assert.equal(q.phone,'');assert.equal(q.lines.length,3);assert.equal(quotation.quoteTotals(q).grand,0);assert.equal(q.status,'draft');assert.equal(q.channels.length,0)
assert(staff.validStaffQuoteServices(services));assert(!staff.validStaffQuoteServices({...services,maintenance:'true'}));assert(!staff.validStaffQuoteServices({ai:false,naver:false,websiteBuild:false,recruitment:false,maintenance:false,unexpected:true}))
let user=null,calls=[],quoteError=false
const db={from(table){calls.push(table);return{insert(row){calls.push(row);if(table==='discovery_inquiries')return{select(){return{single:async()=>({data:{id:8,company_name:row.company_name,contact_name:row.contact_name,website_url:row.website_url},error:null})}}};return Promise.resolve({error:quoteError?{message:'save failed'}:null})},delete(){return{eq(){return{is:async()=>({error:null})}}}}}}}
const route=load('src/app/api/discovery/quotations/route.ts',name=>name==='next/server'?{NextResponse:{json:(body,options)=>({body,status:options?.status||200})}}:name.includes('discovery/contracts')?{contractStaff:async()=>user,contractDb:()=>db}:staff)
const body={company:'호텔 서비스',contact:'',phone:'',email:'',website:'',services}
const request=b=>({json:async()=>b})
;(async()=>{
 assert.equal((await route.POST(request(body))).status,401);assert.equal(calls.length,0)
 user={id:'staff'}
 assert.equal((await route.POST(request({...body,company:''}))).status,400);assert.equal(calls.length,0)
 assert.equal((await route.POST(request({...body,website:'javascript:alert(1)'}))).status,400);assert.equal(calls.length,0)
 const created=await route.POST(request(body));assert.equal(created.status,201);assert.equal(created.body.id,8)
 const customer=calls.find(x=>x&&typeof x==='object'&&'company_name'in x);assert.equal(customer.privacy_agreed,false);assert.equal(customer.status,'quote_drafting');assert.equal(customer.contact_name,'')
 const saved=calls.find(x=>x&&typeof x==='object'&&'document'in x);assert(quotation.validateQuotation(saved.document))
 quoteError=true;calls=[];assert.equal((await route.POST(request(body))).status,500);assert.equal(calls.filter(x=>x==='discovery_inquiries').length,2)
 console.log('Passed: staff auth, minimal company-only drafts, known service validation, URL validation, zero pricing, Korea date, shared storage and failed-quote rollback.')
})().catch(e=>{console.error(e);process.exitCode=1})
