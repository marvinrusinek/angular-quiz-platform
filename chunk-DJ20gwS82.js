import{A as HC,At as Sg,B as JE,Bn as fg,Br as pb,Bt as Uw,Ci as zC,Cr as mm,Ct as Rb,D as Gw,Dt as Rt,Er as mt,F as Ht,Fn as em,G as Jl,Gn as gg,Ht as VC,Jn as hE,Kr as qy,L as Ie,Ln as et,Lr as os,Mi as x,N as HT,Ni as y,Nr as nu,Nt as UC,Ot as S,P as Hs,Pn as eV,Rn as eu,Tt as Rg,V as Ja,W as Jj,Wr as qT,Wt as VT,Xn as hg,Yt as WT,_r as lm,a as AE,ar as jC,b as FT,br as ly,ci as ue,d as Bw,dr as kT,en as XC,er as iV,f as C,fi as uy,in as Xl,it as Mg,jt as Tb,lr as jt,lt as Ng,nr as im,pi as vI,pr as kg,qn as gy,sr as jd,t as $C,vr as lo,w as GC,wi as ze,wt as Re,x as Fd,xr as md,z as JC}from"./chunk-B2UgnRZx.js";import{r as F}from"./chunk-BH8s-deZ.js";import{g as gs,r as Cr,s as Or}from"./chunk-dwqJxwMU.js";import{C as Vc,D as Zc,E as Yc,I as iu,W as ou,Y as tu,c as G,d as H,f as Jc,g as Rs,h as Qc,p as Kc,q as ru,r as Aa,t as $t,w as Wc}from"./chunk-RSxzNZsp.js";import{n as f}from"./chunk-CUW8gg9I.js";import"./chunk-BWPJfO0X.js";import{r as P,t as $}from"./chunk-By6izAXp.js";import"./chunk-Dd5FkMLM.js";import{i as R,o as st}from"./chunk-zqMmgxmG.js";import{a as n,i,r as c,t as S$1}from"./chunk-C_tKL9tI.js";import{t as _}from"./chunk-Du0L4fKN.js";import"./chunk-BAVFI2li.js";import"./chunk-PR0s9dMX.js";import{c as Se}from"./chunk-BGvRzAu5.js";import{s as y$1}from"./chunk-bLrNLsg_.js";import{r as Bt}from"./chunk-CmRW9k92.js";import{M as Ct,N as Hr,Ot as Z,Q as xt,R as U,St as P$1,V as _e,Y as v,_ as Q,bt as H$1,k as E,kt as q,n as C$1,nt as B,o as yt,r as Q$1,s as Yt,t as L,ut as z,vt as $$1,z as Y}from"./main-KJAD4BMS.js";import{t as I}from"./chunk-BRPhKWzr.js";import"./chunk-CvMDP_Ky.js";import{a as Ce,c as G$1,n as me,o as j,s as qe}from"./chunk-i6HhrfoD.js";import"./chunk-Cs5l1fTm.js";import{i as gt}from"./chunk-B25llx4X.js";import{t as R$1}from"./chunk-hYsE_oxv2.js";import{c as v$1,s as k}from"./chunk-C6LDyvNR2.js";import{t as a}from"./chunk-C6utVub52.js";import{n as S$2}from"./chunk-BGSZBB8g2.js";import{t as N}from"./chunk-B7MWVaKX2.js";var Ze=(()=>{class i{static ɵfac=function(e){return new(e||i)};static ɵmod=Uw({type:i});static ɵinj=md({imports:[S$2,Bt,F]})}return i})();var Xe=(()=>{class i{constructor(){this.selectedOptionService=C(xt),this.injector=C(ue)}buildAnalysis(t){let e=this.resolveQuizId();return(t??[]).map((n,o)=>{let a=n.options??[],l=this.getSelectedOptions(a,o),M=l.map(u=>v(u.text)),w=n.questionText??``,g=this.authorizedReveal(e,w),N=g?g.correctOptionTexts.map(u=>v(u)):[],it=N.length>0&&N.every(u=>M.includes(u)),nt=N.map(u=>a.find(ot=>v(ot.text??``)===u)).map(u=>u?.optionId!=null?String(u.optionId):``).filter(u=>u.length>0);return{questionIndex:o,questionText:w,wasCorrect:it,selectedOptionIds:l.map(u=>u.optionId).filter(u=>u.length>0),correctOptionIds:nt,selectedOptionTexts:l.map(u=>u.text),correctOptionTexts:g?[...g.correctOptionTexts]:N,explanation:g?g.explanation:null}})}isIncomplete(t,e){return!t||!e?!1:this.tryGet(Y)?.verdictFor(t,e).phase===`incomplete`}authorizedReveal(t,e){if(!t||!e)return null;let n=this.tryGet(Y);if(!n)return null;let o=n.verdictFor(t,e);return o.phase!==`resolved`&&o.phase!==`expired`||o.correctOptionTexts.length===0?null:{correctOptionTexts:o.correctOptionTexts,explanation:o.explanation}}tryGet(t){try{return this.injector.get(t,null)}catch(e){return null}}resolveQuizId(){let e=this.tryGet(U)?.quizId;return typeof e==`string`&&e.length>0?e:void 0}getSelectedOptions(t,e){let n=this.selectedOptionService.rawSelectionsMap.get(e);return(n&&n.length>0?n:this.selectedOptionService.selectedOptionsMap.get(e)??[]).map(a=>{let l=this.matchOption(t,a);return{text:a.text||(l>=0?t[l]?.text:``)||``,optionId:l>=0&&t[l]?.optionId!=null?String(t[l].optionId):a.optionId!=null?String(a.optionId):``}}).filter(a=>a.text.length>0)}matchOption(t,e){let n=t.findIndex(o=>o.optionId!=null&&e.optionId!=null&&e.optionId!==-1&&String(o.optionId)===String(e.optionId));return n===-1&&e.text&&(n=t.findIndex(o=>o.text===e.text)),n===-1&&typeof e.optionId==`number`&&e.optionId>=0&&e.optionId<t.length&&(n=e.optionId),n}static{this.ɵfac=function(e){return new(e||i)}}static{this.ɵprov=lo({token:i,factory:i.ɵfac})}}return i})();var hi=2;var _i=3;var ui=50;var Ut=i=>(i.explanation??``).trim().length>0||(i.correctOptionTexts?.length??0)>0;var Ke=(()=>{class i{constructor(){this.attempts=C(B)}pending(t,e){let n=new Set,o=[];for(let a of e){let l=a.questionText??``,M=v(l);if(!l||n.has(M)||Ut(a))continue;n.add(M);let w=this.attempts.issuedDeadline(t,l);w!==null&&o.push({questionText:l,deadlineMs:w})}return o.sort((a,l)=>a.deadlineMs-l.deadlineMs)}skipped(t,e){let n=new Set;for(let o of e){let a=o.questionText??``;!a||Ut(o)||n.add(v(a))}return n}reviewSkipped(t,e){let n=this.skipped(t,e);return n.size===0||!this.attempts.canReview(t)?jt:ly(()=>this.attempts.review(t)).pipe(et(o=>Re(o.questions.filter(a=>n.has(v(a.questionText))))),mt(o=>({questionText:o.questionText,correctOptionTexts:[...o.correctOptionTexts],explanation:o.explanation})),Hs(()=>jt))}reveals(t,e){return uy(this.revealsWithReceipts(t,e),this.reviewSkipped(t,e))}revealsWithReceipts(t,e){return Re(this.pending(t,e)).pipe(et(n=>ly(()=>{let o=n.deadlineMs-Date.now();return Ht(o>0?o+ui:0)}).pipe(et(()=>this.fetchOne(t,n.questionText))),hi))}fetchOne(t,e){return ly(()=>this.attempts.revealIssued(t,e)).pipe(qy({count:_i,delay:n=>n instanceof z?Ht(n.retryAfterMs):gy(()=>n)}),mt(n=>({questionText:e,correctOptionTexts:[...n.correctOptionTexts],explanation:n.explanation})),Hs(()=>jt))}static{this.ɵfac=function(e){return new(e||i)}}static{this.ɵprov=lo({token:i,factory:i.ɵfac})}}return i})();function qt(i,d,t){return d.size===0?i:i.map(e=>{if(Ut(e))return e;let n=v(e.questionText??``),o=d.get(n);if(!o)return e;let a=t[e.questionIndex],l=a&&v(a.questionText??``)===n?a:t.find(g=>v(g.questionText??``)===n);if(!l||o.correctOptionTexts.length===0)return e;let M=l.options??[],w=o.correctOptionTexts.map(g=>M.find(N=>v(N.text??``)===v(g)));return w.some(g=>!g)?e:y(x({},e),{correctOptionTexts:[...o.correctOptionTexts],correctOptionIds:w.map(g=>g?.optionId!=null?String(g.optionId):``).filter(g=>g.length>0),explanation:o.explanation})})}var gi=(i,d)=>d.id;function fi(i,d){if(i&1&&(Xl(0,`span`,7),pb(1),eu()),i&2){let t=FT().$implicit;JE(),nu(` `,t.icon,` `)}}function bi(i,d){if(i&1&&(Xl(0,`li`,5)(1,`span`,6),$C(2,fi,2,1,`span`,7),pb(3),eu(),Xl(4,`span`,8),pb(5),eu()()),i&2){let t=d.$implicit;JE(2),UC(t.icon?2:-1),JE(),nu(` `,t.name,` `),JE(2),mm(t.description)}}function xi(i,d){if(i&1&&(Xl(0,`section`,1)(1,`h2`,2)(2,`span`,3),pb(3,` 🏆 `),eu(),kg(4),kT(5,0),JC(),eu(),Xl(6,`ul`,4),GC(7,bi,6,3,`li`,5,gi),eu()()),i&2){let t=FT();JE(7),zC(t.achievements())}}var We=(()=>{class i{constructor(){this.achievements=Jj([])}static{this.ɵfac=function(e){return new(e||i)}}static{this.ɵcmp=Bw({type:i,selectors:[[`aqp-achievement-unlocked`]],inputs:{achievements:[1,`achievements`]},decls:1,vars:1,consts:()=>{let t;return t=$localize`Achievement Unlocked`,[t,[`role`,`status`,`aria-live`,`polite`,1,`achievement-unlocked`],[1,`achievement-unlocked__heading`],[`aria-hidden`,`true`,1,`achievement-unlocked__icon`],[1,`achievement-unlocked__list`],[1,`achievement-unlocked__item`],[1,`achievement-unlocked__name`],[`aria-hidden`,`true`,1,`achievement-unlocked__emoji`],[1,`achievement-unlocked__desc`]]},template:function(e,n){e&1&&$C(0,xi,9,0,`section`,1),e&2&&UC(n.achievements().length>0?0:-1)},styles:[`.achievement-unlocked[_ngcontent-%COMP%]{max-width:640px;margin:22px auto 8px;padding:14px 18px;border:1px solid var(--%NS%border-color, #e0e0e0);border-left:4px solid #f5a623;border-radius:10px;background:var(--%NS%bg-secondary, #f5f5f5);box-sizing:border-box}.achievement-unlocked__heading[_ngcontent-%COMP%]{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:15px;font-weight:700;color:var(--%NS%text-primary, #212121)}.achievement-unlocked__icon[_ngcontent-%COMP%]{font-size:18px;line-height:1}.achievement-unlocked__list[_ngcontent-%COMP%]{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.achievement-unlocked__item[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:2px}.achievement-unlocked__name[_ngcontent-%COMP%]{font-size:14px;font-weight:600;color:var(--%NS%text-primary, #212121)}.achievement-unlocked__emoji[_ngcontent-%COMP%]{margin-right:4px}.achievement-unlocked__desc[_ngcontent-%COMP%]{font-size:13px;line-height:1.5;color:var(--%NS%text-secondary, #555555)}@media(max-width:600px){.achievement-unlocked[_ngcontent-%COMP%]{margin:18px 8px 8px;padding:12px 14px}}`]})}}return i})();function vi(i,d){if(i&1&&(os(0,`section`,0)(1,`div`,1)(2,`div`,2)(3,`div`,3)(4,`span`,4),pb(5,`💡`),Jl(),pb(6),Jl(),os(7,`p`,5),pb(8),Jl()(),Sg(9,`span`,6),Jl()()),i&2){let t=FT();JE(6),nu(` `,t.label,` `),JE(2),mm(d),JE(),Ng(`aqpIntroExposedText`,t.exposedText())}}var Ye=(()=>{class i{constructor(){this.facts=Jj(),this.label=$localize`Angular Fact`,this.exposedText=Rt(()=>{let t=this.fact();return t?$localize`${this.label}. ${t}`:``}),this.fact=Rt(()=>{let t=this.facts();return!t||t.length===0?null:t[Math.floor(Math.random()*t.length)]})}static{this.ɵfac=function(e){return new(e||i)}}static{this.ɵcmp=Bw({type:i,selectors:[[`aqp-quiz-fact`]],inputs:{facts:[1,`facts`]},decls:1,vars:1,consts:[[1,`quiz-fact`],[`role`,`group`,1,`quiz-fact__group`],[`data-intro-visible`,``,`aria-hidden`,`true`,1,`quiz-fact__visible`],[1,`quiz-fact__heading`],[1,`quiz-fact__icon`],[`data-intro-font-ref`,``,1,`quiz-fact__text`],[`exposedTextMode`,`cover`,`exposedTextBox`,`group`,3,`aqpIntroExposedText`]],template:function(e,n){if(e&1&&$C(0,vi,10,3,`section`,0),e&2){let o;UC((o=n.fact())?0:-1,o)}},dependencies:[L],styles:[`.quiz-fact[_ngcontent-%COMP%]{max-width:640px;margin:22px auto 8px;padding:14px 18px;border:1px solid var(--%NS%border-color, #e0e0e0);border-left:4px solid var(--%NS%text-link, #3b98fd);border-radius:10px;background:var(--%NS%bg-secondary, #f5f5f5);box-sizing:border-box}.quiz-fact__group[_ngcontent-%COMP%]{position:relative}.quiz-fact__visible[_ngcontent-%COMP%]{display:contents}.quiz-fact__heading[_ngcontent-%COMP%]{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:15px;font-weight:700;color:var(--%NS%text-primary, #212121)}.quiz-fact__icon[_ngcontent-%COMP%]{font-size:18px;line-height:1}.quiz-fact__text[_ngcontent-%COMP%]{margin:0;font-size:14px;line-height:1.5;color:var(--%NS%text-secondary, #555555)}@media(max-width:600px){.quiz-fact[_ngcontent-%COMP%]{margin:18px 8px 8px;padding:12px 14px}}`]})}}return i})();var Je=(()=>{class i{static ɵfac=function(e){return new(e||i)};static ɵmod=Uw({type:i});static ɵinj=md({imports:[F]})}return i})();var ti=(()=>{class i{static ɵfac=function(e){return new(e||i)};static ɵmod=Uw({type:i});static ɵinj=md({imports:[F]})}return i})();var Si=[`*`];var yi=`.mdc-list {
  margin: 0;
  padding: 8px 0;
  list-style-type: none;
}
.mdc-list:focus {
  outline: none;
}

.mdc-list-item {
  display: flex;
  position: relative;
  justify-content: flex-start;
  overflow: hidden;
  padding: 0;
  align-items: stretch;
  cursor: pointer;
  padding-left: 16px;
  padding-right: 16px;
  background-color: var(--%NS%mat-list-list-item-container-color, transparent);
  border-radius: var(--%NS%mat-list-list-item-container-shape, var(--%NS%mat-sys-corner-none));
}
.mdc-list-item.mdc-list-item--selected {
  background-color: var(--%NS%mat-list-list-item-selected-container-color);
}
.mdc-list-item:focus {
  outline: 0;
}
.mdc-list-item.mdc-list-item--disabled {
  cursor: auto;
}
.mdc-list-item.mdc-list-item--with-one-line {
  height: var(--%NS%mat-list-list-item-one-line-container-height, 48px);
}
.mdc-list-item.mdc-list-item--with-one-line .mdc-list-item__start {
  align-self: center;
  margin-top: 0;
}
.mdc-list-item.mdc-list-item--with-one-line .mdc-list-item__end {
  align-self: center;
  margin-top: 0;
}
.mdc-list-item.mdc-list-item--with-two-lines {
  height: var(--%NS%mat-list-list-item-two-line-container-height, 64px);
}
.mdc-list-item.mdc-list-item--with-two-lines .mdc-list-item__start {
  align-self: flex-start;
  margin-top: 16px;
}
.mdc-list-item.mdc-list-item--with-two-lines .mdc-list-item__end {
  align-self: center;
  margin-top: 0;
}
.mdc-list-item.mdc-list-item--with-three-lines {
  height: var(--%NS%mat-list-list-item-three-line-container-height, 88px);
}
.mdc-list-item.mdc-list-item--with-three-lines .mdc-list-item__start {
  align-self: flex-start;
  margin-top: 16px;
}
.mdc-list-item.mdc-list-item--with-three-lines .mdc-list-item__end {
  align-self: flex-start;
  margin-top: 16px;
}
.mdc-list-item.mdc-list-item--%NS%selected::before, .mdc-list-item.mdc-list-item--%NS%selected:focus::before, .mdc-list-item:not(.mdc-list-item--selected):focus::before {
  position: absolute;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  content: "";
  pointer-events: none;
}

a.mdc-list-item {
  color: inherit;
  text-decoration: none;
}

.mdc-list-item__start {
  fill: currentColor;
  flex-shrink: 0;
  pointer-events: none;
}
.mdc-list-item--with-leading-icon .mdc-list-item__start {
  color: var(--%NS%mat-list-list-item-leading-icon-color, var(--%NS%mat-sys-on-surface-variant));
  width: var(--%NS%mat-list-list-item-leading-icon-size, 24px);
  height: var(--%NS%mat-list-list-item-leading-icon-size, 24px);
  margin-left: 16px;
  margin-right: 32px;
}
[dir=rtl] .mdc-list-item--with-leading-icon .mdc-list-item__start {
  margin-left: 32px;
  margin-right: 16px;
}
.mdc-list-item--%NS%with-leading-icon:hover .mdc-list-item__start {
  color: var(--%NS%mat-list-list-item-hover-leading-icon-color);
}
.mdc-list-item--with-leading-avatar .mdc-list-item__start {
  width: var(--%NS%mat-list-list-item-leading-avatar-size, 40px);
  height: var(--%NS%mat-list-list-item-leading-avatar-size, 40px);
  margin-left: 16px;
  margin-right: 16px;
  border-radius: 50%;
}
.mdc-list-item--with-leading-avatar .mdc-list-item__start, [dir=rtl] .mdc-list-item--with-leading-avatar .mdc-list-item__start {
  margin-left: 16px;
  margin-right: 16px;
  border-radius: 50%;
}

.mdc-list-item__end {
  flex-shrink: 0;
  pointer-events: none;
}
.mdc-list-item--with-trailing-meta .mdc-list-item__end {
  font-family: var(--%NS%mat-list-list-item-trailing-supporting-text-font, var(--%NS%mat-sys-label-small-font));
  line-height: var(--%NS%mat-list-list-item-trailing-supporting-text-line-height, var(--%NS%mat-sys-label-small-line-height));
  font-size: var(--%NS%mat-list-list-item-trailing-supporting-text-size, var(--%NS%mat-sys-label-small-size));
  font-weight: var(--%NS%mat-list-list-item-trailing-supporting-text-weight, var(--%NS%mat-sys-label-small-weight));
  letter-spacing: var(--%NS%mat-list-list-item-trailing-supporting-text-tracking, var(--%NS%mat-sys-label-small-tracking));
}
.mdc-list-item--with-trailing-icon .mdc-list-item__end {
  color: var(--%NS%mat-list-list-item-trailing-icon-color, var(--%NS%mat-sys-on-surface-variant));
  width: var(--%NS%mat-list-list-item-trailing-icon-size, 24px);
  height: var(--%NS%mat-list-list-item-trailing-icon-size, 24px);
}
.mdc-list-item--%NS%with-trailing-icon:hover .mdc-list-item__end {
  color: var(--%NS%mat-list-list-item-hover-trailing-icon-color);
}
.mdc-list-item.mdc-list-item--with-trailing-meta .mdc-list-item__end {
  color: var(--%NS%mat-list-list-item-trailing-supporting-text-color, var(--%NS%mat-sys-on-surface-variant));
}
.mdc-list-item--selected.mdc-list-item--with-trailing-icon .mdc-list-item__end {
  color: var(--%NS%mat-list-list-item-selected-trailing-icon-color, var(--%NS%mat-sys-primary));
}

.mdc-list-item__content {
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
  align-self: center;
  flex: 1;
  pointer-events: none;
}
.mdc-list-item--with-two-lines .mdc-list-item__content, .mdc-list-item--with-three-lines .mdc-list-item__content {
  align-self: stretch;
}

.mdc-list-item__primary-text {
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
  color: var(--%NS%mat-list-list-item-label-text-color, var(--%NS%mat-sys-on-surface));
  font-family: var(--%NS%mat-list-list-item-label-text-font, var(--%NS%mat-sys-body-large-font));
  line-height: var(--%NS%mat-list-list-item-label-text-line-height, var(--%NS%mat-sys-body-large-line-height));
  font-size: var(--%NS%mat-list-list-item-label-text-size, var(--%NS%mat-sys-body-large-size));
  font-weight: var(--%NS%mat-list-list-item-label-text-weight, var(--%NS%mat-sys-body-large-weight));
  letter-spacing: var(--%NS%mat-list-list-item-label-text-tracking, var(--%NS%mat-sys-body-large-tracking));
}
.mdc-list-item:hover .mdc-list-item__primary-text {
  color: var(--%NS%mat-list-list-item-hover-label-text-color, var(--%NS%mat-sys-on-surface));
}
.mdc-list-item:focus .mdc-list-item__primary-text {
  color: var(--%NS%mat-list-list-item-focus-label-text-color, var(--%NS%mat-sys-on-surface));
}
.mdc-list-item--with-two-lines .mdc-list-item__primary-text, .mdc-list-item--with-three-lines .mdc-list-item__primary-text {
  display: block;
  margin-top: 0;
  line-height: normal;
  margin-bottom: -20px;
}
.mdc-list-item--with-two-lines .mdc-list-item__primary-text::before, .mdc-list-item--with-three-lines .mdc-list-item__primary-text::before {
  display: inline-block;
  width: 0;
  height: 28px;
  content: "";
  vertical-align: 0;
}
.mdc-list-item--with-two-lines .mdc-list-item__primary-text::after, .mdc-list-item--with-three-lines .mdc-list-item__primary-text::after {
  display: inline-block;
  width: 0;
  height: 20px;
  content: "";
  vertical-align: -20px;
}

.mdc-list-item__secondary-text {
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
  display: block;
  margin-top: 0;
  color: var(--%NS%mat-list-list-item-supporting-text-color, var(--%NS%mat-sys-on-surface-variant));
  font-family: var(--%NS%mat-list-list-item-supporting-text-font, var(--%NS%mat-sys-body-medium-font));
  line-height: var(--%NS%mat-list-list-item-supporting-text-line-height, var(--%NS%mat-sys-body-medium-line-height));
  font-size: var(--%NS%mat-list-list-item-supporting-text-size, var(--%NS%mat-sys-body-medium-size));
  font-weight: var(--%NS%mat-list-list-item-supporting-text-weight, var(--%NS%mat-sys-body-medium-weight));
  letter-spacing: var(--%NS%mat-list-list-item-supporting-text-tracking, var(--%NS%mat-sys-body-medium-tracking));
}
.mdc-list-item__secondary-text::before {
  display: inline-block;
  width: 0;
  height: 20px;
  content: "";
  vertical-align: 0;
}
.mdc-list-item--with-three-lines .mdc-list-item__secondary-text {
  white-space: normal;
  line-height: 20px;
}
.mdc-list-item--with-overline .mdc-list-item__secondary-text {
  white-space: nowrap;
  line-height: auto;
}

.mdc-list-item--with-leading-radio.mdc-list-item,
.mdc-list-item--with-leading-checkbox.mdc-list-item,
.mdc-list-item--with-leading-icon.mdc-list-item,
.mdc-list-item--with-leading-avatar.mdc-list-item {
  padding-left: 0;
  padding-right: 16px;
}
[dir=rtl] .mdc-list-item--with-leading-radio.mdc-list-item,
[dir=rtl] .mdc-list-item--with-leading-checkbox.mdc-list-item,
[dir=rtl] .mdc-list-item--with-leading-icon.mdc-list-item,
[dir=rtl] .mdc-list-item--with-leading-avatar.mdc-list-item {
  padding-left: 16px;
  padding-right: 0;
}
.mdc-list-item--with-leading-radio.mdc-list-item--with-two-lines .mdc-list-item__primary-text,
.mdc-list-item--with-leading-checkbox.mdc-list-item--with-two-lines .mdc-list-item__primary-text,
.mdc-list-item--with-leading-icon.mdc-list-item--with-two-lines .mdc-list-item__primary-text,
.mdc-list-item--with-leading-avatar.mdc-list-item--with-two-lines .mdc-list-item__primary-text {
  display: block;
  margin-top: 0;
  line-height: normal;
  margin-bottom: -20px;
}
.mdc-list-item--with-leading-radio.mdc-list-item--with-two-lines .mdc-list-item__primary-text::before,
.mdc-list-item--with-leading-checkbox.mdc-list-item--with-two-lines .mdc-list-item__primary-text::before,
.mdc-list-item--with-leading-icon.mdc-list-item--with-two-lines .mdc-list-item__primary-text::before,
.mdc-list-item--with-leading-avatar.mdc-list-item--with-two-lines .mdc-list-item__primary-text::before {
  display: inline-block;
  width: 0;
  height: 32px;
  content: "";
  vertical-align: 0;
}
.mdc-list-item--with-leading-radio.mdc-list-item--with-two-lines .mdc-list-item__primary-text::after,
.mdc-list-item--with-leading-checkbox.mdc-list-item--with-two-lines .mdc-list-item__primary-text::after,
.mdc-list-item--with-leading-icon.mdc-list-item--with-two-lines .mdc-list-item__primary-text::after,
.mdc-list-item--with-leading-avatar.mdc-list-item--with-two-lines .mdc-list-item__primary-text::after {
  display: inline-block;
  width: 0;
  height: 20px;
  content: "";
  vertical-align: -20px;
}
.mdc-list-item--with-leading-radio.mdc-list-item--with-two-lines.mdc-list-item--with-trailing-meta .mdc-list-item__end,
.mdc-list-item--with-leading-checkbox.mdc-list-item--with-two-lines.mdc-list-item--with-trailing-meta .mdc-list-item__end,
.mdc-list-item--with-leading-icon.mdc-list-item--with-two-lines.mdc-list-item--with-trailing-meta .mdc-list-item__end,
.mdc-list-item--with-leading-avatar.mdc-list-item--with-two-lines.mdc-list-item--with-trailing-meta .mdc-list-item__end {
  display: block;
  margin-top: 0;
  line-height: normal;
}
.mdc-list-item--with-leading-radio.mdc-list-item--with-two-lines.mdc-list-item--with-trailing-meta .mdc-list-item__end::before,
.mdc-list-item--with-leading-checkbox.mdc-list-item--with-two-lines.mdc-list-item--with-trailing-meta .mdc-list-item__end::before,
.mdc-list-item--with-leading-icon.mdc-list-item--with-two-lines.mdc-list-item--with-trailing-meta .mdc-list-item__end::before,
.mdc-list-item--with-leading-avatar.mdc-list-item--with-two-lines.mdc-list-item--with-trailing-meta .mdc-list-item__end::before {
  display: inline-block;
  width: 0;
  height: 32px;
  content: "";
  vertical-align: 0;
}

.mdc-list-item--with-trailing-icon.mdc-list-item, [dir=rtl] .mdc-list-item--with-trailing-icon.mdc-list-item {
  padding-left: 0;
  padding-right: 0;
}
.mdc-list-item--with-trailing-icon .mdc-list-item__end {
  margin-left: 16px;
  margin-right: 16px;
}

.mdc-list-item--with-trailing-meta.mdc-list-item {
  padding-left: 16px;
  padding-right: 0;
}
[dir=rtl] .mdc-list-item--with-trailing-meta.mdc-list-item {
  padding-left: 0;
  padding-right: 16px;
}
.mdc-list-item--with-trailing-meta .mdc-list-item__end {
  -webkit-user-select: none;
  user-select: none;
  margin-left: 28px;
  margin-right: 16px;
}
[dir=rtl] .mdc-list-item--with-trailing-meta .mdc-list-item__end {
  margin-left: 16px;
  margin-right: 28px;
}
.mdc-list-item--with-trailing-meta.mdc-list-item--with-three-lines .mdc-list-item__end, .mdc-list-item--with-trailing-meta.mdc-list-item--with-two-lines .mdc-list-item__end {
  display: block;
  line-height: normal;
  align-self: flex-start;
  margin-top: 0;
}
.mdc-list-item--with-trailing-meta.mdc-list-item--with-three-lines .mdc-list-item__end::before, .mdc-list-item--with-trailing-meta.mdc-list-item--with-two-lines .mdc-list-item__end::before {
  display: inline-block;
  width: 0;
  height: 28px;
  content: "";
  vertical-align: 0;
}

.mdc-list-item--with-leading-radio .mdc-list-item__start,
.mdc-list-item--with-leading-checkbox .mdc-list-item__start {
  margin-left: 8px;
  margin-right: 24px;
}
[dir=rtl] .mdc-list-item--with-leading-radio .mdc-list-item__start,
[dir=rtl] .mdc-list-item--with-leading-checkbox .mdc-list-item__start {
  margin-left: 24px;
  margin-right: 8px;
}
.mdc-list-item--with-leading-radio.mdc-list-item--with-two-lines .mdc-list-item__start,
.mdc-list-item--with-leading-checkbox.mdc-list-item--with-two-lines .mdc-list-item__start {
  align-self: flex-start;
  margin-top: 8px;
}

.mdc-list-item--with-trailing-radio.mdc-list-item,
.mdc-list-item--with-trailing-checkbox.mdc-list-item {
  padding-left: 16px;
  padding-right: 0;
}
[dir=rtl] .mdc-list-item--with-trailing-radio.mdc-list-item,
[dir=rtl] .mdc-list-item--with-trailing-checkbox.mdc-list-item {
  padding-left: 0;
  padding-right: 16px;
}
.mdc-list-item--with-trailing-radio.mdc-list-item--with-leading-icon, .mdc-list-item--with-trailing-radio.mdc-list-item--with-leading-avatar,
.mdc-list-item--with-trailing-checkbox.mdc-list-item--with-leading-icon,
.mdc-list-item--with-trailing-checkbox.mdc-list-item--with-leading-avatar {
  padding-left: 0;
}
[dir=rtl] .mdc-list-item--with-trailing-radio.mdc-list-item--with-leading-icon, [dir=rtl] .mdc-list-item--with-trailing-radio.mdc-list-item--with-leading-avatar,
[dir=rtl] .mdc-list-item--with-trailing-checkbox.mdc-list-item--with-leading-icon,
[dir=rtl] .mdc-list-item--with-trailing-checkbox.mdc-list-item--with-leading-avatar {
  padding-right: 0;
}
.mdc-list-item--with-trailing-radio .mdc-list-item__end,
.mdc-list-item--with-trailing-checkbox .mdc-list-item__end {
  margin-left: 24px;
  margin-right: 8px;
}
[dir=rtl] .mdc-list-item--with-trailing-radio .mdc-list-item__end,
[dir=rtl] .mdc-list-item--with-trailing-checkbox .mdc-list-item__end {
  margin-left: 8px;
  margin-right: 24px;
}
.mdc-list-item--with-trailing-radio.mdc-list-item--with-three-lines .mdc-list-item__end,
.mdc-list-item--with-trailing-checkbox.mdc-list-item--with-three-lines .mdc-list-item__end {
  align-self: flex-start;
  margin-top: 8px;
}

.mdc-list-group__subheader {
  margin: 0.75rem 16px;
}

.mdc-list-item--disabled .mdc-list-item__start,
.mdc-list-item--disabled .mdc-list-item__content,
.mdc-list-item--disabled .mdc-list-item__end {
  opacity: 1;
}
.mdc-list-item--disabled .mdc-list-item__primary-text,
.mdc-list-item--disabled .mdc-list-item__secondary-text {
  opacity: var(--%NS%mat-list-list-item-disabled-label-text-opacity, 0.3);
}
.mdc-list-item--disabled.mdc-list-item--with-leading-icon .mdc-list-item__start {
  color: var(--%NS%mat-list-list-item-disabled-leading-icon-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-list-list-item-disabled-leading-icon-opacity, 0.38);
}
.mdc-list-item--disabled.mdc-list-item--with-trailing-icon .mdc-list-item__end {
  color: var(--%NS%mat-list-list-item-disabled-trailing-icon-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-list-list-item-disabled-trailing-icon-opacity, 0.38);
}

.mat-mdc-list-item.mat-mdc-list-item-both-leading-and-trailing, [dir=rtl] .mat-mdc-list-item.mat-mdc-list-item-both-leading-and-trailing {
  padding-left: 0;
  padding-right: 0;
}

.mdc-list-item.mdc-list-item--disabled .mdc-list-item__primary-text {
  color: var(--%NS%mat-list-list-item-disabled-label-text-color, var(--%NS%mat-sys-on-surface));
}

.mdc-list-item:hover::before {
  background-color: var(--%NS%mat-list-list-item-hover-state-layer-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-list-list-item-hover-state-layer-opacity, var(--%NS%mat-sys-hover-state-layer-opacity));
}

.mdc-list-item.mdc-list-item--%NS%disabled::before {
  background-color: var(--%NS%mat-list-list-item-disabled-state-layer-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-list-list-item-disabled-state-layer-opacity, var(--%NS%mat-sys-focus-state-layer-opacity));
}

.mdc-list-item:focus::before {
  background-color: var(--%NS%mat-list-list-item-focus-state-layer-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-list-list-item-focus-state-layer-opacity, var(--%NS%mat-sys-focus-state-layer-opacity));
}

.mdc-list-item--disabled .mdc-radio,
.mdc-list-item--disabled .mdc-checkbox {
  opacity: var(--%NS%mat-list-list-item-disabled-label-text-opacity, 0.3);
}

.mdc-list-item--with-leading-avatar .mat-mdc-list-item-avatar {
  border-radius: var(--%NS%mat-list-list-item-leading-avatar-shape, var(--%NS%mat-sys-corner-full));
  background-color: var(--%NS%mat-list-list-item-leading-avatar-color, var(--%NS%mat-sys-primary-container));
}

.mat-mdc-list-item-icon {
  font-size: var(--%NS%mat-list-list-item-leading-icon-size, 24px);
}

@media (forced-colors: active) {
  a.mdc-list-item--%NS%activated::after {
    content: "";
    position: absolute;
    top: 50%;
    right: 16px;
    transform: translateY(-50%);
    width: 10px;
    height: 0;
    border-bottom: solid 10px;
    border-radius: 10px;
  }
  a.mdc-list-item--activated [dir=rtl]::after {
    right: auto;
    left: 16px;
  }
}

.mat-mdc-list-base {
  display: block;
}
.mat-mdc-list-base .mdc-list-item__start,
.mat-mdc-list-base .mdc-list-item__end,
.mat-mdc-list-base .mdc-list-item__content {
  pointer-events: auto;
}

.mat-mdc-list-item,
.mat-mdc-list-option {
  width: 100%;
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}
.mat-mdc-list-item:not(.mat-mdc-list-item-interactive),
.mat-mdc-list-option:not(.mat-mdc-list-item-interactive) {
  cursor: default;
}
.mat-mdc-list-item .mat-divider-inset,
.mat-mdc-list-option .mat-divider-inset {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
}
.mat-mdc-list-item .mat-mdc-list-item-avatar ~ .mat-divider-inset,
.mat-mdc-list-option .mat-mdc-list-item-avatar ~ .mat-divider-inset {
  margin-left: 72px;
}
[dir=rtl] .mat-mdc-list-item .mat-mdc-list-item-avatar ~ .mat-divider-inset,
[dir=rtl] .mat-mdc-list-option .mat-mdc-list-item-avatar ~ .mat-divider-inset {
  margin-right: 72px;
}

.mat-mdc-list-item-interactive::before {
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  position: absolute;
  content: "";
  opacity: 0;
  pointer-events: none;
  border-radius: inherit;
}

.mat-mdc-list-item > .mat-focus-indicator {
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  position: absolute;
  pointer-events: none;
}
.mat-mdc-list-item:focus-visible > .mat-focus-indicator::before {
  content: "";
}

.mat-mdc-list-item.mdc-list-item--with-three-lines .mat-mdc-list-item-line.mdc-list-item__secondary-text {
  white-space: nowrap;
  line-height: normal;
}
.mat-mdc-list-item.mdc-list-item--with-three-lines .mat-mdc-list-item-unscoped-content.mdc-list-item__secondary-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

mat-action-list button {
  background: none;
  color: inherit;
  border: none;
  font: inherit;
  outline: inherit;
  -webkit-tap-highlight-color: transparent;
  text-align: start;
}
mat-action-list button::-moz-focus-inner {
  border: 0;
}

.mdc-list-item--with-leading-icon .mdc-list-item__start {
  margin-inline-start: var(--%NS%mat-list-list-item-leading-icon-start-space, 16px);
  margin-inline-end: var(--%NS%mat-list-list-item-leading-icon-end-space, 16px);
}

.mat-mdc-nav-list .mat-mdc-list-item {
  border-radius: var(--%NS%mat-list-active-indicator-shape, var(--%NS%mat-sys-corner-full));
  --%NS%mat-focus-indicator-border-radius: var(--%NS%mat-list-active-indicator-shape, var(--%NS%mat-sys-corner-full));
}
.mat-mdc-nav-list .mat-mdc-list-item.mdc-list-item--activated {
  background-color: var(--%NS%mat-list-active-indicator-color, var(--%NS%mat-sys-secondary-container));
}
`;var ki=new S(`MAT_LIST_CONFIG`);var ei=(()=>{class i{_isNonInteractive=!0;get disableRipple(){return this._disableRipple}set disableRipple(t){this._disableRipple=y$1(t)}_disableRipple=!1;get disabled(){return this._disabled()}set disabled(t){this._disabled.set(y$1(t))}_disabled=ze(!1);_defaultOptions=C(ki,{optional:!0});static ɵfac=function(e){return new(e||i)};static ɵdir=Gw({type:i,hostVars:1,hostBindings:function(e,n){e&2&&Mg(`aria-disabled`,n.disabled)},inputs:{disableRipple:`disableRipple`,disabled:`disabled`}})}return i})();var ii=(()=>{class i extends ei{_isNonInteractive=!1;static ɵfac=(()=>{let t;return function(n){return(t||(t=vI(i)))(n||i)}})();static ɵcmp=Bw({type:i,selectors:[[`mat-nav-list`]],hostAttrs:[`role`,`navigation`,1,`mat-mdc-nav-list`,`mat-mdc-list-base`,`mdc-list`],exportAs:[`matNavList`],features:[Tb([{provide:ei,useExisting:i}]),fg],ngContentSelectors:Si,decls:1,vars:0,template:function(e,n){e&1&&(VT(),HT(0))},styles:[yi],encapsulation:2})}return i})();var ni=(()=>{class i{static ɵfac=function(e){return new(e||i)};static ɵmod=Uw({type:i});static ɵinj=md({imports:[Se,gt,ti,F,Je]})}return i})();var oi=(()=>{class i$1{constructor(){this.dotStatusService=C(Ce),this.explanationTextService=C(me),this.quizPersistence=C(j),this.questionTimingService=C(qe),this.questionVerdictService=C(Y),this.progressionService=C(I),this.quizService=C(U),this.selectedOptionService=C(xt),this.themeService=C(C$1),this.timerService=C(G$1),this.router=C(H),this.quizId=ze(``)}ngOnInit(){this.quizId.set(this.quizService.quizId)}restartQuiz(){this.ensureQuizId();let t=this.quizId();this.resetScoreAndResults(),this.resetQuizSession(t),this.resetQuizRuntimeState(),this.resetDotStatus(t),this.clearRestartStorageState(),this.resetThemeToLight(),this.clearResultsUiState(),t&&this.router.navigate([`/quiz/question`,t,1])}selectQuiz(){this.selectedOptionService.clearState();let t=this.quizId()||this.quizService.quizId,n$1=(n(`finalResult`,{}).total??0)>0;if(t){let o=n$1?Kc:iu,a=n(o,[]);a.includes(t)||(a.push(t),i(o,a))}this.quizService.resetAll(),this.quizService.resetQuestions(),this.explanationTextService.resetExplanationState(),this.timerService.clearTimerState(),this.themeService.isDark()&&this.themeService.toggle(),S$1(`resultsActiveSection`),this.quizId.set(``),this.router.navigate([`/select/`])}ensureQuizId(){this.quizId()||this.quizId.set(this.quizService.quizId)}resetScoreAndResults(){this.quizService.resetScore(),localStorage.removeItem(Yc),localStorage.removeItem(`questionCorrectness`),this.quizService.clearFinalResult()}resetQuizSession(t){t&&(this.quizService.resetQuizSessionForNewRun(t),this.selectedOptionService.clearState())}resetQuizRuntimeState(){this.quizService.resetAll(),this.quizService.resetQuestions(),this.explanationTextService.resetExplanationState(),this.timerService.clearTimerState(),this.timerService.clearDurableCompletionTime(this.quizId()),this.timerService.beginNewRun(),this.questionTimingService.clearTiming(),this.questionVerdictService.clearAll(),this.progressionService.clear();let t=this.quizId();t&&this.questionVerdictService.clearEarnedVerdicts(t)}resetDotStatus(t){this.dotStatusService.clearAllMaps(),this.selectedOptionService.clickConfirmedDotStatus.clear(),this.selectedOptionService.lastClickedCorrectByQuestion.clear(),this.selectedOptionService.clearRefreshBackup(),this.quizService.questionCorrectness.clear(),t&&(this.selectedOptionService.clearAllSelectionsForQuiz(t),this.quizPersistence.clearAllPersistedDotStatus(t),this.quizPersistence.clearClickConfirmedDotStatus(20))}clearRestartStorageState(){try{this.clearQuestionSessionStorage(),this.clearGlobalSessionStorage(),this.clearQuizProgressLocalStorage(),sessionStorage.setItem(`freshStartFromResults`,`true`)}catch(t){f(`return.component.ts`,t)}}clearQuestionSessionStorage(){for(let t=0;t<100;t++)sessionStorage.removeItem(Wc+t),sessionStorage.removeItem(Vc+t),sessionStorage.removeItem(`quiz_selection_`+t),sessionStorage.removeItem(Qc+t),sessionStorage.removeItem(`feedbackText_`+t)}clearGlobalSessionStorage(){sessionStorage.removeItem(tu),sessionStorage.removeItem(`rawSelectionsMap`),sessionStorage.removeItem(`selectionHistory`),sessionStorage.removeItem(Zc),sessionStorage.removeItem(`answeredQuestionIndices`)}clearQuizProgressLocalStorage(){let t=[];for(let e=0;e<localStorage.length;e++){let n=localStorage.key(e);n&&(n.startsWith(`quiz_dot_status_`)||n.startsWith(`quiz_progress_`))&&t.push(n)}for(let e of t)localStorage.removeItem(e)}resetThemeToLight(){this.themeService.isDark()&&this.themeService.toggle()}clearResultsUiState(){try{sessionStorage.removeItem(`resultsActiveSection`)}catch(t){f(`return.component.ts`,t)}k(),v$1()}static{this.ɵfac=function(e){return new(e||i$1)}}static{this.ɵcmp=Bw({type:i$1,selectors:[[`aqp-results-return`]],decls:26,vars:0,consts:()=>{let t;t=$localize`restart`;let e;e=$localize`select quiz`;let n;n=$localize`Restart Quiz`;let o;o=$localize`Select Quiz`;let a;return a=$localize`View Your Progress`,[n,o,a,[1,`return`],[`type`,`button`,`title`,t,1,`btn`,`hvr-radial-out`,`mdc-button`,`mdc-button--outlined`,3,`click`],[1,`mdc-button__ripple`],[`aria-hidden`,`true`,1,`material-icons`,`mdc-button__icon`],[1,`mdc-button__label`],[`type`,`button`,`title`,e,1,`btn`,`hvr-radial-out`,`mdc-button`,`mdc-button--outlined`,3,`click`],[`type`,`button`,`routerLink`,`/progress`,1,`btn`,`hvr-radial-out`,`mdc-button`,`mdc-button--outlined`,`progress-link`]]},template:function(e,n){e&1&&(os(0,`section`,3)(1,`mat-card-actions`)(2,`mat-nav-list`)(3,`button`,4),em(`click`,function(){return n.restartQuiz()}),Sg(4,`div`,5),os(5,`i`,6),pb(6,`power_settings_new`),Jl(),pb(7,`\xA0\xA0 `),os(8,`span`,7)(9,`strong`),kT(10,0),Jl()()(),os(11,`button`,8),em(`click`,function(){return n.selectQuiz()}),Sg(12,`div`,5),os(13,`i`,6),pb(14,`select_all`),Jl(),pb(15,`\xA0\xA0 `),os(16,`span`,7)(17,`strong`),kT(18,1),Jl()()(),os(19,`button`,9),Sg(20,`div`,5),os(21,`i`,6),pb(22,`score`),Jl(),os(23,`span`,7)(24,`strong`),kT(25,2),Jl()()()()()())},dependencies:[q,P$1,ni,ii,$t],styles:[`.return[_ngcontent-%COMP%]{clear:left;text-align:center;margin-top:0;padding-top:20px;display:flex;justify-content:center;width:100%}.return[_ngcontent-%COMP%]   mat-card-actions[_ngcontent-%COMP%]{display:flex;justify-content:center;width:100%}.return[_ngcontent-%COMP%]   mat-nav-list[_ngcontent-%COMP%]{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;padding:0}.return[_ngcontent-%COMP%]   .btn[_ngcontent-%COMP%]{margin-right:15px;padding:5px 10px;background-color:#20b2aa;color:#fff;border:1px solid #0f0000;border-radius:5px;text-decoration:none;display:flex;align-items:center;gap:4px;font:inherit;cursor:pointer}.return[_ngcontent-%COMP%]   .mdc-button[_ngcontent-%COMP%]{display:inline-flex;vertical-align:middle}.btn[_ngcontent-%COMP%]{position:relative;overflow:hidden}.btn[_ngcontent-%COMP%]:after{display:none;content:"";position:absolute;border-radius:50%;background-color:#0000004d;width:100px;height:100px;margin-top:-50px;margin-left:-50px;top:50%;left:50%;animation:_ngcontent-%COMP%_ripple 1s;opacity:0}.btn[_ngcontent-%COMP%]:focus:not(:active):after{display:block}@keyframes _ngcontent-%COMP%_ripple{0%{opacity:1;transform:scale(0)}to{opacity:0;transform:scale(10)}}.progress-link[_ngcontent-%COMP%]   .mdc-button__label[_ngcontent-%COMP%]{margin-inline-start:calc(.556em + 4px)}`]})}}return i$1})();var Ei=[`resultsHeading`];var Mi=[`menuToggle`];var Ti=()=>[import(`./chunk-cFcrW3lY.js`).then(i=>i.ChallengeComponent)];var ai=()=>[import(`./chunk-DV801UAX2.js`).then(i=>i.StatisticsComponent)];var si=()=>[import(`./chunk-D90-kiWa.js`).then(i=>i.SummaryReportComponent)];var Ni=()=>[import(`./chunk-BN-vD7Np2.js`).then(i=>i.AccordionComponent)];function Oi(i,d){if(i&1){let t=XC();os(0,`div`,30)(1,`i`,31),pb(2,`cloud_off`),Jl(),os(3,`p`),kT(4,4),Jl(),os(5,`button`,32),em(`click`,function(){Fd(t);return jd(FT().reloadPage())}),kT(6,5),Jl()()}}function Pi(i,d){if(i&1){let t=XC();os(0,`nav`,33),em(`click`,function(n){return n.stopPropagation()}),os(1,`button`,34),em(`click`,function(){Fd(t);return jd(FT().setActiveSection(`score`))}),os(2,`span`,35),pb(3,`📊`),Jl(),os(4,`span`),kT(5,6),Jl()(),os(6,`button`,34),em(`click`,function(){Fd(t);return jd(FT().setActiveSection(`report`))}),os(7,`span`,35),pb(8,`📈`),Jl(),os(9,`span`),kT(10,7),Jl()(),os(11,`button`,34),em(`click`,function(){Fd(t);return jd(FT().setActiveSection(`summary`))}),os(12,`span`,35),pb(13,`📋`),Jl(),os(14,`span`),kT(15,8),Jl()(),os(16,`button`,34),em(`click`,function(){Fd(t);return jd(FT().setActiveSection(`highscores`))}),os(17,`span`,35),pb(18,`🏆`),Jl(),os(19,`span`),kT(20,9),Jl()(),os(21,`button`,34),em(`click`,function(){Fd(t);return jd(FT().setActiveSection(`resources`))}),os(22,`span`,35),pb(23,`📚`),Jl(),os(24,`span`),kT(25,10),Jl()(),Sg(26,`div`,36),os(27,`button`,34),em(`click`,function(){Fd(t);return jd(FT().selectQuiz())}),os(28,`span`,35),pb(29,`🔙`),Jl(),os(30,`span`),kT(31,11),Jl()()()}if(i&2){let t=FT();JE(),lm(`active`,t.activeSection()===`score`),JE(5),lm(`active`,t.activeSection()===`report`),JE(5),lm(`active`,t.activeSection()===`summary`),JE(5),lm(`active`,t.activeSection()===`highscores`),JE(5),lm(`active`,t.activeSection()===`resources`)}}function Ri(i,d){if(i&1&&Sg(0,`aqp-results-statistics`,38),i&2){let t=FT(2);Ng(`viewMode`,`score`)(`quizId`,t.quizId())}}function Ii(i,d){i&1&&Sg(0,`div`,39)}function Ai(i,d){if(i&1&&Rg(0,40),i&2){FT(2);Ng(`ngTemplateOutlet`,WT(1))}}function zi(i,d){i&1&&(os(0,`h2`,37),kT(1,12),Jl(),gg(2,Ri,1,2)(3,Ii,1,0)(4,Ai,1,1),jC(5,2,ai,null,3,4),HC(0,-1))}function Li(i,d){if(i&1&&Sg(0,`aqp-results-summary`,38),i&2){let t=FT(2);Ng(`viewMode`,`summary`)(`quizId`,t.quizId())}}function Di(i,d){i&1&&Sg(0,`div`,39)}function Ui(i,d){if(i&1&&Rg(0,40),i&2){FT(2);Ng(`ngTemplateOutlet`,WT(1))}}function qi(i,d){i&1&&(gg(0,Li,1,2)(1,Di,1,0)(2,Ui,1,1),jC(3,0,si,null,1,2),HC(0,-1))}function Fi(i,d){if(i&1&&Sg(0,`aqp-results-accordion`,42),i&2){let t=FT(2);Ng(`questions`,t.detailedSummaryQuestions())(`analysis`,t.scoreAnalysis())}}function Qi(i,d){i&1&&Sg(0,`div`,39)}function $i(i,d){if(i&1&&Rg(0,40),i&2){FT(2);Ng(`ngTemplateOutlet`,WT(1))}}function Gi(i,d){i&1&&(os(0,`h2`,37),kT(1,13),Jl(),os(2,`section`,41),gg(3,Fi,1,2)(4,Qi,1,0)(5,$i,1,1),jC(6,3,Ni,null,4,5),HC(0,-1),Jl())}function ji(i,d){if(i&1&&Sg(0,`aqp-results-summary`,38),i&2){let t=FT(2);Ng(`viewMode`,`highscores`)(`quizId`,t.quizId())}}function Hi(i,d){i&1&&Sg(0,`div`,39)}function Vi(i,d){if(i&1&&Rg(0,40),i&2){FT(2);Ng(`ngTemplateOutlet`,WT(1))}}function Bi(i,d){i&1&&(gg(0,ji,1,2)(1,Hi,1,0)(2,Vi,1,1),jC(3,0,si,null,1,2),HC(0,-1))}function Zi(i,d){if(i&1&&Sg(0,`aqp-results-statistics`,38),i&2){let t=FT(2);Ng(`viewMode`,`resources`)(`quizId`,t.quizId())}}function Xi(i,d){i&1&&Sg(0,`div`,39)}function Ki(i,d){if(i&1&&Rg(0,40),i&2){FT(2);Ng(`ngTemplateOutlet`,WT(1))}}function Wi(i,d){i&1&&(os(0,`h2`,37),kT(1,14),Jl(),gg(2,Zi,1,2)(3,Xi,1,0)(4,Ki,1,1),jC(5,2,ai,null,3,4),HC(0,-1))}function Yi(i,d){i&1&&Sg(0,`aqp-results-challenge`)}var _a=(()=>{class i$2{constructor(){this.dotStatusService=C(Ce),this.quizService=C(U),this.quizStateService=C(Ct),this.selectedOptionService=C(xt),this.timerService=C(G$1),this.scoreAnalysisService=C(Xe),this.reviewRevealService=C(Ke),this.completedReview=C(Hr),this.achievementService=C(Q),this.quizCompletion=C(st),this.verdicts=C(Y),this.topicPerformanceHistory=C(E),this.themeService=C(C$1),this.activatedRoute=C(G),this.cdRef=C(iV),this.destroyRef=C(Ie),this.router=C(H),this.metadataApi=C(_),this.quizId=ze(``),this.detailedSummaryQuestions=ze([]),this.menuOpen=ze(!1),this.activeSection=ze(this.restoreActiveSection()),this.finalResult=ze(null),this.reviewReveals=ze(new Map),this.reviewQuestions=Rt(()=>{let t=this.detailedSummaryQuestions();return t.length>0?t:this.quizService.questionsSig()}),this.scoreAnalysis=Rt(()=>qt(this.finalResult()?.analysis??[],this.reviewReveals(),this.reviewQuestions())),this.resultsHeading=eV(`resultsHeading`),this.menuToggle=eV(`menuToggle`),this.injector=C(ue),this.lastFocusedResultsQuizId=null,this.mountTimeMs=performance.now(),this.backToQuizSelectionLabel=$localize`Angular Quiz Platform — back to quiz selection`,this.newlyEarnedAchievements=ze([]),this.achievementsCatalog=Rt(()=>this.achievementService.catalog()),this.achievementsProcessed=!1,this.pendingAchievementResult=ze(null),this.currentQuizFacts=Rt(()=>(this.metadataApi.factsByQuiz(),this.metadataApi.factsFor(this.quizId()))),this.hasSnapshot=ze(!1),this.routeResultIsValid=!1,this.finalResultStream=P(this.quizService.finalResult$,{initialValue:null}),this.reviewRevealQuizId=null,Ja(()=>{if(this.hasSnapshot())return;let t=this.finalResultStream();t&&(!t.quizId||t.quizId!==this.quizId()||(this.finalResult.set(t),this.applyFinalResultSnapshot(t),this.persistResultsToSession(t),this.finalizeCompletion(t),this.startReviewReveals(t)))}),Ja(()=>{if(!this.pendingAchievementResult())return;let e=[...this.metadataApi.difficultyByQuiz()].map(([o,a])=>({quizId:o,difficulty:a})),n=this.achievementService.evaluate(e);n.length>0&&this.newlyEarnedAchievements.set(n),this.cdRef.markForCheck()}),Ja(()=>{let t=this.finalResult(),e=this.quizId();!t||!e||this.lastFocusedResultsQuizId===e||(this.lastFocusedResultsQuizId=e,this.focusResultsHeadingOnce())})}focusResultsHeadingOnce(){let e=performance.now()-this.mountTimeMs,n=Math.max(0,500-e);setTimeout(()=>this.resultsHeading()?.nativeElement.focus(),n)}ngOnInit(){window.scrollTo(0,0),this.metadataApi.load().pipe($(this.destroyRef)).subscribe(),this.fetchQuizIdFromParams(),this.setCompletedQuiz(),this.detailedSummaryQuestions.set(this.quizService.getQuestionsInDisplayOrder());let t=this.quizId(),e=this.quizService.getFinalResultSnapshot();if(e&&t&&e.quizId!==t&&(e=null),!e&&this.routeResultIsValid&&this.quizService.totalQuestions()>0){let n=this.quizService.correctAnswersCountSig(),o=this.quizService.totalQuestions();this.selectedOptionService.recoverAnswersForResults();let a$1=this.scoreAnalysisService.buildAnalysis(this.detailedSummaryQuestions()),l=this.timerService.calculateTotalElapsedTime(this.timerService.elapsedTimes)||this.timerService.completionTime||0;e={quizId:this.quizId()||this.quizService.quizId,correct:n,total:o,percentage:o>0?Math.round(n/o*100):0,answeredCount:a(this.quizService,this.verdicts,o),analysis:a$1,completionTime:l,completedAt:Date.now()}}e&&(this.hasSnapshot.set(!0),e.quizId&&this.quizId.set(e.quizId),this.finalResult.set(e),this.applyFinalResultSnapshot(e),this.persistResultsToSession(e),this.finalizeCompletion(e),this.startReviewReveals(e),this.routeResultIsValid&&this.quizService.recordCompletedQuizScore(e.quizId,e.percentage,e.total,this.quizService.getCurrentAttemptId()))}reloadPage(){window.location.reload()}toggleMenu(){this.menuOpen.update(t=>!t)}closeMenu(){this.menuOpen.set(!1)}onDocumentClick(t){!this.menuOpen()||t.target?.closest(`.hamburger-menu`)||this.closeMenu()}closeMenuKeepingFocus(){let t=!!document.activeElement?.closest(`.nav-dropdown`);this.closeMenu(),t&&AE(()=>this.menuToggle()?.nativeElement.focus(),{injector:this.injector})}onEscapeKey(){this.menuOpen()&&this.closeMenuKeepingFocus()}setActiveSection(t){this.activeSection.set(t),c(`resultsActiveSection`,t),this.closeMenuKeepingFocus(),window.scrollTo({top:0,behavior:`smooth`}),this.cdRef.markForCheck()}selectQuiz(){let t=this.quizId()||this.quizService.quizId||``,e=this.finalResult(),n$2=!!e&&e.total>0&&(e.answeredCount===void 0||R(e.answeredCount,e.total));if(t){let o=n$2?Kc:iu,a=n(o,[]);a.includes(t)||(a.push(t),i(o,a))}this.quizService.setCompletedQuizId(n$2?t:``),this.quizService.quizCompleted=n$2,this.quizService.resetAll(),this.quizService.resetQuestions(),this.dotStatusService.clearAllMaps(),this.selectedOptionService.lastClickedCorrectByQuestion.clear(),this.selectedOptionService.clearAllSelectionsForQuiz(t),this.selectedOptionService.clearRefreshBackup(),this.selectedOptionService.clickConfirmedDotStatus.clear(),this.quizStateService._answeredQuestionIndices?.clear(),this.quizStateService._hasUserInteracted?.clear(),c(`freshStartFromResults`,`true`);try{for(let a=0;a<100;a++)sessionStorage.removeItem(Vc+a),sessionStorage.removeItem(Wc+a);sessionStorage.removeItem(`rawSelectionsMap`),sessionStorage.removeItem(tu),sessionStorage.removeItem(`selectionHistory`),sessionStorage.removeItem(`finalResult`),_e(),sessionStorage.removeItem(`resultsActiveSection`);let o=[];for(let a=0;a<localStorage.length;a++){let l=localStorage.key(a);l&&(l.startsWith(`quiz_dot_status_`)||l.startsWith(`quiz_progress_`))&&o.push(l)}for(let a of o)localStorage.removeItem(a);localStorage.removeItem(`questionCorrectness`),localStorage.removeItem(tu),localStorage.removeItem(ou),localStorage.removeItem(ru)}catch(o){f(`results.component.ts`,o)}this.themeService.isDark()&&this.themeService.toggle(),this.quizId.set(``),this.router.navigate([`/select/`])}restoreActiveSection(){try{let t=sessionStorage.getItem(`resultsActiveSection`);if(t===`score`||t===`report`||t===`summary`||t===`highscores`||t===`resources`)return t}catch(t){f(`results.component.ts`,t)}return`score`}fetchQuizIdFromParams(){this.activatedRoute.paramMap.pipe($(this.destroyRef)).subscribe(t=>{let e=t.get(`quizId`);e&&(this.quizId.set(e),this.setCompletedQuiz(),this.cdRef.markForCheck())})}setCompletedQuiz(){let t=this.quizId();if(!t){this.routeResultIsValid=!1;return}if(this.routeResultIsValid=this.quizService.hasValidResultFor(t),!!this.routeResultIsValid){this.quizService.setCompletedQuizId(t),this.quizService.setQuizId(t),this.quizService.setQuizStatus(Rs.COMPLETED);try{let e=n(Kc,[]);e.includes(t)||(e.push(t),i(`completedQuizIds`,e))}catch(e){f(`results.component.ts#setCompletedQuiz`,e)}try{sessionStorage.setItem(Jc,`${t}|${this.quizService.getCurrentAttemptId()}`)}catch(e){f(`results.component#markResultsReached`,e)}}}applyFinalResultSnapshot(t){this.quizService.totalQuestions.set(t.total),this.quizService.sendCorrectCountToResults(t.correct)}finalizeCompletion(t){this.recordTopicPerformance(t),this.processAchievements(t)}recordTopicPerformance(t){!t?.quizId||!(t.total>0)||this.topicPerformanceHistory.record(`quiz:${t.quizId}:${t.completedAt}`,`topic-quiz`,[{topicId:t.quizId,topicName:this.metadataApi.milestoneFor(t.quizId),correct:t.correct,total:t.total}])}processAchievements(t){this.achievementsProcessed||t?.quizId&&(this.achievementsProcessed=!0,typeof t.answeredCount==`number`&&this.quizCompletion.recordAttempt(t.quizId,t.answeredCount,t.total),this.achievementService.recordQuizResult(t.quizId,t.percentage),this.pendingAchievementResult.set(t))}startReviewReveals(t){if(!t.quizId||this.reviewRevealQuizId===t.quizId)return;this.reviewRevealQuizId=t.quizId;let e=this.completedReview.load(t);if(e.size>0){let o=new Map(this.reviewReveals());for(let[a,l]of e)o.has(a)||o.set(a,l);this.reviewReveals.set(o),this.cdRef.markForCheck()}let n=qt(t.analysis??[],this.reviewReveals(),this.reviewQuestions());this.reviewRevealService.reveals(t.quizId,n).pipe($(this.destroyRef)).subscribe(o=>{let a=new Map(this.reviewReveals());a.set(v(o.questionText),o),this.reviewReveals.set(a),this.rememberReview(t),this.cdRef.markForCheck()})}rememberReview(t){let e=[];for(let n of t.analysis??[])(n.correctOptionTexts?.length??0)!==0&&e.push({questionText:n.questionText,correctOptionTexts:[...n.correctOptionTexts??[]],explanation:n.explanation??``});this.completedReview.save(t,[...e,...this.reviewReveals().values()])}persistResultsToSession(t){try{sessionStorage.setItem(`finalResult`,JSON.stringify(Aa(t)))}catch(e){f(`results.component.ts`,e)}this.rememberReview(t)}static{this.ɵfac=function(e){return new(e||i$2)}}static{this.ɵcmp=Bw({type:i$2,selectors:[[`aqp-quiz-results`]],viewQuery:function(e,n){e&1&&im(n.resultsHeading,Ei,5)(n.menuToggle,Mi,5),e&2&&qT(2)},hostBindings:function(e,n){e&1&&em(`click`,function(a){return n.onDocumentClick(a)},hE)(`keydown.escape`,function(){return n.onEscapeKey()},hE)},features:[Tb([{provide:Or,useValue:Z}])],decls:35,vars:14,consts:()=>{let t;t=$localize`Toggle navigation menu`;let e;e=$localize`Results sections`;let n;n=$localize`Angular Quiz Platform — back to quiz selection`;let o;o=$localize`Results`;let a;a=$localize`This section couldn't be loaded. Check your connection and try again.`;let l;l=$localize`Retry`;let M;M=$localize`Score Analysis`;let w;w=$localize`Summary Report`;let g;g=$localize`Quiz Review`;let N;N=$localize`High Scores`;let it;it=$localize`Resources`;let nt;nt=$localize`Return to Quiz Selection`;let u;u=$localize`Score Analysis`;let ot;ot=$localize`Quiz Review`;let Ft;return Ft=$localize`Learning Resources`,[[`deferError`,``],[`menuToggle`,``],[`resultsHeading`,``],o,a,l,M,w,g,N,it,nt,u,ot,Ft,[1,`results-header`],[1,`header-left`],[1,`hamburger-menu`],[`aria-label`,t,1,`hamburger-btn`,3,`click`],[1,`hamburger-line`],[`id`,`results-nav-menu`,`aria-label`,e,1,`nav-dropdown`],[1,`results-theme-toggle`],[`tabindex`,`-1`,1,`results-title`],[1,`logo`],[`type`,`button`,`title`,n,1,`logo-btn`,3,`click`],[`ngSrc`,`assets/images/angular-quiz-platform-logo.webp`,`ngSrcset`,`330w, 495w`,`sizes`,`172px`,`width`,`495`,`height`,`144`,`alt`,``,`loading`,`eager`,1,`header-image`],[1,`results`],[3,`achievements`],[3,`facts`],[1,`action-buttons`],[`role`,`alert`,1,`defer-error`],[`aria-hidden`,`true`,1,`material-icons`],[`type`,`button`,1,`defer-retry`,3,`click`],[`id`,`results-nav-menu`,`aria-label`,e,1,`nav-dropdown`,3,`click`],[`type`,`button`,1,`nav-item`,3,`click`],[`aria-hidden`,`true`,1,`nav-icon`],[1,`nav-divider`],[1,`section-heading`],[3,`viewMode`,`quizId`],[`aria-busy`,`true`,1,`defer-placeholder`],[3,`ngTemplateOutlet`],[1,`quiz-summary`],[3,`questions`,`analysis`]]},template:function(e,n){e&1&&(hg(0,Oi,7,0,`ng-template`,null,0,Rb),os(2,`mat-card`)(3,`div`,15)(4,`div`,16)(5,`div`,17)(6,`button`,18,1),em(`click`,function(){return n.toggleMenu()}),Sg(8,`span`,19)(9,`span`,19)(10,`span`,19),Jl(),$C(11,Pi,32,10,`nav`,20),Jl(),Sg(12,`aqp-theme-toggle`,21),Jl(),os(13,`h1`,22,2),kT(15,3),Jl(),os(16,`div`,23)(17,`button`,24),em(`click`,function(){return n.selectQuiz()}),Sg(18,`img`,25),Jl()()(),os(19,`mat-card-content`)(20,`section`,26),$C(21,zi,7,0),$C(22,qi,5,0),$C(23,Gi,8,0),$C(24,Bi,5,0),$C(25,Wi,7,0),Sg(26,`aqp-achievement-unlocked`,27)(27,`aqp-achievements-catalog`,27)(28,`aqp-quiz-fact`,28),os(29,`div`,29),Sg(30,`aqp-results-return`),Jl(),gg(31,Yi,1,0),jC(32,31,Ti),VC(),Jl()()(),Sg(34,`aqp-scroll-down-indicator`)),e&2&&(JE(6),lm(`open`,n.menuOpen()),Mg(`aria-expanded`,n.menuOpen())(`aria-controls`,n.menuOpen()?`results-nav-menu`:null),JE(5),UC(n.menuOpen()?11:-1),JE(6),Mg(`aria-label`,n.backToQuizSelectionLabel),JE(4),UC(n.activeSection()===`score`?21:-1),JE(),UC(n.activeSection()===`report`?22:-1),JE(),UC(n.activeSection()===`summary`?23:-1),JE(),UC(n.activeSection()===`highscores`?24:-1),JE(),UC(n.activeSection()===`resources`?25:-1),JE(),Ng(`achievements`,n.newlyEarnedAchievements()),JE(),Ng(`achievements`,n.achievementsCatalog()),JE(),Ng(`facts`,n.currentQuizFacts()))},dependencies:[q,H$1,$$1,gs,Ze,yt,Yt,Cr,Q$1,We,N,R$1,Ye,oi],styles:[`@charset "UTF-8";[_nghost-%COMP%]{display:flex;align-items:center;justify-content:center;width:100%;min-height:100vh;background:linear-gradient(135deg,var(--%NS%bg-gradient-start) 0%,var(--%NS%bg-gradient-end) 100%);padding:20px;box-sizing:border-box;animation:_ngcontent-%COMP%_fadeIn .6s ease-out}@keyframes _ngcontent-%COMP%_fadeIn{0%{opacity:0}to{opacity:1}}mat-card[_ngcontent-%COMP%]{max-width:720px;margin:20px auto;padding:20px 24px;background:var(--%NS%bg-card-alpha)!important;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid var(--%NS%bg-card-border);border-radius:16px;box-shadow:var(--%NS%shadow-glass);color:var(--%NS%text-primary);animation:slideUp .5s ease-out}.results-header[_ngcontent-%COMP%]{display:grid;grid-template-columns:100px 1fr 170px;align-items:center;margin-top:-100px!important;padding:20px 12px 10px}.results-header[_ngcontent-%COMP%]   .header-left[_ngcontent-%COMP%]{display:flex;align-items:center;gap:8px;justify-self:start}.results-header[_ngcontent-%COMP%]   .header-left[_ngcontent-%COMP%]   .results-theme-toggle[_ngcontent-%COMP%]{flex:none}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]{position:relative;z-index:100;justify-self:start}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn[_ngcontent-%COMP%]{display:flex;flex-direction:column;justify-content:space-around;width:48px;height:50px;padding:8px;background:#ffffff40;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);border:2px solid #007aff;border-radius:12px;cursor:pointer;transition:all .3s ease}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn[_ngcontent-%COMP%]:hover{background:#fff6;transform:scale(1.05);box-shadow:0 4px 12px #0000001a}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn[_ngcontent-%COMP%]   .hamburger-line[_ngcontent-%COMP%]{display:block;width:100%;height:4px;background:#007aff;border-radius:4px;transition:all .3s ease}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn.open[_ngcontent-%COMP%]   .hamburger-line[_ngcontent-%COMP%]:nth-child(1){transform:rotate(45deg) translate(6px,6px)}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn.open[_ngcontent-%COMP%]   .hamburger-line[_ngcontent-%COMP%]:nth-child(2){opacity:0}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn.open[_ngcontent-%COMP%]   .hamburger-line[_ngcontent-%COMP%]:nth-child(3){transform:rotate(-45deg) translate(7px,-7px)}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]{position:absolute;top:100%;left:0;margin-top:12px;background:var(--%NS%bg-card);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid var(--%NS%bg-card-border);border-radius:16px;box-shadow:0 12px 40px #00000040;min-width:min(240px,100vw - 32px);overflow:hidden;animation:_ngcontent-%COMP%_dropdownSlide .2s ease-out;z-index:1000}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-item[_ngcontent-%COMP%]{display:flex;align-items:center;gap:16px;width:100%;text-align:left;padding:16px 20px;color:var(--%NS%nav-item-color, #4267b2);background:none;border:none;text-decoration:none;font-family:Roboto,sans-serif;font-size:16px;font-weight:500;cursor:pointer;transition:all .2s ease;border-bottom:1px solid var(--%NS%border-header)}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-item[_ngcontent-%COMP%]:last-child{border-bottom:none}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-item[_ngcontent-%COMP%]   .nav-icon[_ngcontent-%COMP%]{font-size:20px}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-item[_ngcontent-%COMP%]:hover{background:#007aff14;color:#007aff;padding-left:24px}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-item.active[_ngcontent-%COMP%]{background:#007aff1f;color:#007aff;font-weight:700;border-left:5px solid #007aff;padding-left:15px}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-divider[_ngcontent-%COMP%]{height:1px;background:var(--%NS%border-header);margin:4px 0}@keyframes _ngcontent-%COMP%_dropdownSlide{0%{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}.results-header[_ngcontent-%COMP%]   .results-title[_ngcontent-%COMP%]{font-family:Roboto,arial,sans-serif;font-size:80px!important;font-style:italic;font-weight:900;justify-self:center;width:100%;text-align:center;background:linear-gradient(135deg,#36a34a,#007aff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;text-shadow:none;animation:_ngcontent-%COMP%_titlePulse 2s ease-in-out infinite alternate}.results-header[_ngcontent-%COMP%]   .results-title[_ngcontent-%COMP%]:focus-visible{outline:2px solid #007aff;outline-offset:4px}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]{display:flex;align-items:center;justify-content:flex-end}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   .logo-btn[_ngcontent-%COMP%]{display:inline-flex;padding:0;border:0;background:none;border-radius:8px;cursor:pointer}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   .logo-btn[_ngcontent-%COMP%]:focus-visible{outline:2px solid #007aff;outline-offset:4px}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%]{cursor:pointer;transition:all .3s ease;height:46px;width:auto;padding:3px 10px;box-sizing:border-box;border-radius:8px;background:#fff}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%]:hover{transform:scale(1.08)}@keyframes _ngcontent-%COMP%_titlePulse{0%{filter:brightness(1)}to{filter:brightness(1.1)}}.results[_ngcontent-%COMP%]{display:block;clear:both;padding:0;margin-top:-30px}.results[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%]{font-family:Georgia,serif;font-size:28px;font-style:italic;text-align:center;margin-bottom:24px;background:linear-gradient(135deg,#667eea,#764ba2);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;animation:_ngcontent-%COMP%_congratsReveal .8s ease-out .3s both}@keyframes _ngcontent-%COMP%_congratsReveal{0%{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}.results[_ngcontent-%COMP%]   .section-heading[_ngcontent-%COMP%]{font-family:Space Mono,monospace;font-size:28px;font-weight:700;text-align:center;color:var(--%NS%section-heading-color, #4267b2);margin:-75px 0 20px;padding-bottom:12px;border-bottom:2px solid rgba(0,122,255,.2);animation:_ngcontent-%COMP%_fadeIn .5s ease-out}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]{display:flex;flex-direction:column;margin-top:24px;animation:_ngcontent-%COMP%_fadeIn .5s ease-out .5s both}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]{background:var(--%NS%bg-card-alpha);border-radius:16px;padding:0;overflow:hidden;border:1px solid var(--%NS%bg-card-border);box-shadow:0 4px 16px #00000014;transition:all .3s ease}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]:hover{box-shadow:0 6px 24px #0000001f}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[open][_ngcontent-%COMP%]{background:var(--%NS%bg-card);padding-bottom:20px}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[open][_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]{border-bottom:1px solid var(--%NS%border-header);margin-bottom:20px}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[open][_ngcontent-%COMP%] > *[_ngcontent-%COMP%]:not(summary){padding:0 20px}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]{font-size:16px;font-weight:600;color:#007aff;outline:none;text-align:center;padding:16px 20px;cursor:pointer;transition:all .3s ease;display:flex;align-items:center;justify-content:center;gap:8px;list-style:none}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]::-webkit-details-marker{display:none}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]:before{content:"\\1f4cb";font-size:20px}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]:after{content:"\\25bc";font-size:12px;transition:transform .3s ease;margin-left:8px}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]:hover{background:#007aff14;color:#0068d9}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[open][_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]:after{transform:rotate(180deg)}.results[_ngcontent-%COMP%]   hr[_ngcontent-%COMP%]{border:none;height:1px;background:linear-gradient(90deg,transparent,rgba(0,122,255,.3),transparent);margin:24px 0}.results[_ngcontent-%COMP%]   .loading-muted[_ngcontent-%COMP%]{text-align:center;color:gray;font-style:italic;padding:20px;animation:_ngcontent-%COMP%_pulse 1.5s ease-in-out infinite}@keyframes _ngcontent-%COMP%_pulse{0%,to{opacity:.6}50%{opacity:1}}@media(max-width:900px){.results-header[_ngcontent-%COMP%]   .results-title[_ngcontent-%COMP%]{font-size:100px!important}}@media(max-width:768px){.results-header[_ngcontent-%COMP%]{gap:16px;margin-top:0!important}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%]{height:36px;width:auto}.results-header[_ngcontent-%COMP%]   .results-title[_ngcontent-%COMP%]{font-size:80px!important}.results[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%]{font-size:22px}}@media(max-width:600px){.results-header[_ngcontent-%COMP%]{grid-template-columns:1fr 1fr;grid-template-rows:auto auto;gap:12px;margin-top:0!important}.results-header[_ngcontent-%COMP%]   .header-left[_ngcontent-%COMP%]{grid-column:1;grid-row:1}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]{justify-self:start;display:block!important;visibility:visible!important;opacity:1!important}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn[_ngcontent-%COMP%]{display:flex!important;visibility:visible!important;opacity:1!important}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]{grid-column:2;grid-row:1;justify-self:end}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%]{height:auto!important;width:120px!important}.results-header[_ngcontent-%COMP%]   .results-title[_ngcontent-%COMP%]{grid-column:1/-1;grid-row:2;width:100%;font-size:60px!important;margin-top:10px}mat-card[_ngcontent-%COMP%]{margin:4px;padding:4px;overflow:visible!important}  .mat-mdc-card-content{padding:0 4px!important}  .mat-expansion-panel{margin:0!important}.results[_ngcontent-%COMP%]{margin-top:0!important}.results[_ngcontent-%COMP%]   .section-heading[_ngcontent-%COMP%]{margin-top:-20px!important;font-size:22px!important}}.defer-placeholder[_ngcontent-%COMP%]{min-height:200px}.defer-error[_ngcontent-%COMP%]{min-height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px 16px;text-align:center;font-family:Space Mono,monospace;background:var(--%NS%bg-secondary);border:1px solid var(--%NS%border-color);border-radius:8px}.defer-error[_ngcontent-%COMP%]   .material-icons[_ngcontent-%COMP%]{font-size:40px;width:40px;height:40px;color:#a03800}.defer-error[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]{margin:0;max-width:42ch;font-size:15px;line-height:1.5;color:var(--%NS%text-secondary)}.defer-retry[_ngcontent-%COMP%]{font-family:Space Mono,monospace;font-size:14px;font-weight:700;color:var(--%NS%bg-card);background:#007aff;border:none;border-radius:6px;padding:8px 20px;cursor:pointer;transition:background .2s ease}.defer-retry[_ngcontent-%COMP%]:hover, .defer-retry[_ngcontent-%COMP%]:focus-visible{background:#0062cc}[data-theme=dark][_nghost-%COMP%], [data-theme=dark]   [_nghost-%COMP%]{--%NS%nav-item-color: #eaeaea;--%NS%section-heading-color: #eaeaea}[data-theme=dark][_nghost-%COMP%]   .results[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%], [data-theme=dark]   [_nghost-%COMP%]   .results[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%]{background-image:linear-gradient(135deg,#a5b4fc,#d8b4fe)}`]})}}return i$2})();export{_a as ResultsComponent};