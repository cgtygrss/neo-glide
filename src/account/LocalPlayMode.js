import { scopedStorage } from './RuntimeRealm.js';
const key='neo_glide_local_play_v1';
export function retainedOnlineSaves(storage=globalThis.localStorage) {
 const saves=[];
 for(const environment of ['Production','Sandbox'])try{
  const source=scopedStorage(storage,environment),meta=JSON.parse(source.getItem('neo_glide_accounts_v1')||'null');
  const owner=meta?.owner;
  if(typeof owner!=='string'||!/^[A-Za-z0-9_-]{1,200}$/.test(owner))continue;
  const profile=JSON.parse(source.getItem(`neo_glide_profile:${owner}`)||'null');
  if(profile?.economyVersion===1&&profile.data&&typeof profile.data==='object'&&!Array.isArray(profile.data))saves.push({owner,environment,profile});
 }catch{/* An unreadable cache must not enable a connection or remove another save. */}
 return saves;
}
export function retainOnlineSaveForLocalPlay(storage=globalThis.localStorage) {
 const existing=localPlaySelection(storage);
 if(existing)return `Legacy-${existing.environment}`;
 // Preserve the prior default (live game) if both banks exist. The Account
 // screen can open either separate local copy; never add their balances.
 const saved=retainedOnlineSaves(storage)[0];
 return saved?selectLocalPlay(saved.owner,saved.environment,saved.profile,storage):null;
}
export function localPlaySelection(storage=globalThis.localStorage) {
 try{const value=JSON.parse(storage?.getItem(key)||'null');return value&&['Production','Sandbox','Xcode'].includes(value.environment)&&typeof value.owner==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(value.owner)?value:null;}catch{return null;}
}
export function selectLocalPlay(owner,environment,profile,storage=localStorage) {
 if(!profile?.data||typeof profile.data!=='object')throw new Error('Previous save is unavailable.');
 const selection={owner,environment};
 if(!['Production','Sandbox','Xcode'].includes(environment)||typeof owner!=='string'||!/^[A-Za-z0-9_-]{1,200}$/.test(owner))throw new Error('Previous save could not be selected.');
 const target=scopedStorage(storage,`Legacy-${environment}`),localOwner=`legacy-${owner}`;
 if(!target.getItem(`neo_glide_profile:${localOwner}`))target.setItem(`neo_glide_profile:${localOwner}`,JSON.stringify({...profile,revision:0,dirty:false}));
 target.setItem('neo_glide_accounts_v1',JSON.stringify({owner:localOwner,guest:localOwner,imported:true,boundGuests:{[localOwner]:owner}}));
 storage.setItem(key,JSON.stringify(selection));
 return `Legacy-${environment}`;
}
export function returnToOnline(storage=localStorage) {storage.removeItem(key);}
