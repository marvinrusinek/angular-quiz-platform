import{$r as rm,Ai as D,An as eI,Cn as cm,Dn as cy,E as GT,Et as S,Ft as Uu,G as Kg,Hn as ge,Hr as py,J as LT,Jr as qw,Kn as gt,Kt as XE,Lr as os,Mi as y,Mt as UC,N as HT,Nn as em,Nt as UT,Qt as Xm,R as Ie,Rr as ot,S as Fd,Sr as md,Tt as Rt,Ur as qC,Wn as gm,Wr as qT,X as Lg,Xr as rV,Yn as hb,Yt as Xg,Z as Lm,Zr as rb,Zt as Xl,_t as Qd,a as $w,bn as bt,br as lo,cr as jd,d as BT,dt as PT,fn as _g,gr as ku,h as C,ji as x,jn as eT,kt as Sg,lt as OT,m as Bs,ni as sV,nr as ii,ot as Ng,qt as Xa,sr as jT,tr as iV,tt as Mg,ur as jt$1,vn as bb,xt as RE,yr as lm,z as Jg}from"./chunk-CkWkIMNU.js";import{a as L,r as F}from"./chunk-B-tjhDLV.js";import{S as ku$1,l as Qs,m as Zr,v as ho,x as kr,y as jr}from"./chunk-C72CUZu_.js";import{c as G,d as H}from"./chunk-eP5KriZS.js";import{n as f}from"./chunk-DdMSSyQJ.js";import"./chunk-DXkhoqU-.js";import{r as U}from"./chunk-CZvc2DwM.js";import"./chunk-C9sRgtVD.js";import{t as S$1}from"./chunk-cWuyt0n1.js";import{c as V$1,y as ze}from"./chunk-CvnNuYlJ.js";import{i as g}from"./chunk-DBIWn0jM.js";import{Ct as s,F as Ri,M as B,S as o,St as C$1,a as yt$1,bt as q,ct as T,dt as B$1,ft as G$1,gt as U$1,ht as R$1,i as wt,mt as P,pt as O,r as K,t as L$1,ut as $,vt as W,xt as tt,yt as X}from"./main-QV4OTKF6.js";import{t as f$1}from"./chunk-Do9pS3YC.js";import{b as ze$1,g as gi,h as ge$1,r as G$2,t as De}from"./chunk-DsvMKa5u.js";import{t as Z$1}from"./chunk-BDd5zmj7.js";import{t as n}from"./chunk-CPVNVCP32.js";import{n as Es,r as Ns,s as ft}from"./chunk-BqaMn0ag2.js";import{d as je,s as X$1}from"./chunk-CIFGLvLk2.js";import{r as dt}from"./chunk-DzihFUsv2.js";import{a as ht,r as ct}from"./chunk-Bcr01xaR2.js";import{n as Pt$1,t as Ft$1}from"./chunk-CfcLZJiP2.js";var At=[`switch`];var qt=[`*`];function Qt(n,d){n&1&&(os(0,`span`,11),Qd(),os(1,`svg`,13),Sg(2,`path`,14),Xl(),os(3,`svg`,15),Sg(4,`path`,16),Xl()())}var Ut=new S(`mat-slide-toggle-default-options`,{providedIn:`root`,factory:()=>({disableToggleValue:!1,hideIcon:!1,disabledInteractive:!1})});var R=class{source;checked;constructor(d,e){this.source=d,this.checked=e}};var j=(()=>{class n{_elementRef=C(lo);_focusMonitor=C(ze);_changeDetectorRef=C(rV);defaults=C(Ut);_onChange=e=>{};_onTouched=()=>{};_validatorOnChange=()=>{};_uniqueId;_checked=!1;_createChangeEvent(e){return new R(this,e)}_labelId;get buttonId(){return`${this.id||this._uniqueId}-button`}_switchElement;focus(){this._switchElement.nativeElement.focus()}_noopAnimations=g();_focused=!1;name=null;id;labelPosition=`after`;ariaLabel=null;ariaLabelledby=null;ariaDescribedby;required=!1;color;disabled=!1;fullWidth=!1;disableRipple=!1;tabIndex=0;get checked(){return this._checked}set checked(e){this._checked=e,this._changeDetectorRef.markForCheck()}hideIcon;disabledInteractive;change=new ot;toggleChange=new ot;get inputId(){return`${this.id||this._uniqueId}-input`}constructor(){C(L).load(ht);let e=C(new Lm(`tabindex`),{optional:!0}),i=this.defaults;this.tabIndex=e==null?0:parseInt(e)||0,this.color=i.color||`accent`,this.id=this._uniqueId=C(V$1).getId(`mat-mdc-slide-toggle-`),this.hideIcon=i.hideIcon??!1,this.disabledInteractive=i.disabledInteractive??!1,this._labelId=this._uniqueId+`-label`}ngAfterContentInit(){this._focusMonitor.monitor(this._elementRef,!0).subscribe(e=>{e===`keyboard`||e===`program`?(this._focused=!0,this._changeDetectorRef.markForCheck()):e||Promise.resolve().then(()=>{this._focused=!1,this._onTouched(),this._changeDetectorRef.markForCheck()})})}ngOnChanges(e){e.required&&this._validatorOnChange()}ngOnDestroy(){this._focusMonitor.stopMonitoring(this._elementRef)}writeValue(e){this.checked=!!e}registerOnChange(e){this._onChange=e}registerOnTouched(e){this._onTouched=e}validate(e){return this.required&&e.value!==!0?{required:!0}:null}registerOnValidatorChange(e){this._validatorOnChange=e}setDisabledState(e){this.disabled=e,this._changeDetectorRef.markForCheck()}toggle(){this.checked=!this.checked,this._onChange(this.checked)}_emitChangeEvent(){this._onChange(this.checked),this.change.emit(this._createChangeEvent(this.checked))}_handleClick(){this.disabled||(this.toggleChange.emit(),this.defaults.disableToggleValue||(this.checked=!this.checked,this._onChange(this.checked),this.change.emit(new R(this,this.checked))))}_getAriaLabelledBy(){return this.ariaLabelledby?this.ariaLabelledby:this.ariaLabel?null:this._labelId}static ɵfac=function(i){return new(i||n)};static ɵcmp=$w({type:n,selectors:[[`mat-slide-toggle`]],viewQuery:function(i,t){if(i&1&&rm(At,5),i&2){let o;UT(o=qT())&&(t._switchElement=o.first)}},hostAttrs:[1,`mat-mdc-slide-toggle`],hostVars:15,hostBindings:function(i,t){i&2&&(Lg(`id`,t.id),Mg(`tabindex`,null)(`aria-label`,null)(`name`,null)(`aria-labelledby`,null),rb(t.color?`mat-`+t.color:``),lm(`mat-mdc-slide-toggle-focused`,t._focused)(`mat-mdc-slide-toggle-checked`,t.checked)(`mat-slide-toggle-full-width`,t.fullWidth)(`_mat-animation-noopable`,t._noopAnimations))},inputs:{name:`name`,id:`id`,labelPosition:`labelPosition`,ariaLabel:[0,`aria-label`,`ariaLabel`],ariaLabelledby:[0,`aria-labelledby`,`ariaLabelledby`],ariaDescribedby:[0,`aria-describedby`,`ariaDescribedby`],required:[2,`required`,`required`,iV],color:`color`,disabled:[2,`disabled`,`disabled`,iV],fullWidth:[2,`fullWidth`,`fullWidth`,iV],disableRipple:[2,`disableRipple`,`disableRipple`,iV],tabIndex:[2,`tabIndex`,`tabIndex`,e=>e==null?0:sV(e)],checked:[2,`checked`,`checked`,iV],hideIcon:[2,`hideIcon`,`hideIcon`,iV],disabledInteractive:[2,`disabledInteractive`,`disabledInteractive`,iV]},outputs:{change:`change`,toggleChange:`toggleChange`},exportAs:[`matSlideToggle`],features:[bb([{provide:je,useExisting:ii(()=>n),multi:!0},{provide:X$1,useExisting:n,multi:!0}]),eI],ngContentSelectors:qt,decls:14,vars:27,consts:[[`switch`,``],[`mat-internal-form-field`,``,3,`labelPosition`],[`role`,`switch`,`type`,`button`,1,`mdc-switch`,3,`click`,`tabIndex`,`disabled`],[1,`mat-mdc-slide-toggle-touch-target`],[1,`mdc-switch__track`],[1,`mdc-switch__handle-track`],[1,`mdc-switch__handle`],[1,`mdc-switch__shadow`],[1,`mdc-elevation-overlay`],[1,`mdc-switch__ripple`],[`mat-ripple`,``,1,`mat-mdc-slide-toggle-ripple`,`mat-focus-indicator`,3,`matRippleTrigger`,`matRippleDisabled`,`matRippleCentered`],[1,`mdc-switch__icons`],[1,`mdc-label`,3,`click`,`for`],[`viewBox`,`0 0 24 24`,`aria-hidden`,`true`,1,`mdc-switch__icon`,`mdc-switch__icon--on`],[`d`,`M19.69,5.23L8.96,15.96l-4.23-4.23L2.96,13.5l6,6L21.46,7L19.69,5.23z`],[`viewBox`,`0 0 24 24`,`aria-hidden`,`true`,1,`mdc-switch__icon`,`mdc-switch__icon--off`],[`d`,`M20 13H4v-2h16v2z`]],template:function(i,t){if(i&1&&(HT(),os(0,`div`,1)(1,`button`,2,0),em(`click`,function(){return t._handleClick()}),Sg(3,`div`,3)(4,`span`,4),os(5,`span`,5)(6,`span`,6)(7,`span`,7),Sg(8,`span`,8),Xl(),os(9,`span`,9),Sg(10,`span`,10),Xl(),UC(11,Qt,5,0,`span`,11),Xl()()(),os(12,`label`,12),em(`click`,function(w){return w.stopPropagation()}),BT(13),Xl()()),i&2){let o=GT(2);Ng(`labelPosition`,t.labelPosition),XE(),lm(`mdc-switch--selected`,t.checked)(`mdc-switch--unselected`,!t.checked)(`mdc-switch--checked`,t.checked)(`mdc-switch--disabled`,t.disabled)(`mat-mdc-slide-toggle-disabled-interactive`,t.disabledInteractive),Ng(`tabIndex`,t.disabled&&!t.disabledInteractive?-1:t.tabIndex)(`disabled`,t.disabled&&!t.disabledInteractive),Mg(`id`,t.buttonId)(`name`,t.name)(`aria-label`,t.ariaLabel)(`aria-labelledby`,t._getAriaLabelledBy())(`aria-describedby`,t.ariaDescribedby)(`aria-required`,t.required||null)(`aria-checked`,t.checked)(`aria-disabled`,t.disabled&&t.disabledInteractive?`true`:null),XE(9),Ng(`matRippleTrigger`,o)(`matRippleDisabled`,t.disableRipple||t.disabled)(`matRippleCentered`,!0),XE(),qC(t.hideIcon?-1:11),XE(),Ng(`for`,t.buttonId),Mg(`id`,t._labelId)}},dependencies:[ct,Es],styles:[`.mdc-switch {
  align-items: center;
  background: none;
  border: none;
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  margin: 0;
  outline: none;
  overflow: visible;
  padding: 0;
  position: relative;
  width: var(--%NS%mat-slide-toggle-track-width, 52px);
}
.mdc-switch.mdc-switch--disabled {
  cursor: default;
  pointer-events: none;
}
.mdc-switch.mat-mdc-slide-toggle-disabled-interactive {
  pointer-events: auto;
}

.mdc-switch__track {
  overflow: hidden;
  position: relative;
  width: 100%;
  height: var(--%NS%mat-slide-toggle-track-height, 32px);
  border-radius: var(--%NS%mat-slide-toggle-track-shape, var(--%NS%mat-sys-corner-full));
}
.mdc-switch--disabled.mdc-switch .mdc-switch__track {
  opacity: var(--%NS%mat-slide-toggle-disabled-track-opacity, 0.12);
}
.mdc-switch__track::before, .mdc-switch__track::after {
  border: 1px solid transparent;
  border-radius: inherit;
  box-sizing: border-box;
  content: "";
  height: 100%;
  left: 0;
  position: absolute;
  width: 100%;
  border-width: var(--%NS%mat-slide-toggle-track-outline-width, 2px);
  border-color: var(--%NS%mat-slide-toggle-track-outline-color, var(--%NS%mat-sys-outline));
}
.mdc-switch--selected .mdc-switch__track::before, .mdc-switch--selected .mdc-switch__track::after {
  border-width: var(--%NS%mat-slide-toggle-selected-track-outline-width, 2px);
  border-color: var(--%NS%mat-slide-toggle-selected-track-outline-color, transparent);
}
.mdc-switch--disabled .mdc-switch__track::before, .mdc-switch--disabled .mdc-switch__track::after {
  border-width: var(--%NS%mat-slide-toggle-disabled-unselected-track-outline-width, 2px);
  border-color: var(--%NS%mat-slide-toggle-disabled-unselected-track-outline-color, var(--%NS%mat-sys-on-surface));
}
@media (forced-colors: active) {
  .mdc-switch__track {
    border-color: currentColor;
  }
}
.mdc-switch__track::before {
  transition: transform 75ms 0ms cubic-bezier(0, 0, 0.2, 1);
  transform: translateX(0);
  background: var(--%NS%mat-slide-toggle-unselected-track-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch--selected .mdc-switch__track::before {
  transition: transform 75ms 0ms cubic-bezier(0.4, 0, 0.6, 1);
  transform: translateX(100%);
}
[dir=rtl] .mdc-switch--selected .mdc-switch--selected .mdc-switch__track::before {
  transform: translateX(-100%);
}
.mdc-switch--selected .mdc-switch__track::before {
  opacity: var(--%NS%mat-slide-toggle-hidden-track-opacity, 0);
  transition: var(--%NS%mat-slide-toggle-hidden-track-transition, opacity 75ms);
}
.mdc-switch--unselected .mdc-switch__track::before {
  opacity: var(--%NS%mat-slide-toggle-visible-track-opacity, 1);
  transition: var(--%NS%mat-slide-toggle-visible-track-transition, opacity 75ms);
}
.mdc-switch:enabled:hover:not(:focus):not(:active) .mdc-switch__track::before {
  background: var(--%NS%mat-slide-toggle-unselected-hover-track-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch:enabled:focus:not(:active) .mdc-switch__track::before {
  background: var(--%NS%mat-slide-toggle-unselected-focus-track-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch:enabled:active .mdc-switch__track::before {
  background: var(--%NS%mat-slide-toggle-unselected-pressed-track-color, var(--%NS%mat-sys-surface-variant));
}
.mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:hover:not(:focus):not(:active) .mdc-switch__track::before, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:focus:not(:active) .mdc-switch__track::before, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:active .mdc-switch__track::before, .mdc-switch.mdc-switch--disabled .mdc-switch__track::before {
  background: var(--%NS%mat-slide-toggle-disabled-unselected-track-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch__track::after {
  transform: translateX(-100%);
  background: var(--%NS%mat-slide-toggle-selected-track-color, var(--%NS%mat-sys-primary));
}
[dir=rtl] .mdc-switch__track::after {
  transform: translateX(100%);
}
.mdc-switch--selected .mdc-switch__track::after {
  transform: translateX(0);
}
.mdc-switch--selected .mdc-switch__track::after {
  opacity: var(--%NS%mat-slide-toggle-visible-track-opacity, 1);
  transition: var(--%NS%mat-slide-toggle-visible-track-transition, opacity 75ms);
}
.mdc-switch--unselected .mdc-switch__track::after {
  opacity: var(--%NS%mat-slide-toggle-hidden-track-opacity, 0);
  transition: var(--%NS%mat-slide-toggle-hidden-track-transition, opacity 75ms);
}
.mdc-switch:enabled:hover:not(:focus):not(:active) .mdc-switch__track::after {
  background: var(--%NS%mat-slide-toggle-selected-hover-track-color, var(--%NS%mat-sys-primary));
}
.mdc-switch:enabled:focus:not(:active) .mdc-switch__track::after {
  background: var(--%NS%mat-slide-toggle-selected-focus-track-color, var(--%NS%mat-sys-primary));
}
.mdc-switch:enabled:active .mdc-switch__track::after {
  background: var(--%NS%mat-slide-toggle-selected-pressed-track-color, var(--%NS%mat-sys-primary));
}
.mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:hover:not(:focus):not(:active) .mdc-switch__track::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:focus:not(:active) .mdc-switch__track::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:active .mdc-switch__track::after, .mdc-switch.mdc-switch--disabled .mdc-switch__track::after {
  background: var(--%NS%mat-slide-toggle-disabled-selected-track-color, var(--%NS%mat-sys-on-surface));
}

.mdc-switch__handle-track {
  height: 100%;
  pointer-events: none;
  position: absolute;
  top: 0;
  transition: transform 75ms 0ms cubic-bezier(0.4, 0, 0.2, 1);
  left: 0;
  right: auto;
  transform: translateX(0);
  width: calc(100% - var(--%NS%mat-slide-toggle-handle-width));
}
[dir=rtl] .mdc-switch__handle-track {
  left: auto;
  right: 0;
}
.mdc-switch--selected .mdc-switch__handle-track {
  transform: translateX(100%);
}
[dir=rtl] .mdc-switch--selected .mdc-switch__handle-track {
  transform: translateX(-100%);
}

.mdc-switch__handle {
  display: flex;
  pointer-events: auto;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  left: 0;
  right: auto;
  transition: width 75ms cubic-bezier(0.4, 0, 0.2, 1), height 75ms cubic-bezier(0.4, 0, 0.2, 1), margin 75ms cubic-bezier(0.4, 0, 0.2, 1);
  width: var(--%NS%mat-slide-toggle-handle-width);
  height: var(--%NS%mat-slide-toggle-handle-height);
  border-radius: var(--%NS%mat-slide-toggle-handle-shape, var(--%NS%mat-sys-corner-full));
}
[dir=rtl] .mdc-switch__handle {
  left: auto;
  right: 0;
}
.mat-mdc-slide-toggle .mdc-switch--unselected .mdc-switch__handle {
  width: var(--%NS%mat-slide-toggle-unselected-handle-size, 16px);
  height: var(--%NS%mat-slide-toggle-unselected-handle-size, 16px);
  margin: var(--%NS%mat-slide-toggle-unselected-handle-horizontal-margin, 0 8px);
}
.mat-mdc-slide-toggle .mdc-switch--unselected .mdc-switch__handle:has(.mdc-switch__icons) {
  margin: var(--%NS%mat-slide-toggle-unselected-with-icon-handle-horizontal-margin, 0 4px);
}
.mat-mdc-slide-toggle .mdc-switch--selected .mdc-switch__handle {
  width: var(--%NS%mat-slide-toggle-selected-handle-size, 24px);
  height: var(--%NS%mat-slide-toggle-selected-handle-size, 24px);
  margin: var(--%NS%mat-slide-toggle-selected-handle-horizontal-margin, 0 24px);
}
.mat-mdc-slide-toggle .mdc-switch--selected .mdc-switch__handle:has(.mdc-switch__icons) {
  margin: var(--%NS%mat-slide-toggle-selected-with-icon-handle-horizontal-margin, 0 24px);
}
.mat-mdc-slide-toggle .mdc-switch__handle:has(.mdc-switch__icons) {
  width: var(--%NS%mat-slide-toggle-with-icon-handle-size, 24px);
  height: var(--%NS%mat-slide-toggle-with-icon-handle-size, 24px);
}
.mat-mdc-slide-toggle .mdc-switch:active:not(.mdc-switch--disabled) .mdc-switch__handle {
  width: var(--%NS%mat-slide-toggle-pressed-handle-size, 28px);
  height: var(--%NS%mat-slide-toggle-pressed-handle-size, 28px);
}
.mat-mdc-slide-toggle .mdc-switch--%NS%selected:active:not(.mdc-switch--disabled) .mdc-switch__handle {
  margin: var(--%NS%mat-slide-toggle-selected-pressed-handle-horizontal-margin, 0 22px);
}
.mat-mdc-slide-toggle .mdc-switch--%NS%unselected:active:not(.mdc-switch--disabled) .mdc-switch__handle {
  margin: var(--%NS%mat-slide-toggle-unselected-pressed-handle-horizontal-margin, 0 2px);
}
.mdc-switch--disabled.mdc-switch--selected .mdc-switch__handle::after {
  opacity: var(--%NS%mat-slide-toggle-disabled-selected-handle-opacity, 1);
}
.mdc-switch--disabled.mdc-switch--unselected .mdc-switch__handle::after {
  opacity: var(--%NS%mat-slide-toggle-disabled-unselected-handle-opacity, 0.38);
}
.mdc-switch__handle::before, .mdc-switch__handle::after {
  border: 1px solid transparent;
  border-radius: inherit;
  box-sizing: border-box;
  content: "";
  width: 100%;
  height: 100%;
  left: 0;
  position: absolute;
  top: 0;
  transition: background-color 75ms 0ms cubic-bezier(0.4, 0, 0.2, 1), border-color 75ms 0ms cubic-bezier(0.4, 0, 0.2, 1);
  z-index: -1;
}
@media (forced-colors: active) {
  .mdc-switch__handle::before, .mdc-switch__handle::after {
    border-color: currentColor;
  }
}
.mdc-switch--%NS%selected:enabled .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-selected-handle-color, var(--%NS%mat-sys-on-primary));
}
.mdc-switch--%NS%selected:enabled:hover:not(:focus):not(:active) .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-selected-hover-handle-color, var(--%NS%mat-sys-primary-container));
}
.mdc-switch--%NS%selected:enabled:focus:not(:active) .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-selected-focus-handle-color, var(--%NS%mat-sys-primary-container));
}
.mdc-switch--%NS%selected:enabled:active .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-selected-pressed-handle-color, var(--%NS%mat-sys-primary-container));
}
.mat-mdc-slide-toggle-disabled-interactive.mdc-switch--disabled.mdc-switch--%NS%selected:hover:not(:focus):not(:active) .mdc-switch__handle::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--disabled.mdc-switch--%NS%selected:focus:not(:active) .mdc-switch__handle::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--disabled.mdc-switch--%NS%selected:active .mdc-switch__handle::after, .mdc-switch--selected.mdc-switch--disabled .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-disabled-selected-handle-color, var(--%NS%mat-sys-surface));
}
.mdc-switch--%NS%unselected:enabled .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-unselected-handle-color, var(--%NS%mat-sys-outline));
}
.mdc-switch--%NS%unselected:enabled:hover:not(:focus):not(:active) .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-unselected-hover-handle-color, var(--%NS%mat-sys-on-surface-variant));
}
.mdc-switch--%NS%unselected:enabled:focus:not(:active) .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-unselected-focus-handle-color, var(--%NS%mat-sys-on-surface-variant));
}
.mdc-switch--%NS%unselected:enabled:active .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-unselected-pressed-handle-color, var(--%NS%mat-sys-on-surface-variant));
}
.mdc-switch--unselected.mdc-switch--disabled .mdc-switch__handle::after {
  background: var(--%NS%mat-slide-toggle-disabled-unselected-handle-color, var(--%NS%mat-sys-on-surface));
}
.mdc-switch__handle::before {
  background: var(--%NS%mat-slide-toggle-handle-surface-color);
}

.mdc-switch__shadow {
  border-radius: inherit;
  bottom: 0;
  left: 0;
  position: absolute;
  right: 0;
  top: 0;
}
.mdc-switch:enabled .mdc-switch__shadow {
  box-shadow: var(--%NS%mat-slide-toggle-handle-elevation-shadow);
}
.mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:hover:not(:focus):not(:active) .mdc-switch__shadow, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:focus:not(:active) .mdc-switch__shadow, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:active .mdc-switch__shadow, .mdc-switch.mdc-switch--disabled .mdc-switch__shadow {
  box-shadow: var(--%NS%mat-slide-toggle-disabled-handle-elevation-shadow);
}

.mdc-switch__ripple {
  left: 50%;
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: -1;
  width: var(--%NS%mat-slide-toggle-state-layer-size, 40px);
  height: var(--%NS%mat-slide-toggle-state-layer-size, 40px);
}
.mdc-switch__ripple::after {
  content: "";
  opacity: 0;
}
.mdc-switch--disabled .mdc-switch__ripple::after {
  display: none;
}
.mat-mdc-slide-toggle-disabled-interactive .mdc-switch__ripple::after {
  display: block;
}
.mdc-switch:hover .mdc-switch__ripple::after {
  transition: 75ms opacity cubic-bezier(0, 0, 0.2, 1);
}
.mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:enabled:focus .mdc-switch__ripple::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:enabled:active .mdc-switch__ripple::after, .mat-mdc-slide-toggle-disabled-interactive.mdc-switch--%NS%disabled:enabled:hover:not(:focus) .mdc-switch__ripple::after, .mdc-switch--%NS%unselected:enabled:hover:not(:focus) .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-unselected-hover-state-layer-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-slide-toggle-unselected-hover-state-layer-opacity, var(--%NS%mat-sys-hover-state-layer-opacity));
}
.mdc-switch--%NS%unselected:enabled:focus .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-unselected-focus-state-layer-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-slide-toggle-unselected-focus-state-layer-opacity, var(--%NS%mat-sys-focus-state-layer-opacity));
}
.mdc-switch--%NS%unselected:enabled:active .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-unselected-pressed-state-layer-color, var(--%NS%mat-sys-on-surface));
  opacity: var(--%NS%mat-slide-toggle-unselected-pressed-state-layer-opacity, var(--%NS%mat-sys-pressed-state-layer-opacity));
  transition: opacity 75ms linear;
}
.mdc-switch--%NS%selected:enabled:hover:not(:focus) .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-selected-hover-state-layer-color, var(--%NS%mat-sys-primary));
  opacity: var(--%NS%mat-slide-toggle-selected-hover-state-layer-opacity, var(--%NS%mat-sys-hover-state-layer-opacity));
}
.mdc-switch--%NS%selected:enabled:focus .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-selected-focus-state-layer-color, var(--%NS%mat-sys-primary));
  opacity: var(--%NS%mat-slide-toggle-selected-focus-state-layer-opacity, var(--%NS%mat-sys-focus-state-layer-opacity));
}
.mdc-switch--%NS%selected:enabled:active .mdc-switch__ripple::after {
  background: var(--%NS%mat-slide-toggle-selected-pressed-state-layer-color, var(--%NS%mat-sys-primary));
  opacity: var(--%NS%mat-slide-toggle-selected-pressed-state-layer-opacity, var(--%NS%mat-sys-pressed-state-layer-opacity));
  transition: opacity 75ms linear;
}

.mdc-switch__icons {
  position: relative;
  height: 100%;
  width: 100%;
  z-index: 1;
  transform: translateZ(0);
}
.mdc-switch--disabled.mdc-switch--unselected .mdc-switch__icons {
  opacity: var(--%NS%mat-slide-toggle-disabled-unselected-icon-opacity, 0.38);
}
.mdc-switch--disabled.mdc-switch--selected .mdc-switch__icons {
  opacity: var(--%NS%mat-slide-toggle-disabled-selected-icon-opacity, 0.38);
}

.mdc-switch__icon {
  bottom: 0;
  left: 0;
  margin: auto;
  position: absolute;
  right: 0;
  top: 0;
  opacity: 0;
  transition: opacity 30ms 0ms cubic-bezier(0.4, 0, 1, 1);
}
.mdc-switch--unselected .mdc-switch__icon {
  width: var(--%NS%mat-slide-toggle-unselected-icon-size, 16px);
  height: var(--%NS%mat-slide-toggle-unselected-icon-size, 16px);
  fill: var(--%NS%mat-slide-toggle-unselected-icon-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch--unselected.mdc-switch--disabled .mdc-switch__icon {
  fill: var(--%NS%mat-slide-toggle-disabled-unselected-icon-color, var(--%NS%mat-sys-surface-variant));
}
.mdc-switch--selected .mdc-switch__icon {
  width: var(--%NS%mat-slide-toggle-selected-icon-size, 16px);
  height: var(--%NS%mat-slide-toggle-selected-icon-size, 16px);
  fill: var(--%NS%mat-slide-toggle-selected-icon-color, var(--%NS%mat-sys-on-primary-container));
}
.mdc-switch--selected.mdc-switch--disabled .mdc-switch__icon {
  fill: var(--%NS%mat-slide-toggle-disabled-selected-icon-color, var(--%NS%mat-sys-on-surface));
}

.mdc-switch--selected .mdc-switch__icon--on,
.mdc-switch--unselected .mdc-switch__icon--off {
  opacity: 1;
  transition: opacity 45ms 30ms cubic-bezier(0, 0, 0.2, 1);
}

.mat-mdc-slide-toggle {
  -webkit-user-select: none;
  user-select: none;
  display: inline-block;
  -webkit-tap-highlight-color: transparent;
  outline: 0;
}
.mat-mdc-slide-toggle .mat-icon {
  min-height: fit-content;
  flex-shrink: 0;
}
.mat-mdc-slide-toggle .mat-mdc-slide-toggle-ripple,
.mat-mdc-slide-toggle .mdc-switch__ripple::after {
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}
.mat-mdc-slide-toggle .mat-mdc-slide-toggle-ripple:not(:empty),
.mat-mdc-slide-toggle .mdc-switch__ripple::after:not(:empty) {
  transform: translateZ(0);
}
.mat-mdc-slide-toggle.mat-mdc-slide-toggle-focused .mat-focus-indicator::before {
  content: "";
}
.mat-mdc-slide-toggle .mat-internal-form-field {
  color: var(--%NS%mat-slide-toggle-label-text-color, var(--%NS%mat-sys-on-surface));
  font-family: var(--%NS%mat-slide-toggle-label-text-font, var(--%NS%mat-sys-body-medium-font));
  line-height: var(--%NS%mat-slide-toggle-label-text-line-height, var(--%NS%mat-sys-body-medium-line-height));
  font-size: var(--%NS%mat-slide-toggle-label-text-size, var(--%NS%mat-sys-body-medium-size));
  letter-spacing: var(--%NS%mat-slide-toggle-label-text-tracking, var(--%NS%mat-sys-body-medium-tracking));
  font-weight: var(--%NS%mat-slide-toggle-label-text-weight, var(--%NS%mat-sys-body-medium-weight));
}
.mat-mdc-slide-toggle .mat-ripple-element {
  opacity: 0.12;
}
.mat-mdc-slide-toggle .mat-focus-indicator::before {
  border-radius: 50%;
}
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__handle-track,
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__icon,
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__handle::before,
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__handle::after,
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__track::before,
.mat-mdc-slide-toggle._mat-animation-noopable .mdc-switch__track::after {
  transition: none;
}
.mat-mdc-slide-toggle .mdc-switch:enabled + .mdc-label {
  cursor: pointer;
}
.mat-mdc-slide-toggle .mdc-switch--disabled + label {
  color: var(--%NS%mat-slide-toggle-disabled-label-text-color, var(--%NS%mat-sys-on-surface));
}
.mat-mdc-slide-toggle label:empty {
  display: none;
}

.mat-slide-toggle-full-width {
  width: 100%;
}
.mat-slide-toggle-full-width .mat-internal-form-field {
  width: 100%;
  justify-content: space-between;
}
.mat-slide-toggle-full-width .mat-internal-form-field label {
  margin: 0;
  flex-grow: 1;
  text-align: end;
}
.mat-slide-toggle-full-width .mdc-form-field--align-end label {
  text-align: start;
}

.mat-mdc-slide-toggle-touch-target {
  position: absolute;
  top: 50%;
  left: 50%;
  height: var(--%NS%mat-slide-toggle-touch-target-size, 48px);
  width: 100%;
  transform: translate(-50%, -50%);
  display: var(--%NS%mat-slide-toggle-touch-target-display, block);
}
[dir=rtl] .mat-mdc-slide-toggle-touch-target {
  left: auto;
  right: 50%;
  transform: translate(50%, -50%);
}
`],encapsulation:2})}return n})();var yt=(()=>{class n{static ɵfac=function(i){return new(i||n)};static ɵmod=qw({type:n});static ɵinj=md({imports:[j,F]})}return n})();var xt={"angular-cli.webp":[880,491],"change-detection.svg":[620,460],"component-architecture.svg":[600,450],"component-tree.webp":[880,406],"create-first-app.webp":[880,385],"dependency-injection-advanced.svg":[620,450],"dependency-injection.webp":[880,382],"design-patterns.svg":[600,360],"directives.svg":[600,430],"forms.webp":[880,467],"http.svg":[620,460],"material.webp":[880,778],"performance.svg":[620,460],"pipes.svg":[600,340],"quiz-placeholder.svg":[400,270],"router.webp":[880,492],"rxjs.svg":[620,460],"signals.svg":[620,460],"templates.webp":[880,564],"testing.svg":[620,460],"typescript.webp":[893,603]};var Mt={"typescript.webp":[599,603]};var Ft=[400,270];function V(n){return(n??``).split(/[?#]/)[0].split(`/`).pop()??``}function Pt(n){let d=V(n),[e,i]=Mt[d]??xt[d]??Ft;return`${e} / ${i}`}function zt(n){let[d,e]=xt[V(n)]??Ft;return Math.round(d/e*1e4)/1e4}function Dt(n){return V(n)in Mt}var Z=`question-count-quiz`;var Lt=`
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor" focusable="false">
  <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6z"/>
  <path d="M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-5.99 13c-.59 0-1.05-.47-1.05-1.05c0-.59.47-1.04 1.05-1.04c.59 0 1.04.45 1.04 1.04c-.01.58-.45 1.05-1.04 1.05zm2.5-6.17c-.63.93-1.23 1.21-1.56 1.81c-.13.24-.18.4-.18 1.18h-1.52c0-.41-.06-1.08.26-1.65c.41-.73 1.18-1.16 1.63-1.8c.48-.68.21-1.94-1.14-1.94c-.88 0-1.32.67-1.5 1.23l-1.37-.57C11.51 5.96 12.52 5 13.99 5c1.23 0 2.08.56 2.51 1.26c.37.61.58 1.73.01 2.57z"/>
</svg>`.trim();var kt=new WeakSet;function Et(n,d){kt.has(n)||(kt.add(n),n.addSvgIconLiteral(Z,d.bypassSecurityTrustHtml(Lt)))}function Gt(n,d){if(n&1&&Sg(0,`mat-icon`,21),n&2)Ng(`svgIcon`,jT(3).difficultyFireIcon)}function Xt(n,d){if(n&1&&(os(0,`mat-icon`,22),hb(1),Xl()),n&2){let e=jT(2);XE(),gm(e.difficulty===`beginner`?`eco`:`trending_up`)}}function jt(n,d){if(n&1&&(os(0,`span`,19),UC(1,Gt,1,1,`mat-icon`,21)(2,Xt,2,1,`mat-icon`,22),os(3,`span`),hb(4),Xl()()),n&2){let e=jT(),i=jT();Ng(`ngClass`,`difficulty-`+d),XE(),qC(e.difficulty===`advanced`?1:2),XE(3),gm(i.quizMetaDifficultyTextSig())}}function Vt(n,d){n&1&&(os(0,`span`),OT(1,3),Xl())}function Zt(n,d){n&1&&(os(0,`span`),OT(1,4),Xl())}function Bt(n,d){if(n&1){let e=eT();os(0,`p`,32),UC(1,Vt,2,0,`span`)(2,Zt,2,0,`span`),Xl(),os(3,`button`,33),em(`click`,function(){Fd(e);let t=jT();return jd(jT().onStartQuiz(t.quizId))}),os(4,`span`,34),Kg(5,2),Sg(6,`strong`)(7,`mat-icon`),Jg(),Xl()()}if(n&2){let e=jT(2);XE(),qC(e.startTimedOut()?1:2),XE(2),lm(`is-starting`,e.isStartingQuiz())}}function Ht(n,d){if(n&1){let e=eT();os(0,`button`,35),em(`click`,function(){Fd(e);let t=jT();return jd(jT().onStartQuiz(t.quizId))}),os(1,`span`,34),Kg(2,5),Sg(3,`strong`)(4,`mat-icon`),Jg(),Xl()()}if(n&2)lm(`is-starting`,jT(2).isStartingQuiz())}function Wt(n,d){if(n&1){let e=eT();os(0,`mat-card`,7)(1,`mat-card-header`),Sg(2,`img`,9),os(3,`mat-card-title-group`)(4,`h1`,10),OT(5,0),Xl(),os(6,`mat-card-subtitle`)(7,`span`,11)(8,`span`,12),hb(9),Sg(10,`br`),hb(11),Xl(),Sg(12,`span`,13),Xl()()()(),os(13,`div`,14)(14,`div`,15),Sg(15,`img`,16),Xl(),os(16,`div`,17)(17,`div`,18),UC(18,jt,5,3,`span`,19),os(19,`span`,20),Sg(20,`mat-icon`,21),os(21,`span`),hb(22),Xl()(),os(23,`span`,20)(24,`mat-icon`,22),hb(25,`schedule`),Xl(),os(26,`span`),hb(27),Xl()()(),Sg(28,`span`,23),Xl()(),os(29,`mat-card-content`)(30,`div`,24),Kg(31,1),os(32,`p`,25),Sg(33,`strong`,26),Xl(),Sg(34,`p`,27),Jg(),Xl()(),os(35,`mat-card-actions`)(36,`form`,28)(37,`mat-slide-toggle`,29),em(`change`,function(t){Fd(e);return jd(jT().onSlideToggleChange(t))}),os(38,`span`,30),hb(39),Xl()(),UC(40,Bt,8,3)(41,Ht,5,2,`button`,31),Xl()()()}if(n&2){let e,i=d,t=jT();Ng(`@slideLeftToRight`,void 0)(`@.disabled`,t.motionDisabled),XE(5),Xg(i.milestone),LT(5),XE(4),gm(t.subtitleLinesSig()[0]),XE(2),gm(t.subtitleLinesSig()[1]),XE(),Ng(`aqpIntroExposedText`,t.subtitleExposedTextSig()),XE(2),cm(`aspect-ratio`,t.topicImageAspect())(`--%NS%intro-img-ratio`,t.topicImageRatio()),XE(),lm(`quiz-topic-image--padded`,t.topicImagePadded()),Ng(`ngSrc`,t.introImgSig()||`assets/images/quiz-placeholder.svg`)(`alt`,t.topicImageAltSig()),XE(3),qC((e=i.difficulty)?18:-1,e),XE(2),Ng(`svgIcon`,t.questionCountIcon),XE(2),gm(t.quizMetaCountTextSig()),XE(5),gm(t.quizMetaTimeTextSig()),XE(),Ng(`aqpIntroExposedText`,t.quizMetaExposedTextSig()),XE(6),Xg(i.summary)(t.introDetailsTextSig()),LT(31),XE(3),Ng(`checked`,t.isChecked()),_g(`aria-label`,t.shuffleLabel),Ng(`disableRipple`,!0),XE(2),gm(t.shuffleLabel),XE(),qC(t.startFailed()?40:41)}}function Yt(n,d){n&1&&(os(0,`p`,8),OT(1,6),Xl())}var Ji=(()=>{class n$1{static{this.QUESTION_LOAD_TIMEOUT_MS=45e3}constructor(){this.dotStatusService=C(De),this.metadataApi=C(S$1),this.quizDataService=C(Z$1),this.quizNavigationService=C(Ns),this.quizPersistence=C(G$2),this.quizService=C(Ri),this.quizShuffleService=C(B),this.selectedOptionService=C(ze$1),this.timerService=C(gi),this.activatedRoute=C(G),this.destroyRef=C(Ie),this.router=C(H),this.startSpinner=C(o),this.injector=C(ge),this.documentTitle=C(ku$1),this.selectedQuiz=bt(null),this.originalDocumentTitle=null,this.soundPlayer=C(ge$1),this.quizSessionPrefetch=C(T),this.preferences=bt({shouldShuffleOptions:!1}),this.preferencesForm=dt(this.preferences),this.isChecked=Rt(()=>this.preferencesForm.shouldShuffleOptions().value()),this.motionDisabled=typeof window<`u`&&window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches===!0,this.isStartingQuiz=bt(!1),this._startFailed=bt(!1),this.startFailed=this._startFailed.asReadonly(),this._startTimedOut=bt(!1),this.startTimedOut=this._startTimedOut.asReadonly(),this.questionCountSig=bt(0),this.topicImageAltSig=Rt(()=>$localize`${this.selectedQuiz()?.milestone??``} quiz`.trim()),this.questionLabelSig=Rt(()=>this.questionCountSig()===1?`question`:`questions`),this.shuffleLabel=$localize`Shuffle questions and answers`,this.introDetailsTextSig=Rt(()=>`Test your wits with ${this.questionCountSig()} timed multiple-choice ${this.questionLabelSig()}! Have fun and share!`),this.maxMinutesSig=Rt(()=>{let e=this.questionCountSig();return e<=0?0:Math.ceil(e*this.timerService.timePerQuestion/60)}),this.maxDurationSig=Rt(()=>{let e=this.maxMinutesSig();return`${e} ${e===1?`minute`:`minutes`}`}),this.quizMetaTimeTextSig=Rt(()=>`Max: ${this.maxDurationSig()}`),this.quizMetaTimeAccessibleLabelSig=Rt(()=>$localize`maximum ${this.maxDurationSig()}`),this.introImgSig=bt(``),this.topicImageAspect=Rt(()=>Pt(this.introImgSig()||`assets/images/quiz-placeholder.svg`)),this.topicImageRatio=Rt(()=>zt(this.introImgSig()||`assets/images/quiz-placeholder.svg`)),this.topicImagePadded=Rt(()=>Dt(this.introImgSig())),this.subtitleLinesSig=Rt(()=>[$localize`How well versed are you in ${this.selectedQuiz()?.milestone??``}?`,$localize`Take the quiz and find out!`]),this.subtitleExposedTextSig=Rt(()=>this.subtitleLinesSig().join(`
`)),this.titleCase=new jr,this.quizMetaDifficultyTextSig=Rt(()=>this.titleCase.transform(this.selectedQuiz()?.difficulty??``)),this.quizMetaCountTextSig=Rt(()=>`${this.questionCountSig()} ${this.questionLabelSig()}`),this.quizMetaExposedTextSig=Rt(()=>[this.quizMetaDifficultyTextSig(),this.quizMetaCountTextSig(),this.quizMetaTimeAccessibleLabelSig()].filter(Boolean).join(`
`)),this.currentSpinnerAttempt=null,this.questionCountIcon=Z,this.difficultyFireIcon=s,f$1(),RE(()=>{this.soundPlayer.preload(),this.quizSessionPrefetch.request()}),Et(C(K),C(ho)),C$1(C(K),C(ho)),Xa(()=>this.quizService.setCheckedShuffle(this.isChecked())),Xa(()=>{let e=this.selectedQuiz()?.milestone;if(!e)return;let i=n(e);this.documentTitle.getTitle()!==i&&(this.originalDocumentTitle===null&&(this.originalDocumentTitle=this.documentTitle.getTitle()),this.documentTitle.setTitle(i))}),this.destroyRef.onDestroy(()=>this.currentSpinnerAttempt?.forceCancel()),this.destroyRef.onDestroy(()=>{this.originalDocumentTitle!==null&&(this.documentTitle.setTitle(this.originalDocumentTitle),this.originalDocumentTitle=null)})}ngOnInit(){this.metadataApi.load().subscribe({error:()=>{}}),this.quizService.clearStoredCorrectAnswersText(),this.subscribeToRouteParameters()}onSlideToggleChange(e){this.preferencesForm.shouldShuffleOptions().value.set(e.checked)}onStartQuiz(e){return D(this,null,function*(){if(this.isStartingQuiz())return;this.isStartingQuiz.set(!0),this._startFailed.set(!1),this._startTimedOut.set(!1);let i=this.startSpinner.showForStart(void 0,{label:$localize`Still loading the quiz…`});this.currentSpinnerAttempt=i;try{let t=this.resolveTargetQuizId(e);if(!t)return;this.clearCachesAndResetSession(t);let o=yield this.resolveActiveQuiz(t);if(!o)return;let w=this.isChecked();this.applySelectedQuizState(o,t,w),this.resetQuizForFreshStart(t);let T=yield this.prepareAndSetCurrentQuiz(o,t);if(T!==`success`){this._startFailed.set(!0),this._startTimedOut.set(T===`timeout`);return}yield i.minimumElapsed,yield this.navigateToFirstQuestion(t)}finally{i.hide(),this.currentSpinnerAttempt=null,this.isStartingQuiz.set(!1)}})}subscribeToRouteParameters(){this.activatedRoute.params.pipe(Uu(e=>this.handleRouteParams(e)),Uu(e=>this.paintFromSeededMetadata(e.quizId)),py(e=>this.fetchQuiz(e)),Uu(e=>this.logQuizLoaded(e)),U(this.destroyRef)).subscribe({next:e=>this.handleLoadedQuiz(e),error:e=>this.handleError(e)})}handleRouteParams(e){this.quizId=e.quizId}paintFromSeededMetadata(e){if(!e)return;let i=this.buildQuizFromMetadata(e);i&&this.handleLoadedQuiz(i)}fetchQuiz(e){let i=e.quizId;return i?this.metadataApi.load().pipe(gt(()=>this.buildQuizFromMetadata(i)),Bs(()=>jt$1)):jt$1}buildQuizFromMetadata(e){return this.metadataApi.questionCountByQuiz().has(e)?{quizId:e,milestone:this.metadataApi.milestoneFor(e)??``,summary:this.metadataApi.summaryFor(e),image:this.metadataApi.imageFor(e)??``,difficulty:this.metadataApi.difficultyByQuiz().get(e),facts:[...this.metadataApi.factsFor(e)]}:null}logQuizLoaded(e){if(!e){console.warn(`[QuizSelection] Quiz was not found or failed to load.`);return}}handleLoadedQuiz(e){if(e){let i=this.metadataApi.questionCountByQuiz().get(e.quizId)??0;this.selectedQuiz.set(e),this.introImgSig.set(this.metadataApi.imageFor(e.quizId)||e.image),this.questionCountSig.set(i)}else console.warn(`[QuizSelection] Quiz was not found or failed to load.`),this.selectedQuiz.set(null),this.introImgSig.set(``),this.questionCountSig.set(0)}handleError(e){console.error(`[QuizSelection] Failed to load quiz:`,e),this.selectedQuiz.set(null),this.introImgSig.set(``),this.questionCountSig.set(0)}resolveTargetQuizId(e){return e??this.quizId??this.getStoredQuizId()}clearCachesAndResetSession(e){this.quizDataService.clearQuizQuestionCache(e),this.quizShuffleService.clear(e),this.quizService.resetQuizSessionState()}applySelectedQuizState(e,i,t){this.quizDataService.setSelectedQuiz(e),this.quizService.setSelectedQuiz(e),this.quizService.setActiveQuiz(e),this.persistQuizId(i),this.quizService.setCheckedShuffle(t),this.quizService.setQuizId(i),this.quizService.setCurrentQuestionIndex(0)}resetQuizForFreshStart(e){this.quizService.startNewAttempt(),this.quizService.resetScore(),this.quizService.questionCorrectness.clear(),this.quizService.selectedOptionsMap.clear(),this.quizService.userAnswers=[],this.quizService.answers=[],this.selectedOptionService.clearAllSelectionsForQuiz(e),this.selectedOptionService.clearRefreshBackup(),this.selectedOptionService.clickConfirmedDotStatus.clear(),this.selectedOptionService.lastClickedCorrectByQuestion.clear(),this.dotStatusService.clearAllMaps(),this.quizPersistence.clearClickConfirmedDotStatus(20),this.quizPersistence.clearAllPersistedDotStatus(e),this.quizPersistence.clearAllForFreshStart(e)}prepareAndSetCurrentQuiz(e,i){return D(this,null,function*(){try{let t=yield Xm(this.quizDataService.prepareQuizSession(i).pipe(cy(n$1.QUESTION_LOAD_TIMEOUT_MS)));return!Array.isArray(t)||t.length===0?`error`:(this.quizDataService.setCurrentQuiz(y(x({},e),{questions:t})),`success`)}catch(t){return this.quizDataService.setCurrentQuiz(e),t instanceof ku?`timeout`:`error`}})}navigateToFirstQuestion(e){return D(this,null,function*(){let i=this.quizNavigationService.resolveEffectiveQuizId(e);if(!i)return!1;yield this.quizNavigationService.ensureSessionQuestions(i),(yield this.quizNavigationService.tryResolveQuestion(0))||console.warn(`[QuizSelection] Could not resolve first question before navigation.`);try{if(yield this.quizNavigationService.resetUIAndNavigate(0,i))return!0}catch(o){f(`introduction.component#1`,o)}try{let o=yield this.router.navigate([`/quiz/question`,i,1]);return o||console.warn(`[QuizSelection] Fallback navigation returned false.`,{quizId:i}),o}catch(o){return console.error(`[QuizSelection] Fallback navigation failed.`,{quizId:i,error:o}),!1}})}resolveActiveQuiz(e){return D(this,null,function*(){let i=this.selectedQuiz();if(i?.quizId===e)return i;try{yield Xm(this.metadataApi.load());let t=this.buildQuizFromMetadata(e);return t&&this.selectedQuiz.set(t),t}catch(t){return null}})}getStoredQuizId(){try{return typeof localStorage>`u`?null:localStorage.getItem(`quizId`)}catch(e){return null}}persistQuizId(e){try{localStorage.setItem(`quizId`,e)}catch(i){console.error(`Failed to persist quizId to localStorage:`,i)}}static{this.ɵfac=function(i){return new(i||n$1)}}static{this.ɵcmp=$w({type:n$1,selectors:[[`aqp-quiz-intro`]],features:[bb([{provide:Zr,useValue:tt}])],decls:2,vars:1,consts:()=>{let e;e=$localize`Start the Quiz`;let i;i=$localize` ${`�0�`}:INTERPOLATION: Quiz `;let t;t=$localize`${`�#32�`}:START_PARAGRAPH:${`�#33�`}:START_TAG_STRONG:${`�0�`}:INTERPOLATION:${`�/#33�`}:CLOSE_TAG_STRONG:${`[�/#32�|�/#34�]`}:CLOSE_PARAGRAPH:${`�#34�`}:START_PARAGRAPH_1:${`�1�`}:INTERPOLATION_1:${`[�/#32�|�/#34�]`}:CLOSE_PARAGRAPH:`,t=PT(t);let o;o=$localize`Retry starting the quiz`;let w;w=$localize`${`�#6�`}:START_TAG_STRONG:Retry${`�/#6�`}:CLOSE_TAG_STRONG:  ${`�#7�`}:START_TAG_MAT_ICON:refresh${`�/#7�`}:CLOSE_TAG_MAT_ICON:`;let T;T=$localize`This is taking longer than expected. Please try again in a moment.`;let B;B=$localize`Couldn't reach the quiz service. Please check your connection and try again.`;let H;H=$localize`${`�#3�`}:START_TAG_STRONG:Start the Quiz!${`�/#3�`}:CLOSE_TAG_STRONG:  ${`�#4�`}:START_TAG_MAT_ICON:play_arrow${`�/#4�`}:CLOSE_TAG_MAT_ICON:`;let W;return W=$localize` Loading… `,[i,t,w,T,B,H,W,[1,`quiz-card`],[`role`,`status`,`aria-live`,`polite`,1,`loading-message`],[`mat-card-avatar`,``,`ngSrc`,`assets/images/angular-quiz-platform-logo.webp`,`ngSrcset`,`330w, 495w`,`sizes`,`172px`,`alt`,`Angular Quiz Platform`,`width`,`495`,`height`,`144`,`loading`,`eager`,1,`header-image`],[`matCardTitle`,``,`tabindex`,`-1`],[`role`,`group`,`tabindex`,`0`,1,`intro-subtitle-text`],[`data-intro-visible`,``,`aria-hidden`,`true`,1,`intro-subtitle-visible`],[`exposedTextMode`,`clone`,3,`aqpIntroExposedText`],[1,`image-meta-row`],[1,`quiz-topic-box`],[`mat-card-image`,``,`fill`,``,`priority`,``,`disableOptimizedSrcset`,``,1,`quiz-topic-image`,3,`ngSrc`,`alt`],[`role`,`group`,`tabindex`,`0`,1,`quiz-meta`],[`data-intro-visible`,``,`aria-hidden`,`true`,1,`quiz-meta-visible`],[1,`meta-item`,`meta-difficulty`,3,`ngClass`],[1,`meta-item`],[`aria-hidden`,`true`,3,`svgIcon`],[`aria-hidden`,`true`],[`exposedTextMode`,`justify`,3,`aqpIntroExposedText`],[1,`intro-text`],[`tabindex`,`0`],[1,`bold-text`],[`tabindex`,`0`,1,`intro-centered-text`],[`ngNativeValidate`,``,1,`intro-preferences`],[3,`change`,`checked`,`aria-label`,`disableRipple`],[`aria-hidden`,`true`,1,`shuffle-label`],[`type`,`button`,`mat-raised-button`,``,`color`,`primary`,`aria-label`,e,1,`btn`,`btn-outline-primary`,`start-btn`,3,`is-starting`],[`role`,`alert`,1,`start-error`],[`type`,`button`,`mat-raised-button`,``,`color`,`primary`,`aria-label`,o,1,`btn`,`btn-outline-primary`,`start-btn`,3,`click`],[1,`start-btn-content`],[`type`,`button`,`mat-raised-button`,``,`color`,`primary`,`aria-label`,e,1,`btn`,`btn-outline-primary`,`start-btn`,3,`click`]]},template:function(i,t){if(i&1&&UC(0,Wt,42,26,`mat-card`,7)(1,Yt,2,0,`p`,8),i&2){let o;qC((o=t.selectedQuiz())?0:1,o)}},dependencies:[L$1,kr,Pt$1,Ft$1,q,O,U$1,W,$,P,X,R$1,B$1,G$1,yt$1,wt,yt,j,Qs],styles:[`@charset "UTF-8";[_nghost-%COMP%]{display:flex;align-items:center;justify-content:center;min-height:calc(100vh - 16px);--%NS%intro-accent: #385d8a;--%NS%intro-toggle-off: #757575;--%NS%intro-difficulty-beginner: #1b7a30;--%NS%intro-difficulty-intermediate: #9a5900;--%NS%intro-difficulty-advanced: #c0201a}[data-theme=dark][_nghost-%COMP%], [data-theme=dark]   [_nghost-%COMP%]{--%NS%intro-accent: #6fb3ff;--%NS%intro-toggle-off: #8e939e;--%NS%intro-difficulty-beginner: #52cc6b;--%NS%intro-difficulty-intermediate: #f0a121;--%NS%intro-difficulty-advanced: #ff8f8f}mat-card-header[_ngcontent-%COMP%]{display:block;padding-top:15px!important;background:transparent!important;box-shadow:none!important;border:none!important;border-radius:0!important}mat-card-header[_ngcontent-%COMP%]   .header-image[_ngcontent-%COMP%]{margin:5px 16px 14px 0}mat-card-header[_ngcontent-%COMP%]   mat-card-title[_ngcontent-%COMP%]{margin-left:0;text-align:center}mat-card-header[_ngcontent-%COMP%]   h1[matCardTitle][tabindex="-1"][_ngcontent-%COMP%]:focus, mat-card-header[_ngcontent-%COMP%]   h1[matCardTitle][tabindex="-1"][_ngcontent-%COMP%]:focus-visible{outline:none}mat-card-header[_ngcontent-%COMP%]   mat-card-subtitle[_ngcontent-%COMP%]{text-align:center}mat-card-header[_ngcontent-%COMP%]   mat-card-subtitle[_ngcontent-%COMP%]   .intro-subtitle-text[_ngcontent-%COMP%]{display:inline-block;position:relative}mat-card-header[_ngcontent-%COMP%]   mat-card-subtitle[_ngcontent-%COMP%]   .intro-subtitle-text[_ngcontent-%COMP%]:focus-visible{outline:2px solid #007aff;outline-offset:2px}.quiz-topic-box[_ngcontent-%COMP%]{position:relative;display:block;width:400px;height:270px;margin:0 auto}.quiz-topic-image[_ngcontent-%COMP%]{display:block;object-fit:contain}.quiz-topic-image[_ngcontent-%COMP%]:focus-visible{outline:2px solid var(--%NS%intro-accent);outline-offset:2px}mat-card-content[_ngcontent-%COMP%]{display:flex;justify-content:center;flex:1;margin-top:5px}mat-card-content[_ngcontent-%COMP%]   span[_ngcontent-%COMP%]{text-align:justify}mat-card-content[_ngcontent-%COMP%]   .intro-centered-text[_ngcontent-%COMP%]{text-align:center}mat-card-content[_ngcontent-%COMP%]   .intro-text[_ngcontent-%COMP%]{max-width:680px;margin:0 auto;text-align:center}mat-card-content[_ngcontent-%COMP%]   .intro-text[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]:focus-visible{outline:2px solid var(--%NS%intro-accent);outline-offset:2px}mat-card-actions[_ngcontent-%COMP%]{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding-bottom:25px!important;margin-top:-20px}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]{display:flex;flex-direction:column;align-items:center;gap:24px;width:100%}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   mat-slide-toggle[_ngcontent-%COMP%]{display:inline-flex;align-items:center;justify-content:center;font-size:18px;color:var(--%NS%intro-accent);--%NS%mat-slide-toggle-label-text-color: var(--%NS%intro-accent);--%NS%mat-slide-toggle-track-width: 44px;--%NS%mat-slide-toggle-track-shape: 9999px;--%NS%mat-slide-toggle-handle-shape: 50%;--%NS%mat-slide-toggle-track-height: 24px;--%NS%mat-slide-toggle-track-outline-width: 0px;--%NS%mat-slide-toggle-selected-track-outline-width: 0px;--%NS%mat-slide-toggle-unselected-handle-size: 18px;--%NS%mat-slide-toggle-selected-handle-size: 18px;--%NS%mat-slide-toggle-pressed-handle-size: 18px;--%NS%mat-slide-toggle-with-icon-handle-size: 18px;--%NS%mat-slide-toggle-unselected-handle-horizontal-margin: 0 0 0 3px;--%NS%mat-slide-toggle-unselected-with-icon-handle-horizontal-margin: 0 0 0 3px;--%NS%mat-slide-toggle-unselected-pressed-handle-horizontal-margin: 0 0 0 3px;--%NS%mat-slide-toggle-selected-handle-horizontal-margin: 0 3px 0 0;--%NS%mat-slide-toggle-selected-with-icon-handle-horizontal-margin: 0 3px 0 0;--%NS%mat-slide-toggle-selected-pressed-handle-horizontal-margin: 0 3px 0 0;--%NS%mat-slide-toggle-selected-icon-size: 0px;--%NS%mat-slide-toggle-unselected-icon-size: 0px;--%NS%mat-slide-toggle-unselected-track-color: var(--%NS%intro-toggle-off);--%NS%mat-slide-toggle-unselected-hover-track-color: var(--%NS%intro-toggle-off);--%NS%mat-slide-toggle-unselected-focus-track-color: var(--%NS%intro-toggle-off);--%NS%mat-slide-toggle-unselected-pressed-track-color: var(--%NS%intro-toggle-off);--%NS%mat-slide-toggle-selected-track-color: var(--%NS%intro-accent);--%NS%mat-slide-toggle-selected-hover-track-color: var(--%NS%intro-accent);--%NS%mat-slide-toggle-selected-focus-track-color: var(--%NS%intro-accent);--%NS%mat-slide-toggle-selected-pressed-track-color: var(--%NS%intro-accent);--%NS%mat-slide-toggle-selected-handle-color: #ffffff;--%NS%mat-slide-toggle-selected-hover-handle-color: #ffffff;--%NS%mat-slide-toggle-selected-focus-handle-color: #ffffff;--%NS%mat-slide-toggle-selected-pressed-handle-color: #ffffff;--%NS%mat-slide-toggle-unselected-handle-color: #ffffff;--%NS%mat-slide-toggle-unselected-hover-handle-color: #ffffff;--%NS%mat-slide-toggle-unselected-focus-handle-color: #ffffff;--%NS%mat-slide-toggle-unselected-pressed-handle-color: #ffffff}@media(prefers-reduced-motion:reduce){mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   mat-slide-toggle[_ngcontent-%COMP%]{--%NS%mat-slide-toggle-hidden-track-transition: none;--%NS%mat-slide-toggle-visible-track-transition: none}}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   mat-slide-toggle[_ngcontent-%COMP%]   .shuffle-label[_ngcontent-%COMP%]{margin-inline-start:6px;font-weight:700}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]{display:block;margin:-5px auto 0;background-color:#3b98fd!important;color:#0f0000;min-width:210px;width:auto;height:46px;padding:0 28px;border-radius:999px;--%NS%mat-button-protected-container-shape: 999px;box-shadow:0 2px 6px #00000038}@media(prefers-reduced-motion:no-preference){mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]{transition:transform .15s ease,box-shadow .15s ease,filter .15s ease}}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:hover:not(:disabled):not(.is-starting){transform:translateY(-1px);box-shadow:0 6px 14px #00000047;filter:brightness(1.07)}@media(prefers-reduced-motion:reduce){mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:hover:not(:disabled):not(.is-starting){transform:none}}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:disabled, mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button.is-starting[_ngcontent-%COMP%]{opacity:.65;cursor:not-allowed}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]   .start-btn-content[_ngcontent-%COMP%]{display:inline-flex;align-items:center;font-size:16px;white-space:nowrap}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]   .start-btn[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:20px;line-height:1;vertical-align:middle}@media(max-width:600px){mat-card-header[_ngcontent-%COMP%]   .header-image[_ngcontent-%COMP%]{margin:5px auto 14px!important;display:block}mat-card-header[_ngcontent-%COMP%]   mat-card-title[_ngcontent-%COMP%]{margin-left:0!important;font-size:22px!important;text-align:center}mat-card-header[_ngcontent-%COMP%]   mat-card-subtitle[_ngcontent-%COMP%]{text-align:center}.quiz-topic-box[_ngcontent-%COMP%]{width:100%!important;max-width:100%!important;height:auto!important}mat-card-content[_ngcontent-%COMP%]{padding:0 10px!important}mat-card-content[_ngcontent-%COMP%]   .intro-text[_ngcontent-%COMP%]{font-size:14px}mat-card-actions[_ngcontent-%COMP%]{padding:10px 8px 20px!important}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   mat-slide-toggle[_ngcontent-%COMP%]{font-size:14px!important;transform:none!important}}[_nghost-%COMP%]     .ng-animating:not(mat-card.quiz-card){opacity:0!important;border:none!important;box-shadow:none!important;position:absolute!important;inset:0!important;pointer-events:none!important}[_nghost-%COMP%]     .mat-mdc-card-header{padding-top:15px!important;justify-content:center;align-items:center}[_nghost-%COMP%]     mat-card.quiz-card{padding-top:15px!important;padding-left:28px!important;padding-right:28px!important}[_nghost-%COMP%]     mat-card.quiz-card, [_nghost-%COMP%]     .quiz-card{border:1.5px solid var(--%NS%border-card)!important;border-right-width:3px!important;border-bottom-width:3px!important;background:var(--%NS%bg-card)!important;color:var(--%NS%text-on-card)!important;border-radius:10px!important;box-shadow:var(--%NS%shadow-card)!important;overflow:hidden!important;box-sizing:border-box!important}@media(max-width:600px){[_nghost-%COMP%]     mat-card.quiz-card, [_nghost-%COMP%]     .quiz-card{max-width:calc(100vw - 24px)!important;margin:0 auto!important;padding:12px!important}[_nghost-%COMP%]     mat-card.quiz-card *, [_nghost-%COMP%]     .quiz-card *{max-width:100%!important;box-sizing:border-box!important}[_nghost-%COMP%]     .mat-mdc-card-header{flex-direction:column!important;align-items:center!important;padding:8px!important}[_nghost-%COMP%]     .mat-mdc-card-avatar{margin:0 auto 8px!important}[_nghost-%COMP%]     .mdc-card__media, [_nghost-%COMP%]     [mat-card-image]{width:100%!important;height:auto!important;object-fit:contain!important}[_nghost-%COMP%]     .quiz-topic-box [mat-card-image]{height:100%!important}[_nghost-%COMP%]     .quiz-topic-box [mat-card-image].quiz-topic-image--padded{object-fit:cover!important}}.image-meta-row[_ngcontent-%COMP%]{display:flex;align-items:center;justify-content:center;gap:28px}.image-meta-row[_ngcontent-%COMP%]   .quiz-topic-box[_ngcontent-%COMP%]{margin:0}@media(max-width:600px){.image-meta-row[_ngcontent-%COMP%]{flex-direction:column;gap:12px}}.quiz-meta[_ngcontent-%COMP%]{position:relative}.quiz-meta[_ngcontent-%COMP%]:focus-visible{outline:2px solid var(--%NS%intro-accent);outline-offset:2px}.quiz-meta[_ngcontent-%COMP%]   .quiz-meta-visible[_ngcontent-%COMP%]{display:flex;flex-direction:column;align-items:center;gap:8px}.quiz-meta[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:700;color:var(--%NS%intro-accent)}.quiz-meta[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:20px;width:20px;height:20px}.quiz-meta[_ngcontent-%COMP%]   .meta-difficulty.difficulty-beginner[_ngcontent-%COMP%]{color:var(--%NS%intro-difficulty-beginner)}.quiz-meta[_ngcontent-%COMP%]   .meta-difficulty.difficulty-intermediate[_ngcontent-%COMP%]{color:var(--%NS%intro-difficulty-intermediate)}.quiz-meta[_ngcontent-%COMP%]   .meta-difficulty.difficulty-advanced[_ngcontent-%COMP%]{color:var(--%NS%intro-difficulty-advanced)}.start-error[_ngcontent-%COMP%]{margin:0 0 8px;max-width:420px;color:var(--%NS%intro-difficulty-advanced);font-size:13px;font-weight:600}.intro-exposed-text[_ngcontent-%COMP%]{position:absolute;margin:0;padding:0;color:transparent;pointer-events:none;-webkit-user-select:none;user-select:none;white-space:pre-line}@media(min-width:900px){.quiz-topic-box[_ngcontent-%COMP%]{--%NS%intro-box-h: clamp(270px, 42vh, 340px);width:min(560px,var(--%NS%intro-box-h) * var(--%NS%intro-img-ratio, 1.4815));height:auto;aspect-ratio:var(--%NS%intro-img-ratio, 1.4815)!important}}@media(min-width:900px)and (max-height:700px){.quiz-topic-box[_ngcontent-%COMP%]{--%NS%intro-box-h: clamp(190px, 33vh, 270px)}}`],data:{animation:[ft.slideLeftToRight]}})}}return n$1})();export{Ji as IntroductionComponent};