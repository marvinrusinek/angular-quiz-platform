import{$n as jt,$r as ru,Bt as Y,Cn as fD,Dr as ob,Ei as wm,Ft as XC,Jr as rT,Lr as pT,Lt as XT,M as Ie,Mr as os,Mt as WE,N as JC,Ot as Vg,Pi as zy,Q as NE,Rr as pV,S as Gb,Sn as et,Ti as wd,Un as ib,Ut as Z,W as Lg,Wr as qd,Xn as jb,Zn as jg,_ as Dg,_r as mt,b as EV,bn as eb,ci as tc,cr as lo,di as tu,dt as RI,ei as rv,en as _y,gn as dm,gt as S,hi as ue,ht as Rt,j as Ht,ji as ze,jn as gm,ki as zT,kn as gV,l as Bs,ni as sT,nn as aT,nt as Og,oi as tC,pt as Re,q as Mb,qn as iu,qr as rC,ri as sm,rr as kg,ti as sC,tr as jy,u as C,wn as fT,wr as nu,wt as Ud,x as Eg,xi as vg,yn as eT,yr as nT,z as KT}from"./chunk-lq2CRya6.js";import{N as Rh,U as ae,W as ag,Y as dg,Z as gg,_ as Ha,_t as yg,ct as pg,et as ig,it as lg,mt as vg$1,ot as og,pt as ug,q as cg,st as pe,t as $l,vt as yr,w as Lg$1}from"./chunk-BtQLM0Iq.js";import{n as f}from"./chunk-HHcs9kqQ.js";import"./chunk-r2I9c7QA.js";import"./chunk-fCvYFrKZ.js";import"./chunk-524PYbht.js";import{t as M}from"./chunk-DIb4jYIL.js";import{a as n,i,r as c,t as S$1}from"./chunk-BOb4DvHe.js";import"./chunk-Ci-FsoGY.js";import"./chunk-09UH14C6.js";import{r as P,t as $}from"./chunk-BTMSdQup.js";import{c as Ke$1,l as Ls}from"./chunk-C69ARD-G.js";import{t as E}from"./chunk-D5EgwryY.js";import{Bt as z,C as E$1,G as yt,K as $o,L as R,M as E$2,Mt as B,N as F,R as T,Ut as E$3,bt as V,c as U,d as _e,l as Y$1,n as Ct,ot as se,r as Hr,ut as v$1,v,x as xt}from"./main-YUOHK3GU.js";import{t as I}from"./chunk-RCFGH6dE.js";import{i as gt}from"./chunk-CKVzf_Mv.js";import"./chunk-Bq3XW11Y.js";import{a as Ce,c as V$1,n as me,o as j,s as qe}from"./chunk-CHAJIIbx.js";import"./chunk-hGibgrmz.js";import{t as R$1}from"./chunk-DTxAlNhW.js";import{n as S$2}from"./chunk-D7qAjs292.js";var Fe=(()=>{class i{static ɵfac=function(e){return new(e||i)};static ɵmod=rC({type:i});static ɵinj=wd({imports:[S$2,se,Ls]})}return i})();var Qe=(()=>{class i{constructor(){this.selectedOptionService=C(xt),this.injector=C(ue)}buildAnalysis(t){let e=this.resolveQuizId();return(t??[]).map((n,o)=>{let a=n.options??[],m=this.getSelectedOptions(a,o),O=m.map(g=>v(g.text)),M=n.questionText??``,u=this.authorizedReveal(e,M),P=u?u.correctOptionTexts.map(g=>v(g)):[],nt=P.length>0&&P.every(g=>O.includes(g)),ot=P.map(g=>a.find(at=>v(at.text??``)===g)).map(g=>g?.optionId!=null?String(g.optionId):``).filter(g=>g.length>0);return{questionIndex:o,questionText:M,wasCorrect:nt,selectedOptionIds:m.map(g=>g.optionId).filter(g=>g.length>0),correctOptionIds:ot,selectedOptionTexts:m.map(g=>g.text),correctOptionTexts:u?[...u.correctOptionTexts]:P,explanation:u?u.explanation:null}})}isIncomplete(t,e){return!t||!e?!1:this.tryGet(Y$1)?.verdictFor(t,e).phase===`incomplete`}authorizedReveal(t,e){if(!t||!e)return null;let n=this.tryGet(Y$1);if(!n)return null;let o=n.verdictFor(t,e);return o.phase!==`resolved`&&o.phase!==`expired`||o.correctOptionTexts.length===0?null:{correctOptionTexts:o.correctOptionTexts,explanation:o.explanation}}tryGet(t){try{return this.injector.get(t,null)}catch(e){return null}}resolveQuizId(){let e=this.tryGet(U)?.quizId;return typeof e==`string`&&e.length>0?e:void 0}getSelectedOptions(t,e){let n=this.selectedOptionService.rawSelectionsMap.get(e);return(n&&n.length>0?n:this.selectedOptionService.selectedOptionsMap.get(e)??[]).map(a=>{let m=this.matchOption(t,a);return{text:a.text||(m>=0?t[m]?.text:``)||``,optionId:m>=0&&t[m]?.optionId!=null?String(t[m].optionId):a.optionId!=null?String(a.optionId):``}}).filter(a=>a.text.length>0)}matchOption(t,e){let n=t.findIndex(o=>o.optionId!=null&&e.optionId!=null&&e.optionId!==-1&&String(o.optionId)===String(e.optionId));return n===-1&&e.text&&(n=t.findIndex(o=>o.text===e.text)),n===-1&&typeof e.optionId==`number`&&e.optionId>=0&&e.optionId<t.length&&(n=e.optionId),n}static{this.ɵfac=function(e){return new(e||i)}}static{this.ɵprov=lo({token:i,factory:i.ɵfac})}}return i})();var ai=2;var si=3;var ri=50;var Ut=i=>(i.explanation??``).trim().length>0||(i.correctOptionTexts?.length??0)>0;var Ue=(()=>{class i{constructor(){this.attempts=C(B)}pending(t,e){let n=new Set,o=[];for(let a of e){let m=a.questionText??``,O=v(m);if(!m||n.has(O)||Ut(a))continue;n.add(O);let M=this.attempts.issuedDeadline(t,m);M!==null&&o.push({questionText:m,deadlineMs:M})}return o.sort((a,m)=>a.deadlineMs-m.deadlineMs)}skipped(t,e){let n=new Set;for(let o of e){let a=o.questionText??``;!a||Ut(o)||n.add(v(a))}return n}reviewSkipped(t,e){let n=this.skipped(t,e);return n.size===0||!this.attempts.canReview(t)?jt:jy(()=>this.attempts.review(t)).pipe(et(o=>Re(o.questions.filter(a=>n.has(v(a.questionText))))),mt(o=>({questionText:o.questionText,correctOptionTexts:[...o.correctOptionTexts],explanation:o.explanation})),Bs(()=>jt))}reveals(t,e){return zy(this.revealsWithReceipts(t,e),this.reviewSkipped(t,e))}revealsWithReceipts(t,e){return Re(this.pending(t,e)).pipe(et(n=>jy(()=>{let o=n.deadlineMs-Date.now();return Ht(o>0?o+ri:0)}).pipe(et(()=>this.fetchOne(t,n.questionText))),ai))}fetchOne(t,e){return jy(()=>this.attempts.revealIssued(t,e)).pipe(rv({count:si,delay:n=>n instanceof z?Ht(n.retryAfterMs):_y(()=>n)}),mt(n=>({questionText:e,correctOptionTexts:[...n.correctOptionTexts],explanation:n.explanation})),Bs(()=>jt))}static{this.ɵfac=function(e){return new(e||i)}}static{this.ɵprov=lo({token:i,factory:i.ɵfac})}}return i})();function $t(i,c,t){return c.size===0?i:i.map(e=>{if(Ut(e))return e;let n=v(e.questionText??``),o=c.get(n);if(!o)return e;let a=t[e.questionIndex],m=a&&v(a.questionText??``)===n?a:t.find(u=>v(u.questionText??``)===n);if(!m||o.correctOptionTexts.length===0)return e;let O=m.options??[],M=o.correctOptionTexts.map(u=>O.find(P=>v(P.text??``)===v(u)));return M.some(u=>!u)?e:Y(Z({},e),{correctOptionTexts:[...o.correctOptionTexts],correctOptionIds:M.map(u=>u?.optionId!=null?String(u.optionId):``).filter(u=>u.length>0),explanation:o.explanation})})}var ci=(i,c)=>c.id;function li(i,c){if(i&1&&(nu(0,`span`,7),Mb(1),ru()),i&2){let t=KT().$implicit;fD(),iu(` `,t.icon,` `)}}function di(i,c){if(i&1&&(nu(0,`li`,5)(1,`span`,6),nT(2,li,2,1,`span`,7),Mb(3),ru(),nu(4,`span`,8),Mb(5),ru()()),i&2){let t=c.$implicit;fD(2),rT(t.icon?2:-1),fD(),iu(` `,t.name,` `),fD(2),wm(t.description)}}function mi(i,c){if(i&1&&(nu(0,`section`,1)(1,`h2`,2)(2,`span`,3),Mb(3,` 🏆 `),ru(),Vg(4),zT(5,0),fT(),ru(),nu(6,`ul`,4),sT(7,di,6,3,`li`,5,ci),ru()()),i&2){let t=KT();fD(7),aT(t.achievements())}}var $e=(()=>{class i{constructor(){this.achievements=pV([])}static{this.ɵfac=function(e){return new(e||i)}}static{this.ɵcmp=tC({type:i,selectors:[[`codelab-achievement-unlocked`]],inputs:{achievements:[1,`achievements`]},decls:1,vars:1,consts:()=>{let t;return t=$localize`Achievement Unlocked`,[t,[`role`,`status`,`aria-live`,`polite`,1,`achievement-unlocked`],[1,`achievement-unlocked__heading`],[`aria-hidden`,`true`,1,`achievement-unlocked__icon`],[1,`achievement-unlocked__list`],[1,`achievement-unlocked__item`],[1,`achievement-unlocked__name`],[`aria-hidden`,`true`,1,`achievement-unlocked__emoji`],[1,`achievement-unlocked__desc`]]},template:function(e,n){e&1&&nT(0,mi,9,0,`section`,1),e&2&&rT(n.achievements().length>0?0:-1)},styles:[`.achievement-unlocked[_ngcontent-%COMP%]{max-width:640px;margin:22px auto 8px;padding:14px 18px;border:1px solid var(--%NS%border-color, #e0e0e0);border-left:4px solid #f5a623;border-radius:10px;background:var(--%NS%bg-secondary, #f5f5f5);box-sizing:border-box}.achievement-unlocked__heading[_ngcontent-%COMP%]{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:15px;font-weight:700;color:var(--%NS%text-primary, #212121)}.achievement-unlocked__icon[_ngcontent-%COMP%]{font-size:18px;line-height:1}.achievement-unlocked__list[_ngcontent-%COMP%]{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.achievement-unlocked__item[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:2px}.achievement-unlocked__name[_ngcontent-%COMP%]{font-size:14px;font-weight:600;color:var(--%NS%text-primary, #212121)}.achievement-unlocked__emoji[_ngcontent-%COMP%]{margin-right:4px}.achievement-unlocked__desc[_ngcontent-%COMP%]{font-size:13px;line-height:1.5;color:var(--%NS%text-secondary, #555555)}@media(max-width:600px){.achievement-unlocked[_ngcontent-%COMP%]{margin:18px 8px 8px;padding:12px 14px}}`]})}}return i})();var pi=(i,c)=>c.id;function hi(i,c){if(i&1&&(os(0,`span`,12),Mb(1),tu()),i&2){let t=KT().$implicit;fD(),iu(` `,t.icon,` `)}}function _i(i,c){if(i&1&&(os(0,`li`,6)(1,`div`,7)(2,`div`,8)(3,`span`,9),Mb(4),tu(),os(5,`span`,10)(6,`span`,11),nT(7,hi,2,1,`span`,12),Mb(8),tu(),os(9,`span`,13),Mb(10),tu()(),os(11,`span`,14),Mb(12),tu()(),Lg(13,`span`,15),tu()()),i&2){let t=c.$implicit,e=KT(2);gm(`is-earned`,t.earned)(`is-locked`,!t.earned),fD(4),iu(` `,t.earned?`✓`:`🔒`,` `),fD(3),rT(t.icon?7:-1),fD(),iu(` `,t.name,` `),fD(2),iu(``,t.description,`\xA0`),fD(2),wm(e.statusLabel(t)),fD(),Og(`appIntroExposedText`,e.rowLabel(t))}}function gi(i,c){if(i&1&&(os(0,`section`,0)(1,`h2`,1)(2,`span`,2),Mb(3,` 🏆 `),tu(),os(4,`span`,3),Mb(5),tu()(),os(6,`ul`,4),sT(7,_i,14,10,`li`,5,pi),tu()()),i&2){let t=KT();fD(5),wm(t.toggleLabel()),fD(2),aT(t.achievements())}}var je=(()=>{class i{constructor(){this.achievements=pV([]),this.total=Rt(()=>this.achievements().length),this.earnedCount=Rt(()=>this.achievements().filter(t=>t.earned).length),this.toggleLabel=Rt(()=>$localize`Achievements, ${this.earnedCount()} of ${this.total()}`)}rowLabel(t){let e=t.description.replace(/\.$/,``);return $localize`${t.name}. ${e}. ${this.statusLabel(t)}.`}statusLabel(t){return t.earned?$localize`Earned`:$localize`Locked`}static{this.ɵfac=function(e){return new(e||i)}}static{this.ɵcmp=tC({type:i,selectors:[[`codelab-achievements-catalog`]],inputs:{achievements:[1,`achievements`]},decls:1,vars:1,consts:[[1,`achievements-catalog`],[1,`achievements-catalog__heading`],[`aria-hidden`,`true`,1,`achievements-catalog__icon`],[1,`achievements-catalog__title`],[`id`,`achievements-catalog-list`,`role`,`none`,1,`achievements-catalog__list`],[1,`achievements-catalog__item`,3,`is-earned`,`is-locked`],[1,`achievements-catalog__item`],[`role`,`group`,1,`achievements-catalog__row`],[`data-intro-visible`,``,`aria-hidden`,`true`,1,`achievements-catalog__visible`],[1,`achievements-catalog__state-icon`],[1,`achievements-catalog__body`],[1,`achievements-catalog__name`],[1,`achievements-catalog__emoji`],[`data-intro-font-ref`,``,1,`achievements-catalog__desc`],[1,`achievements-catalog__badge`],[`exposedTextMode`,`cover`,`exposedTextBox`,`group`,3,`appIntroExposedText`]],template:function(e,n){e&1&&nT(0,gi,9,1,`section`,0),e&2&&rT(n.total()>0?0:-1)},dependencies:[E$1],styles:[`@charset "UTF-8";.achievements-catalog[_ngcontent-%COMP%]{max-width:640px;margin:12px auto 8px;border:1px solid var(--%NS%border-color, #e0e0e0);border-radius:10px;background:var(--%NS%bg-secondary, #f5f5f5);box-sizing:border-box;overflow:hidden}.achievements-catalog__heading[_ngcontent-%COMP%]{display:flex;align-items:center;gap:8px;margin:0;padding:12px 16px;font:inherit;color:var(--%NS%text-primary, #212121)}.achievements-catalog__icon[_ngcontent-%COMP%]{font-size:17px;line-height:1}.achievements-catalog__title[_ngcontent-%COMP%]{font-size:15px;font-weight:700}.achievements-catalog__list[_ngcontent-%COMP%]{list-style:none;margin:0;padding:4px 0 8px;border-top:1px solid var(--%NS%border-color, #e0e0e0)}.achievements-catalog__item[_ngcontent-%COMP%]{padding:8px 16px}.achievements-catalog__row[_ngcontent-%COMP%]{position:relative;display:flex;align-items:flex-start;gap:10px}.achievements-catalog__visible[_ngcontent-%COMP%]{display:contents}.achievements-catalog__state-icon[_ngcontent-%COMP%]{flex:0 0 auto;width:18px;text-align:center;font-size:14px;line-height:1.4}.achievements-catalog__item.is-earned[_ngcontent-%COMP%]   .achievements-catalog__state-icon[_ngcontent-%COMP%]{color:#2e9e5b}.achievements-catalog__body[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:2px;flex:1 1 auto}.achievements-catalog__name[_ngcontent-%COMP%]{font-size:14px;font-weight:600;color:var(--%NS%text-primary, #212121)}.achievements-catalog__emoji[_ngcontent-%COMP%]{margin-right:4px}.achievements-catalog__desc[_ngcontent-%COMP%]{font-size:13px;line-height:1.4;color:var(--%NS%text-secondary, #555555)}.achievements-catalog__item.is-locked[_ngcontent-%COMP%]   .achievements-catalog__name[_ngcontent-%COMP%], .achievements-catalog__item.is-locked[_ngcontent-%COMP%]   .achievements-catalog__desc[_ngcontent-%COMP%]{opacity:.6}.achievements-catalog__badge[_ngcontent-%COMP%]{flex:0 0 auto;align-self:center;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px}.achievements-catalog__item.is-earned[_ngcontent-%COMP%]   .achievements-catalog__badge[_ngcontent-%COMP%]{color:#2e9e5b}.achievements-catalog__item.is-locked[_ngcontent-%COMP%]   .achievements-catalog__badge[_ngcontent-%COMP%]{color:var(--%NS%text-secondary, #888888)}@media(max-width:600px){.achievements-catalog[_ngcontent-%COMP%]{margin:12px 8px 8px}}`]})}}return i})();function ui(i,c){if(i&1&&(os(0,`section`,0)(1,`div`,1)(2,`div`,2)(3,`div`,3)(4,`span`,4),Mb(5,`💡`),tu(),Mb(6),tu(),os(7,`p`,5),Mb(8),tu()(),Lg(9,`span`,6),tu()()),i&2){let t=KT();fD(6),iu(` `,t.label,` `),fD(2),wm(c),fD(),Og(`appIntroExposedText`,t.exposedText())}}var He=(()=>{class i{constructor(){this.facts=pV(),this.label=$localize`Angular Fact`,this.exposedText=Rt(()=>{let t=this.fact();return t?$localize`${this.label}. ${t}`:``}),this.fact=Rt(()=>{let t=this.facts();return!t||t.length===0?null:t[Math.floor(Math.random()*t.length)]})}static{this.ɵfac=function(e){return new(e||i)}}static{this.ɵcmp=tC({type:i,selectors:[[`codelab-quiz-fact`]],inputs:{facts:[1,`facts`]},decls:1,vars:1,consts:[[1,`quiz-fact`],[`role`,`group`,1,`quiz-fact__group`],[`data-intro-visible`,``,`aria-hidden`,`true`,1,`quiz-fact__visible`],[1,`quiz-fact__heading`],[1,`quiz-fact__icon`],[`data-intro-font-ref`,``,1,`quiz-fact__text`],[`exposedTextMode`,`cover`,`exposedTextBox`,`group`,3,`appIntroExposedText`]],template:function(e,n){if(e&1&&nT(0,ui,10,3,`section`,0),e&2){let o;rT((o=n.fact())?0:-1,o)}},dependencies:[E$1],styles:[`.quiz-fact[_ngcontent-%COMP%]{max-width:640px;margin:22px auto 8px;padding:14px 18px;border:1px solid var(--%NS%border-color, #e0e0e0);border-left:4px solid var(--%NS%text-link, #3b98fd);border-radius:10px;background:var(--%NS%bg-secondary, #f5f5f5);box-sizing:border-box}.quiz-fact__group[_ngcontent-%COMP%]{position:relative}.quiz-fact__visible[_ngcontent-%COMP%]{display:contents}.quiz-fact__heading[_ngcontent-%COMP%]{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:15px;font-weight:700;color:var(--%NS%text-primary, #212121)}.quiz-fact__icon[_ngcontent-%COMP%]{font-size:18px;line-height:1}.quiz-fact__text[_ngcontent-%COMP%]{margin:0;font-size:14px;line-height:1.5;color:var(--%NS%text-secondary, #555555)}@media(max-width:600px){.quiz-fact[_ngcontent-%COMP%]{margin:18px 8px 8px;padding:12px 14px}}`]})}}return i})();var Ve=(()=>{class i{static ɵfac=function(e){return new(e||i)};static ɵmod=rC({type:i});static ɵinj=wd({imports:[Ls]})}return i})();var Be=(()=>{class i{static ɵfac=function(e){return new(e||i)};static ɵmod=rC({type:i});static ɵinj=wd({imports:[Ls]})}return i})();var fi=[`*`];var xi=`.mdc-list {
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
`;var bi=new S(`MAT_LIST_CONFIG`);var Ge=(()=>{class i{_isNonInteractive=!0;get disableRipple(){return this._disableRipple}set disableRipple(t){this._disableRipple=E(t)}_disableRipple=!1;get disabled(){return this._disabled()}set disabled(t){this._disabled.set(E(t))}_disabled=ze(!1);_defaultOptions=C(bi,{optional:!0});static ɵfac=function(e){return new(e||i)};static ɵdir=sC({type:i,hostVars:1,hostBindings:function(e,n){e&2&&kg(`aria-disabled`,n.disabled)},inputs:{disableRipple:`disableRipple`,disabled:`disabled`}})}return i})();var Xe=(()=>{class i extends Ge{_isNonInteractive=!1;static ɵfac=(()=>{let t;return function(n){return(t||(t=RI(i)))(n||i)}})();static ɵcmp=tC({type:i,selectors:[[`mat-nav-list`]],hostAttrs:[`role`,`navigation`,1,`mat-mdc-nav-list`,`mat-mdc-list-base`,`mdc-list`],exportAs:[`matNavList`],features:[jb([{provide:Ge,useExisting:i}]),vg],ngContentSelectors:fi,decls:1,vars:0,template:function(e,n){e&1&&(XT(),eb(0))},styles:[xi],encapsulation:2})}return i})();var Ke=(()=>{class i{static ɵfac=function(e){return new(e||i)};static ɵmod=rC({type:i});static ɵinj=wd({imports:[Ke$1,gt,Be,Ls,Ve]})}return i})();var We=(()=>{class i$1{constructor(){this.dotStatusService=C(Ce),this.explanationTextService=C(me),this.quizPersistence=C(j),this.questionTimingService=C(qe),this.questionVerdictService=C(Y$1),this.progressionService=C(I),this.quizService=C(U),this.selectedOptionService=C(xt),this.themeService=C(v$1),this.timerService=C(V$1),this.router=C(ae),this.quizId=ze(``)}ngOnInit(){this.quizId.set(this.quizService.quizId)}restartQuiz(){this.ensureQuizId();let t=this.quizId();this.resetScoreAndResults(),this.resetQuizSession(t),this.resetQuizRuntimeState(),this.resetDotStatus(t),this.clearRestartStorageState(),this.resetThemeToLight(),this.clearResultsUiState(),t&&this.router.navigate([`/quiz/question`,t,1])}selectQuiz(){this.selectedOptionService.clearState();let t=this.quizId()||this.quizService.quizId,n$1=(n(`finalResult`,{}).total??0)>0;if(t){let o=n$1?ug:vg$1,a=n(o,[]);a.includes(t)||(a.push(t),i(o,a))}this.quizService.resetAll(),this.quizService.resetQuestions(),this.explanationTextService.resetExplanationState(),this.timerService.clearTimerState(),this.themeService.isDark()&&this.themeService.toggle(),S$1(`resultsActiveSection`),this.quizId.set(``),this.router.navigate([`/select/`])}ensureQuizId(){this.quizId()||this.quizId.set(this.quizService.quizId)}resetScoreAndResults(){this.quizService.resetScore(),localStorage.removeItem(cg),localStorage.removeItem(`questionCorrectness`),this.quizService.clearFinalResult()}resetQuizSession(t){t&&(this.quizService.resetQuizSessionForNewRun(t),this.selectedOptionService.clearState())}resetQuizRuntimeState(){this.quizService.resetAll(),this.quizService.resetQuestions(),this.explanationTextService.resetExplanationState(),this.timerService.clearTimerState(),this.timerService.clearDurableCompletionTime(this.quizId()),this.timerService.beginNewRun(),this.questionTimingService.clearTiming(),this.questionVerdictService.clearAll(),this.progressionService.clear();let t=this.quizId();t&&this.questionVerdictService.clearEarnedVerdicts(t)}resetDotStatus(t){this.dotStatusService.clearAllMaps(),this.selectedOptionService.clickConfirmedDotStatus.clear(),this.selectedOptionService.lastClickedCorrectByQuestion.clear(),this.selectedOptionService.clearRefreshBackup(),this.quizService.questionCorrectness.clear(),t&&(this.selectedOptionService.clearAllSelectionsForQuiz(t),this.quizPersistence.clearAllPersistedDotStatus(t),this.quizPersistence.clearClickConfirmedDotStatus(20))}clearRestartStorageState(){try{this.clearQuestionSessionStorage(),this.clearGlobalSessionStorage(),this.clearQuizProgressLocalStorage(),sessionStorage.setItem(`freshStartFromResults`,`true`)}catch(t){f(`return.component.ts`,t)}}clearQuestionSessionStorage(){for(let t=0;t<100;t++)sessionStorage.removeItem(og+t),sessionStorage.removeItem(ig+t),sessionStorage.removeItem(`quiz_selection_`+t),sessionStorage.removeItem(ag+t),sessionStorage.removeItem(`feedbackText_`+t)}clearGlobalSessionStorage(){sessionStorage.removeItem(pg),sessionStorage.removeItem(`rawSelectionsMap`),sessionStorage.removeItem(`selectionHistory`),sessionStorage.removeItem(lg),sessionStorage.removeItem(`answeredQuestionIndices`)}clearQuizProgressLocalStorage(){let t=[];for(let e=0;e<localStorage.length;e++){let n=localStorage.key(e);n&&(n.startsWith(`quiz_dot_status_`)||n.startsWith(`quiz_progress_`))&&t.push(n)}for(let e of t)localStorage.removeItem(e)}resetThemeToLight(){this.themeService.isDark()&&this.themeService.toggle()}clearResultsUiState(){try{sessionStorage.removeItem(`resultsActiveSection`)}catch(t){f(`return.component.ts`,t)}}static{this.ɵfac=function(e){return new(e||i$1)}}static{this.ɵcmp=tC({type:i$1,selectors:[[`codelab-results-return`]],decls:26,vars:0,consts:()=>{let t;t=$localize`restart`;let e;e=$localize`select quiz`;let n;n=$localize`Restart Quiz`;let o;o=$localize`Select Quiz`;let a;return a=$localize`View Your Progress`,[n,o,a,[1,`return`],[`type`,`button`,`title`,t,1,`btn`,`hvr-radial-out`,`mdc-button`,`mdc-button--outlined`,3,`click`],[1,`mdc-button__ripple`],[`aria-hidden`,`true`,1,`material-icons`,`mdc-button__icon`],[1,`mdc-button__label`],[`type`,`button`,`title`,e,1,`btn`,`hvr-radial-out`,`mdc-button`,`mdc-button--outlined`,3,`click`],[`type`,`button`,`routerLink`,`/progress`,1,`btn`,`hvr-radial-out`,`mdc-button`,`mdc-button--outlined`,`progress-link`]]},template:function(e,n){e&1&&(os(0,`section`,3)(1,`mat-card-actions`)(2,`mat-nav-list`)(3,`button`,4),sm(`click`,function(){return n.restartQuiz()}),Lg(4,`div`,5),os(5,`i`,6),Mb(6,`power_settings_new`),tu(),Mb(7,`\xA0\xA0 `),os(8,`span`,7)(9,`strong`),zT(10,0),tu()()(),os(11,`button`,8),sm(`click`,function(){return n.selectQuiz()}),Lg(12,`div`,5),os(13,`i`,6),Mb(14,`select_all`),tu(),Mb(15,`\xA0\xA0 `),os(16,`span`,7)(17,`strong`),zT(18,1),tu()()(),os(19,`button`,9),Lg(20,`div`,5),os(21,`i`,6),Mb(22,`score`),tu(),os(23,`span`,7)(24,`strong`),zT(25,2),tu()()()()()())},dependencies:[R,E$2,Ke,Xe,yr],styles:[`.return[_ngcontent-%COMP%]{clear:left;text-align:center;margin-top:0;padding-top:20px;display:flex;justify-content:center;width:100%}.return[_ngcontent-%COMP%]   mat-card-actions[_ngcontent-%COMP%]{display:flex;justify-content:center;width:100%}.return[_ngcontent-%COMP%]   mat-nav-list[_ngcontent-%COMP%]{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;padding:0}.return[_ngcontent-%COMP%]   .btn[_ngcontent-%COMP%]{margin-right:15px;padding:5px 10px;background-color:#20b2aa;color:#fff;border:1px solid #0f0000;border-radius:5px;text-decoration:none;display:flex;align-items:center;gap:4px;font:inherit;cursor:pointer}.return[_ngcontent-%COMP%]   .mdc-button[_ngcontent-%COMP%]{display:inline-flex;vertical-align:middle}.btn[_ngcontent-%COMP%]{position:relative;overflow:hidden}.btn[_ngcontent-%COMP%]:after{display:none;content:"";position:absolute;border-radius:50%;background-color:#0000004d;width:100px;height:100px;margin-top:-50px;margin-left:-50px;top:50%;left:50%;animation:_ngcontent-%COMP%_ripple 1s;opacity:0}.btn[_ngcontent-%COMP%]:focus:not(:active):after{display:block}@keyframes _ngcontent-%COMP%_ripple{0%{opacity:1;transform:scale(0)}to{opacity:0;transform:scale(10)}}.progress-link[_ngcontent-%COMP%]   .mdc-button__label[_ngcontent-%COMP%]{margin-inline-start:calc(.556em + 4px)}`]})}}return i$1})();var yi=[`resultsHeading`];var ki=[`menuToggle`];var Ci=()=>[import(`./chunk-D1vjrdqQ2.js`).then(i=>i.ChallengeComponent)];var Ze=()=>[import(`./chunk-DtPD88Mg2.js`).then(i=>i.StatisticsComponent)];var Ye=()=>[import(`./chunk-BFqfzYAw2.js`).then(i=>i.SummaryReportComponent)];var wi=()=>[import(`./chunk-CKr35O-b2.js`).then(i=>i.AccordionComponent)];function Mi(i,c){if(i&1){let t=pT();os(0,`div`,28)(1,`i`,29),Mb(2,`cloud_off`),tu(),os(3,`p`),zT(4,4),tu(),os(5,`button`,30),sm(`click`,function(){Ud(t);return qd(KT().reloadPage())}),zT(6,5),tu()()}}function Ni(i,c){if(i&1){let t=pT();os(0,`nav`,31),sm(`click`,function(n){return n.stopPropagation()}),os(1,`button`,32),sm(`click`,function(){Ud(t);return qd(KT().setActiveSection(`score`))}),os(2,`span`,33),Mb(3,`📊`),tu(),os(4,`span`),zT(5,6),tu()(),os(6,`button`,32),sm(`click`,function(){Ud(t);return qd(KT().setActiveSection(`report`))}),os(7,`span`,33),Mb(8,`📈`),tu(),os(9,`span`),zT(10,7),tu()(),os(11,`button`,32),sm(`click`,function(){Ud(t);return qd(KT().setActiveSection(`summary`))}),os(12,`span`,33),Mb(13,`📋`),tu(),os(14,`span`),zT(15,8),tu()(),os(16,`button`,32),sm(`click`,function(){Ud(t);return qd(KT().setActiveSection(`highscores`))}),os(17,`span`,33),Mb(18,`🏆`),tu(),os(19,`span`),zT(20,9),tu()(),os(21,`button`,32),sm(`click`,function(){Ud(t);return qd(KT().setActiveSection(`resources`))}),os(22,`span`,33),Mb(23,`📚`),tu(),os(24,`span`),zT(25,10),tu()(),Lg(26,`div`,34),os(27,`button`,32),sm(`click`,function(){Ud(t);return qd(KT().selectQuiz())}),os(28,`span`,33),Mb(29,`🔙`),tu(),os(30,`span`),zT(31,11),tu()()()}if(i&2){let t=KT();fD(),gm(`active`,t.activeSection()===`score`),fD(5),gm(`active`,t.activeSection()===`report`),fD(5),gm(`active`,t.activeSection()===`summary`),fD(5),gm(`active`,t.activeSection()===`highscores`),fD(5),gm(`active`,t.activeSection()===`resources`)}}function Ti(i,c){if(i&1&&Lg(0,`codelab-results-statistics`,36),i&2){let t=KT(2);Og(`viewMode`,`score`)(`quizId`,t.quizId())}}function Oi(i,c){i&1&&Lg(0,`div`,37)}function Ei(i,c){if(i&1&&jg(0,38),i&2){KT(2);Og(`ngTemplateOutlet`,ib(1))}}function Ri(i,c){i&1&&(os(0,`h2`,35),zT(1,12),tu(),Dg(2,Ti,1,2)(3,Oi,1,0)(4,Ei,1,1),JC(5,2,Ze,null,3,4),eT(0,-1))}function Pi(i,c){if(i&1&&Lg(0,`codelab-results-summary`,36),i&2){let t=KT(2);Og(`viewMode`,`summary`)(`quizId`,t.quizId())}}function Ii(i,c){i&1&&Lg(0,`div`,37)}function zi(i,c){if(i&1&&jg(0,38),i&2){KT(2);Og(`ngTemplateOutlet`,ib(1))}}function Ai(i,c){i&1&&(Dg(0,Pi,1,2)(1,Ii,1,0)(2,zi,1,1),JC(3,0,Ye,null,1,2),eT(0,-1))}function Li(i,c){if(i&1&&Lg(0,`codelab-results-accordion`,40),i&2){let t=KT(2);Og(`questions`,t.detailedSummaryQuestions())(`analysis`,t.scoreAnalysis())(`headerLabel`,t.headerLabel())}}function Di(i,c){i&1&&Lg(0,`div`,37)}function qi(i,c){if(i&1&&jg(0,38),i&2){KT(2);Og(`ngTemplateOutlet`,ib(1))}}function Fi(i,c){i&1&&(os(0,`h2`,35),zT(1,13),tu(),os(2,`section`,39),Dg(3,Li,1,3)(4,Di,1,0)(5,qi,1,1),JC(6,3,wi,null,4,5),eT(0,-1),tu())}function Qi(i,c){if(i&1&&Lg(0,`codelab-results-summary`,36),i&2){let t=KT(2);Og(`viewMode`,`highscores`)(`quizId`,t.quizId())}}function Ui(i,c){i&1&&Lg(0,`div`,37)}function $i(i,c){if(i&1&&jg(0,38),i&2){KT(2);Og(`ngTemplateOutlet`,ib(1))}}function ji(i,c){i&1&&(Dg(0,Qi,1,2)(1,Ui,1,0)(2,$i,1,1),JC(3,0,Ye,null,1,2),eT(0,-1))}function Hi(i,c){if(i&1&&Lg(0,`codelab-results-statistics`,36),i&2){let t=KT(2);Og(`viewMode`,`resources`)(`quizId`,t.quizId())}}function Vi(i,c){i&1&&Lg(0,`div`,37)}function Bi(i,c){if(i&1&&jg(0,38),i&2){KT(2);Og(`ngTemplateOutlet`,ib(1))}}function Gi(i,c){i&1&&(os(0,`h2`,35),zT(1,14),tu(),Dg(2,Hi,1,2)(3,Vi,1,0)(4,Bi,1,1),JC(5,2,Ze,null,3,4),eT(0,-1))}function Xi(i,c){i&1&&Lg(0,`codelab-results-challenge`)}var ra=(()=>{class i$2{constructor(){this.dotStatusService=C(Ce),this.quizService=C(U),this.quizStateService=C(Ct),this.selectedOptionService=C(xt),this.timerService=C(V$1),this.scoreAnalysisService=C(Qe),this.reviewRevealService=C(Ue),this.completedReview=C(Hr),this.achievementService=C(V),this.topicPerformanceHistory=C(E$3),this.themeService=C(v$1),this.activatedRoute=C(pe),this.cdRef=C(EV),this.destroyRef=C(Ie),this.router=C(ae),this.metadataApi=C(M),this.quizId=ze(``),this.detailedSummaryQuestions=ze([]),this.headerLabel=ze(``),this.menuOpen=ze(!1),this.activeSection=ze(this.restoreActiveSection()),this.finalResult=ze(null),this.reviewReveals=ze(new Map),this.reviewQuestions=Rt(()=>{let t=this.detailedSummaryQuestions();return t.length>0?t:this.quizService.questionsSig()}),this.scoreAnalysis=Rt(()=>$t(this.finalResult()?.analysis??[],this.reviewReveals(),this.reviewQuestions())),this.resultsHeading=gV(`resultsHeading`),this.menuToggle=gV(`menuToggle`),this.injector=C(ue),this.lastFocusedResultsQuizId=null,this.mountTimeMs=performance.now(),this.backToQuizSelectionLabel=$localize`Angular Quiz Platform — back to quiz selection`,this.newlyEarnedAchievements=ze([]),this.achievementsCatalog=Rt(()=>this.achievementService.catalog()),this.achievementsProcessed=!1,this.pendingAchievementResult=ze(null),this.currentQuizFacts=Rt(()=>(this.metadataApi.factsByQuiz(),this.metadataApi.factsFor(this.quizId()))),this.hasSnapshot=ze(!1),this.routeResultIsValid=!1,this.finalResultStream=P(this.quizService.finalResult$,{initialValue:null}),this.reviewRevealQuizId=null,tc(()=>{if(this.hasSnapshot())return;let t=this.finalResultStream();t&&(!t.quizId||t.quizId!==this.quizId()||(this.finalResult.set(t),this.applyFinalResultSnapshot(t),this.updateHeaderLabel(t.total),this.persistResultsToSession(t),this.finalizeCompletion(t),this.startReviewReveals(t)))}),tc(()=>{if(!this.pendingAchievementResult())return;let e=[...this.metadataApi.difficultyByQuiz()].map(([o,a])=>({quizId:o,difficulty:a})),n=this.achievementService.evaluate(e);n.length>0&&this.newlyEarnedAchievements.set(n),this.cdRef.markForCheck()}),tc(()=>{let t=this.finalResult(),e=this.quizId();!t||!e||this.lastFocusedResultsQuizId===e||(this.lastFocusedResultsQuizId=e,this.focusResultsHeadingOnce())})}focusResultsHeadingOnce(){let e=performance.now()-this.mountTimeMs,n=Math.max(0,500-e);setTimeout(()=>this.resultsHeading()?.nativeElement.focus(),n)}ngOnInit(){window.scrollTo(0,0),this.metadataApi.load().pipe($(this.destroyRef)).subscribe(),this.fetchQuizIdFromParams(),this.setCompletedQuiz(),this.detailedSummaryQuestions.set(this.quizService.getQuestionsInDisplayOrder()),this.updateHeaderLabel(this.quizService.totalQuestions()||this.detailedSummaryQuestions().length);let t=this.quizId(),e=this.quizService.getFinalResultSnapshot();if(e&&t&&e.quizId!==t&&(e=null),!e&&this.routeResultIsValid&&this.quizService.totalQuestions()>0){let n=this.quizService.correctAnswersCountSig(),o=this.quizService.totalQuestions();this.selectedOptionService.recoverAnswersForResults();let a=this.scoreAnalysisService.buildAnalysis(this.detailedSummaryQuestions()),m=this.timerService.calculateTotalElapsedTime(this.timerService.elapsedTimes)||this.timerService.completionTime||0;e={quizId:this.quizId()||this.quizService.quizId,correct:n,total:o,percentage:o>0?Math.round(n/o*100):0,analysis:a,completionTime:m,completedAt:Date.now()}}e&&(this.hasSnapshot.set(!0),e.quizId&&this.quizId.set(e.quizId),this.finalResult.set(e),this.applyFinalResultSnapshot(e),this.updateHeaderLabel(e.total),this.persistResultsToSession(e),this.finalizeCompletion(e),this.startReviewReveals(e),this.routeResultIsValid&&this.quizService.recordCompletedQuizScore(e.quizId,e.percentage,e.total,this.quizService.getCurrentAttemptId()))}reloadPage(){window.location.reload()}toggleMenu(){this.menuOpen.update(t=>!t)}closeMenu(){this.menuOpen.set(!1)}onDocumentClick(t){!this.menuOpen()||t.target?.closest(`.hamburger-menu`)||this.closeMenu()}closeMenuKeepingFocus(){let t=!!document.activeElement?.closest(`.nav-dropdown`);this.closeMenu(),t&&WE(()=>this.menuToggle()?.nativeElement.focus(),{injector:this.injector})}onEscapeKey(){this.menuOpen()&&this.closeMenuKeepingFocus()}setActiveSection(t){this.activeSection.set(t),c(`resultsActiveSection`,t),this.closeMenuKeepingFocus(),window.scrollTo({top:0,behavior:`smooth`}),this.cdRef.markForCheck()}selectQuiz(){let t=this.quizId()||this.quizService.quizId||``,e=this.finalResult(),n$2=!!e&&e.total>0;if(t){let o=n$2?ug:vg$1,a=n(o,[]);a.includes(t)||(a.push(t),i(o,a))}this.quizService.setCompletedQuizId(n$2?t:``),this.quizService.quizCompleted=n$2,this.quizService.resetAll(),this.quizService.resetQuestions(),this.dotStatusService.clearAllMaps(),this.selectedOptionService.lastClickedCorrectByQuestion.clear(),this.selectedOptionService.clearAllSelectionsForQuiz(t),this.selectedOptionService.clearRefreshBackup(),this.selectedOptionService.clickConfirmedDotStatus.clear(),this.quizStateService._answeredQuestionIndices?.clear(),this.quizStateService._hasUserInteracted?.clear(),c(`freshStartFromResults`,`true`);try{for(let a=0;a<100;a++)sessionStorage.removeItem(ig+a),sessionStorage.removeItem(og+a);sessionStorage.removeItem(`rawSelectionsMap`),sessionStorage.removeItem(pg),sessionStorage.removeItem(`selectionHistory`),sessionStorage.removeItem(`finalResult`),_e(),sessionStorage.removeItem(`resultsActiveSection`);let o=[];for(let a=0;a<localStorage.length;a++){let m=localStorage.key(a);m&&(m.startsWith(`quiz_dot_status_`)||m.startsWith(`quiz_progress_`))&&o.push(m)}for(let a of o)localStorage.removeItem(a);localStorage.removeItem(`questionCorrectness`),localStorage.removeItem(pg),localStorage.removeItem(yg),localStorage.removeItem(gg)}catch(o){f(`results.component.ts`,o)}this.themeService.isDark()&&this.themeService.toggle(),this.quizId.set(``),this.router.navigate([`/select/`])}restoreActiveSection(){try{let t=sessionStorage.getItem(`resultsActiveSection`);if(t===`score`||t===`report`||t===`summary`||t===`highscores`||t===`resources`)return t}catch(t){f(`results.component.ts`,t)}return`score`}fetchQuizIdFromParams(){this.activatedRoute.paramMap.pipe($(this.destroyRef)).subscribe(t=>{let e=t.get(`quizId`);e&&(this.quizId.set(e),this.setCompletedQuiz(),this.cdRef.markForCheck())})}setCompletedQuiz(){let t=this.quizId();if(!t){this.routeResultIsValid=!1;return}if(this.routeResultIsValid=this.quizService.hasValidResultFor(t),!!this.routeResultIsValid){this.quizService.setCompletedQuizId(t),this.quizService.setQuizId(t),this.quizService.setQuizStatus($l.COMPLETED);try{let e=n(ug,[]);e.includes(t)||(e.push(t),i(`completedQuizIds`,e))}catch(e){f(`results.component.ts#setCompletedQuiz`,e)}try{sessionStorage.setItem(dg,`${t}|${this.quizService.getCurrentAttemptId()}`)}catch(e){f(`results.component#markResultsReached`,e)}}}applyFinalResultSnapshot(t){this.quizService.totalQuestions.set(t.total),this.quizService.sendCorrectCountToResults(t.correct)}updateHeaderLabel(t){let e=Number.isFinite(t)&&t>0?t:this.detailedSummaryQuestions().length;this.headerLabel.set(this.quizService.isShuffleEnabled()?`${e} questions, SHUFFLED`:`${e} questions`)}finalizeCompletion(t){this.recordTopicPerformance(t),this.processAchievements(t)}recordTopicPerformance(t){!t?.quizId||!(t.total>0)||this.topicPerformanceHistory.record(`quiz:${t.quizId}:${t.completedAt}`,`topic-quiz`,[{topicId:t.quizId,topicName:this.metadataApi.milestoneFor(t.quizId),correct:t.correct,total:t.total}])}processAchievements(t){this.achievementsProcessed||t?.quizId&&(this.achievementsProcessed=!0,this.achievementService.recordQuizResult(t.quizId,t.percentage),this.pendingAchievementResult.set(t))}startReviewReveals(t){if(!t.quizId||this.reviewRevealQuizId===t.quizId)return;this.reviewRevealQuizId=t.quizId;let e=this.completedReview.load(t);if(e.size>0){let o=new Map(this.reviewReveals());for(let[a,m]of e)o.has(a)||o.set(a,m);this.reviewReveals.set(o),this.cdRef.markForCheck()}let n=$t(t.analysis??[],this.reviewReveals(),this.reviewQuestions());this.reviewRevealService.reveals(t.quizId,n).pipe($(this.destroyRef)).subscribe(o=>{let a=new Map(this.reviewReveals());a.set(v(o.questionText),o),this.reviewReveals.set(a),this.rememberReview(t),this.cdRef.markForCheck()})}rememberReview(t){let e=[];for(let n of t.analysis??[])(n.correctOptionTexts?.length??0)!==0&&e.push({questionText:n.questionText,correctOptionTexts:[...n.correctOptionTexts??[]],explanation:n.explanation??``});this.completedReview.save(t,[...e,...this.reviewReveals().values()])}persistResultsToSession(t){try{sessionStorage.setItem(`finalResult`,JSON.stringify(Lg$1(t)))}catch(e){f(`results.component.ts`,e)}this.rememberReview(t)}static{this.ɵfac=function(e){return new(e||i$2)}}static{this.ɵcmp=tC({type:i$2,selectors:[[`codelab-quiz-results`]],viewQuery:function(e,n){e&1&&dm(n.resultsHeading,yi,5)(n.menuToggle,ki,5),e&2&&ob(2)},hostBindings:function(e,n){e&1&&sm(`click`,function(a){return n.onDocumentClick(a)},NE)(`keydown.escape`,function(){return n.onEscapeKey()},NE)},decls:33,vars:14,consts:()=>{let t;t=$localize`Toggle navigation menu`;let e;e=$localize`Results sections`;let n;n=$localize`Angular Quiz Platform — back to quiz selection`;let o;o=$localize`Results`;let a;a=$localize`This section couldn't be loaded. Check your connection and try again.`;let m;m=$localize`Retry`;let O;O=$localize`Score Analysis`;let M;M=$localize`Summary Report`;let u;u=$localize`Quiz Review`;let P;P=$localize`High Scores`;let nt;nt=$localize`Resources`;let ot;ot=$localize`Return to Quiz Selection`;let g;g=$localize`Score Analysis`;let at;at=$localize`Quiz Review`;let jt;return jt=$localize`Learning Resources`,[[`deferError`,``],[`menuToggle`,``],[`resultsHeading`,``],o,a,m,O,M,u,P,nt,ot,g,at,jt,[1,`results-header`],[1,`hamburger-menu`],[`aria-label`,t,1,`hamburger-btn`,3,`click`],[1,`hamburger-line`],[`id`,`results-nav-menu`,`aria-label`,e,1,`nav-dropdown`],[`tabindex`,`-1`,1,`results-title`],[1,`logo`],[`type`,`button`,`title`,n,1,`logo-btn`,3,`click`],[`ngSrc`,`assets/images/angular-quiz-platform-logo.webp`,`width`,`495`,`height`,`144`,`alt`,``,`loading`,`lazy`,1,`header-image`],[1,`results`],[3,`achievements`],[3,`facts`],[1,`action-buttons`],[`role`,`alert`,1,`defer-error`],[`aria-hidden`,`true`,1,`material-icons`],[`type`,`button`,1,`defer-retry`,3,`click`],[`id`,`results-nav-menu`,`aria-label`,e,1,`nav-dropdown`,3,`click`],[`type`,`button`,1,`nav-item`,3,`click`],[`aria-hidden`,`true`,1,`nav-icon`],[1,`nav-divider`],[1,`section-heading`],[3,`viewMode`,`quizId`],[`aria-busy`,`true`,1,`defer-placeholder`],[3,`ngTemplateOutlet`],[1,`quiz-summary`],[3,`questions`,`analysis`,`headerLabel`]]},template:function(e,n){e&1&&(Eg(0,Mi,7,0,`ng-template`,null,0,Gb),os(2,`mat-card`)(3,`div`,15)(4,`div`,16)(5,`button`,17,1),sm(`click`,function(){return n.toggleMenu()}),Lg(7,`span`,18)(8,`span`,18)(9,`span`,18),tu(),nT(10,Ni,32,10,`nav`,19),tu(),os(11,`h1`,20,2),zT(13,3),tu(),os(14,`div`,21)(15,`button`,22),sm(`click`,function(){return n.selectQuiz()}),Lg(16,`img`,23),tu()()(),os(17,`mat-card-content`)(18,`section`,24),nT(19,Ri,7,0),nT(20,Ai,5,0),nT(21,Fi,8,0),nT(22,ji,5,0),nT(23,Gi,7,0),Lg(24,`codelab-achievement-unlocked`,25)(25,`codelab-achievements-catalog`,25)(26,`codelab-quiz-fact`,26),os(27,`div`,27),Lg(28,`codelab-results-return`),tu(),Dg(29,Xi,1,0),JC(30,29,Ci),XC(),tu()()(),Lg(32,`app-scroll-down-indicator`)),e&2&&(fD(5),gm(`open`,n.menuOpen()),kg(`aria-expanded`,n.menuOpen())(`aria-controls`,n.menuOpen()?`results-nav-menu`:null),fD(5),rT(n.menuOpen()?10:-1),fD(5),kg(`aria-label`,n.backToQuizSelectionLabel),fD(4),rT(n.activeSection()===`score`?19:-1),fD(),rT(n.activeSection()===`report`?20:-1),fD(),rT(n.activeSection()===`summary`?21:-1),fD(),rT(n.activeSection()===`highscores`?22:-1),fD(),rT(n.activeSection()===`resources`?23:-1),fD(),Og(`achievements`,n.newlyEarnedAchievements()),fD(),Og(`achievements`,n.achievementsCatalog()),fD(),Og(`facts`,n.currentQuizFacts()))},dependencies:[R,F,T,Fe,yt,$o,Rh,Ha,$e,je,R$1,He,We],styles:[`@charset "UTF-8";[_nghost-%COMP%]{display:flex;align-items:center;justify-content:center;width:100%;min-height:100vh;background:linear-gradient(135deg,#74ebd5,#9face6);padding:20px;box-sizing:border-box;animation:_ngcontent-%COMP%_fadeIn .6s ease-out}@keyframes _ngcontent-%COMP%_fadeIn{0%{opacity:0}to{opacity:1}}mat-card[_ngcontent-%COMP%]{max-width:720px;margin:20px auto;padding:20px 24px;background:#ffffffbf!important;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.6);border-radius:16px;box-shadow:0 8px 32px #1f26875e;animation:_ngcontent-%COMP%_slideUp .5s ease-out}@keyframes _ngcontent-%COMP%_slideUp{0%{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}.results-header[_ngcontent-%COMP%]{display:grid;grid-template-columns:80px 1fr 170px;align-items:center;margin-top:-100px!important;padding:20px 12px 10px}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]{position:relative;z-index:100;justify-self:start}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn[_ngcontent-%COMP%]{display:flex;flex-direction:column;justify-content:space-around;width:48px;height:50px;padding:8px;background:#ffffff40;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);border:2px solid #007aff;border-radius:12px;cursor:pointer;transition:all .3s ease}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn[_ngcontent-%COMP%]:hover{background:#fff6;transform:scale(1.05);box-shadow:0 4px 12px #0000001a}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn[_ngcontent-%COMP%]   .hamburger-line[_ngcontent-%COMP%]{display:block;width:100%;height:4px;background:#007aff;border-radius:4px;transition:all .3s ease}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn.open[_ngcontent-%COMP%]   .hamburger-line[_ngcontent-%COMP%]:nth-child(1){transform:rotate(45deg) translate(6px,6px)}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn.open[_ngcontent-%COMP%]   .hamburger-line[_ngcontent-%COMP%]:nth-child(2){opacity:0}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn.open[_ngcontent-%COMP%]   .hamburger-line[_ngcontent-%COMP%]:nth-child(3){transform:rotate(-45deg) translate(7px,-7px)}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]{position:absolute;top:100%;left:0;margin-top:12px;background:#fffffffa;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.9);border-radius:16px;box-shadow:0 12px 40px #00000040;min-width:min(240px,100vw - 32px);overflow:hidden;animation:_ngcontent-%COMP%_dropdownSlide .2s ease-out;z-index:1000}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-item[_ngcontent-%COMP%]{display:flex;align-items:center;gap:16px;width:100%;text-align:left;padding:16px 20px;color:#4267b2;background:none;border:none;text-decoration:none;font-family:Roboto,sans-serif;font-size:16px;font-weight:500;cursor:pointer;transition:all .2s ease;border-bottom:1px solid rgba(0,0,0,.05)}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-item[_ngcontent-%COMP%]:last-child{border-bottom:none}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-item[_ngcontent-%COMP%]   .nav-icon[_ngcontent-%COMP%]{font-size:20px}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-item[_ngcontent-%COMP%]:hover{background:#007aff14;color:#007aff;padding-left:24px}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-item.active[_ngcontent-%COMP%]{background:#007aff1f;color:#007aff;font-weight:700;border-left:5px solid #007aff;padding-left:15px}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .nav-dropdown[_ngcontent-%COMP%]   .nav-divider[_ngcontent-%COMP%]{height:1px;background:#0000001a;margin:4px 0}@keyframes _ngcontent-%COMP%_dropdownSlide{0%{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}.results-header[_ngcontent-%COMP%]   .results-title[_ngcontent-%COMP%]{font-family:Roboto,arial,sans-serif;font-size:80px!important;font-style:italic;font-weight:900;justify-self:center;width:100%;text-align:center;background:linear-gradient(135deg,#36a34a,#007aff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;text-shadow:none;animation:_ngcontent-%COMP%_titlePulse 2s ease-in-out infinite alternate}.results-header[_ngcontent-%COMP%]   .results-title[_ngcontent-%COMP%]:focus-visible{outline:2px solid #007aff;outline-offset:4px}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]{display:flex;align-items:center;justify-content:flex-end}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   .logo-btn[_ngcontent-%COMP%]{display:inline-flex;padding:0;border:0;background:none;border-radius:8px;cursor:pointer}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   .logo-btn[_ngcontent-%COMP%]:focus-visible{outline:2px solid #007aff;outline-offset:4px}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%]{cursor:pointer;transition:all .3s ease;height:46px;width:auto;padding:3px 10px;box-sizing:border-box;border-radius:8px;background:#fff}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%]:hover{transform:scale(1.08)}@keyframes _ngcontent-%COMP%_titlePulse{0%{filter:brightness(1)}to{filter:brightness(1.1)}}.results[_ngcontent-%COMP%]{display:block;clear:both;padding:0;margin-top:-30px}.results[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%]{font-family:Georgia,serif;font-size:28px;font-style:italic;text-align:center;margin-bottom:24px;background:linear-gradient(135deg,#667eea,#764ba2);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;animation:_ngcontent-%COMP%_congratsReveal .8s ease-out .3s both}@keyframes _ngcontent-%COMP%_congratsReveal{0%{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}.results[_ngcontent-%COMP%]   .section-heading[_ngcontent-%COMP%]{font-family:Space Mono,monospace;font-size:28px;font-weight:700;text-align:center;color:#4267b2;margin:-75px 0 20px;padding-bottom:12px;border-bottom:2px solid rgba(0,122,255,.2);animation:_ngcontent-%COMP%_fadeIn .5s ease-out}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]{display:flex;flex-direction:column;margin-top:24px;animation:_ngcontent-%COMP%_fadeIn .5s ease-out .5s both}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]{background:#fff9;border-radius:16px;padding:0;overflow:hidden;border:1px solid rgba(255,255,255,.8);box-shadow:0 4px 16px #00000014;transition:all .3s ease}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]:hover{box-shadow:0 6px 24px #0000001f}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[open][_ngcontent-%COMP%]{background:#fffc;padding-bottom:20px}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[open][_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]{border-bottom:1px solid rgba(0,0,0,.08);margin-bottom:20px}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[open][_ngcontent-%COMP%] > *[_ngcontent-%COMP%]:not(summary){padding:0 20px}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]{font-size:16px;font-weight:600;color:#007aff;outline:none;text-align:center;padding:16px 20px;cursor:pointer;transition:all .3s ease;display:flex;align-items:center;justify-content:center;gap:8px;list-style:none}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]::-webkit-details-marker{display:none}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]:before{content:"\\1f4cb";font-size:20px}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]:after{content:"\\25bc";font-size:12px;transition:transform .3s ease;margin-left:8px}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]:hover{background:#007aff14;color:#0068d9}.results[_ngcontent-%COMP%]   .quiz-summary[_ngcontent-%COMP%]   details[open][_ngcontent-%COMP%]   summary[_ngcontent-%COMP%]:after{transform:rotate(180deg)}.results[_ngcontent-%COMP%]   hr[_ngcontent-%COMP%]{border:none;height:1px;background:linear-gradient(90deg,transparent,rgba(0,122,255,.3),transparent);margin:24px 0}.results[_ngcontent-%COMP%]   .loading-muted[_ngcontent-%COMP%]{text-align:center;color:gray;font-style:italic;padding:20px;animation:_ngcontent-%COMP%_pulse 1.5s ease-in-out infinite}@keyframes _ngcontent-%COMP%_pulse{0%,to{opacity:.6}50%{opacity:1}}@media(max-width:900px){.results-header[_ngcontent-%COMP%]   .results-title[_ngcontent-%COMP%]{font-size:100px!important}}@media(max-width:768px){.results-header[_ngcontent-%COMP%]{gap:16px;margin-top:0!important}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%]{height:36px;width:auto}.results-header[_ngcontent-%COMP%]   .results-title[_ngcontent-%COMP%]{font-size:80px!important}.results[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%]{font-size:22px}}@media(max-width:600px){.results-header[_ngcontent-%COMP%]{grid-template-columns:1fr 1fr;grid-template-rows:auto auto;gap:12px;margin-top:0!important}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]{grid-column:1;grid-row:1;justify-self:start;display:block!important;visibility:visible!important;opacity:1!important}.results-header[_ngcontent-%COMP%]   .hamburger-menu[_ngcontent-%COMP%]   .hamburger-btn[_ngcontent-%COMP%]{display:flex!important;visibility:visible!important;opacity:1!important}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]{grid-column:2;grid-row:1;justify-self:end}.results-header[_ngcontent-%COMP%]   .logo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%]{height:auto!important;width:120px!important}.results-header[_ngcontent-%COMP%]   .results-title[_ngcontent-%COMP%]{grid-column:1/-1;grid-row:2;width:100%;font-size:60px!important;margin-top:10px}mat-card[_ngcontent-%COMP%]{margin:4px;padding:4px;overflow:visible!important}  .mat-mdc-card-content{padding:0 4px!important}  .mat-expansion-panel{margin:0!important}.results[_ngcontent-%COMP%]{margin-top:0!important}.results[_ngcontent-%COMP%]   .section-heading[_ngcontent-%COMP%]{margin-top:-20px!important;font-size:22px!important}}.defer-placeholder[_ngcontent-%COMP%]{min-height:200px}.defer-error[_ngcontent-%COMP%]{min-height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px 16px;text-align:center;font-family:Space Mono,monospace;background:var(--%NS%bg-secondary);border:1px solid var(--%NS%border-color);border-radius:8px}.defer-error[_ngcontent-%COMP%]   .material-icons[_ngcontent-%COMP%]{font-size:40px;width:40px;height:40px;color:#a03800}.defer-error[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]{margin:0;max-width:42ch;font-size:15px;line-height:1.5;color:var(--%NS%text-secondary)}.defer-retry[_ngcontent-%COMP%]{font-family:Space Mono,monospace;font-size:14px;font-weight:700;color:var(--%NS%bg-card);background:#007aff;border:none;border-radius:6px;padding:8px 20px;cursor:pointer;transition:background .2s ease}.defer-retry[_ngcontent-%COMP%]:hover, .defer-retry[_ngcontent-%COMP%]:focus-visible{background:#0062cc}`]})}}return i$2})();export{ra as ResultsComponent};