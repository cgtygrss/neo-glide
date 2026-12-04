import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { verifiedProcessingFixture, seedLegalAcknowledgement } from './helpers/PrivacyFixture.js';
verifiedProcessingFixture();
globalThis.authSessionTest = { apps: new Map(), auth: new Map(), calls: [], failPopup: false };
const mockUser = `({uid:'existing-pilot',displayName:'Test pilot',isAnonymous:false,providerData:[{providerId:'google.com'}],getIdToken:async()=>'software-test-token'})`;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (['firebase/app', 'firebase/auth'].includes(specifier)) return { url: 'software-test:' + specifier, shortCircuit: true };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === 'software-test:firebase/app') return { format: 'module', shortCircuit: true, source: `
      export function initializeApp(config,name='primary'){const app={name};globalThis.authSessionTest.apps.set(name,app);return app;}
      export async function deleteApp(app){globalThis.authSessionTest.calls.push(['deleteApp',app.name]);globalThis.authSessionTest.apps.delete(app.name);globalThis.authSessionTest.auth.delete(app.name);}
    ` };
    if (url === 'software-test:firebase/auth') return { format: 'module', shortCircuit: true, source: `
      export const inMemoryPersistence={type:'memory'};
      export function getAuth(app){let auth=globalThis.authSessionTest.auth.get(app.name);if(!auth){auth={name:app.name,currentUser:null,authStateReady:async()=>{},signOut:async()=>signOut(auth)};globalThis.authSessionTest.auth.set(app.name,auth);}return auth;}
      export async function setPersistence(auth,persistence){if(globalThis.authSessionTest.failPersistence)throw Error('Persistence unavailable');auth.persistence=persistence;globalThis.authSessionTest.calls.push(['persistence',auth.name,persistence.type]);}
      export function connectAuthEmulator(){}
      export class GoogleAuthProvider{setCustomParameters(){} static credentialFromResult(){return {testCredential:true};}}
      export async function signInWithPopup(auth){if(auth.persistence!==inMemoryPersistence)throw Error('Candidate must not persist tokens');globalThis.authSessionTest.calls.push(['popup',auth.name]);if(globalThis.authSessionTest.failPopup)throw Error('Popup cancelled');auth.currentUser=${mockUser};return {user:auth.currentUser};}
      export async function signInWithCredential(auth){auth.currentUser=${mockUser};globalThis.authSessionTest.calls.push(['commit',auth.name]);return {user:auth.currentUser};}
      export async function signInAnonymously(){throw Error('A privacy request must not create an account');}
      export function onAuthStateChanged(auth,callback){queueMicrotask(callback);return ()=>{};}
      export async function signOut(auth){globalThis.authSessionTest.calls.push(['signOut',auth.name]);auth.currentUser=null;}
      export async function deleteUser(){}
    ` };
    return nextLoad(url, context);
  },
});
const { identity } = await import('../src/account/FirebaseClient.js');
const state = globalThis.authSessionTest;
const fixture = () => {
  const map = new Map([['neo_glide_audience_v1', '{"version":1,"group":"adult"}']]);
  globalThis.localStorage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) };
  seedLegalAcknowledgement(); state.calls.length = 0; state.failPopup = false; state.failPersistence = false;
};
const candidates = () => [...state.apps.keys()].filter(name => name.startsWith('candidate-'));

test('candidate web authentication is in memory and removed after committing to the primary account', async () => {
  fixture(); await identity.begin('google'); assert.equal(candidates().length, 1);
  const candidate = candidates()[0];
  assert.equal(state.auth.get(candidate).persistence.type, 'memory');
  const user = await identity.commit(); assert.equal(user.uid, 'existing-pilot');
  assert.deepEqual(candidates(), []); assert.equal(state.auth.get('primary').currentUser.uid, user.uid);
  assert.ok(state.calls.some(([action, name]) => action === 'signOut' && name === candidate));
});
test('replacing or clearing a candidate cannot leave another persisted secondary session', async () => {
  fixture(); await identity.begin(); const old = candidates()[0];
  await identity.begin(); assert.equal(candidates().length, 1); assert.notEqual(candidates()[0], old);
  assert.ok(state.calls.some(([action, name]) => action === 'deleteApp' && name === old));
  await identity.clear(); assert.deepEqual(candidates(), []); assert.equal(state.auth.get('primary').currentUser, null);
});
test('cancelled sign-in cleans up the candidate while existing-account rights remain independent of new terms', async () => {
  fixture(); await identity.begin(); await identity.commit();
  state.failPopup = true; await assert.rejects(identity.begin(), /Popup cancelled/); assert.deepEqual(candidates(), []);
  localStorage.removeItem('neo_glide_legal_acknowledgement_v1');
  await assert.rejects(identity.restore(), /family play/);
  assert.equal((await identity.restoreForPrivacyRights()).uid, 'existing-pilot');
  assert.equal(await identity.tokenForPrivacyRights(), 'software-test-token');
  await identity.clearForPrivacyRights(); assert.equal(state.auth.get('primary').currentUser, null);
});
test('persistence setup failure removes the secondary app before opening any popup', async () => {
  fixture(); state.failPersistence = true;
  await assert.rejects(identity.begin(), /Persistence unavailable/);
  assert.deepEqual(candidates(), []);
  assert.equal(state.calls.some(([action]) => action === 'popup'), false);
});
test('rights access without new terms preserves the selected local game bank', async () => {
  fixture(); localStorage.removeItem('neo_glide_legal_acknowledgement_v1');
  const { configureRuntimeRealm, runtimeRealm } = await import('../src/account/RuntimeRealm.js');
  const { initializeRuntimeEnvironment } = await import('../src/account/RuntimeEnvironment.js');
  configureRuntimeRealm('Legacy-Sandbox');
  assert.equal(await initializeRuntimeEnvironment({ privacyRights: true }), 'Production');
  assert.equal(runtimeRealm(), 'Legacy-Sandbox');
  assert.equal(localStorage.getItem('neo_glide_legal_acknowledgement_v1'), null);
});
