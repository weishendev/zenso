// Same rule as the original page: day or night follows the sun in Singapore, a manual choice lasts until the sun changes.
function sunNow(){
  const n=Math.PI/180,r=Date.now()/864e5-10957.5,M=(357.529+.98560028*r)*n,L=(280.459+.98564736*r+1.915*Math.sin(M)+.02*Math.sin(2*M))*n,e=(23.439-36e-8*r)*n;
  const d=Math.asin(Math.sin(e)*Math.sin(L)),a=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),g=(18.697374558+24.06570982441908*r)*15*n,H=g+103.8198*n-a;
  return Math.asin(Math.sin(1.3521*n)*Math.sin(d)+Math.cos(1.3521*n)*Math.cos(d)*Math.cos(H))/n<-2.6?'night':'day';
}
function pickTheme(){
  const sun=sunNow();
  try{const [t,s]=(localStorage.getItem('zenso-theme')||'').split(':');if(s===sun&&(t==='day'||t==='night'))return t}catch(e){}
  return sun;
}
document.documentElement.dataset.theme=pickTheme();
