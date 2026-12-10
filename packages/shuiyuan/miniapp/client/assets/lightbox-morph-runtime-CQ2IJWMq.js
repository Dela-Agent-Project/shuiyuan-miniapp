import{S as e,_ as t,c as n,d as r,f as i,g as a,h as o,i as s,m as c,n as l,o as u,p as d,r as f,s as p,u as m,v as h,w as g,y as _}from"./index-FYTGuW7r.js";var v=g(e(),1),y={release(){}};function b(){return typeof CSSStyleSheet==`function`&&typeof CSSStyleSheet.prototype.replaceSync==`function`&&document.adoptedStyleSheets!=null}function x(e){let t=new CSSStyleSheet;return t.replaceSync(e),document.adoptedStyleSheets=[...document.adoptedStyleSheets,t],{release(){document.adoptedStyleSheets=document.adoptedStyleSheets.filter(e=>e!==t)}}}function S(e,t,n){let r=document.createElement(`style`);return r.setAttribute(t,``),r.textContent=e,n?document.head.insertBefore(r,document.head.firstChild):document.head.appendChild(r),{release(){r.remove()}}}function C(e,t){return typeof document>`u`?y:b()?x(e):S(e,t,!1)}var w=Symbol.for(`ramka.vt.adoptedMarkers`);function T(e){return e[w]??(e[w]=new Set)}function E(e,t,n=!1){if(typeof document<`u`){if(b()){let n=T(document);if(n.has(e))return;n.add(e),x(t())}else document.head.querySelector(`style[${e}]`)||S(t(),e,n)}}var D=1e3,O=50,k=0,ee=0,A=!1,j=!1,M,N=!1,P=-1/0,F,I=!1,L=``;function R(){k===0&&!j&&M===void 0&&re()}function z(){j=!0}function B(e){e.cancelable&&e.preventDefault()}function V(e){e.touches.length>0||(j=!1,R())}function te(e){N!==e&&(N=e,document.removeEventListener(`wheel`,H,{capture:!0}),document.addEventListener(`wheel`,H,{capture:!0,passive:e}))}function H(e){clearTimeout(M),M=setTimeout(U,D);let t=e.timeStamp-P;P=e.timeStamp,F!==void 0&&(e.timeStamp-F<O&&(I=!0),F=void 0),N||(k===0&&e.target!==document.documentElement&&(!I||t>=O)?te(!0):(e.cancelable&&e.preventDefault(),e.stopPropagation()))}function U(){M=void 0,R()}function ne(){if(A)return;A=!0,j=!1;let e=document.documentElement;L=e.style.overscrollBehaviorX,e.style.overscrollBehaviorX=`none`,document.addEventListener(`touchstart`,z,{capture:!0,passive:!0}),document.addEventListener(`touchmove`,B,{capture:!0,passive:!1}),document.addEventListener(`touchend`,V,{capture:!0,passive:!0}),document.addEventListener(`touchcancel`,V,{capture:!0,passive:!0}),document.addEventListener(`wheel`,H,{capture:!0,passive:!1})}function re(){A&&(A=!1,N=!1,F=void 0,I=!1,clearTimeout(M),M=void 0,document.documentElement.style.overscrollBehaviorX=L,document.removeEventListener(`touchstart`,z,{capture:!0}),document.removeEventListener(`touchmove`,B,{capture:!0}),document.removeEventListener(`touchend`,V,{capture:!0}),document.removeEventListener(`touchcancel`,V,{capture:!0}),document.removeEventListener(`wheel`,H,{capture:!0}))}function ie(e){if(typeof document>`u`)return()=>{};k+=1,ne(),e===`close`&&(F=performance.now()),te(!1);let t=ee,n=!1;return()=>{n||t!==ee||(n=!0,--k,R())}}var ae=e=>Number(e.toFixed(4)),oe=(e,t,n)=>e+(t-e)*n;function se(e){let[t=0,n=t,r=t,i=n]=e.trim().split(/\s+/).map(e=>Number.parseFloat(e)).filter(e=>Number.isFinite(e)&&e>=0);return[t,n,r,i]}function ce(e,t){return t>0?e/t:0}function le(e,t,n,r){let{w0:i,h0:a,w:o,h:s,w1:c,h1:l}=r,u=Math.min(i,a),d=Math.min(c,l),f=Math.min(o,s),p=o>0?o:1,m=s>0?s:1,h=e.map((e,r)=>oe(ce(e,u),ce(t[r],d),n)*f),g=h.map(e=>ae(e*c/p)),_=h.map(e=>ae(e*l/m));return`${g.map(e=>`${e}px`).join(` `)} / ${_.map(e=>`${e}px`).join(` `)}`}var W=`data-ramka-vt-composited`,G=`data-ramka-vt-composited-css`,K={group:`ramka-vt-cm-group`,radius:`ramka-vt-cm-radius`,old:`ramka-vt-cm-old`,new:`ramka-vt-cm-new`},ue=16;function q(e,t){return`${e}-${t}`}var J=null,de=0,Y=null,fe=null;function pe(){if(de=0,J)for(;J.cssRules.length>0;)J.deleteRule(J.cssRules.length-1)}function me(){typeof document<`u`&&b()&&(Y!=null&&(clearTimeout(Y),Y=null),J?de>=ue&&pe():(J=new CSSStyleSheet,document.adoptedStyleSheets=[...document.adoptedStyleSheets,J],de=0))}function he(){return de>=ue&&pe(),de++}function ge(){J&&J.cssRules.length!==0&&(Y!=null&&clearTimeout(Y),Y=setTimeout(()=>{Y=null,document.documentElement.hasAttribute(G)||document.documentElement.hasAttribute(p.viewTransition)||pe()},1500))}function _e(e){if(b()){J||me();for(let t of e)J.insertRule(t,J.cssRules.length)}else fe?.release(),fe=C(e.join(`
`),`data-ramka-vt-composited-css`)}var ve=`inset: 0 auto auto 0 !important;`,X=`::view-transition-group(${m})`,ye=`::view-transition-old(${m})`,be=`::view-transition-new(${m})`;function xe(){return typeof window<`u`&&window.__RAMKA_VT_COMPOSITED__!==!1}function Se(){return typeof window<`u`&&`GestureEvent`in window}function Ce(e,t,n,r){let i=n===`borderRadius`?`border-radius`:`transform`;return`@keyframes ${e} {
${t.map((e,a)=>{let o=r&&(a===0||a===t.length-1)?` ${r}`:``;return`${(e.offset*100).toFixed(3)}% { ${i}: ${String(e[n])};${o} }`}).join(`
`)}
}`}function we(){E(`data-ramka-vt-composited-style`,()=>`
:root[${W}]${X} {
  animation: none !important;
  transform-origin: 0 0 !important;
}
:root[${W}]:not([${p.crossfade}])${ye},
:root[${W}]:not([${p.crossfade}])${be} {
  width: auto !important;
  height: auto !important;
  ${ve}
  transform-origin: 0 0 !important;
  animation: none !important;
}
`)}function Te(){let e=`
  animation-duration: var(${u.vtDuration}, ${l.default.duration}ms) !important;
  animation-timing-function: linear !important;
  animation-delay: 0s !important;
  animation-fill-mode: both !important;`,t=e=>{let t=`:root[${G}="${e}"]`,n=`${t}:not([${p.crossfade}])`;return`
${t}${X} {
  animation-name: ${q(K.group,e)}, ${q(K.radius,e)} !important;
}
${n}${ye} {
  animation-name: ${q(K.old,e)} !important;
}
${n}${be} {
  animation-name: ${q(K.new,e)} !important;
}`};E(`data-ramka-vt-composited-css-static`,()=>`
:root[${G}]${X} {
  transform-origin: 0 0 !important;${e}
}
:root[${G}]:not([${p.crossfade}])${ye},
:root[${G}]:not([${p.crossfade}])${be} {
  ${ve}
  transform-origin: 0 0 !important;${e}
}
${Array.from({length:ue},(e,n)=>t(n)).join(`
`)}
`)}var Z=.001;function Ee(e){if(typeof e!=`string`)return null;let t=e.trim(),n=/^matrix\(([^)]+)\)$/.exec(t);if(n){let e=n[1].split(`,`).map(e=>Number.parseFloat(e));if(e.length!==6||e.some(e=>!Number.isFinite(e)))return null;let[t,r,i,a,o,s]=e;return Math.abs(r)>Z||Math.abs(i)>Z||t<=0||a<=0?null:{sx:t,sy:a,tx:o,ty:s}}if(n=/^matrix3d\(([^)]+)\)$/.exec(t)){let e=n[1].split(`,`).map(e=>Number.parseFloat(e));return e.length!==16||e.some(e=>!Number.isFinite(e))||[e[1],e[2],e[3],e[4],e[6],e[7],e[8],e[9],e[11],e[14]].some(e=>Math.abs(e)>Z)||Math.abs(e[10]-1)>Z||Math.abs(e[15]-1)>Z||e[0]<=0||e[5]<=0?null:{sx:e[0],sy:e[5],tx:e[12],ty:e[13]}}return null}function Q(e){if(typeof e!=`string`)return null;let t=Number.parseFloat(e);return Number.isFinite(t)&&t>0?t:null}var De=1.5;function Oe(e,t,n,r){if(!r.isConnected||Math.abs(e.sx-1)>Z||Math.abs(e.sy-1)>Z)return null;let i;try{i=r.getBoundingClientRect()}catch{return null}return!(i.width>0&&i.height>0)||Math.abs(i.width-t)>De||Math.abs(i.height-n)>De||Math.abs(i.left-e.tx)<=De&&Math.abs(i.top-e.ty)<=De?null:{sx:1,sy:1,tx:i.left,ty:i.top}}var $=e=>Number(e.toFixed(4));function ke(e,t,n){xe()&&e.ready&&e.ready.then(()=>Ae(e,t,n??null)).catch(()=>{})}function Ae(e,n,r){let i=document.documentElement,a=i.hasAttribute(p.crossfade);if(typeof document.getAnimations!=`function`)return;let o=document.getAnimations().filter(e=>e.effect?.pseudoElement===X).find(e=>(e.animationName??``).startsWith(`-ua-view-transition-group-anim`));if(!o||!o.effect)return;let c=o.effect,l=[];try{l=c.getKeyframes()}catch{l=[]}let u=l.find(e=>(e.computedOffset??e.offset??0)===0);if(!u)return;let d=Ee(u.transform),f=Q(u.width),m=Q(u.height);if(!d||f==null||m==null)return;let h=c.getComputedTiming(),g=typeof h.duration==`number`?h.duration:NaN;if(!Number.isFinite(g)||g<=0)return;let{duration:_,ease:v}=s(),y=o.currentTime,b=typeof y==`number`&&Number.isFinite(y)?Math.max(0,Math.min(y,g)):0,x=l.find(e=>(e.computedOffset??e.offset)===1),S=x?Ee(x.transform):null,C=x?Q(x.width):null,w=x?Q(x.height):null;if(!S||C==null||w==null){o.pause(),o.currentTime=g;let e=getComputedStyle(i,X);if(S=Ee(e.transform),C=Q(e.width),w=Q(e.height),!S||C==null||w==null){o.currentTime=0,o.play();return}}if(r&&Se()){let e=i.getAttribute(p.viewTransition);e===`opening`?d=Oe(d,f,m,r)??d:e===`closing`&&(S=Oe(S,C,w,r)??S)}let T=getComputedStyle(i,X),E=T.transformOrigin.split(` `).map(e=>Number.parseFloat(e)),D=Number.parseFloat(T.width),O=Number.parseFloat(T.height),k=Number.isFinite(E[0])&&Number.isFinite(D)&&D>0?E[0]/D:.5,ee=Number.isFinite(E[1])&&Number.isFinite(O)&&O>0?E[1]/O:.5;o.cancel();let A=Se();A||(we(),i.setAttribute(W,``));let j=se(n?.from??``),M=se(n?.to??``),N=[...j,...M].some(e=>e>0),P=Math.min(120,Math.max(24,Math.round(_/8))),F=[],I=[],L=[],R=[],z=(e,t,n)=>e+(t-e)*n,B=d,V=S,te=e=>{let t=z(f,C,e),n=z(m,w,e),r=z(B.sx,V.sx,e),i=z(B.sy,V.sy,e),a=z(B.tx,V.tx,e),o=z(B.ty,V.ty,e),s=t*r,c=n*i,l=a+k*t*(1-r),u=o+ee*n*(1-i),d=null;N&&(d=le(j,M,e,{w0:f,h0:m,w:t,h:n,w1:C,h1:w}));let p=(e,r)=>{let i=Math.max(t/e,n/r),a=(t-i*e)/2*C/t,o=(n-i*r)/2*w/n;return`translate(${$(a)}px, ${$(o)}px) scale(${$(i*C/t)}, ${$(i*w/n)})`};return{group:`translate(${$(l)}px, ${$(u)}px) scale(${$(s/C)}, ${$(c/w)})`,radius:d,old:p(f,m),new:p(C,w)}};for(let e=0;e<=P;e++){let t=e/P,n=te(v(t));F.push({offset:t,transform:n.group}),N&&I.push({offset:t,borderRadius:n.radius}),a||(L.push({offset:t,transform:n.old}),R.push({offset:t,transform:n.new}))}let H=e=>({duration:_,easing:`linear`,fill:`both`,pseudoElement:e}),U=[];if(A){Te();let e=he(),t=[Ce(q(K.group,e),F,`transform`),Ce(q(K.radius,e),N?I:[],`borderRadius`)];a||t.push(Ce(q(K.old,e),L,`transform`,`width: ${$(f)}px; height: ${$(m)}px;`),Ce(q(K.new,e),R,`transform`,`width: ${$(C)}px; height: ${$(w)}px;`)),_e(t),i.setAttribute(G,String(e))}else{try{U.push(i.animate(F,H(X))),N&&U.push(i.animate(I,H(X))),a||(U.push(i.animate(L,H(ye))),U.push(i.animate(R,H(be))))}catch{for(let e of U)e.cancel();i.removeAttribute(W),o.currentTime=0,o.play();return}let e=document.timeline?.currentTime,n=t()&&typeof e==`number`;for(let t of U)n?t.startTime=e-b:b>0&&(t.currentTime=b)}e.finished.finally(()=>{for(let e of U)e.cancel();i.removeAttribute(W),i.removeAttribute(G),ge()})}function je(e){let t=e.trim();return t!==``&&t.toLowerCase()!==`none`}function Me(e){let t=e.style;if(t&&je(t.getPropertyValue(`view-transition-name`)))return!0;let n=e.styleSheet;if(n&&Ne(n))return!0;let r=e.cssRules;if(r){for(let e of Array.from(r))if(Me(e))return!0}return!1}function Ne(e){let t;try{t=e.cssRules}catch{return!1}for(let e of Array.from(t))if(Me(e))return!0;return!1}function Pe(e){for(let t of e)if(Ne(t))return!0;return!1}var Fe=null;function Ie(e){return`${e.styleSheets.length}/${e.adoptedStyleSheets?.length??0}`}function Le(e=document){if(e.querySelector(`[style*="view-transition-name"]`))return!0;let t=Ie(e);if(Fe&&Fe.key===t)return Fe.result;let n=Pe(Array.from(e.styleSheets))||Pe(e.adoptedStyleSheets??[]);return Fe={key:t,result:n},n}function Re(e){return document.startViewTransition(e)}var ze=8,Be=1e3;function Ve(){let e=typeof window<`u`?window.visualViewport:null;return{innerW:window.innerWidth,innerH:window.innerHeight,vvH:e?.height??null,scrollX:Math.round(window.scrollX),scrollY:Math.round(window.scrollY)}}function He(e){return`${e.innerW}x${e.innerH}|vv:${e.vvH??`n`}|s:${e.scrollX},${e.scrollY}`}function Ue(e){return e.vvH==null||Math.abs(e.innerH-e.vvH)<=1}function We(){return typeof navigator<`u`&&/jsdom/i.test(navigator.userAgent)?Promise.resolve():new Promise(e=>{let t=performance.now(),n=He(Ve()),r=0,i=()=>{let a=Ve(),o=He(a),s=Ue(a),c=performance.now()-t;o===n&&s?r+=1:(n=o,r=0),r>=ze||c>=Be&&s||c>=Be*1.5?e():requestAnimationFrame(i)};requestAnimationFrame(i)})}function Ge(){return typeof navigator<`u`&&/jsdom/i.test(navigator.userAgent)?!1:a()}function Ke(e,t=200){if(!e)return Promise.resolve();let n=e.tagName===`IMG`?e:e.querySelector(`img`);return!n||!(`decode`in n)||n.complete&&n.naturalWidth>0?Promise.resolve():new Promise(e=>{let r=!1,i=()=>{r||(r=!0,e())};n.decode().then(i,i),setTimeout(i,t)})}function qe(e){if(!e)return null;let t=e.tagName===`IMG`?e:e.querySelector(`img`);return!t||!(`decode`in t)||t.complete&&t.naturalWidth>0?null:t}function Je(e){if(!e)return!1;let t=e.getBoundingClientRect();return t.width>0&&t.height>0}function Ye(e,t){return e===`both`?!0:t===`opening`?e===`open`:e===`close`}function Xe(e){let t=[],n=``,r=0;for(let i of e)i===`(`?r+=1:i===`)`&&(r=Math.max(0,r-1)),/\s/.test(i)&&r===0?(n&&t.push(n),n=``):n+=i;return n&&t.push(n),t}var Ze=1e9;function Qe(e,t,n){let r=e.trim().toLowerCase();if(!r)return 0;if(/infinity/i.test(r))return Ze;if(r.endsWith(`%`)){let e=Number.parseFloat(r);return Number.isFinite(e)?Math.max(0,n*e/100):Ze}let i=Number.parseFloat(r);if(!Number.isFinite(i))return Ze;if(r.endsWith(`rem`)){let e=Number.parseFloat(getComputedStyle(document.documentElement).fontSize)||16;return Math.max(0,i*e)}if(r.endsWith(`em`)){let e=Number.parseFloat(getComputedStyle(t).fontSize)||16;return Math.max(0,i*e)}return Math.max(0,i)}function $e(e){return Math.round(e*100)/100}function et(e){let t=getComputedStyle(e).borderRadius.trim();if(!t)return`0px`;let{width:n,height:r}=e.getBoundingClientRect();if(!(n>0&&r>0))return`0px`;let i=Xe(t.split(`/`)[0].trim());if(i.length===0)return`0px`;let[a,o=a,s=a,c=o]=i,[l,u,d,f]=[a,o,s,c].map(t=>Qe(t,e,n)),p=Math.min(1,n/(l+u),n/(f+d),r/(u+d),r/(l+f)),[m,h,g,_]=[l,u,d,f].map(e=>$e(e*p)),v;return v=_===h?g===m?h===m?[m]:[m,h]:[m,h,g]:[m,h,g,_],v.map(e=>`${e}px`).join(` `)}function tt(e,t){e.setAttribute(p.viewTransitionPreset,f(t)?t:`default`)}var nt=.5,rt=1;function it(e){let t=e.offsetWidth,n=e.offsetHeight;if(!(t>0&&n>0))return{horizontal:!1,vertical:!1};let r=document.documentElement.clientWidth,i=document.documentElement.clientHeight;return{horizontal:t>=r-nt,vertical:n>=i-nt}}function at(e){if(!t())return null;let r=it(e);if(!r.horizontal&&!r.vertical)return null;let i=e.closest(`[${n.slide}]`)??e,a=i.style.paddingLeft,o=i.style.paddingRight,s=i.style.paddingTop,c=i.style.paddingBottom,l=getComputedStyle(i),u=rt;return r.horizontal&&(i.style.paddingLeft=`${(parseFloat(l.paddingLeft)||0)+u}px`,i.style.paddingRight=`${(parseFloat(l.paddingRight)||0)+u}px`),r.vertical&&(i.style.paddingTop=`${(parseFloat(l.paddingTop)||0)+u}px`,i.style.paddingBottom=`${(parseFloat(l.paddingBottom)||0)+u}px`),e.offsetWidth,()=>{i.style.paddingLeft=a,i.style.paddingRight=o,i.style.paddingTop=s,i.style.paddingBottom=c}}var ot=0;function st(e,t,n){let r=Le();return e.setAttribute(p.viewTransition,t),tt(e,n.preset),n.useCrossfade&&e.setAttribute(p.crossfade,``),r&&e.setAttribute(p.viewTransitionIsolate,``),me(),++ot}function ct(e){e.style.setProperty(`view-transition-name`,m,`important`)}function lt(e){e.style.removeProperty(`view-transition-name`)}function ut(e,t){t===ot&&(e.removeAttribute(p.viewTransition),e.removeAttribute(p.crossfade),e.removeAttribute(p.viewTransitionPreset),e.removeAttribute(p.viewTransitionIsolate))}function dt(e){let n=async()=>{let{decodeMaxWait:t,onBeforeOpenRef:n,beforeOpenAbortRef:a,triggerAt:s,triggerMorphElementsRef:l,activeItemElementRef:u,itemMorphElementsRef:f,openingTriggerIndexRef:p,openingTriggerElementRef:m,closeGenRef:h,commitPrepare:g,commitReveal:_,commitAbortPrepare:y}=e(),b=document.documentElement,x=h.current,S=ie(`open`),C=new AbortController;a.current=C;let w=p.current,T=m.current??s(w)?.element,E=T?o(T,l.current):null,D=Ye(T?.dataset.crossfade,`opening`),O=E?et(E):null;(0,v.flushSync)(g);let k=!1;if(t>0){let n=u.current,r=n?c(n,f.current):null;if(qe(r)&&(await Ke(r,t),k=!0,e().closeGenRef.current!==x)){a.current===C&&(a.current=null),S();return}}let ee=n.current;if(ee){let t=u.current,n=d(t,f.current,e().destinationMorphElementRef.current);try{await ee({destination:n,signal:C.signal}),k=!0}catch{a.current===C&&(a.current=null),e().closeGenRef.current===x&&(0,v.flushSync)(y),S();return}if(a.current===C&&(a.current=null),e().closeGenRef.current!==x){S();return}if(C.signal.aborted){(0,v.flushSync)(y),S();return}}else a.current===C&&(a.current=null);if(Ge()&&(await We(),k=!0,e().closeGenRef.current!==x)||i()&&(await r(k?1:2),e().closeGenRef.current!==x)){S();return}let A=u.current,j=d(A,f.current,e().destinationMorphElementRef.current),M=!!E&&Je(j),N=M?et(j):null,P=st(b,`opening`,{useCrossfade:!M||D,preset:e().transitionPreset});M&&ct(E);let F=null,I=Re(()=>{M&&lt(E),(0,v.flushSync)(_);let t=u.current;if(M){let n=d(t,f.current,e().destinationMorphElementRef.current);n&&(ct(n),F=at(n))}t&&t.setAttribute(`data-skip-fade`,``)});M&&ke(I,{from:O,to:N},E),I.finished.finally(()=>{if(S(),F?.(),F=null,e().closeGenRef.current!==x)return;let t=e(),n=t.activeItemElementRef.current,r=d(n,t.itemMorphElementsRef.current,t.destinationMorphElementRef.current);r&&lt(r),ut(b,P),t.scrollTriggerOnOpenComplete(),t.onOpenComplete()})},a=()=>{let t=e().closeGenRef.current,n=ie(`close`);i()?requestAnimationFrame(()=>{e().closeGenRef.current===t?s(t,n):n()}):s(t,n)},s=(n,r)=>{let{scrollTriggerIntoView:i,triggerAt:a,resolveCloseTriggerIndex:s,triggerMorphElementsRef:c,activeItemElementRef:l,itemMorphElementsRef:u,destinationMorphElementRef:f,commitClose:p}=e(),m=document.documentElement,g=l.current,y=d(g,u.current,f.current),b=a(s()),x=b?.element,S=x?o(x,c.current):null,C=!!S&&!!y,w=!C||b?.standIn||Ye(x?.dataset.crossfade,`closing`),T=C?et(y):null,E=C?et(S):null,D=st(m,`closing`,{useCrossfade:w,preset:e().transitionPreset});if(t()){let t=e().activeZoomRef.current;t&&t.getZoom()>1&&t.reset(!0)}let O=null;C&&(O=at(y),ct(y));let k=Re(()=>{O?.(),O=null,C&&lt(y),(0,v.flushSync)(p);let e=h(i,`onClose`);e&&_(x,e),C&&ct(S)});C&&ke(k,{from:T,to:E},S),k.finished.finally(()=>{r(),O?.(),O=null,C&&lt(S),ut(m,D),e().closeGenRef.current===n&&e().onCloseComplete(x)})};return{open:n,close:a}}var ft=`data-ramka-lightbox-vt-styles`;function pt(){let e=p.viewTransition,t=p.viewTransitionIsolate,n=p.crossfade,r=u,i=l.default,a=`::view-transition-group(${m})`,o=`::view-transition-old(${m})`,s=`::view-transition-new(${m})`,c=`var(${r.vtDuration}, ${i.duration}ms)`,d=`var(${r.vtEasing}, ${i.cssEasing})`,f=`var(${r.vtCrossfadeCloseEasing}, ${i.cssCrossfadeCloseEasing})`,h=`var(${r.vtRootEasing}, ${i.cssRootEasing})`,g=`calc(${c} * 0.48)`;return`
/* Isolate the lightbox morph from the rest of the page. startViewTransition
   captures the WHOLE document, so any consumer element carrying its own
   view-transition-name would be lifted into a separate group and painted on
   the VT layer over the backdrop. Neutralize every name while the morph runs;
   the morph target re-declares its name inline with !important, which
   outranks this author-!important rule on specificity.

   Armed via its own attribute \u2014 NOT ${e} \u2014 and only when the page actually
   declares foreign names (see vt-name-isolation.ts). Flipping a root
   attribute that a universal descendant rule keys on invalidates style for
   the entire document \u2014 at 20k elements that's a ~120ms restyle at capture
   and another ~60ms at teardown, in every engine. Pages with no names to
   neutralize (the overwhelmingly common case) skip that bill entirely. */
:root[${t}] * {
  view-transition-name: none !important;
}

${Object.entries(l).map(([e,t])=>`
:root[${p.viewTransitionPreset}="${e}"]::view-transition {
  ${r.vtDuration}: ${t.duration}ms;
  ${r.vtEasing}: ${t.cssEasing};
  ${r.vtCrossfadeCloseEasing}: ${t.cssCrossfadeCloseEasing};
  ${r.vtRootEasing}: ${t.cssRootEasing};
}`).join(`
`)}

/* Hard-cut snapshot opacities, by phase (see the hard-cut rules below and
   applyMorphState for the rationale). Published on the ::view-transition
   pseudo instead of inline on <html> \u2014 see the preset-timing comment above.
   Under crossfade the opacity vars are inert anyway (the crossfade rules
   override the consuming 'opacity' declarations with 'revert !important'),
   so they can be keyed on the phase attribute alone. */
:root[${e}]::view-transition {
  ${r.morphOldOpacity}: 1;
}

:root[${e}="opening"]::view-transition {
  ${r.morphNewOpacity}: 1;
}

:root[${e}="closing"]::view-transition {
  ${r.morphNewOpacity}: 0;
}

/* The morph-target hide rule (opacity zero plus its during-VT transition
   kill) is NOT in this sheet: it must exist before any morph runs \u2014 a page
   that server-renders an open lightbox has a morph target but no transition
   yet \u2014 so Lightbox.Trigger delivers it eagerly. See morph-target-hide.ts. */

@media (prefers-reduced-motion: no-preference) {
  /* Root snapshot cross-fade \u2014 the page-behind transition. Kept as a SINGLE
     root group: WebKit rasterizes each named group on the CPU. Lightbox
     chrome (thumbnails, zoom controls) fades with this snapshot \u2014 never as
     its own fullscreen named group. */
  :root[${e}]::view-transition-old(root),
  :root[${e}]::view-transition-new(root) {
    animation-duration: ${c};
    animation-timing-function: ${h};
  }

  /* The group owns clipping for the whole transition. Its border-radius is
     animated only by the composited morph (passed in as values, never via
     vars on <html> \u2014 those restyle the whole document in WebKit); the stock
     fallback morph keeps square corners. */
  ${a} {
    overflow: hidden;
    animation-duration: ${c};
    animation-timing-function: ${d};
    animation-fill-mode: both;
    z-index: 2;
  }

  /* Hard-cut default (Trigger omits crossfade). Cover keeps same-image crops
     coherent; kill the UA dissolve and drive opacity from library vars. */
  ${o},
  ${s} {
    object-fit: cover;
    width: 100%;
    height: 100%;
    animation: none !important;
    mix-blend-mode: normal;
  }

  ${o} {
    opacity: var(${r.morphOldOpacity}, 1);
  }

  ${s} {
    opacity: var(${r.morphNewOpacity}, 0);
  }

  /* Dissolve path (Trigger crossfade): restore the UA fade, plus-lighter
     blend, fill so circular triggers don't balloon under cover. Re-timed to
     the preset vars so the dissolve runs on the morph's clock (the UA
     default would end at 250ms, mid-morph). Open uses the morph ease-out so
     the destination appears promptly while the group grows; close uses a
     modest ease-out (not the morph curve \u2014 that flashes a stretched trigger
     in the first frames, and a strong ease-in holds the item too long).
     Both phases share one complementary 1\u21920 / 0\u21921 pair on a shorter window
     so the outgoing snapshot is gone before the size settle (a face or +N
     overlay must not ghost until t=1). Do not delay one snapshot relative
     to the other \u2014 that leaves a window where opacities no longer sum to 1.

     Fill-mode both: the UA fades run with fill none, so a finished fade
     snaps the old snapshot back to its base opacity of 1 \u2014 and the
     composited group replacement can outlive the fades by a frame (its
     animations attach one style flush later), which painted a fully-opaque
     trigger snapshot blended over the item for that frame. Holding the end
     state closes the gap. */
  :root[${n}]${o},
  :root[${n}]${s} {
    object-fit: fill;
    mix-blend-mode: plus-lighter;
    animation: revert !important;
    animation-duration: ${g} !important;
    animation-timing-function: ${d} !important;
    animation-fill-mode: both !important;
    opacity: revert;
  }

  :root[${e}="closing"][${n}]${o},
  :root[${e}="closing"][${n}]${s} {
    animation-timing-function: ${f} !important;
  }
}
`}function mt(){E(ft,pt,!0)}var ht=8,gt=2;function _t(e,t,n){let r=0,i=0,a=null,o=()=>{if(t.aborted)return;r+=1;let s=e()?.getBoundingClientRect();s&&(i=a&&s.top===a.top&&s.left===a.left&&s.width===a.width&&s.height===a.height?i+1:0,a=s),i>=gt||r>=ht?n():requestAnimationFrame(o)};requestAnimationFrame(o)}export{dt as createViewTransitionMorph,mt as ensureVtStructuralStyles,_t as waitForStableTrigger};