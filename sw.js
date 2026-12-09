'use strict';
const CACHE='cupissa-sitiocotizador-v3-20261208';
const ROOT=new URL('./',self.location.href);
const files=['./','index.html','styles.css','app.js','tarifas.json','manifest.webmanifest','icons/logo.svg','icons/cupissa.png','icons/icon-192.png','icons/icon-512.png'].map(p=>new URL(p,ROOT).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cupissa-sitiocotizador-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.origin!==ROOT.origin||(!url.pathname.startsWith(ROOT.pathname)&&url.pathname!=='/assets/data/domicilios.json'))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{const r=await fetch(e.request);if(r.ok){await cache.put(e.request,r.clone());return r;}const old=await cache.match(e.request);return old||r;}
  catch{const old=await cache.match(e.request);if(old)return old;if(e.request.mode==='navigate')return (await cache.match(new URL('index.html',ROOT).href))||Response.error();return Response.error();}
 })());
});
