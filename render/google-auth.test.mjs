import assert from 'node:assert/strict'
import { googleAvailable, startGoogle, finishGoogleReturn } from '../app/google-auth.mjs'
const cfg={url:'https://example.supabase.co',key:'publishable'}
assert(await googleAvailable(cfg,async(url,options)=>{assert.equal(url,cfg.url+'/auth/v1/settings');assert.equal(options.headers.apikey,cfg.key);return Response.json({external:{google:true}})}))
assert.equal(await googleAvailable(cfg,async()=>Response.json({external:{google:false}})),false)
assert.equal(await googleAvailable(cfg,async()=>{throw Error('offline')}),false)
const map=new Map(),storage={setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k),removeItem:k=>map.delete(k)}
let options,redirect
await startGoogle({signInWithOAuth:async o=>{options=o;return {error:null}}},{origin:'https://www.chipswithchai.com',search:'?table=ABC1234'},storage)
assert.equal(options.provider,'google');assert.equal(options.options.redirectTo,'https://www.chipswithchai.com/')
assert(!options.options.scopes,'Only provider default identity scopes are requested')
assert(finishGoogleReturn({search:'?code=auth-code',hash:''},{replaceState:(_,__,url)=>redirect=url},storage))
assert.equal(redirect,'/?table=ABC1234');assert.equal(map.size,0)
await assert.rejects(startGoogle({signInWithOAuth:async()=>({error:Error('disabled')})},{origin:'https://www.chipswithchai.com',search:''},storage))
assert.equal(map.size,0)
await startGoogle({signInWithOAuth:async()=>({error:null})},{origin:'https://www.chipswithchai.com',search:'?table=https://evil.example'},storage)
assert(finishGoogleReturn({search:'',hash:'#error=access_denied'},{replaceState:(_,__,url)=>redirect=url},storage))
assert.equal(redirect,'/')
console.log('Google provider availability, login options, safe room return and cancellation passed')
