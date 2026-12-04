import { Capacitor, registerPlugin } from '@capacitor/core';
import { configureRuntimeRealm, runtimeRealm } from './RuntimeRealm.js';
import { onlineServicesAllowed,requirePrivacyRightsAccess } from '../privacy/AudiencePolicy.js';
import { localPlaySelection, retainOnlineSaveForLocalPlay } from './LocalPlayMode.js';
import { enableOnlineEconomy } from './OnlineEconomyMode.js';
const native=registerPlugin('NeoGlideAuth');
let pending;
export function initializeRuntimeEnvironment({ privacyRights = false } = {}) {
 if (privacyRights) {
  requirePrivacyRightsAccess();
  // Rights access verifies only the endpoint realm. It must not activate an
  // online game bank or change an already selected local archive's realm.
  return Promise.resolve().then(async()=>{
   const environment=Capacitor.isNativePlatform()?(await native.getRuntimeEnvironment()).environment:'Production';
   if(!['Production','Sandbox','Xcode'].includes(environment))throw new Error('App environment could not be verified.');
   return environment;
  });
 }
 const local=localPlaySelection();
 if(local){const environment=`Legacy-${local.environment}`;configureRuntimeRealm(environment);enableOnlineEconomy(false);return Promise.resolve(environment);}
 if(!onlineServicesAllowed()){
  const retained=retainOnlineSaveForLocalPlay();
  if(retained){configureRuntimeRealm(retained);enableOnlineEconomy(false);return Promise.resolve(retained);}
  return Promise.resolve('Production');
 }
 if(pending)return pending;
 pending=Promise.resolve().then(async()=>{
  const environment=Capacitor.isNativePlatform()?(await native.getRuntimeEnvironment()).environment:'Production';
  configureRuntimeRealm(environment);enableOnlineEconomy(environment!=='Xcode');return runtimeRealm();
 }).catch(error=>{pending=null;throw error;});
 return pending;
}
