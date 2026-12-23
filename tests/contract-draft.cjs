const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict')
const box={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/quotation.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,box)
const {validateQuotation,quoteTotals}=box.exports
const q={number:'Q1',customer:'고객',ai:true,naver:false,vat:true,status:'draft',websites:1,queries:3,months:2,channels:[],lines:[{name:'관리',kind:'monthly',quantity:1,price:100000}]}
for(const k of ['date','validUntil','contact','phone','email','website','situation','priorities','purpose','frequency','reportFrequency','consultation','startDate','scope','cooperation','payment','notes'])q[k]=''
assert(validateQuotation(q))
const d={customerType:'corporate',authority:'delegate',authentication:'identity',publishing:true,sealPreview:false}
for(const k of ['businessNumber','representative','signer','position','authorityEvidence','media','usage','revenue','afterEnd','termination'])d[k]='검토 초안'
assert(validateQuotation({...q,contractDraft:d}))
assert(!validateQuotation({...q,contractDraft:{...d,customerType:'unknown'}}))
assert(!validateQuotation({...q,contractDraft:{...d,publishing:'true'}}))
assert(!validateQuotation({...q,contractDraft:{...d,authorityEvidence:undefined}}))
assert(!validateQuotation({...q,contractDraft:{...d,usage:'x'.repeat(10001)}}))
assert.equal(quoteTotals({...q,contractDraft:d}).grand,220000)
assert.equal(q.status,'draft')
console.log('Passed: existing quotes, contract draft validation, unchanged quote totals and status.')
// Standalone website work must survive JSON storage and keep one-off/monthly totals separate.
const website={...q,ai:false,naver:false,websiteBuild:true,recruitment:true,maintenance:true,months:3,lines:[{name:'홈페이지 제작',kind:'initial',quantity:1,price:3000000},{name:'채용 기능',kind:'extra',quantity:1,price:1000000},{name:'월 유지관리',kind:'monthly',quantity:1,price:300000}]}
assert(validateQuotation(JSON.parse(JSON.stringify(website))))
assert(!validateQuotation({...website,websiteBuild:false,recruitment:false,maintenance:false}))
assert(!validateQuotation({...website,recruitment:'true'}))
assert(!box.exports.quoteServicesConsistent({...website,channels:['Gemini API']}))
assert(box.exports.quoteServicesConsistent({...website,channels:[]}))
assert(validateQuotation({...website,ai:true,channels:['Gemini API']}))
assert.equal(quoteTotals(website).grand,5390000)
assert.equal(quoteTotals(website).recurring,330000)
assert.equal(box.exports.quoteServiceName(website),'홈페이지 제작 · 채용 기능 · 홈페이지 유지관리')
assert.equal(box.exports.quoteContractTitle(q),'검색·AI 발견 관리 서비스 계약서')
const doc={exports:{},require:name=>{if(name==='./quotation')return box.exports;throw Error(name)}}
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/contractDocument.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,doc)
const text=doc.exports.contractText({...website,contractDraft:d})
assert(text.includes('페이지·기능·작동 여부'))
assert(!text.includes('합의한 질문과 채널'))
assert(!text.includes('질문·검색어 3개'))
console.log('Passed: website-only and mixed quotes, invalid service flags, channel isolation, recurring totals and website contract terms.')

// The signed document must retain its own payment instructions across later changes.
const paper={exports:{},require:name=>{if(name==='./quotation')return box.exports;throw Error(name)}}
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/contractPresentation.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,paper)
const notice=box.exports.paymentAccountNotice
assert(text.includes(notice))
const render=body=>paper.exports.contractBody({quote:{...website,contractDraft:d},text:body,status:'signed'})
assert(render(text).includes(notice))
assert(!render(text.replace(notice,'')).includes('196201-04-334597'))
const previous='입금 계좌: 이전은행 12345 / 예금주: 이전 예금주'
assert(render(text.replace(notice,previous)).includes(previous))
assert(!render(text.replace(notice,previous)).includes('196201-04-334597'))
assert(paper.exports.contractPrintHtml({quote:{...website,contractDraft:d},text,status:'signed'}).includes(notice))
console.log('Passed: payment account in new contracts and printable output; legacy and historical bank details preserved.')
