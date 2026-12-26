// XPBD cloth drape. stdin: binary. see sim.py
#include <cstdio>
#include <cmath>
#include <vector>
#include <algorithm>
#include <unordered_map>
using namespace std;typedef float f;struct V{f x,y,z;};
static V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}static V operator*(V a,f s){return{a.x*s,a.y*s,a.z*s};}static f dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
template<class T>vector<T> rd(int n){vector<T>v(n);if(n&&fread(v.data(),sizeof(T),n,stdin)!=(size_t)n){fprintf(stderr,"short read\n");exit(1);}return v;}
int main(){auto H=rd<int>(4);int n=H[0],nb=H[1],nc=H[2];auto P=rd<f>(7);// gravity, friction, frames, substeps, wind, damp, selfR
 auto x=rd<V>(n);auto w=rd<f>(n);auto thick=rd<f>(n);auto maxd=rd<f>(n);auto goal=rd<f>(n);auto bp=rd<V>(nb),bn=rd<V>(nb);struct C{int a,b;f L,al;};auto c=rd<C>(nc);
 const f G=.02f;auto key=[&](int i,int j,int k){return((long long)(i+512))<<40|((long long)(j+512))<<20|(k+512);};unordered_map<long long,vector<int>>g;for(int i=0;i<nb;i++)g[key(floor(bp[i].x/G),floor(bp[i].y/G),floor(bp[i].z/G))].push_back(i);
 auto p=x,v=x,x0=x;for(auto&q:v)q={0,0,0};vector<int>near(n,-1);
 unsigned s=1;for(int i=nc-1;i>0;i--){s=s*1664525u+1013904223u;swap(c[i],c[s%(i+1)]);}
 int F=(int)P[2],S=(int)P[3];f h=1.f/60/S;
 auto find=[&](int i){V q=x[i];int I=floor(q.x/G),J=floor(q.y/G),K=floor(q.z/G);f best=1e9;int b=-1;for(int r=1;r<=4&&b<0;r++)for(int a=-r;a<=r;a++)for(int e=-r;e<=r;e++)for(int d=-r;d<=r;d++){auto it=g.find(key(I+a,J+e,K+d));if(it==g.end())continue;for(int m:it->second){V u=q-bp[m];f D=dot(u,u);if(D<best){best=D;b=m;}}}near[i]=b;};
 // local contact plane blended over the closest sample and its projection
 vector<V>lam(0);const f SR=P[6];
 for(int fr=0;fr<F;fr++){f grav=P[0];for(int i=0;i<n;i++)find(i);
  // self collision pairs (coarse): point-point repulsion
  vector<pair<int,int>>sp;if(SR>0&&fr>F/4){unordered_map<long long,vector<int>>sg;for(int i=0;i<n;i++)sg[key(floor(x[i].x/SR),floor(x[i].y/SR),floor(x[i].z/SR))].push_back(i);for(auto&kv:sg){int I=(int)(kv.first>>40)-512,J=(int)((kv.first>>20)&0xfffff)-512,K=(int)(kv.first&0xfffff)-512;for(int a=0;a<=1;a++)for(int e=(a?-1:0);e<=1;e++)for(int d=((a||e)?-1:0);d<=1;d++){auto it=sg.find(key(I+a,J+e,K+d));if(it==sg.end())continue;for(int m:kv.second)for(int q:it->second)if((a||e||d||m<q)){V r0=x0[m]-x0[q];if(dot(r0,r0)<SR*SR*2.6f)continue;V r=x[m]-x[q];if(dot(r,r)<SR*SR)sp.push_back({m,q});}}}}
  f damp=fr>F*3/4?.97f:P[5];
  for(int ss=0;ss<S;ss++){for(int i=0;i<n;i++){if(w[i]<=0){p[i]=x[i];continue;}v[i].y-=grav*h;v[i]=v[i]*damp;f sp2=dot(v[i],v[i]);if(sp2>4)v[i]=v[i]*(2/sqrtf(sp2));p[i]=x[i]+v[i]*h;}
   for(auto&k:c){V d=p[k.b]-p[k.a];f L=sqrtf(dot(d,d))+1e-9f,W=w[k.a]+w[k.b];if(W<=0)continue;f la=(L-k.L)/(W+k.al/(h*h))/L;p[k.a]=p[k.a]+d*(la*w[k.a]);p[k.b]=p[k.b]-d*(la*w[k.b]);}
   for(auto&q:sp){V d=p[q.second]-p[q.first];f L=sqrtf(dot(d,d))+1e-9f;if(L<SR){f k=(L-SR)/L*.25f;p[q.first]=p[q.first]+d*k;p[q.second]=p[q.second]-d*k;}}
   for(int i=0;i<n;i++){if(w[i]<=0)continue;int b=near[i];if(b>=0){V u=p[i]-bp[b];f d=dot(u,bn[b]);V tn=u-bn[b]*d;f tl=dot(tn,tn);if(d<thick[i]&&tl<.0016f){p[i]=p[i]+bn[b]*(thick[i]-d);V m=p[i]-x[i];V t=m-bn[b]*dot(m,bn[b]);p[i]=p[i]-t*P[1];}else if(d>maxd[i])p[i]=p[i]-bn[b]*((d-maxd[i])*.5f);}
    if(goal[i]>0)p[i]=p[i]+(x0[i]-p[i])*goal[i];}
   for(int i=0;i<n;i++){v[i]=(p[i]-x[i])*(1/h);x[i]=p[i];}}}
 fwrite(x.data(),sizeof(V),n,stdout);}
