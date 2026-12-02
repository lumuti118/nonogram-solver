import{mkdirSync as a,readdirSync as e,readFileSync as f,writeFileSync as h}from"node:fs";
const{MAKEFUN_INPUT_DIR:I="/input",MAKEFUN_OUTPUT_DIR:O="/output"}=process.env;
function E(s){let n=s.length,p=new Int32Array(n+1);for(let i=0;i<n;)p[++i]=p[i-1]+(s[i-1]<0);return p}
function F(s,c,p){let n=s.length,k=c.length,f=[...Array(n+1)].map(()=>new Uint8Array(k+1));f[0][0]=1;for(let i=1;i<=n;i++){f[i][0]=f[i-1][0]&&s[i-1]<1;for(let j=1;j<=k;j++){let v=f[i-1][j]&&s[i-1]<1;if(!v){let l=c[j-1];if(i>=l&&p[i]===p[i-l])v=i===l?j===1:s[i-l-1]<1&&f[i-l-1][j-1]}f[i][j]=v}}return f}
function L(s,c){let n=s.length,k=c.length,p=E(s),f=F(s,c,p);if(!f[n][k])return null;let r=s.toReversed(),v=F(r,c.toReversed(),E(r)),o=new Int8Array(n),d=new Int32Array(n+1);for(let j=0;j<k;j++){let l=c[j];for(let t=0;t+l<=n;t++){if(t?!(s[t-1]<1&&f[t-1][j]):j)continue;if(p[t+l]-p[t])continue;let e=t+l;if(e===n?j<k-1:!(s[e]<1&&v[n-e-1][k-j-1]))continue;d[t]++;d[e]--}}let z=0;for(let i=0;i<n;i++){z+=d[i];if(s[i])continue;let a=z>0,b=0;for(let j=0;j<=k&&!b;j++)b=f[i][j]&&v[n-i-1][k-j];if(a!=b)o[i]=a?1:-1}return o}
const C=g=>g.map(r=>r.slice());
function Y(d,s){for(let y in d)d[y].set(s[y])}
const K=g=>!g.some(r=>r.includes(0));
const Z=n=>new Uint8Array(n).fill(1);
function G(g,P,t,a,b){let{W,H,r,c}=P,u=true;while(u){u=false;for(let y=0;y<H;y++){if(!a[y])continue;a[y]=0;if(!g[y].includes(0))continue;if(++t.w>t.b)return"stuck";let s=L(g[y],r[y]);if(!s)return"contradiction";for(let x=0;x<W;x++)if(!g[y][x]&&s[x])g[y][x]=s[x],b[x]=u=1}for(let x=0;x<W;x++){if(!b[x])continue;b[x]=0;if(!g.some(q=>!q[x]))continue;if(++t.w>t.b)return"stuck";let s=L(g.map(q=>q[x]),c[x]);if(!s)return"contradiction";for(let y=0;y<H;y++)if(!g[y][x]&&s[y])g[y][x]=s[y],a[y]=u=1}}if(!K(g))return"stuck";return V(g,P)?"solved":"contradiction"}
function M(l,c){let r=[],n=0;for(let v of l)v===1?n++:n&&(r.push(n),n=0);n&&r.push(n);return r+""===c+""}
function V(g,P){let{r,c}=P;return g.every((q,y)=>M(q,r[y]))&&c.every((q,x)=>M(g.map(w=>w[x]),q))}
function T(g,P,t,y,x,v){let n=C(g);n[y][x]=v;let a=new Uint8Array(P.H),b=new Uint8Array(P.W);a[y]=b[x]=1;return[n,G(n,P,t,a,b)]}
function B(g,P,t){let{W,H}=P,s=G(g,P,t,Z(H),Z(W));if(s!=="stuck")return s;let m=true;while(m){m=false;for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(g[y][x])continue;if(t.w>t.b)return"stuck";let[g1,s1]=T(g,P,t,y,x,1);if(s1==="solved")return Y(g,g1),"solved";let[g2,s2]=T(g,P,t,y,x,-1);if(t.w>t.b)return"stuck";if(s2==="solved"&&s1==="contradiction")return Y(g,g2),"solved";if(s1==="contradiction"&&s2==="contradiction")return"contradiction";let h=0;if(s1==="contradiction")Y(g,g2),h=1;else if(s2==="contradiction")Y(g,g1),h=1;else{for(let j=0;j<H;j++)for(let k=0;k<W;k++)if(!g[j][k]&&g1[j][k]&&g1[j][k]===g2[j][k])g[j][k]=g1[j][k],h=1;if(h){let q=G(g,P,t,Z(H),Z(W));if(q!=="stuck")return q}}if(h)m=true}}return K(g)?"solved":"stuck"}
function N(g,P){let{W,H}=P,q=null,n=1/0;for(let y=0;y<H;y++){let m=g[y].filter(v=>!v).length;if(m&&m<n)n=m,q=[g[y].indexOf(0),y]}for(let x=0;x<W;x++){let m=g.filter(r=>!r[x]).length;if(m&&m<n)n=m,q=[x,g.findIndex(r=>!r[x])]}return q}
function D(g,P,t){let s=B(g,P,t);if(t.w>t.b||s==="contradiction")return null;if(s==="solved")return g;let c=N(g,P);if(!c)return null;let[bx,by]=c;for(let v of[1,-1]){let n=C(g);n[by][bx]=v;let r=D(n,P,t);if(r||t.w>t.b)return r}return null}
function U({W,H}){let m=W>H?W:H;return m<=30?2e4:m<=50?15e4:3e4}
function S(P){let g=[...Array(P.H)].map(()=>new Int8Array(P.W)),t={w:0,b:U(P)};return D(g,P,t)??g}
const J=l=>l.split(/\s+/).map(Number).filter(Boolean);
for(let d of e(I).sort()){let l=f(I+"/"+d+"/puzzle.txt","utf8").split("\n"),[W,H]=l[0].split(" ").map(Number),P={W,H,r:l.slice(1,1+H).map(J),c:l.slice(1+H,1+H+W).map(J)},g=S(P),o=g.map(r=>[...r].map(v=>v>0?"#":".").join("")).join("\n")+"\n";a(O+"/"+d,{recursive:true});h(O+"/"+d+"/solution.txt",o)}
