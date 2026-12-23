export const VERTEX = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

/** Bends light around a black hole (Schwarzschild), then shades the disk where rays cross it. */
export const TRACE = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform vec2 uCenter;uniform vec2 uPointer;
uniform float uPhase,uInc,uDist,uRoll,uLens,uFeed,uScale;
uniform vec2 uRings[4];uniform vec2 uJitter;uniform float uSeed,uBlend;uniform sampler2D uPrev;
out vec4 outColor;
const float TAU=6.2831853,RI=3.,RO=13.5,LOOP=5.;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 float a=mod(i.x,per),b=mod(i.x+1.,per);
 return mix(mix(h(vec2(a,i.y)),h(vec2(b,i.y)),f.x),mix(h(vec2(a,i.y+1.)),h(vec2(b,i.y+1.)),f.x),f.y);}
float fbm(vec2 p,float per){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p,per);p=vec2(p.x*2.,p.y*2.1+7.3);per*=2.;a*=.54;}return s;}
float flow(float r,float a,float t,float seed){
 float aa=(a+5.2*pow(r,-1.5)*t*2.4)/TAU;
 return fbm(vec2(aa*9.,r*2.6+seed),9.)*.62+fbm(vec2(aa*4.,r*7.5+seed*3.1),4.)*.55;}
vec4 disk(vec3 p,vec3 rd){
 float r=length(p.xz);if(r<RI||r>RO)return vec4(0.);
 float a=atan(p.z,p.x),k=uPhase,k2=fract(k+.5);
 float w1=1.-abs(2.*k-1.);
 float d=flow(r,a,(k-.5)*LOOP,3.)*w1+flow(r,a,(k2-.5)*LOOP,41.)*(1.-w1);
 d=smoothstep(.34,.86,d);
 float x=(r-RI)/(RO-RI),env=smoothstep(0.,.05,x)*pow(1.-x,1.55);
 vec3 vel=normalize(vec3(p.z,0.,-p.x));float beta=.62*inversesqrt(r/RI);
 float g=sqrt(1.-beta*beta)/(1.-beta*dot(vel,-rd));g*=sqrt(max(0.,1.-1./r));
 float ring=0.;for(int i=0;i<4;i++){float q=(r-uRings[i].x)/(.35+.05*r);ring+=uRings[i].y*exp(-q*q);}
 float lit=pow(g,2.7)*(env*(.12+1.75*d)*(1.+uFeed*.45)+ring*(.35+d));
 float temp=clamp((1.-x)*.9*g+ring*.35+uFeed*.12,0.,1.5);
 vec3 c=mix(vec3(.85,.20,.045),vec3(1.,.56,.22),smoothstep(.12,.55,temp));
 c=mix(c,vec3(1.,.87,.70),smoothstep(.5,.95,temp));
 c=mix(c,vec3(.80,.90,1.),smoothstep(.95,1.35,temp));
 return vec4(c*lit*1.25,clamp(env*(.35+1.5*d)+ring*.4,0.,.94));}
vec3 sky(vec3 d){vec3 c=vec3(0.);
 for(int l=0;l<2;l++){float s=46.+float(l)*42.;vec3 q=d*s,i=floor(q);float r=h3(i+float(l)*17.);
  if(r>.98){vec3 o=vec3(h3(i+1.7),h3(i+5.1),h3(i+9.4))*.6+.2;float m=length(q-i-o);
   c+=exp(-m*m*70.)*(r-.98)*38.*mix(vec3(1.,.8,.62),vec3(.7,.85,1.),h3(i+3.3));}}
 return c;}
void main(){
 vec2 uv=(gl_FragCoord.xy+uJitter-.5*uRes)/uScale;
 vec2 pd=uv-uPointer;float pr=dot(pd,pd);
 uv-=pd*uLens*.0042/(pr+.006);
 uv-=uCenter;
 uv=mat2(cos(uRoll),-sin(uRoll),sin(uRoll),cos(uRoll))*uv;
 vec3 ro=uDist*vec3(0.,sin(uInc),cos(uInc)),f=normalize(-ro),s=normalize(cross(f,vec3(0.,1.,0.))),u=cross(s,f);
 vec3 v=normalize(f*1.62+uv.x*s+uv.y*u),p=ro;
 vec3 hv=cross(p,v);float h2=dot(hv,hv);
 float b=dot(p,v),disc=b*b-dot(p,p)+324.;
 vec3 col=vec3(0.);float tr=1.;bool cap=false;
 if(disc>0.){
  p+=v*max(0.,-b-sqrt(disc));
  p+=v*h(gl_FragCoord.xy+uSeed)*.12;
  for(int i=0;i<150;i++){
   float r=length(p);if(r<1.){cap=true;break;}if(r>18.5&&dot(p,v)>0.)break;
   float dt=clamp(.085*r,.035,1.1);if(abs(p.y)<.8&&r<15.)dt=min(dt,.16+.03*r);
   vec3 ac=-1.5*h2*p/pow(r,5.),vn=v+ac*dt,pn=p+(v+ac*dt*.5)*dt;
   if(p.y*pn.y<0.){vec3 q=mix(p,pn,p.y/(p.y-pn.y));vec4 d=disk(q,normalize(v));col+=tr*d.rgb;tr*=1.-d.a;}
   float rr=length(p.xz);
   if(rr<RO&&rr>2.6)col+=tr*exp(-abs(p.y)*7.)*pow(max(0.,1.-(rr-2.6)/(RO-2.6)),2.5)*dt*vec3(1.,.5,.2)*.028*(1.+uFeed);
   p=pn;v=vn;if(tr<.02)break;}
 }
 if(!cap)col+=tr*sky(normalize(v));
 col=min(col/(1.+col*.12),vec3(60.));
 // Each frame samples a different spot in the pixel; averaging them smooths the photon ring.
 vec3 old=texelFetch(uPrev,ivec2(gl_FragCoord.xy),0).rgb;
 outColor=vec4(uBlend<1.?mix(old,col,uBlend):col,1.);}`;

export const BLOOM = `#version 300 es
precision highp float;uniform sampler2D uTex;uniform vec2 uRes;out vec4 outColor;
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 b=vec3(0.);float w=0.;
 for(int i=0;i<44;i++){float a=float(i)*2.39996,r=sqrt(float(i)+.5)*.019,k=exp(-float(i)*.07);
  b+=max(texture(uTex,u+vec2(cos(a)*uRes.y/uRes.x,sin(a))*r).rgb-.35,0.)*k;w+=k;}
 outColor=vec4(b/w,1.);}`;

export const COMPOSITE = `#version 300 es
precision highp float;uniform sampler2D uTex,uBloom;uniform vec2 uRes;uniform float uExposure;out vec4 outColor;
void main(){vec2 u=gl_FragCoord.xy/uRes;
 vec3 c=(texture(uTex,u).rgb+texture(uBloom,u).rgb*.65)*uExposure;
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.05));
 c=c*.955+vec3(.039,.031,.029);
 float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);
 outColor=vec4(c+(g-.5)/255.,1.);}`;
