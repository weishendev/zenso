/**
 * Inline, synchronous <head> script: sets html[data-theme] before first paint so
 * the page never flashes the wrong palette. Mirrors src/lib/sun.ts.
 */
export const THEME_SCRIPT = `(function(){try{var n=Math.PI/180,r=Date.now()/864e5-10957.5;var M=(357.529+0.98560028*r)*n,L=(280.459+0.98564736*r+1.915*Math.sin(M)+0.02*Math.sin(2*M))*n,e=(23.439-36e-8*r)*n;var d=Math.asin(Math.sin(e)*Math.sin(L)),a=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L));var g=(18.697374558+24.06570982441908*r)*15*n;var H=g+103.8198*n-a;var el=Math.asin(Math.sin(1.3521*n)*Math.sin(d)+Math.cos(1.3521*n)*Math.cos(d)*Math.cos(H))/n;var sun=el<-2.6?'night':'day';var s='';try{s=localStorage.getItem('zenso-theme')||''}catch(x){}var p=s.split(':');var f=p[1]===sun?p[0]:'';var th=(f==='day'||f==='night')?f:sun;document.documentElement.setAttribute('data-theme',th);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',th==='night'?'#0f1117':'#ffffff')}catch(x){}})();`;
