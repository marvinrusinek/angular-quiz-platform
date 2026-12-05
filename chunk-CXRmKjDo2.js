import{Ai as wy,Di as wV,Dr as nC,Dt as Vb,En as dm,F as Jd,Fr as ob,Gn as hI,Hn as ge,Ht as Y,Jt as ZT,K as Lg,Kn as hT,Mi as yb,Mn as ec,N as JT,Nr as oC,O as Hm,Oi as wm,Pi as ze,Pr as oT,Q as Nb,Rr as om,Rt as Xl,St as Ty,Tr as mt,Un as gm,Ur as pD,Ut as YT,Vn as gV,Vr as os,W as LV,Yr as py,Zn as hm,_ as Ed,_r as lm,_t as T,ai as ru,bi as uo,c as Bd,ci as sb,d as CV,dr as jt$1,ft as Rg,g as EV,hr as kg,ir as it,j as Ie,jn as eb,l as Bg,li as sm,mi as tb,mt as S,ni as rb,nr as ii,ot as Pu,pt as Rt$1,qt as Z,r as $d,ri as rm,rr as im,rt as Og,st as QT,ti as rT,tr as ib,u as Bs,x as GE,xn as cr,y as Fu}from"./chunk-CHy1f1cI.js";import{K as Zu,N as Rh,Y as ae,_t as za,mt as vs,p as Ga,ut as pe}from"./chunk-DIhlZqbG.js";import"./chunk-W9ueybLm.js";import{t as M}from"./chunk-CqtDXfmg.js";import"./chunk-DNX_IjYd.js";import"./chunk-Chb_wy_M.js";import{t as $}from"./chunk-Ldnl9Oq6.js";import{_ as ie,b as nt,i as D,l as Ls}from"./chunk-FJYahEP6.js";import{_ as ie$1,o as K,r as Do,t as Ce}from"./chunk-DEfY4bqP.js";import{a as Qt$1,d as re,f as wt,i as Ot$1,m as zt,n as Mt$1,o as at,p as xt$1,r as Nt,s as bt,t as It$1,u as qt$1}from"./chunk-D4Sm7z4z.js";import{t as Z$1}from"./chunk-C-3zK1eQ.js";import"./chunk-DZnCHxx3.js";import{n as H}from"./chunk-D-GdsOJw.js";import{F as yt$1,J as X,N as K$1,P as wt$1,V as ht,Z as je,at as cs,dt as m,it as as,lt as rt,t as E,z as ct}from"./main-U7QPYZZH.js";import{t as f}from"./chunk-8KHzfC6_.js";import{n as Rt$2,t as Bt$1}from"./chunk-C_uGhYMn.js";import{r as dt}from"./chunk-C-G3kI622.js";import{t as n}from"./chunk-CPVNVCP32.js";var Pt=[`switch`];var kt=[`*`];function Dt(n,l){n&1&&(os(0,`span`,11),Jd(),os(1,`svg`,13),Lg(2,`path`,14),Xl(),os(3,`svg`,15),Lg(4,`path`,16),Xl()())}var Rt=new S(`mat-slide-toggle-default-options`,{providedIn:`root`,factory:()=>({disableToggleValue:!1,hideIcon:!1,disabledInteractive:!1})});var A=class{source;checked;constructor(l,e){this.source=l,this.checked=e}};var U=(()=>{class n{_elementRef=T(uo);_focusMonitor=T(nt);_changeDetectorRef=T(EV);defaults=T(Rt);_onChange=e=>{};_onTouched=()=>{};_validatorOnChange=()=>{};_uniqueId;_checked=!1;_createChangeEvent(e){return new A(this,e)}_labelId;get buttonId(){return`${this.id||this._uniqueId}-button`}_switchElement;focus(){this._switchElement.nativeElement.focus()}_noopAnimations=H();_focused=!1;name=null;id;labelPosition=`after`;ariaLabel=null;ariaLabelledby=null;ariaDescribedby;required=!1;color;disabled=!1;fullWidth=!1;disableRipple=!1;tabIndex=0;get checked(){return this._checked}set checked(e){this._checked=e,this._changeDetectorRef.markForCheck()}hideIcon;disabledInteractive;change=new it;toggleChange=new it;get inputId(){return`${this.id||this._uniqueId}-input`}constructor(){T(D).load(ht);let e=T(new Hm(`tabindex`),{optional:!0}),i=this.defaults;this.tabIndex=e==null?0:parseInt(e)||0,this.color=i.color||`accent`,this.id=this._uniqueId=T(ie).getId(`mat-mdc-slide-toggle-`),this.hideIcon=i.hideIcon??!1,this.disabledInteractive=i.disabledInteractive??!1,this._labelId=this._uniqueId+`-label`}ngAfterContentInit(){this._focusMonitor.monitor(this._elementRef,!0).subscribe(e=>{e===`keyboard`||e===`program`?(this._focused=!0,this._changeDetectorRef.markForCheck()):e||Promise.resolve().then(()=>{this._focused=!1,this._onTouched(),this._changeDetectorRef.markForCheck()})})}ngOnChanges(e){e.required&&this._validatorOnChange()}ngOnDestroy(){this._focusMonitor.stopMonitoring(this._elementRef)}writeValue(e){this.checked=!!e}registerOnChange(e){this._onChange=e}registerOnTouched(e){this._onTouched=e}validate(e){return this.required&&e.value!==!0?{required:!0}:null}registerOnValidatorChange(e){this._validatorOnChange=e}setDisabledState(e){this.disabled=e,this._changeDetectorRef.markForCheck()}toggle(){this.checked=!this.checked,this._onChange(this.checked)}_emitChangeEvent(){this._onChange(this.checked),this.change.emit(this._createChangeEvent(this.checked))}_handleClick(){this.disabled||(this.toggleChange.emit(),this.defaults.disableToggleValue||(this.checked=!this.checked,this._onChange(this.checked),this.change.emit(new A(this,this.checked))))}_getAriaLabelledBy(){return this.ariaLabelledby?this.ariaLabelledby:this.ariaLabel?null:this._labelId}static ɵfac=function(i){return new(i||n)};static ɵcmp=nC({type:n,selectors:[[`mat-slide-toggle`]],viewQuery:function(i,t){if(i&1&&lm(Pt,5),i&2){let o;rb(o=ob())&&(t._switchElement=o.first)}},hostAttrs:[1,`mat-mdc-slide-toggle`],hostVars:15,hostBindings:function(i,t){i&2&&(Bg(`id`,t.id),kg(`tabindex`,null)(`aria-label`,null)(`name`,null)(`aria-labelledby`,null),yb(t.color?`mat-`+t.color:``),gm(`mat-mdc-slide-toggle-focused`,t._focused)(`mat-mdc-slide-toggle-checked`,t.checked)(`mat-slide-toggle-full-width`,t.fullWidth)(`_mat-animation-noopable`,t._noopAnimations))},inputs:{name:`name`,id:`id`,labelPosition:`labelPosition`,ariaLabel:[0,`aria-label`,`ariaLabel`],ariaLabelledby:[0,`aria-labelledby`,`ariaLabelledby`],ariaDescribedby:[0,`aria-describedby`,`ariaDescribedby`],required:[2,`required`,`required`,wV],color:`color`,disabled:[2,`disabled`,`disabled`,wV],fullWidth:[2,`fullWidth`,`fullWidth`,wV],disableRipple:[2,`disableRipple`,`disableRipple`,wV],tabIndex:[2,`tabIndex`,`tabIndex`,e=>e==null?0:CV(e)],checked:[2,`checked`,`checked`,wV],hideIcon:[2,`hideIcon`,`hideIcon`,wV],disabledInteractive:[2,`disabledInteractive`,`disabledInteractive`,wV]},outputs:{change:`change`,toggleChange:`toggleChange`},exportAs:[`matSlideToggle`],features:[Vb([{provide:je,useExisting:ii(()=>n),multi:!0},{provide:X,useExisting:n,multi:!0}]),hI],ngContentSelectors:kt,decls:14,vars:27,consts:[[`switch`,``],[`mat-internal-form-field`,``,3,`labelPosition`],[`role`,`switch`,`type`,`button`,1,`mdc-switch`,3,`click`,`tabIndex`,`disabled`],[1,`mat-mdc-slide-toggle-touch-target`],[1,`mdc-switch__track`],[1,`mdc-switch__handle-track`],[1,`mdc-switch__handle`],[1,`mdc-switch__shadow`],[1,`mdc-elevation-overlay`],[1,`mdc-switch__ripple`],[`mat-ripple`,``,1,`mat-mdc-slide-toggle-ripple`,`mat-focus-indicator`,3,`matRippleTrigger`,`matRippleDisabled`,`matRippleCentered`],[1,`mdc-switch__icons`],[1,`mdc-label`,3,`click`,`for`],[`viewBox`,`0 0 24 24`,`aria-hidden`,`true`,1,`mdc-switch__icon`,`mdc-switch__icon--on`],[`d`,`M19.69,5.23L8.96,15.96l-4.23-4.23L2.96,13.5l6,6L21.46,7L19.69,5.23z`],[`viewBox`,`0 0 24 24`,`aria-hidden`,`true`,1,`mdc-switch__icon`,`mdc-switch__icon--off`],[`d`,`M20 13H4v-2h16v2z`]],template:function(i,t){if(i&1&&(eb(),os(0,`div`,1)(1,`button`,2,0),sm(`click`,function(){return t._handleClick()}),Lg(3,`div`,3)(4,`span`,4),os(5,`span`,5)(6,`span`,6)(7,`span`,7),Lg(8,`span`,8),Xl(),os(9,`span`,9),Lg(10,`span`,10),Xl(),rT(11,Dt,5,0,`span`,11),Xl()()(),os(12,`label`,12),sm(`click`,function(w){return w.stopPropagation()}),tb(13),Xl()()),i&2){let o=sb(2);Og(`labelPosition`,t.labelPosition),pD(),gm(`mdc-switch--selected`,t.checked)(`mdc-switch--unselected`,!t.checked)(`mdc-switch--checked`,t.checked)(`mdc-switch--disabled`,t.disabled)(`mat-mdc-slide-toggle-disabled-interactive`,t.disabledInteractive),Og(`tabIndex`,t.disabled&&!t.disabledInteractive?-1:t.tabIndex)(`disabled`,t.disabled&&!t.disabledInteractive),kg(`id`,t.buttonId)(`name`,t.name)(`aria-label`,t.ariaLabel)(`aria-labelledby`,t._getAriaLabelledBy())(`aria-describedby`,t.ariaDescribedby)(`aria-required`,t.required||null)(`aria-checked`,t.checked)(`aria-disabled`,t.disabled&&t.disabledInteractive?`true`:null),pD(9),Og(`matRippleTrigger`,o)(`matRippleDisabled`,t.disableRipple||t.disabled)(`matRippleCentered`,!0),pD(),oT(t.hideIcon?-1:11),pD(),Og(`for`,t.buttonId),kg(`id`,t._labelId)}},dependencies:[ct,cs],styles:[`.mdc-switch {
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
`],encapsulation:2})}return n})();var Tt=(()=>{class n{static ɵfac=function(i){return new(i||n)};static ɵmod=oC({type:n});static ɵinj=Ed({imports:[U,Ls]})}return n})();var Et={"angular-cli.webp":[880,491],"change-detection.svg":[620,460],"component-architecture.svg":[600,450],"component-tree.webp":[880,406],"create-first-app.webp":[880,385],"dependency-injection-advanced.svg":[620,450],"dependency-injection.webp":[880,382],"design-patterns.svg":[600,360],"directives.svg":[600,430],"forms.webp":[880,467],"http.svg":[620,460],"material.webp":[880,778],"performance.svg":[620,460],"pipes.svg":[600,340],"quiz-placeholder.svg":[400,270],"router.webp":[880,492],"rxjs.svg":[620,460],"signals.svg":[620,460],"templates.webp":[880,564],"testing.svg":[620,460],"typescript.webp":[893,603]};var yt={"typescript.webp":[599,603]};var qt=[400,270];function Ot(n){return(n??``).split(/[?#]/)[0].split(`/`).pop()??``}function Mt(n){let l=Ot(n),[e,i]=yt[l]??Et[l]??qt;return`${e} / ${i}`}function It(n){return Ot(n)in yt}var G=`question-count-quiz`;var Qt=`
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor" focusable="false">
  <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6z"/>
  <path d="M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-5.99 13c-.59 0-1.05-.47-1.05-1.05c0-.59.47-1.04 1.05-1.04c.59 0 1.04.45 1.04 1.04c-.01.58-.45 1.05-1.04 1.05zm2.5-6.17c-.63.93-1.23 1.21-1.56 1.81c-.13.24-.18.4-.18 1.18h-1.52c0-.41-.06-1.08.26-1.65c.41-.73 1.18-1.16 1.63-1.8c.48-.68.21-1.94-1.14-1.94c-.88 0-1.32.67-1.5 1.23l-1.37-.57C11.51 5.96 12.52 5 13.99 5c1.23 0 2.08.56 2.51 1.26c.37.61.58 1.73.01 2.57z"/>
</svg>`.trim();var Ft=new WeakSet;function xt(n,l){Ft.has(n)||(Ft.add(n),n.addSvgIconLiteral(G,l.bypassSecurityTrustHtml(Qt)))}var $t=[`introTitle`];function Lt(n,l){if(n&1&&(os(0,`span`,20)(1,`mat-icon`,23),Nb(2,`signal_cellular_alt`),Xl(),os(3,`span`),Nb(4),Xl()()),n&2){let e=JT(2);Og(`ngClass`,`difficulty-`+l),pD(4),wm(e.quizMetaDifficultyTextSig())}}function Ut(n,l){n&1&&(os(0,`span`),QT(1,4),Xl())}function Gt(n,l){n&1&&(os(0,`span`),QT(1,5),Xl())}function jt(n,l){if(n&1){let e=hT();os(0,`p`,32),rT(1,Ut,2,0,`span`)(2,Gt,2,0,`span`),Xl(),os(3,`button`,33),sm(`click`,function(){Bd(e);let t=JT();return $d(JT().onStartQuiz(t.quizId))}),os(4,`span`,34),rm(5,3),Lg(6,`strong`)(7,`mat-icon`),om(),Xl()()}if(n&2){let e=JT(2);pD(),oT(e.startTimedOut()?1:2),pD(2),gm(`is-starting`,e.isStartingQuiz())}}function Xt(n,l){if(n&1){let e=hT();os(0,`button`,35),sm(`click`,function(){Bd(e);let t=JT();return $d(JT().onStartQuiz(t.quizId))}),os(1,`span`,34),rm(2,6),Lg(3,`strong`)(4,`mat-icon`),om(),Xl()()}if(n&2)gm(`is-starting`,JT(2).isStartingQuiz())}function Vt(n,l){if(n&1){let e=hT();os(0,`mat-card`,8)(1,`mat-card-header`),Lg(2,`img`,10),os(3,`mat-card-title-group`)(4,`h1`,11,0),QT(6,1),Xl(),os(7,`mat-card-subtitle`)(8,`span`,12)(9,`span`,13),Nb(10),Lg(11,`br`),Nb(12),Xl(),Lg(13,`span`,14),Xl()()()(),os(14,`div`,15)(15,`div`,16),Lg(16,`img`,17),Xl(),os(17,`div`,18)(18,`div`,19),rT(19,Lt,5,2,`span`,20),os(20,`span`,21),Lg(21,`mat-icon`,22),os(22,`span`),Nb(23),Xl()(),os(24,`span`,21)(25,`mat-icon`,23),Nb(26,`schedule`),Xl(),os(27,`span`),Nb(28),Xl()()(),Lg(29,`span`,24),Xl()(),os(30,`mat-card-content`)(31,`div`,25),rm(32,2),os(33,`p`,26),Lg(34,`strong`,27),Xl(),Lg(35,`p`,28),om(),Xl()(),os(36,`mat-card-actions`)(37,`form`,29)(38,`mat-slide-toggle`,30),sm(`change`,function(t){Bd(e);return $d(JT().onSlideToggleChange(t))}),os(39,`span`,23),Nb(40),Xl()(),rT(41,jt,8,3)(42,Xt,5,2,`button`,31),Xl()()()}if(n&2){let e,i=l,t=JT();Og(`@slideLeftToRight`,void 0)(`@.disabled`,t.motionDisabled),pD(6),im(i.milestone),ZT(6),pD(4),wm(t.subtitleLinesSig()[0]),pD(2),wm(t.subtitleLinesSig()[1]),pD(),Og(`appIntroExposedText`,t.subtitleExposedTextSig()),pD(2),hm(`aspect-ratio`,t.topicImageAspect()),pD(),gm(`quiz-topic-image--padded`,t.topicImagePadded()),Og(`ngSrc`,t.introImgSig()||`assets/images/quiz-placeholder.svg`)(`alt`,t.topicImageAltSig()),pD(3),oT((e=i.difficulty)?19:-1,e),pD(2),Og(`svgIcon`,t.questionCountIcon),pD(2),wm(t.quizMetaCountTextSig()),pD(5),ru(`~`,t.estimatedMinutesSig(),` min`),pD(),Og(`appIntroExposedText`,t.quizMetaExposedTextSig()),pD(6),im(i.summary)(t.introDetailsTextSig()),ZT(32),pD(3),Og(`checked`,t.isChecked()),Rg(`aria-label`,t.shuffleLabel),Og(`disableRipple`,!0),pD(2),wm(t.shuffleLabel),pD(),oT(t.startFailed()?41:42)}}function Bt(n,l){n&1&&(os(0,`p`,9),QT(1,7),Xl())}var Xi=(()=>{class n$1{static{this.QUESTION_LOAD_TIMEOUT_MS=45e3}constructor(){this.dotStatusService=T(re),this.metadataApi=T(M),this.quizDataService=T(Z$1),this.quizNavigationService=T(as),this.quizPersistence=T(at),this.quizService=T(K),this.quizShuffleService=T(ie$1),this.selectedOptionService=T(Ce),this.timerService=T(Do),this.activatedRoute=T(pe),this.destroyRef=T(Ie),this.router=T(ae),this.startSpinner=T(m),this.injector=T(ge),this.documentTitle=T(vs),this.selectedQuiz=ze(null),this.originalDocumentTitle=null,this.introTitle=gV(`introTitle`),this.hasFocusedIntroTitle=!1,this.preferences=ze({shouldShuffleOptions:!1}),this.preferencesForm=dt(this.preferences),this.isChecked=Rt$1(()=>this.preferencesForm.shouldShuffleOptions().value()),this.motionDisabled=typeof window<`u`&&window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches===!0,this.isStartingQuiz=ze(!1),this._startFailed=ze(!1),this.startFailed=this._startFailed.asReadonly(),this._startTimedOut=ze(!1),this.startTimedOut=this._startTimedOut.asReadonly(),this.questionCountSig=ze(0),this.topicImageAltSig=Rt$1(()=>$localize`${this.selectedQuiz()?.milestone??``} quiz`.trim()),this.questionLabelSig=Rt$1(()=>this.questionCountSig()===1?`question`:`questions`),this.shuffleLabel=$localize`Shuffle questions and answers`,this.introDetailsTextSig=Rt$1(()=>`Test your wits with ${this.questionCountSig()} timed multiple-choice ${this.questionLabelSig()}! Have fun and share!`),this.estimatedMinutesSig=Rt$1(()=>{let e=this.questionCountSig();if(e<=0)return 0;let i=e*this.timerService.timePerQuestion;return Math.max(1,Math.ceil(i/60))}),this.quizMetaTimeAccessibleLabelSig=Rt$1(()=>$localize`approximately ${this.estimatedMinutesSig()} minutes`),this.introImgSig=ze(``),this.topicImageAspect=Rt$1(()=>Mt(this.introImgSig()||`assets/images/quiz-placeholder.svg`)),this.topicImagePadded=Rt$1(()=>It(this.introImgSig())),this.subtitleLinesSig=Rt$1(()=>[$localize`How well versed are you in ${this.selectedQuiz()?.milestone??``}?`,$localize`Take the quiz and find out!`]),this.subtitleExposedTextSig=Rt$1(()=>this.subtitleLinesSig().join(`
`)),this.titleCase=new Ga,this.quizMetaDifficultyTextSig=Rt$1(()=>this.titleCase.transform(this.selectedQuiz()?.difficulty??``)),this.quizMetaCountTextSig=Rt$1(()=>`${this.questionCountSig()} ${this.titleCase.transform(this.questionLabelSig())}`),this.quizMetaExposedTextSig=Rt$1(()=>[this.quizMetaDifficultyTextSig(),this.quizMetaCountTextSig(),this.quizMetaTimeAccessibleLabelSig()].filter(Boolean).join(`
`)),this.currentSpinnerAttempt=null,this.questionCountIcon=G,f(),xt(T(K$1),T(Zu)),ec(()=>this.quizService.setCheckedShuffle(this.isChecked())),ec(()=>{let e=this.selectedQuiz()?.milestone;if(!e)return;let i=n(e);this.documentTitle.getTitle()!==i&&(this.originalDocumentTitle===null&&(this.originalDocumentTitle=this.documentTitle.getTitle()),this.documentTitle.setTitle(i))}),ec(()=>{this.hasFocusedIntroTitle||!this.selectedQuiz()||(this.hasFocusedIntroTitle=!0,GE(()=>this.introTitle()?.nativeElement.focus({preventScroll:!0}),{injector:this.injector}))}),this.destroyRef.onDestroy(()=>this.currentSpinnerAttempt?.forceCancel()),this.destroyRef.onDestroy(()=>{this.originalDocumentTitle!==null&&(this.documentTitle.setTitle(this.originalDocumentTitle),this.originalDocumentTitle=null)})}ngOnInit(){this.metadataApi.load().subscribe({error:()=>{}}),this.quizService.clearStoredCorrectAnswersText(),this.subscribeToRouteParameters()}onSlideToggleChange(e){this.preferencesForm.shouldShuffleOptions().value.set(e.checked)}onStartQuiz(e){return cr(this,null,function*(){if(this.isStartingQuiz())return;this.isStartingQuiz.set(!0),this._startFailed.set(!1),this._startTimedOut.set(!1);let i=this.startSpinner.showForStart();this.currentSpinnerAttempt=i;try{let t=this.resolveTargetQuizId(e);if(!t)return;this.clearCachesAndResetSession(t);let o=yield this.resolveActiveQuiz(t);if(!o)return;let w=this.isChecked();this.applySelectedQuizState(o,t,w),this.resetQuizForFreshStart(t);let T=yield this.prepareAndSetCurrentQuiz(o,t);if(T!==`success`){this._startFailed.set(!0),this._startTimedOut.set(T===`timeout`);return}yield i.minimumElapsed,yield this.navigateToFirstQuestion(t)}finally{i.hide(),this.currentSpinnerAttempt=null,this.isStartingQuiz.set(!1)}})}subscribeToRouteParameters(){this.activatedRoute.params.pipe(Fu(e=>this.handleRouteParams(e)),Fu(e=>this.paintFromSeededMetadata(e.quizId)),Ty(e=>this.fetchQuiz(e)),Fu(e=>this.logQuizLoaded(e)),$(this.destroyRef)).subscribe({next:e=>this.handleLoadedQuiz(e),error:e=>this.handleError(e)})}handleRouteParams(e){this.quizId=e.quizId}paintFromSeededMetadata(e){if(!e)return;let i=this.buildQuizFromMetadata(e);i&&this.handleLoadedQuiz(i)}fetchQuiz(e){let i=e.quizId;return i?this.metadataApi.load().pipe(mt(()=>this.buildQuizFromMetadata(i)),Bs(()=>jt$1)):jt$1}buildQuizFromMetadata(e){return this.metadataApi.questionCountByQuiz().has(e)?{quizId:e,milestone:this.metadataApi.milestoneFor(e)??``,summary:this.metadataApi.summaryFor(e),image:this.metadataApi.imageFor(e)??``,difficulty:this.metadataApi.difficultyByQuiz().get(e),facts:[...this.metadataApi.factsFor(e)]}:null}logQuizLoaded(e){if(!e){console.warn(`[QuizSelection] Quiz was not found or failed to load.`);return}}handleLoadedQuiz(e){if(e){let i=this.metadataApi.questionCountByQuiz().get(e.quizId)??0;this.selectedQuiz.set(e),this.introImgSig.set(this.metadataApi.imageFor(e.quizId)||e.image),this.questionCountSig.set(i)}else console.warn(`[QuizSelection] Quiz was not found or failed to load.`),this.selectedQuiz.set(null),this.introImgSig.set(``),this.questionCountSig.set(0)}handleError(e){console.error(`[QuizSelection] Failed to load quiz:`,e),this.selectedQuiz.set(null),this.introImgSig.set(``),this.questionCountSig.set(0)}resolveTargetQuizId(e){return e??this.quizId??this.getStoredQuizId()}clearCachesAndResetSession(e){this.quizDataService.clearQuizQuestionCache(e),this.quizShuffleService.clear(e),this.quizService.resetQuizSessionState()}applySelectedQuizState(e,i,t){this.quizDataService.setSelectedQuiz(e),this.quizService.setSelectedQuiz(e),this.quizService.setActiveQuiz(e),this.persistQuizId(i),this.quizService.setCheckedShuffle(t),this.quizService.setQuizId(i),this.quizService.setCurrentQuestionIndex(0)}resetQuizForFreshStart(e){this.quizService.startNewAttempt(),this.quizService.resetScore(),this.quizService.questionCorrectness.clear(),this.quizService.selectedOptionsMap.clear(),this.quizService.userAnswers=[],this.quizService.answers=[],this.selectedOptionService.clearAllSelectionsForQuiz(e),this.selectedOptionService.clearRefreshBackup(),this.selectedOptionService.clickConfirmedDotStatus.clear(),this.selectedOptionService.lastClickedCorrectByQuestion.clear(),this.dotStatusService.clearAllMaps(),this.quizPersistence.clearClickConfirmedDotStatus(20),this.quizPersistence.clearAllPersistedDotStatus(e),this.quizPersistence.clearAllForFreshStart(e)}prepareAndSetCurrentQuiz(e,i){return cr(this,null,function*(){try{let t=yield py(this.quizDataService.prepareQuizSession(i).pipe(wy(n$1.QUESTION_LOAD_TIMEOUT_MS)));return!Array.isArray(t)||t.length===0?`error`:(this.quizDataService.setCurrentQuiz(Y(Z({},e),{questions:t})),`success`)}catch(t){return this.quizDataService.setCurrentQuiz(e),t instanceof Pu?`timeout`:`error`}})}navigateToFirstQuestion(e){return cr(this,null,function*(){let i=this.quizNavigationService.resolveEffectiveQuizId(e);if(!i)return!1;yield this.quizNavigationService.ensureSessionQuestions(i),(yield this.quizNavigationService.tryResolveQuestion(0))||console.warn(`[QuizSelection] Could not resolve first question before navigation.`);try{if(yield this.quizNavigationService.resetUIAndNavigate(0,i))return!0}catch(o){LV(`introduction.component#1`,o)}try{let o=yield this.router.navigate([`/quiz/question`,i,1]);return o||console.warn(`[QuizSelection] Fallback navigation returned false.`,{quizId:i}),o}catch(o){return console.error(`[QuizSelection] Fallback navigation failed.`,{quizId:i,error:o}),!1}})}resolveActiveQuiz(e){return cr(this,null,function*(){let i=this.selectedQuiz();if(i?.quizId===e)return i;try{yield py(this.metadataApi.load());let t=this.buildQuizFromMetadata(e);return t&&this.selectedQuiz.set(t),t}catch(t){return null}})}getStoredQuizId(){try{return typeof localStorage>`u`?null:localStorage.getItem(`quizId`)}catch(e){return null}}persistQuizId(e){try{localStorage.setItem(`quizId`,e)}catch(i){console.error(`Failed to persist quizId to localStorage:`,i)}}static{this.ɵfac=function(i){return new(i||n$1)}}static{this.ɵcmp=nC({type:n$1,selectors:[[`codelab-quiz-intro`]],viewQuery:function(i,t){i&1&&dm(t.introTitle,$t,5),i&2&&ib()},decls:2,vars:1,consts:()=>{let e;e=$localize`Start the Quiz`;let i;i=$localize` ${`�0�`}:INTERPOLATION: Quiz `;let t;t=$localize`${`�#33�`}:START_PARAGRAPH:${`�#34�`}:START_TAG_STRONG:${`�0�`}:INTERPOLATION:${`�/#34�`}:CLOSE_TAG_STRONG:${`[�/#33�|�/#35�]`}:CLOSE_PARAGRAPH:${`�#35�`}:START_PARAGRAPH_1:${`�1�`}:INTERPOLATION_1:${`[�/#33�|�/#35�]`}:CLOSE_PARAGRAPH:`,t=YT(t);let o;o=$localize`Retry starting the quiz`;let w;w=$localize`${`�#6�`}:START_TAG_STRONG:Retry${`�/#6�`}:CLOSE_TAG_STRONG:  ${`�#7�`}:START_TAG_MAT_ICON:refresh${`�/#7�`}:CLOSE_TAG_MAT_ICON:`;let T;T=$localize`The server is still waking up. Please try again in a moment.`;let j;j=$localize`Couldn't reach the quiz service. Please check your connection and try again.`;let X;X=$localize`${`�#3�`}:START_TAG_STRONG:Start the Quiz!${`�/#3�`}:CLOSE_TAG_STRONG:  ${`�#4�`}:START_TAG_MAT_ICON:play_arrow${`�/#4�`}:CLOSE_TAG_MAT_ICON:`;let V;return V=$localize` Loading… `,[[`introTitle`,``],i,t,w,T,j,X,V,[1,`quiz-card`],[`role`,`status`,`aria-live`,`polite`,1,`loading-message`],[`mat-card-avatar`,``,`ngSrc`,`assets/images/angular-quiz-platform-logo.webp`,`alt`,`Angular Quiz Platform`,`width`,`495`,`height`,`144`,`loading`,`lazy`,1,`header-image`],[`matCardTitle`,``,`tabindex`,`-1`],[`role`,`group`,`tabindex`,`0`,1,`intro-subtitle-text`],[`data-intro-visible`,``,`aria-hidden`,`true`,1,`intro-subtitle-visible`],[`exposedTextMode`,`clone`,3,`appIntroExposedText`],[1,`image-meta-row`],[1,`quiz-topic-box`],[`mat-card-image`,``,`fill`,``,`priority`,``,1,`quiz-topic-image`,3,`ngSrc`,`alt`],[`role`,`group`,`tabindex`,`0`,1,`quiz-meta`],[`data-intro-visible`,``,`aria-hidden`,`true`,1,`quiz-meta-visible`],[1,`meta-item`,`meta-difficulty`,3,`ngClass`],[1,`meta-item`],[`aria-hidden`,`true`,3,`svgIcon`],[`aria-hidden`,`true`],[`exposedTextMode`,`justify`,3,`appIntroExposedText`],[1,`intro-text`],[`tabindex`,`0`],[1,`bold-text`],[`tabindex`,`0`,1,`intro-centered-text`],[`ngNativeValidate`,``,1,`intro-preferences`],[3,`change`,`checked`,`aria-label`,`disableRipple`],[`type`,`button`,`mat-raised-button`,``,`color`,`primary`,`aria-label`,e,1,`btn`,`btn-outline-primary`,`start-btn`,3,`is-starting`],[`role`,`alert`,1,`start-error`],[`type`,`button`,`mat-raised-button`,``,`color`,`primary`,`aria-label`,o,1,`btn`,`btn-outline-primary`,`start-btn`,3,`click`],[1,`start-btn-content`],[`type`,`button`,`mat-raised-button`,``,`color`,`primary`,`aria-label`,e,1,`btn`,`btn-outline-primary`,`start-btn`,3,`click`]]},template:function(i,t){if(i&1&&rT(0,Vt,43,24,`mat-card`,8)(1,Bt,2,0,`p`,9),i&2){let o;oT((o=t.selectedQuiz())?0:1,o)}},dependencies:[E,za,Bt$1,Rt$2,Qt$1,It$1,zt,qt$1,bt,Mt$1,Nt,Ot$1,xt$1,wt,yt$1,wt$1,Tt,U,Rh],styles:[`@charset "UTF-8";[_nghost-%COMP%]{display:flex;align-items:center;justify-content:center;min-height:calc(100vh - 16px);--%NS%intro-accent: #385d8a}[data-theme=dark][_nghost-%COMP%], [data-theme=dark]   [_nghost-%COMP%]{--%NS%intro-accent: #6fb3ff}mat-card-header[_ngcontent-%COMP%]{display:block;padding-top:15px!important;background:transparent!important;box-shadow:none!important;border:none!important;border-radius:0!important}mat-card-header[_ngcontent-%COMP%]   .header-image[_ngcontent-%COMP%]{margin:5px 16px 14px 0}mat-card-header[_ngcontent-%COMP%]   mat-card-title[_ngcontent-%COMP%]{margin-left:0;text-align:center}mat-card-header[_ngcontent-%COMP%]   h1[matCardTitle][tabindex="-1"][_ngcontent-%COMP%]:focus, mat-card-header[_ngcontent-%COMP%]   h1[matCardTitle][tabindex="-1"][_ngcontent-%COMP%]:focus-visible{outline:none}mat-card-header[_ngcontent-%COMP%]   mat-card-subtitle[_ngcontent-%COMP%]{text-align:center}mat-card-header[_ngcontent-%COMP%]   mat-card-subtitle[_ngcontent-%COMP%]   .intro-subtitle-text[_ngcontent-%COMP%]{display:inline-block;position:relative}mat-card-header[_ngcontent-%COMP%]   mat-card-subtitle[_ngcontent-%COMP%]   .intro-subtitle-text[_ngcontent-%COMP%]:focus-visible{outline:2px solid #007aff;outline-offset:2px}.quiz-topic-box[_ngcontent-%COMP%]{position:relative;display:block;width:400px;height:270px;margin:0 auto}.quiz-topic-image[_ngcontent-%COMP%]{display:block;object-fit:contain}.quiz-topic-image[_ngcontent-%COMP%]:focus-visible{outline:2px solid var(--%NS%intro-accent);outline-offset:2px}mat-card-content[_ngcontent-%COMP%]{display:flex;justify-content:center;flex:1;margin-top:5px}mat-card-content[_ngcontent-%COMP%]   span[_ngcontent-%COMP%]{text-align:justify}mat-card-content[_ngcontent-%COMP%]   .intro-centered-text[_ngcontent-%COMP%]{text-align:center}mat-card-content[_ngcontent-%COMP%]   .intro-text[_ngcontent-%COMP%]{max-width:680px;margin:0 auto;text-align:center}mat-card-content[_ngcontent-%COMP%]   .intro-text[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]:focus-visible{outline:2px solid var(--%NS%intro-accent);outline-offset:2px}mat-card-actions[_ngcontent-%COMP%]{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding-bottom:25px!important;margin-top:-20px}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]{display:flex;flex-direction:column;align-items:center;gap:24px;width:100%}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   mat-slide-toggle[_ngcontent-%COMP%]{display:inline-flex;align-items:center;justify-content:center;font-size:18px;color:var(--%NS%intro-accent);--%NS%mat-slide-toggle-label-text-color: var(--%NS%intro-accent);transform:scale(1.02);border:blue}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]{display:block;margin:-5px auto 0;background-color:#3b98fd!important;color:#0f0000;width:180px}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:hover{border:2px solid #0f0000}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:disabled, mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button.is-starting[_ngcontent-%COMP%]{opacity:.65;cursor:not-allowed}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]   .start-btn-content[_ngcontent-%COMP%]{display:inline-flex;align-items:center;font-size:16px;white-space:nowrap}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]   .start-btn[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:20px;line-height:1;vertical-align:middle}@media(max-width:600px){mat-card-header[_ngcontent-%COMP%]   .header-image[_ngcontent-%COMP%]{margin:5px auto 14px!important;display:block}mat-card-header[_ngcontent-%COMP%]   mat-card-title[_ngcontent-%COMP%]{margin-left:0!important;font-size:22px!important;text-align:center}mat-card-header[_ngcontent-%COMP%]   mat-card-subtitle[_ngcontent-%COMP%]{text-align:center}.quiz-topic-box[_ngcontent-%COMP%]{width:100%!important;max-width:100%!important;height:auto!important}mat-card-content[_ngcontent-%COMP%]{padding:0 10px!important}mat-card-content[_ngcontent-%COMP%]   .intro-text[_ngcontent-%COMP%]{font-size:14px}mat-card-actions[_ngcontent-%COMP%]{padding:10px 8px 20px!important}mat-card-actions[_ngcontent-%COMP%]   .intro-preferences[_ngcontent-%COMP%]   mat-slide-toggle[_ngcontent-%COMP%]{font-size:14px!important;transform:none!important}}[_nghost-%COMP%]     .ng-animating:not(mat-card.quiz-card){opacity:0!important;border:none!important;box-shadow:none!important;position:absolute!important;inset:0!important;pointer-events:none!important}[_nghost-%COMP%]     .mat-mdc-card-header{padding-top:15px!important;justify-content:center;align-items:center}[_nghost-%COMP%]     mat-card.quiz-card{padding-top:15px!important;padding-left:28px!important;padding-right:28px!important}[_nghost-%COMP%]     mat-card.quiz-card, [_nghost-%COMP%]     .quiz-card{border:1.5px solid var(--%NS%border-card)!important;border-right-width:3px!important;border-bottom-width:3px!important;background:var(--%NS%bg-card)!important;color:var(--%NS%text-on-card)!important;border-radius:10px!important;box-shadow:var(--%NS%shadow-card)!important;overflow:hidden!important;box-sizing:border-box!important}@media(max-width:600px){[_nghost-%COMP%]     mat-card.quiz-card, [_nghost-%COMP%]     .quiz-card{max-width:calc(100vw - 24px)!important;margin:0 auto!important;padding:12px!important}[_nghost-%COMP%]     mat-card.quiz-card *, [_nghost-%COMP%]     .quiz-card *{max-width:100%!important;box-sizing:border-box!important}[_nghost-%COMP%]     .mat-mdc-card-header{flex-direction:column!important;align-items:center!important;padding:8px!important}[_nghost-%COMP%]     .mat-mdc-card-avatar{margin:0 auto 8px!important}[_nghost-%COMP%]     .mdc-card__media, [_nghost-%COMP%]     [mat-card-image]{width:100%!important;height:auto!important;object-fit:contain!important}[_nghost-%COMP%]     .quiz-topic-box [mat-card-image]{height:100%!important}[_nghost-%COMP%]     .quiz-topic-box [mat-card-image].quiz-topic-image--padded{object-fit:cover!important}}.image-meta-row[_ngcontent-%COMP%]{display:flex;align-items:center;justify-content:center;gap:28px}.image-meta-row[_ngcontent-%COMP%]   .quiz-topic-box[_ngcontent-%COMP%]{margin:0}@media(max-width:600px){.image-meta-row[_ngcontent-%COMP%]{flex-direction:column;gap:12px}}.quiz-meta[_ngcontent-%COMP%]{position:relative}.quiz-meta[_ngcontent-%COMP%]:focus-visible{outline:2px solid var(--%NS%intro-accent);outline-offset:2px}.quiz-meta[_ngcontent-%COMP%]   .quiz-meta-visible[_ngcontent-%COMP%]{display:flex;flex-direction:column;align-items:center;gap:8px}.quiz-meta[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:700;color:var(--%NS%intro-accent)}.quiz-meta[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:20px;width:20px;height:20px}.quiz-meta[_ngcontent-%COMP%]   .meta-difficulty.difficulty-beginner[_ngcontent-%COMP%]{color:#36a34a}.quiz-meta[_ngcontent-%COMP%]   .meta-difficulty.difficulty-intermediate[_ngcontent-%COMP%]{color:#f0a121}.quiz-meta[_ngcontent-%COMP%]   .meta-difficulty.difficulty-advanced[_ngcontent-%COMP%]{color:#a03800}.start-error[_ngcontent-%COMP%]{margin:0 0 8px;max-width:420px;color:#a03800;font-size:13px;font-weight:600}.intro-exposed-text[_ngcontent-%COMP%]{position:absolute;margin:0;padding:0;color:transparent;pointer-events:none;-webkit-user-select:none;user-select:none;white-space:pre-line}`],data:{animation:[rt.slideLeftToRight]}})}}return n$1})();export{Xi as IntroductionComponent};