import test from 'node:test';
import assert from 'node:assert/strict';
import { scopedStorage, runtimeRealm } from '../src/account/RuntimeRealm.js';
import { retainOnlineSaveForLocalPlay, retainedOnlineSaves } from '../src/account/LocalPlayMode.js';
import { initializeRuntimeEnvironment } from '../src/account/RuntimeEnvironment.js';
import { onlineServicesAllowed } from '../src/privacy/AudiencePolicy.js';

function fixture(environments) {
 const map=new Map([['neo_glide_audience_v1','{"version":1,"group":"adult"}']]);
 const storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,String(value)),removeItem:key=>map.delete(key),get length(){return map.size;},key:index=>[...map.keys()][index]??null};
 for(const environment of environments){
  const source=scopedStorage(storage,environment),owner=`pilot-${environment}`;
  source.setItem('neo_glide_accounts_v1',JSON.stringify({owner,guest:'device-guest'}));
  source.setItem(`neo_glide_profile:${owner}`,JSON.stringify({economyVersion:1,data:{neon_glide_wallet_v3:JSON.stringify({version:3,balance:environment==='Sandbox'?2220110:12345})},revision:9,updatedAt:Date.now()}));
 }
 return storage;
}
test('privacy gating retains separate live/test caches and never overwrites either online bank',()=>{
 const storage=fixture(['Production','Sandbox']);
 const before=retainedOnlineSaves(storage);
 assert.equal(before.length,2);assert.equal(retainOnlineSaveForLocalPlay(storage),'Legacy-Production');
 const offline=scopedStorage(storage,'Legacy-Production');
 const metadata=JSON.parse(offline.getItem('neo_glide_accounts_v1'));
 const key=`neo_glide_profile:${metadata.owner}`;
 const local=JSON.parse(offline.getItem(key));local.data.neon_glide_wallet_v3='{"version":3,"balance":999}';offline.setItem(key,JSON.stringify(local));
 assert.equal(retainOnlineSaveForLocalPlay(storage),'Legacy-Production');
 assert.equal(JSON.parse(offline.getItem(key)).data.neon_glide_wallet_v3,local.data.neon_glide_wallet_v3);
 assert.deepEqual(retainedOnlineSaves(storage),before,'Offline play must not edit the authenticated caches or merge test credits');
});
test('a test-bank-only installation can open its retained local progress without contacting identity, stores or the server',async()=>{
 globalThis.localStorage=fixture(['Sandbox']);
 const before=retainedOnlineSaves(localStorage);
 const fetch=globalThis.fetch;let requests=0;
 globalThis.fetch=async()=>{requests++;throw Error('Unexpected network');};
 try{
  assert.equal(await initializeRuntimeEnvironment(),'Legacy-Sandbox');assert.equal(runtimeRealm(),'Legacy-Sandbox');
  assert.equal(onlineServicesAllowed(),false);assert.equal(requests,0);
  const local=scopedStorage(localStorage,'Legacy-Sandbox'),meta=JSON.parse(local.getItem('neo_glide_accounts_v1'));
  const save=JSON.parse(local.getItem(`neo_glide_profile:${meta.owner}`));
  assert.equal(JSON.parse(save.data.neon_glide_wallet_v3).balance,2220110);
  assert.deepEqual(retainedOnlineSaves(localStorage),before);
 }finally{globalThis.fetch=fetch;}
});
