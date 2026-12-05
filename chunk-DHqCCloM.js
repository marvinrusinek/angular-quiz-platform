import{C as Ed,Kt as Y,Mn as eu,On as eb,Qr as rC,Vn as gm,Vt as XT,Yt as Z,di as tC,f as C,gr as lo,mi as tu,oi as sC,xt as S}from"./chunk-ChnWeVce.js";import{A as Om,F as Tm,I as Um,J as _m,P as Rm,b as Im,j as Pm,r as Am,s as Cm}from"./chunk-vBoUvhZV.js";import{n as f}from"./chunk-glVxXjXS.js";import{c as at$1,n as B}from"./chunk-CfsxKk3s.js";import{a as n,i,t as S$1}from"./chunk-4B7vGLk7.js";import{t as e}from"./chunk-rqg1FmDd.js";import{S as xe,d as Q,f as V,h as _t,i as Ee,l as No,x as te}from"./chunk-DUjkN4ch.js";import{l as Ls}from"./chunk-B7gbvaO3.js";var lt=[`*`];var ut=[[[`mat-card-title`],[`mat-card-subtitle`],[``,`mat-card-title`,``],[``,`mat-card-subtitle`,``],[``,`matCardTitle`,``],[``,`matCardSubtitle`,``]],[[``,`mat-card-image`,``],[``,`matCardImage`,``],[``,`mat-card-sm-image`,``],[``,`matCardImageSmall`,``],[``,`mat-card-md-image`,``],[``,`matCardImageMedium`,``],[``,`mat-card-lg-image`,``],[``,`matCardImageLarge`,``],[``,`mat-card-xl-image`,``],[``,`matCardImageXLarge`,``]],`*`];var mt=[`mat-card-title, mat-card-subtitle,
      [mat-card-title], [mat-card-subtitle],
      [matCardTitle], [matCardSubtitle]`,`[mat-card-image], [matCardImage],
                    [mat-card-sm-image], [matCardImageSmall],
                    [mat-card-md-image], [matCardImageMedium],
                    [mat-card-lg-image], [matCardImageLarge],
                    [mat-card-xl-image], [matCardImageXLarge]`,`*`];var St=[[[``,`mat-card-avatar`,``],[``,`matCardAvatar`,``]],[[`mat-card-title`],[`mat-card-subtitle`],[``,`mat-card-title`,``],[``,`mat-card-subtitle`,``],[``,`matCardTitle`,``],[``,`matCardSubtitle`,``]],`*`];var ht=[`[mat-card-avatar], [matCardAvatar]`,`mat-card-title, mat-card-subtitle,
      [mat-card-title], [mat-card-subtitle],
      [matCardTitle], [matCardSubtitle]`,`*`];var gt=new S(`MAT_CARD_CONFIG`);var It=(()=>{class s{appearance;constructor(){let t=C(gt,{optional:!0});this.appearance=t?.appearance||`raised`}static ɵfac=function(e){return new(e||s)};static ɵcmp=tC({type:s,selectors:[[`mat-card`]],hostAttrs:[1,`mat-mdc-card`,`mdc-card`],hostVars:8,hostBindings:function(e,r){e&2&&gm(`mat-mdc-card-outlined`,r.appearance===`outlined`)(`mdc-card--outlined`,r.appearance===`outlined`)(`mat-mdc-card-filled`,r.appearance===`filled`)(`mdc-card--filled`,r.appearance===`filled`)},inputs:{appearance:`appearance`},exportAs:[`matCard`],ngContentSelectors:lt,decls:1,vars:0,template:function(e,r){e&1&&(XT(),eb(0))},styles:[`.mat-mdc-card {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  position: relative;
  border-style: solid;
  border-width: 0;
  background-color: var(--%NS%mat-card-elevated-container-color, var(--%NS%mat-sys-surface-container-low));
  border-color: var(--%NS%mat-card-elevated-container-color, var(--%NS%mat-sys-surface-container-low));
  border-radius: var(--%NS%mat-card-elevated-container-shape, var(--%NS%mat-sys-corner-medium));
  box-shadow: var(--%NS%mat-card-elevated-container-elevation, var(--%NS%mat-sys-level1));
}
.mat-mdc-card::after {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: solid 1px transparent;
  content: "";
  display: block;
  pointer-events: none;
  box-sizing: border-box;
  border-radius: var(--%NS%mat-card-elevated-container-shape, var(--%NS%mat-sys-corner-medium));
}

.mat-mdc-card-outlined {
  background-color: var(--%NS%mat-card-outlined-container-color, var(--%NS%mat-sys-surface));
  border-radius: var(--%NS%mat-card-outlined-container-shape, var(--%NS%mat-sys-corner-medium));
  border-width: var(--%NS%mat-card-outlined-outline-width, 1px);
  border-color: var(--%NS%mat-card-outlined-outline-color, var(--%NS%mat-sys-outline-variant));
  box-shadow: var(--%NS%mat-card-outlined-container-elevation, var(--%NS%mat-sys-level0));
}
.mat-mdc-card-outlined::after {
  border: none;
}

.mat-mdc-card-filled {
  background-color: var(--%NS%mat-card-filled-container-color, var(--%NS%mat-sys-surface-container-highest));
  border-radius: var(--%NS%mat-card-filled-container-shape, var(--%NS%mat-sys-corner-medium));
  box-shadow: var(--%NS%mat-card-filled-container-elevation, var(--%NS%mat-sys-level0));
}

.mdc-card__media {
  position: relative;
  box-sizing: border-box;
  background-repeat: no-repeat;
  background-position: center;
  background-size: cover;
}
.mdc-card__media::before {
  display: block;
  content: "";
}
.mdc-card__media:first-child {
  border-top-left-radius: inherit;
  border-top-right-radius: inherit;
}
.mdc-card__media:last-child {
  border-bottom-left-radius: inherit;
  border-bottom-right-radius: inherit;
}

.mat-mdc-card-actions {
  display: flex;
  flex-direction: row;
  align-items: center;
  box-sizing: border-box;
  min-height: 52px;
  padding: 8px;
}

.mat-mdc-card-title {
  font-family: var(--%NS%mat-card-title-text-font, var(--%NS%mat-sys-title-large-font));
  line-height: var(--%NS%mat-card-title-text-line-height, var(--%NS%mat-sys-title-large-line-height));
  font-size: var(--%NS%mat-card-title-text-size, var(--%NS%mat-sys-title-large-size));
  letter-spacing: var(--%NS%mat-card-title-text-tracking, var(--%NS%mat-sys-title-large-tracking));
  font-weight: var(--%NS%mat-card-title-text-weight, var(--%NS%mat-sys-title-large-weight));
}

.mat-mdc-card-subtitle {
  color: var(--%NS%mat-card-subtitle-text-color, var(--%NS%mat-sys-on-surface));
  font-family: var(--%NS%mat-card-subtitle-text-font, var(--%NS%mat-sys-title-medium-font));
  line-height: var(--%NS%mat-card-subtitle-text-line-height, var(--%NS%mat-sys-title-medium-line-height));
  font-size: var(--%NS%mat-card-subtitle-text-size, var(--%NS%mat-sys-title-medium-size));
  letter-spacing: var(--%NS%mat-card-subtitle-text-tracking, var(--%NS%mat-sys-title-medium-tracking));
  font-weight: var(--%NS%mat-card-subtitle-text-weight, var(--%NS%mat-sys-title-medium-weight));
}

.mat-mdc-card-title,
.mat-mdc-card-subtitle {
  display: block;
  margin: 0;
}
.mat-mdc-card-avatar ~ .mat-mdc-card-header-text .mat-mdc-card-title,
.mat-mdc-card-avatar ~ .mat-mdc-card-header-text .mat-mdc-card-subtitle {
  padding: 16px 16px 0;
}

.mat-mdc-card-header {
  display: flex;
  padding: 16px 16px 0;
}

.mat-mdc-card-content {
  display: block;
  padding: 0 16px;
}
.mat-mdc-card-content:first-child {
  padding-top: 16px;
}
.mat-mdc-card-content:last-child {
  padding-bottom: 16px;
}

.mat-mdc-card-title-group {
  display: flex;
  justify-content: space-between;
  width: 100%;
}

.mat-mdc-card-avatar {
  height: 40px;
  width: 40px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-bottom: 16px;
  object-fit: cover;
}
.mat-mdc-card-avatar ~ .mat-mdc-card-header-text .mat-mdc-card-subtitle,
.mat-mdc-card-avatar ~ .mat-mdc-card-header-text .mat-mdc-card-title {
  line-height: normal;
}

.mat-mdc-card-sm-image {
  width: 80px;
  height: 80px;
}

.mat-mdc-card-md-image {
  width: 112px;
  height: 112px;
}

.mat-mdc-card-lg-image {
  width: 152px;
  height: 152px;
}

.mat-mdc-card-xl-image {
  width: 240px;
  height: 240px;
}

.mat-mdc-card-subtitle ~ .mat-mdc-card-title,
.mat-mdc-card-title ~ .mat-mdc-card-subtitle,
.mat-mdc-card-header .mat-mdc-card-header-text .mat-mdc-card-title,
.mat-mdc-card-header .mat-mdc-card-header-text .mat-mdc-card-subtitle,
.mat-mdc-card-title-group .mat-mdc-card-title,
.mat-mdc-card-title-group .mat-mdc-card-subtitle {
  padding-top: 0;
}

.mat-mdc-card-content > :last-child:not(.mat-mdc-card-footer) {
  margin-bottom: 0;
}

.mat-mdc-card-actions-align-end {
  justify-content: flex-end;
}
`],encapsulation:2})}return s})();var xt=(()=>{class s{static ɵfac=function(e){return new(e||s)};static ɵdir=sC({type:s,selectors:[[`mat-card-title`],[``,`mat-card-title`,``],[``,`matCardTitle`,``]],hostAttrs:[1,`mat-mdc-card-title`]})}return s})();var wt=(()=>{class s{static ɵfac=function(e){return new(e||s)};static ɵcmp=tC({type:s,selectors:[[`mat-card-title-group`]],hostAttrs:[1,`mat-mdc-card-title-group`],ngContentSelectors:mt,decls:4,vars:0,template:function(e,r){e&1&&(XT(ut),eu(0,`div`),eb(1),tu(),eb(2,1),eb(3,2))},encapsulation:2})}return s})();var bt=(()=>{class s{static ɵfac=function(e){return new(e||s)};static ɵdir=sC({type:s,selectors:[[`mat-card-content`]],hostAttrs:[1,`mat-mdc-card-content`]})}return s})();var Ot=(()=>{class s{static ɵfac=function(e){return new(e||s)};static ɵdir=sC({type:s,selectors:[[`mat-card-subtitle`],[``,`mat-card-subtitle`,``],[``,`matCardSubtitle`,``]],hostAttrs:[1,`mat-mdc-card-subtitle`]})}return s})();var zt=(()=>{class s{align=`start`;static ɵfac=function(e){return new(e||s)};static ɵdir=sC({type:s,selectors:[[`mat-card-actions`]],hostAttrs:[1,`mat-mdc-card-actions`,`mdc-card__actions`],hostVars:2,hostBindings:function(e,r){e&2&&gm(`mat-mdc-card-actions-align-end`,r.align===`end`)},inputs:{align:`align`},exportAs:[`matCardActions`]})}return s})();var Mt=(()=>{class s{static ɵfac=function(e){return new(e||s)};static ɵcmp=tC({type:s,selectors:[[`mat-card-header`]],hostAttrs:[1,`mat-mdc-card-header`],ngContentSelectors:ht,decls:4,vars:0,consts:[[1,`mat-mdc-card-header-text`]],template:function(e,r){e&1&&(XT(St),eb(0),eu(1,`div`,0),eb(2,1),tu(),eb(3,2))},encapsulation:2})}return s})();var kt=(()=>{class s{static ɵfac=function(e){return new(e||s)};static ɵdir=sC({type:s,selectors:[[`mat-card-footer`]],hostAttrs:[1,`mat-mdc-card-footer`]})}return s})();var Nt=(()=>{class s{static ɵfac=function(e){return new(e||s)};static ɵdir=sC({type:s,selectors:[[``,`mat-card-image`,``],[``,`matCardImage`,``]],hostAttrs:[1,`mat-mdc-card-image`,`mdc-card__media`]})}return s})();var qt=(()=>{class s{static ɵfac=function(e){return new(e||s)};static ɵdir=sC({type:s,selectors:[[``,`mat-card-avatar`,``],[``,`matCardAvatar`,``]],hostAttrs:[1,`mat-mdc-card-avatar`]})}return s})();var Qt=(()=>{class s{static ɵfac=function(e){return new(e||s)};static ɵmod=rC({type:s});static ɵinj=Ed({imports:[Ls]})}return s})();var at=(()=>{class s{constructor(){this.quizService=C(V),this.selectedOptionService=C(xe)}getEffectiveQuizId(t){return t||this.quizService.quizId||localStorage.getItem(`lastQuizId`)||`default`}getDotStatusStorageKey(t){return`quiz_dot_status_${this.getEffectiveQuizId(t)}`}getProgressStorageKey(t){return`quiz_progress_${this.getEffectiveQuizId(t)}`}getPersistedProgress(t){try{let e=[this.getProgressStorageKey(t),`quiz_progress_default`];for(let r of e){let i=localStorage.getItem(r);if(i==null)continue;let n=Number(i);if(Number.isFinite(n)&&n>=0)return Math.trunc(n)}}catch(e){f(`quiz-persistence.service.ts`,e)}return null}setPersistedProgress(t,e){try{let r=Array.from(new Set([this.getProgressStorageKey(t),`quiz_progress_default`]));for(let i of r)localStorage.setItem(i,String(Math.max(0,Math.trunc(e))))}catch(r){f(`quiz-persistence.service.ts`,r)}}getPersistedDotStatus(t,e){try{let r=[this.getDotStatusStorageKey(t),`quiz_dot_status_default`];for(let i of r){let n=localStorage.getItem(i);if(!n)continue;let a=JSON.parse(n)[String(e)];if(a===`correct`||a===`wrong`)return a}return null}catch(r){return null}}setPersistedDotStatus(t,e,r){try{let i=Array.from(new Set([this.getDotStatusStorageKey(t),`quiz_dot_status_default`]));for(let n of i){let o=localStorage.getItem(n),a=o?JSON.parse(o):{};a[String(e)]=r,localStorage.setItem(n,JSON.stringify(a))}}catch(i){f(`quiz-persistence.service.ts`,i)}}clearPersistedDotStatus(t,e){try{let r=Array.from(new Set([this.getDotStatusStorageKey(t),`quiz_dot_status_default`]));for(let i of r){let n=localStorage.getItem(i);if(n){let o=JSON.parse(n);delete o[String(e)],localStorage.setItem(i,JSON.stringify(o))}}}catch(r){f(`quiz-persistence.service.ts`,r)}}clearAllPersistedDotStatus(t){try{let e=Array.from(new Set([this.getDotStatusStorageKey(t),`quiz_dot_status_default`]));for(let r of e)localStorage.removeItem(r)}catch(e){f(`quiz-persistence.service.ts`,e)}}clearClickConfirmedDotStatus(t){for(let[r]of this.selectedOptionService.clickConfirmedDotStatus)try{sessionStorage.removeItem(Rm+r)}catch(i){f(`quiz-persistence.service.ts`,i)}let e=t||20;for(let r=0;r<e;r++)try{sessionStorage.removeItem(Rm+r)}catch(i){f(`quiz-persistence.service.ts`,i)}this.selectedOptionService.clickConfirmedDotStatus.clear()}clearAllForFreshStart(t){try{localStorage.setItem(Om,`0`),localStorage.setItem(_m,`0`),localStorage.removeItem(`questionCorrectness`),localStorage.removeItem(Pm),localStorage.removeItem(Um),sessionStorage.removeItem(Pm),sessionStorage.removeItem(`rawSelectionsMap`),sessionStorage.removeItem(`selectionHistory`),sessionStorage.removeItem(Im),sessionStorage.removeItem(`finalResult`),Ee(),sessionStorage.removeItem(`elapsedTimes`),sessionStorage.removeItem(`completionTime`),localStorage.removeItem(`quizElapsedTime:`+t);let r=n(Tm,[]).filter(n=>n!==t);r.length>0?i(Tm,r):S$1(Tm);for(let n=0;n<100;n++)sessionStorage.removeItem(Cm+n),sessionStorage.removeItem(Rm+n),sessionStorage.removeItem(`quiz_selection_`+n),sessionStorage.removeItem(Am+n),sessionStorage.removeItem(`feedbackText_`+n);let i$1=[];for(let n=0;n<localStorage.length;n++){let o=localStorage.key(n);o&&(o.startsWith(`quiz_dot_status_`)||o.startsWith(`quiz_progress_`))&&i$1.push(o)}for(let n of i$1)localStorage.removeItem(n)}catch(e){f(`quiz-persistence.service.ts`,e)}}static{this.ɵfac=function(e){return new(e||s)}}static{this.ɵprov=lo({token:s,factory:s.ɵfac})}}return s})();var re=(()=>{class s{constructor(){this.persistence=C(at),this.quizService=C(V),this.quizShuffleService=C(te),this.quizStateService=C(_t),this.selectedOptionService=C(xe),this.dotStatusCache=new Map,this.pendingDotStatusOverrides=new Map,this.activeDotClickStatus=new Map,this.timerExpiredUnanswered=new Set,this.timedOutFetForced=new Set}clearAllMaps(){this.dotStatusCache.clear(),this.pendingDotStatusOverrides.clear(),this.activeDotClickStatus.clear(),this.timerExpiredUnanswered.clear(),this.timedOutFetForced.clear()}clearForIndex(t){this.activeDotClickStatus.delete(t),this.pendingDotStatusOverrides.delete(t),this.dotStatusCache.delete(t)}getScoringKey(t,e){let r=t||this.quizService.quizId||localStorage.getItem(`lastQuizId`)||``;if(this.quizService.isShuffleEnabled()&&r){let i=this.quizShuffleService.toOriginalIndex(r,e);if(typeof i==`number`&&i>=0)return i}return e}getCandidateQuestionIndices(t,e){let r=this.getScoringKey(t,e);return Array.from(new Set([e,r]))}getQuestionForIndex(t,e){return this.quizService.questions?.[t]||e?.[t]||this.quizService.activeQuiz?.questions?.[t]||null}selectionMatchesOption(t,e,r){if(!t||!e)return!1;let i=l=>Q(l),n=String(t.optionId??``).trim(),o=String(e.optionId??``).trim();if(n!==``&&o!==``&&n===o)return!0;let a=i(t.text),c=i(e.text);if(a!==``&&c!==``&&a===c)return!0;let d=Number(t?.displayIndex??t?.index??-1);return Number.isInteger(r)&&d===r}getResolvedCorrectOptionEntries(t,e$1=[]){let r=Array.isArray(t?.options)&&t.options.length>0?t.options:e$1;if(!Array.isArray(r)||r.length===0)return[];let i=new Set,n=new Set;if(Array.isArray(t?.answer))for(let a of t.answer){if(!a)continue;let c=Number(a.optionId);Number.isNaN(c)||i.add(c);let d=Q(a.text);d&&n.add(d)}let o=r.map((a,c)=>({option:a,index:c})).filter(({option:a})=>{let c=Number(a?.optionId),d=Q(a?.text);return!Number.isNaN(c)&&i.has(c)||!!d&&n.has(d)});return o.length>0?o:r.map((a,c)=>({option:a,index:c})).filter(({option:a})=>e(a))}getResolvedCorrectOptions(t,e=[]){return this.getResolvedCorrectOptionEntries(t,e).map(({option:r})=>r)}matchesAnyCorrectOption(t,e,r=[]){return this.getResolvedCorrectOptionEntries(e,r).some(({option:i,index:n})=>this.selectionMatchesOption(t,i,n))}hasOptimisticCorrectSelection(t){let{index:e,selections:r,currentQuestionIndex:i,optionsToDisplay:n,currentQuestion:o,questionsArray:a}=t,c=this.getQuestionForIndex(e,a),d=this.getFallbackOptions(e,i,n,o);if(r.length===0)return!1;let l=this.getResolvedCorrectOptionEntries(c,d);return l.length<=1||r.some(u=>!this.matchesAnyCorrectOption(u,c,d))?!1:r.filter(u=>this.matchesAnyCorrectOption(u,c,d)).length===l.length}evaluateSelectionCorrectness(t){let{index:e,selections:r,currentQuestionIndex:i,optionsToDisplay:n,currentQuestion:o,questionsArray:a}=t,c=this.getQuestionForIndex(e,a),d=this.getFallbackOptions(e,i,n,o);if((!c||!Array.isArray(c.options)||c.options.length===0)&&d.length===0)return null;let l=this.getResolvedCorrectOptionEntries(c,d),m=l.map(({option:g})=>g),S=at$1(this.quizService.getDisplayedQuestion?.(e)??c,m.length>1);if(m.length===0||r.length===0)return null;let u=r.filter(g=>l.some(({option:f,index:p})=>this.selectionMatchesOption(g,f,p))),y=r.filter(g=>!l.some(({option:f,index:p})=>this.selectionMatchesOption(g,f,p)));return u.length===0&&y.length===0?null:S?y.length>0?!1:u.length===l.length:y.length>0?!1:u.length>0?!0:null}getSelectionsForQuestion(t){let{index:e,currentQuestionIndex:r,optionsToDisplay:i,currentQuestion:n,questionsArray:o}=t,a=this.quizService.questions?.[e]||o?.[e]||this.quizService.activeQuiz?.questions?.[e],c=e===r?Array.isArray(i)&&i.length>0?i:Array.isArray(n?.options)?n.options:[]:[],d=Array.isArray(a?.options)&&a.options.length>0?a.options:c,l=this.buildOptionMatchSets(d);if(e===r&&c.length>0){let u=this.collectDisplayedSelections(c,e);if(u.length>0)return this.pickRelevantSelections(u,e,l)}let m=this.selectedOptionService?.selectedOptionsMap?.get(e);if(Array.isArray(m)&&m.length>0)return this.pickRelevantSelections(m,e,l);let S=this.quizService?.selectedOptionsMap?.get(e);if(Array.isArray(S)&&S.length>0)return this.pickRelevantSelections(S,e,l);if(e!==r){let u=this.reconstructStoredSelections(e,a);if(u.length>0)return u}return[]}isSelectionActive(t){return t?t.selected!==!1&&t?.checked!==!1&&t?.isSelected!==!1&&t?.active!==!1:!1}buildOptionMatchSets(t){return{optionIdSet:new Set(t.map((n,o)=>{let a=n?.optionId;return a!=null&&String(a).trim()!==``?String(a).trim():String(o)})),optionTextSet:new Set(t.map(n=>Q(n?.text)).filter(Boolean)),optionIndexSet:new Set(t.map((n,o)=>o))}}pickRelevantSelections(t,e,r){if(!Array.isArray(t)||t.length===0)return[];let i=t.filter(a=>this.isSelectionActive(a));if(i.length===0)return[];let n=i.filter(a=>a?.questionIndex===e);if(n.length>0)return n;let o=i.filter(a=>{let c=String(a?.optionId??``).trim(),d=Q(a?.text),l=Number(a?.displayIndex??a?.index??-1);return c!==``&&r.optionIdSet.has(c)||d!==``&&r.optionTextSet.has(d)||r.optionIndexSet.has(l)});return o.length>0?o:i}collectDisplayedSelections(t,e){return t.map((r,i)=>({option:r,optionIndex:i})).filter(({option:r})=>this.isSelectionActive(r)).map(({option:r,optionIndex:i})=>Y(Z({},r),{optionId:r?.optionId??i,questionIndex:e,displayIndex:Number(r?.displayIndex??r?.index??i),selected:!0}))}reconstructStoredSelections(t,e){let r=Array.isArray(this.quizService?.userAnswers?.[t])?this.quizService.userAnswers[t]:[];return r.length>0&&Array.isArray(e?.options)&&e.options.length>0?r.map(i=>{let n=e.options.find(o=>String(o?.optionId??``)===String(i));return n?Y(Z({},n),{optionId:n.optionId??i,questionIndex:t,selected:!0}):Number.isInteger(i)&&i>=0&&i<e.options.length?Y(Z({},e.options[i]),{optionId:e.options[i]?.optionId??i,questionIndex:t,displayIndex:i,selected:!0}):null}).filter(i=>!!i):[]}hasLiveSessionStateForQuestion(t,e){let r=this.selectedOptionService?.selectedOptionsMap?.get(e);if(Array.isArray(r)&&r.length>0)return!0;let i=this.quizService?.selectedOptionsMap?.get(e);if(Array.isArray(i)&&i.length>0)return!0;let n=this.getScoringKey(t,e),o=this.quizService?.questionCorrectness?.get(n);if(o===!0||o===!1)return!0;let a=this.quizService?.userAnswers?.[e];return Array.isArray(a)&&a.length>0}isQuizFreshAtQuestionOne(t){if(t!==0)return!1;let e=(this.selectedOptionService?.selectedOptionsMap?.size??0)>0||this.selectedOptionService?.hasRefreshBackup||(this.selectedOptionService?.clickConfirmedDotStatus?.size??0)>0,r=(this.quizService?.selectedOptionsMap?.size??0)>0,i=(this.quizService?.questionCorrectness?.size??0)>0,n=Array.isArray(this.quizService?.userAnswers)&&this.quizService.userAnswers.some(a=>Array.isArray(a)&&a.length>0),o=(this.quizStateService?._answeredQuestionIndices?.size??0)>0||(this.quizStateService?._hasUserInteracted?.size??0)>0;return!e&&!r&&!i&&!n&&!o}getQuestionStatusSimple(t){return this.getQuestionStatus(Y(Z({},t),{dotStatusCache:this.dotStatusCache,pendingDotStatusOverrides:this.pendingDotStatusOverrides,activeDotClickStatus:this.activeDotClickStatus}))}getDotClassSimple(t){return this.getDotClass(Y(Z({},t),{dotStatusCache:this.dotStatusCache,pendingDotStatusOverrides:this.pendingDotStatusOverrides,activeDotClickStatus:this.activeDotClickStatus,timerExpiredUnanswered:this.timerExpiredUnanswered}))}getQuestionStatus(t){let{index:e,quizId:r,currentQuestionIndex:i,optionsToDisplay:n,currentQuestion:o,questionsArray:a,dotStatusCache:c,pendingDotStatusOverrides:d,activeDotClickStatus:l}=t,m=!!t.options?.forceRecompute,S=this.tryEarlyDotExits(e,i,c,d,l);if(S)return S;let{pendingOverrideStatus:u,previousCached:y,hasCachedStatus:g,selections:f,questionHasLiveSessionState:p}=this.deriveDotState(t),C=this.tryCachedShortCircuit({index:e,currentQuestionIndex:i,forceRecompute:m,dotStatusCache:c,hasCachedStatus:g,questionHasLiveSessionState:p,selections:f});if(C)return C;return this.tryEarlyAuthoritativeNonCurrent(e,r,i,c)||(e===i&&!p&&f.length===0?this.resolveCurrentNoSelection(e,r,y,c):this.resolveScoredDotStatus({index:e,quizId:r,currentQuestionIndex:i,optionsToDisplay:n,currentQuestion:o,questionsArray:a,selections:f,questionHasLiveSessionState:p,pendingOverrideStatus:u,previousCached:y,dotStatusCache:c,pendingDotStatusOverrides:d,activeDotClickStatus:l}))}deriveDotState(t){let{index:e,quizId:r,currentQuestionIndex:i,optionsToDisplay:n,currentQuestion:o,questionsArray:a,dotStatusCache:c,pendingDotStatusOverrides:d}=t,l={index:e,currentQuestionIndex:i,optionsToDisplay:n,currentQuestion:o,questionsArray:a};return{pendingOverrideStatus:d.get(e),previousCached:c.get(e),hasCachedStatus:c.has(e),selections:this.getSelectionsForQuestion(l),questionHasLiveSessionState:this.hasLiveSessionStateForQuestion(r,e)}}tryEarlyDotExits(t,e,r,i,n){return this.tryConfirmedOnRefresh(t,i,n,r)||(this.isQuizFreshAtQuestionOne(e)?(r.set(t,`pending`),`pending`):null)}tryConfirmedOnRefresh(t,e,r,i){let n=this.selectedOptionService.clickConfirmedDotStatus.get(t);return(n===`correct`||n===`wrong`)&&!e.has(t)&&!r.has(t)?(i.set(t,n),n):null}tryCachedShortCircuit(t){if(!t.hasCachedStatus)return null;let e=t.dotStatusCache.get(t.index),r=t.index===t.currentQuestionIndex;return!t.forceRecompute&&!r&&e===`correct`||!t.forceRecompute&&!r&&e===`pending`&&!t.questionHasLiveSessionState&&t.selections.length===0||!t.forceRecompute&&r&&e===`pending`?e:null}tryEarlyAuthoritativeNonCurrent(t,e,r,i){if(t!==r){let n=this.getScoringKey(e,t);if(this.quizService.questionCorrectness.get(n)===!0)return i.set(t,`correct`),`correct`}return null}resolveCurrentNoSelection(t,e,r,i){if(r===`correct`||r===`wrong`)return i.set(t,r),r;let n=this.persistence.getPersistedDotStatus(e,t);if(n===`correct`||n===`wrong`)return i.set(t,n),n;return this.restoreDotFromConfirmedOrSession(t,e,i)||(i.set(t,`pending`),`pending`)}restoreDotFromConfirmedOrSession(t,e,r){let i=this.selectedOptionService.clickConfirmedDotStatus.get(t);if(i===`correct`||i===`wrong`)return r.set(t,i),this.persistence.setPersistedDotStatus(e,t,i),i;try{let n=sessionStorage.getItem(Rm+t);if(n===`correct`||n===`wrong`)return r.set(t,n),this.persistence.setPersistedDotStatus(e,t,n),n}catch(n){f(`quiz-dot-status.service.ts`,n)}return null}resolveScoredDotStatus(t){let e=this.buildScoredDotCtx(t);return this.resolveOverrideDotStatus(e)??this.resolveSelectionDotStatus(e)??this.resolveAuthoritativeDotStatus(e)??this.resolveUnscoredFallbackDotStatus(e)}buildScoredDotCtx(t){let{index:e,quizId:r,currentQuestionIndex:i,optionsToDisplay:n,currentQuestion:o,questionsArray:a,selections:c,questionHasLiveSessionState:d,pendingOverrideStatus:l,previousCached:m,dotStatusCache:S,pendingDotStatusOverrides:u,activeDotClickStatus:y}=t,{scoringKey:g,hasScoredState:f,hasAuthoritativeCorrectState:p}=this.getScoredStateFlags(r,e),C={index:e,selections:c,currentQuestionIndex:i,optionsToDisplay:n,currentQuestion:o,questionsArray:a};return{index:e,quizId:r,currentQuestionIndex:i,dotStatusCache:S,pendingDotStatusOverrides:u,pendingOverrideStatus:l,previousCached:m,selections:c,questionHasLiveSessionState:d,scoringKey:g,hasScoredState:f,hasAuthoritativeCorrectState:p,evaluatedStatus:c.length>0?this.evaluateSelectionCorrectness(C):null,hasOptimisticCorrectSelection:c.length>0&&this.hasOptimisticCorrectSelection(Y(Z({},C),{selections:c})),localStatus:this.persistence.getPersistedDotStatus(r,e),isLiveMultiAnswerQuestion:this.computeIsLiveMultiAnswer(t),activeClickStatus:y.get(e)}}getScoredStateFlags(t,e){let r=this.getScoringKey(t,e),i=[this.quizService.questionCorrectness.get(r)].filter(n=>n===!0||n===!1);return{scoringKey:r,hasScoredState:i.length>0,hasAuthoritativeCorrectState:i.includes(!0)}}computeIsLiveMultiAnswer(t){let{index:e,currentQuestionIndex:r,optionsToDisplay:i,currentQuestion:n,questionsArray:o,selections:a,questionHasLiveSessionState:c}=t,d=this.getQuestionForIndex(e,o),l=this.getFallbackOptions(e,r,i,n),m=this.getResolvedCorrectOptionEntries(d,l).length;return e===r&&(c||a.length>0)&&at$1(this.quizService.getDisplayedQuestion?.(e)??d,m>1)}persistAndCache(t,e){return this.persistence.setPersistedDotStatus(t.quizId,t.index,e),t.dotStatusCache.set(t.index,e),e}cacheAndReturn(t,e){return t.dotStatusCache.set(t.index,e),e}tryClickConfirmedCorrect(t){return this.selectedOptionService.clickConfirmedDotStatus.get(t.index)===`correct`?this.persistAndCache(t,`correct`):null}resolveOverrideDotStatus(t){return t.isLiveMultiAnswerQuestion&&t.activeClickStatus?(this.persistence.setPersistedDotStatus(t.quizId,t.index,t.activeClickStatus),t.pendingDotStatusOverrides.set(t.index,t.activeClickStatus),t.dotStatusCache.set(t.index,t.activeClickStatus),t.activeClickStatus):t.isLiveMultiAnswerQuestion&&t.pendingOverrideStatus?this.persistAndCache(t,t.pendingOverrideStatus):t.pendingOverrideStatus&&t.index===t.currentQuestionIndex?this.persistAndCache(t,t.pendingOverrideStatus):null}resolveSelectionDotStatus(t){return t.hasOptimisticCorrectSelection?this.persistAndCache(t,`correct`):t.localStatus===`wrong`&&t.evaluatedStatus!==!0&&!t.hasAuthoritativeCorrectState?this.tryClickConfirmedCorrect(t)??this.cacheAndReturn(t,`wrong`):t.index===t.currentQuestionIndex&&t.isLiveMultiAnswerQuestion&&t.localStatus===`correct`?this.cacheAndReturn(t,`correct`):t.index!==t.currentQuestionIndex&&t.localStatus===`correct`&&(t.questionHasLiveSessionState||t.selections.length>0)?this.cacheAndReturn(t,`correct`):t.index===t.currentQuestionIndex&&t.evaluatedStatus===!1&&(t.questionHasLiveSessionState||t.selections.length>0)?this.resolveCurrentEvalFalse(t):null}resolveCurrentEvalFalse(t){return this.tryClickConfirmedCorrect(t)||(this.selectedOptionService.lastClickedCorrectByQuestion.get(t.index)===!0?this.persistAndCache(t,`correct`):this.persistAndCache(t,`wrong`))}resolveAuthoritativeDotStatus(t){if(t.hasAuthoritativeCorrectState)return this.persistAndCache(t,`correct`);if(t.evaluatedStatus===!0||t.evaluatedStatus===!1)return this.persistAndCache(t,t.evaluatedStatus?`correct`:`wrong`);if(t.index!==t.currentQuestionIndex&&t.localStatus===`correct`)return this.cacheAndReturn(t,t.localStatus);if(t.index!==t.currentQuestionIndex){let e=this.quizService.questionCorrectness.get(t.scoringKey);if(e===!0||e===!1)return this.persistAndCache(t,e?`correct`:`wrong`)}return null}resolveUnscoredFallbackDotStatus(t){if(!t.hasScoredState&&t.evaluatedStatus===null)return this.resolveUnscoredNoEval(t);if(t.localStatus===`correct`&&t.index!==t.currentQuestionIndex)return this.cacheAndReturn(t,t.localStatus);if(t.evaluatedStatus===!0||t.evaluatedStatus===!1)return this.persistAndCache(t,t.evaluatedStatus?`correct`:`wrong`);let e=this.selectedOptionService.clickConfirmedDotStatus.get(t.index);if(e===`correct`||e===`wrong`)return this.cacheAndReturn(t,e);try{let r=sessionStorage.getItem(Rm+t.index);if(r===`correct`||r===`wrong`)return this.cacheAndReturn(t,r)}catch(r){f(`quiz-dot-status.service.ts`,r)}return`pending`}resolveUnscoredNoEval(t){if(t.previousCached===`correct`||t.previousCached===`wrong`)return this.cacheAndReturn(t,t.previousCached);if(t.localStatus===`correct`||t.localStatus===`wrong`)return this.cacheAndReturn(t,t.localStatus);let e=this.selectedOptionService.clickConfirmedDotStatus.get(t.index);return e===`correct`||e===`wrong`?this.cacheAndReturn(t,e):this.cacheAndReturn(t,`pending`)}getDotClass(t){let{index:e,quizId:r,currentQuestionIndex:i,dotStatusCache:n,pendingDotStatusOverrides:o,activeDotClickStatus:a,timerExpiredUnanswered:c}=t;if(e===i){let g=this.selectedOptionService.lastClickedCorrectByQuestion.get(e);if(g!==void 0)return`${g?`correct`:`wrong`} current`;let f=a.get(e);if(f)return`${f} current`;let p=o.get(e);if(p)return`${p} current`;if(!this.quizStateService.hasUserInteracted(e)){let M=this.selectedOptionService.clickConfirmedDotStatus.get(e);return M===`correct`||M===`wrong`?`${M} current`:c.has(e)?`pending`:`current`}let C=n.get(e);if(C&&C!==`pending`)return`${C} current`;let A=this.persistence.getPersistedDotStatus(r,e);return A===`correct`||A===`wrong`?`${A} current`:c.has(e)?`pending`:`current`}if(c.has(e))return`pending`;let d=this.getScoringKey(r,e),l=this.quizService.questionCorrectness.get(d),m=this.persistence.getPersistedDotStatus(r,e),S=this.selectedOptionService.clickConfirmedDotStatus.get(e),u=(()=>{try{return sessionStorage.getItem(Rm+e)}catch(g){return null}})();return l===!0||m===`correct`?`correct`:S||(u===`correct`||u===`wrong`?(this.selectedOptionService.clickConfirmedDotStatus.set(e,u),u):l===!1||m===`wrong`?`wrong`:this.getQuestionStatus(Y(Z({},t),{options:void 0})))}computeTotalCount(t,e,r){return t>0?t:e>0?e:r}getFallbackOptions(t,e,r,i){return t===e?Array.isArray(r)&&r.length>0?r:Array.isArray(i?.options)?i.options:[]:[]}static{this.ɵfac=function(e){return new(e||s)}}static{this.ɵprov=lo({token:s,factory:s.ɵfac})}}return s})();var de=(()=>{class s{constructor(){this.attempts=C(B),this.timerService=C(No)}activateQuestionTiming(t,e,r){if(!(!t||!e||r==null||r<0)){if(this.isAnsweredCorrectly(r)){this.timerService.freezeAtRecordedTime(r);return}this.attempts.startQuestion(t,e).subscribe({next:({deadlineMs:i})=>{if(this.timerService.setAuthorizedDeadline(r,i),this.isAnsweredCorrectly(r)){this.timerService.freezeAtRecordedTime(r);return}this.timerService.restartForQuestion(r)},error:()=>{}})}}clearTiming(){this.attempts.clear(),this.timerService.clearAuthorizedDeadlines()}isAnsweredCorrectly(t){return this.timerService.hasRecordedCorrectCompletion(t)}static{this.ɵfac=function(e){return new(e||s)}}static{this.ɵprov=lo({token:s,factory:s.ɵfac})}}return s})();export{Qt as a,de as c,re as d,wt as f,Ot as i,kt as l,zt as m,Mt as n,at as o,xt as p,Nt as r,bt as s,It as t,qt as u};