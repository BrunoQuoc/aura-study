/* Keep the pre-account app's local data separate from current learner records. */
(() => {
 "use strict";
 let native;
 try { native = window.localStorage; void native.length; } catch (_) {}
 const memory = new Map();
 const prefix = "aura_classic_20261028:";
 const matching = () => native
  ? Array.from({length:native.length},(_,i)=>native.key(i))
     .filter(k=>k?.startsWith(prefix)).map(k=>k.slice(prefix.length))
  : [...memory.keys()];
 const api = {
  get length() { return matching().length; },
  key(i) { return matching()[i] ?? null; },
  getItem(k) { return native ? native.getItem(prefix+k) : memory.get(String(k)) ?? null; },
  setItem(k,v) { if(native)native.setItem(prefix+k,String(v));else memory.set(String(k),String(v)); },
  removeItem(k) { if(native)native.removeItem(prefix+k);else memory.delete(String(k)); },
  clear() { for(const k of matching()) api.removeItem(k); },
 };
 Object.defineProperty(window,"localStorage",{value:Object.freeze(api),configurable:false,writable:false});
 window.AURA_CLASSIC_READY=true;
})();
