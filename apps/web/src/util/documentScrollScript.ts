const RESTORE_TIMEOUT_MS = 3000;

/**
 * `experimental.scrollRestoration` only covers Back/Forward inside the app: it
 * turns the browser's own restoration off, so reloading or coming back from
 * another site would open the page at the top. This script covers those full
 * loads.
 *
 * It saves the position on `pagehide` under Next's key for the history entry
 * (kept in `history.state` across reloads and trips to other sites). Inlined in
 * the document head, it scrolls while the HTML is still arriving, before the
 * JS bundles load, and follows the page while client-only content makes it
 * taller. It stops at the target, on the visitor's first input or after a
 * timeout.
 */
export function getDocumentScrollScript(): string {
  return `(function(){
var w=window,d=document.documentElement;
function id(){var s=history.state;return s&&typeof s.key==="string"?"gn-scroll:"+s.key:null}
w.addEventListener("pagehide",function(){
try{var k=id();if(k)sessionStorage.setItem(k,String(w.scrollY))}catch(e){}
});
try{
var k=id(),top=k?Number(sessionStorage.getItem(k)):0;
if(k)sessionStorage.removeItem(k);
if(!(top>0)||typeof ResizeObserver==="undefined")return;
var inputs=["wheel","touchstart","pointerdown","keydown","popstate"];
var observer=new ResizeObserver(function(){
w.scrollTo({top:top,behavior:"instant"});
if(Math.abs(w.scrollY-top)<=1)stop();
});
function stop(){observer.disconnect();inputs.forEach(function(t){w.removeEventListener(t,stop)})}
inputs.forEach(function(t){w.addEventListener(t,stop,{passive:true})});
observer.observe(d);
setTimeout(stop,${RESTORE_TIMEOUT_MS});
}catch(e){}
})();`;
}
