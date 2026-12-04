import { APP_VERSION } from '../version.js';
import { newId } from './Id.js';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, signInAnonymously, signInWithPopup, GoogleAuthProvider, signInWithCredential, onAuthStateChanged, deleteUser, signOut, setPersistence, inMemoryPersistence } from 'firebase/auth';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { requireAdultServices, requirePrivacyRightsAccess } from '../privacy/AudiencePolicy.js';
import { readLegalAcknowledgement } from '../privacy/LegalPreferences.js';
import { createAttestationReader } from './AppAttestation.js';
import { initializeRuntimeEnvironment } from './RuntimeEnvironment.js';
const emulated=import.meta.env?.DEV&&import.meta.env?.VITE_FIREBASE_EMULATORS==='true';
export const firebaseConfig={projectId:emulated?'demo-neo-glide':'neo-glide-live',appId:'1:288922991366:web:3ea00532b39a7a23a8bc87',apiKey:'AIzaSyDjkuNCmWAIiXZHp80IoZQ6aOqIzBECFGU',authDomain:'neo-glide-live.firebaseapp.com'};
const native=registerPlugin('NeoGlideAuth');
let webAuth;
function webSession(privacyRights = false) {
 if (privacyRights) requirePrivacyRightsAccess(); else requireAdultServices();
 if(!webAuth){const app=initializeApp(firebaseConfig);webAuth=getAuth(app);if(emulated)connectAuthEmulator(webAuth,'http://127.0.0.1:9099',{disableWarnings:true});}
 return webAuth;
}
const nativePlatform=Capacitor.isNativePlatform();
const attestation=createAttestationReader(async()=>emulated?null:nativePlatform?(await native.getAppCheckToken()).token:null);
const describe=user=>user?{uid:user.uid,name:user.displayName||'Guest pilot',anonymous:user.isAnonymous,providers:user.providerData.map(p=>p.providerId)}:null;
let webCandidate, candidateAuth, candidateApp;
async function clearWebCandidate() {
 const auth = candidateAuth, app = candidateApp;
 webCandidate = candidateAuth = candidateApp = null;
 try { if (auth) await signOut(auth); }
 finally { if (app) await deleteApp(app); }
}
export const identity={
 async restoreForPrivacyRights() {
  requirePrivacyRightsAccess();
  if (nativePlatform) return (await native.restoreSession()).user || null;
  const session = webSession(true);
  await session.authStateReady();
  return describe(session.currentUser);
 },
 async tokenForPrivacyRights() {
  requirePrivacyRightsAccess();
  return nativePlatform ? (await native.getIdToken()).token : webSession(true).currentUser?.getIdToken();
 },
 async clearForPrivacyRights() {
  requirePrivacyRightsAccess();
  if (nativePlatform) return native.signOut();
  await clearWebCandidate(); return webAuth?.signOut();
 },
 async playerProfile() { requireAdultServices(); return nativePlatform ? native.getPlayerProfile() : {}; },
 async restore() {
  requireAdultServices();
  if(nativePlatform)return (await native.restoreSession()).user||null;
  const webAuth=webSession();
  await new Promise(resolve=>{const remove=onAuthStateChanged(webAuth,()=>{remove();resolve();});});
  return describe(webAuth.currentUser);
 },
 async guest() {requireAdultServices();if(nativePlatform)return (await native.signInGuest()).user;return describe((await signInAnonymously(webSession())).user);},
 async token() {requireAdultServices();if(nativePlatform)return (await native.getIdToken()).token;return webSession().currentUser?.getIdToken();},
 async begin(provider='google') {
  requireAdultServices();
  if(nativePlatform)return native.beginSignIn({provider});
  if(provider!=='google')throw new Error('Game Center is available in the iOS app.');
  await clearWebCandidate();
  candidateApp=initializeApp(firebaseConfig,`candidate-${newId()}`);
  candidateAuth=getAuth(candidateApp);
  try {
   await setPersistence(candidateAuth,inMemoryPersistence);
   if(emulated)connectAuthEmulator(candidateAuth,'http://127.0.0.1:9099',{disableWarnings:true});
   const p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
   const result=await signInWithPopup(candidateAuth,p);webCandidate=GoogleAuthProvider.credentialFromResult(result);
   return {user:describe(result.user),token:await result.user.getIdToken()};
  } catch (error) { await clearWebCandidate(); throw error; }
 },
 async commit() {requireAdultServices();if(nativePlatform)return (await native.commitSignIn()).user;if(!webCandidate)throw new Error('Sign in again.');const result=await signInWithCredential(webSession(),webCandidate);await clearWebCandidate();return describe(result.user);},
 async auto() {requireAdultServices();if(!nativePlatform)return null;return native.autoSignIn();},
 async clear() {requireAdultServices();if(nativePlatform)return native.signOut();await clearWebCandidate();return webAuth?.signOut();},
 async remove() {requireAdultServices();if(nativePlatform)return native.deleteAccount();const session=webSession();if(session.currentUser)await deleteUser(session.currentUser);await clearWebCandidate();},
 platform:Capacitor.getPlatform()
};
export async function callServer(action,body={},tokenOverride) {
 const privacyRights = action === 'deleteAccount';
 if (privacyRights) requirePrivacyRightsAccess(); else requireAdultServices();
 const environment=await initializeRuntimeEnvironment({ privacyRights });
 if(environment==='Xcode')throw new Error('Local StoreKit testing cannot connect to the live game.');
 const token=tokenOverride||await (privacyRights ? identity.tokenForPrivacyRights() : identity.token());if(!token)throw new Error('Connect your account to sync.');
 const functionName=environment==='Sandbox'?'apiSandbox':'api';
 const officialBase=`https://europe-west3-neo-glide-live.cloudfunctions.net/${functionName}`;
 const base=emulated?`http://127.0.0.1:5001/demo-neo-glide/europe-west3/${functionName}`:nativePlatform?officialBase:import.meta.env?.VITE_EVENTS_API_URL||officialBase;
 const appToken=await attestation();
 const headers={'Content-Type':'application/json',Authorization:`Bearer ${token}`};
 if(appToken)headers['X-Firebase-AppCheck']=appToken;
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
 const legalAcknowledgement = action === 'sync' ? readLegalAcknowledgement() : null;
 let response;try{response=await fetch(`${base}/${action}`,{method:'POST',headers,body:JSON.stringify({...body,...(legalAcknowledgement ? { legalAcknowledgement } : {}),version:APP_VERSION,economyProtocol:1}),signal:controller.signal});}finally{clearTimeout(timeout);}
 if(!response.headers.get('content-type')?.includes('application/json'))throw new Error('Cloud service is unavailable. Your local progress is safe.');
 const data=await response.json();if(!response.ok)throw Object.assign(new Error(data.error||'Sync unavailable.'),{status:response.status,code:data.code});if(data.environment&&data.environment!==environment)throw new Error('App environment does not match the cloud service.');return data;
}
