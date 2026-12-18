const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { webcrypto } = require('node:crypto');
if (!global.crypto) global.crypto = webcrypto;
function compile(relative, dependencyMap={}) {
  const file=path.join(__dirname,'..',relative), source=fs.readFileSync(file,'utf8');
  const output=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX},fileName:relative,reportDiagnostics:true});
  const errors=output.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error);
  if(errors.length) throw Error(errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')).join('\n'));
  const mod={exports:{}};
  new Function('module','exports','require',output.outputText)(mod,mod.exports,dep=>{if(dep in dependencyMap)return dependencyMap[dep]; throw Error(`Unexpected dependency ${dep}`);});
  return mod.exports;
}
(async()=>{
  const pin = compile('src/utils/devicePin.ts');
  const profiles=compile('src/utils/deviceProfiles.ts');
  assert.equal(profiles.scopedStorageKey('@fitflow/training/v1','guest'),'@fitflow/training/v1');
  const id1=profiles.freshLocalProfileId(), id2=profiles.freshLocalProfileId();
  assert.notEqual(id1,id2); assert.match(id1,/^profile-[a-f0-9]{32}$/);
  assert.notEqual(profiles.scopedStorageKey('@fitflow/training/v1',id1),profiles.scopedStorageKey('@fitflow/training/v1',id2));
  assert.notEqual(profiles.scopedStorageKey('@fitflow/training/v1',id1),profiles.scopedStorageKey('@fitflow/assistant/v1',id1));
  const p1=await pin.createPinRecord('1111'),p2=await pin.createPinRecord('2222');
  const index={version:1,profiles:[{id:id1,name:'Alex',pin:p1},{id:id2,name:'Sam',pin:p2}],selectedId:id1};
  assert.deepEqual(profiles.decodeLocalProfiles(JSON.stringify(index)),index);
  assert.equal((await pin.checkPin('2222',p1)).ok,false);
  assert.equal((await pin.checkPin('2222',p2)).ok,true);
  assert.throws(()=>profiles.scopedStorageKey('@fitflow/training/v1','../../bad'));
  const assistant=compile('src/utils/assistantConversation.ts',{'./foodDiary':{nutritionTotals:()=>({})}});
  // The assistant module has a value import for foodDiary rather than just a type import.
  const none=assistant.decodeAssistantSnapshot(null);
  assert.equal(none.settings.shareWithCloudflare,false);
  assert.equal(assistant.decodeAssistantSnapshot(JSON.stringify({version:1,data:{settings:{useFitnessContext:true},messages:[]}})).settings.shareWithCloudflare,false);
  const api=compile('worker/index.ts');
  const request=(body,headers={})=>new Request('https://example.workers.dev/api/assistant',{method:'POST',headers:{'content-type':'application/json','origin':'https://example.workers.dev','cf-connecting-ip':'127.0.0.1',...headers},body:JSON.stringify(body)});
  const calls=[];
  const env={AI:{run:async(model,input)=>{calls.push({model,input});return {response:'Your plan can be reviewed based on your logged sets.'};}},ASSETS:{fetch:async()=>new Response('HTML')},CHAT_LIMITER:{limit:async()=>({success:true})}};
  let res=await api.default.fetch(new Request('https://example.workers.dev/api/assistant/health'),env);
  assert.equal((await res.json()).live,true);
  const user={question:'How could I improve this workout?',topic:'Training',settings:{useFitnessContext:true,shareWithCloudflare:false,trainingExperience:'Regular',nutritionExperience:'Regular',explanationDepth:'Balanced'},context:{profile:{name:'Sam',goal:'Build muscle',ageYears:25},completedCount:3},history:[]};
  res=await api.default.fetch(request(user),env);assert.equal(res.status,200);assert.match((await res.json()).answer,/plan can be reviewed/);
  assert.ok(!JSON.stringify(calls[0].input).includes('Sam'));
  res=await api.default.fetch(request({...user,settings:{...user.settings,shareWithCloudflare:true}}),env);assert.equal(res.status,200); assert.ok(JSON.stringify(calls[1].input).includes('Sam'));
  res=await api.default.fetch(request(user,{'origin':'https://bad.example'}),env);assert.equal(res.status,403);
  res=await api.default.fetch(request(user),{...env,AI:null});assert.equal(res.status,503);
  res=await api.default.fetch(request(user),{...env,CHAT_LIMITER:{limit:async()=>({success:false})}});assert.equal(res.status,429);
  console.log('Isolated profiles, distinct PINs, explicit cloud context opt-in, Worker health, live completion, cross-origin rejection and rate limiting passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
