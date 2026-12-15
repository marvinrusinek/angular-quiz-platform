import{Bt as Uw,Lt as Ur,Ot as S,Wn as ge,ci as ue,d as Bw,f as C$1,gi as vo,ir as j,rr as it,si as uV,vr as lo,wi as ze,xr as md}from"./chunk-B2UgnRZx.js";var T=new S(`cdk-dir-doc`,{providedIn:`root`,factory:()=>C$1(Ur)});var E=/^(ar|ckb|dv|he|iw|fa|nqo|ps|sd|ug|ur|yi|.*[-_](Adlm|Arab|Hebr|Nkoo|Rohg|Thaa))(?!.*[-_](Latn|Cyrl)($|-|_))($|-|_)/i;function _(e){let r=e?.toLowerCase()||``;return r===`auto`&&typeof navigator<`u`&&navigator?.language?E.test(navigator.language)?`rtl`:`ltr`:r===`rtl`?`rtl`:`ltr`}var I=(()=>{class e{get value(){return this.valueSignal()}valueSignal=ze(`ltr`);change=new it;constructor(){let n=C$1(T,{optional:!0});if(n){let t=n.body?n.body.dir:null,i=n.documentElement?n.documentElement.dir:null;this.valueSignal.set(_(t||i||`ltr`))}}ngOnDestroy(){this.change.complete()}static ɵfac=function(t){return new(t||e)};static ɵprov=lo({token:e,factory:e.ɵfac})}return e})();var F=(()=>{class e{static ɵfac=function(t){return new(t||e)};static ɵmod=Uw({type:e});static ɵinj=md({})}return e})();var s=new WeakMap;var L=(()=>{class e{_appRef;_injector=C$1(ue);_environmentInjector=C$1(ge);load(n){let t=this._appRef=this._appRef||this._injector.get(vo),i=s.get(t);i||(i={loaders:new Set,refs:[]},s.set(t,i),t.onDestroy(()=>{s.get(t)?.refs.forEach(S=>S.destroy()),s.delete(t)})),i.loaders.has(n)||(i.loaders.add(n),i.refs.push(uV(n,{environmentInjector:this._environmentInjector})))}static ɵfac=function(t){return new(t||e)};static ɵprov=lo({token:e,factory:e.ɵfac})}return e})();var $=(()=>{class e{static ɵfac=function(t){return new(t||e)};static ɵcmp=Bw({type:e,selectors:[[`ng-component`]],exportAs:[`cdkVisuallyHidden`],decls:0,vars:0,template:function(t,i){},styles:[`.cdk-visually-hidden {
  border: 0;
  clip: rect(0 0 0 0);
  height: 1px;
  margin: -1px;
  overflow: hidden;
  padding: 0;
  position: absolute;
  width: 1px;
  white-space: nowrap;
  outline: 0;
  -webkit-appearance: none;
  -moz-appearance: none;
  left: 0;
}
[dir=rtl] .cdk-visually-hidden {
  left: auto;
  right: 0;
}
`],encapsulation:2})}return e})();var d;function x(){if(d===void 0&&(d=null,typeof window<`u`)){let e=window;if(e.trustedTypes!==void 0)try{d=e.trustedTypes.createPolicy(`angular#components`,{createHTML:r=>r})}catch(r){console.error(r)}}return d}function C(e){return x()?.createHTML(e)||e}function q(e,r,n){e.innerHTML=C(n.sanitize(j.HTML,r)||``)}export{L as a,I as i,C as n,q as o,F as r,$ as t};