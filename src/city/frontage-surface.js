// Survey foreground only (bit 3). Reuse the far-wall noise samples and
// filtered masks. Architectural sizes are in the facade shader's bay frame.
export const SURVEY_PLASTER=`
#if QL>0
if((fl&8)!=0 && vU.y>=1. && max(abs(dX.x)+abs(dY.x),abs(dX.y)+abs(dY.y))<.28){
 vec2 fw=max(abs(dX)+abs(dY),vec2(.002));
 float detail=1.-smoothstep(.045,.28,max(fw.x,fw.y));
 vec2 pos=fract(vU)*m;
 float edge=min(pos.x,m.x-pos.x);
 vec3 house=fh3(vec2(sd,sd*1.7),3.);
 // Water runs down the jambs. A narrow line marks drying plaster.
 float jamb=abs(edge-(m.x*.5-mix(.42,.60,house.x)));
 float damp=smoothstep(.32,.83,st*.7+n1.b*.3);
 float run=(1.-smoothstep(0.,.33,jamb))*(1.-smoothstep(.08,.92,pos.y));
 c.rgb*=1.-detail*(.14*damp+.37*run*(.24+damp));
 if((sn&7)<2){
  vec3 limestone=mix(vec3(.64,.53,.39),vec3(.74,.70,.59),house.z)*(.86+.23*n1.r);
  // Timber casements and shutters are smooth. Do not light them with
  // the brick relief from behind the opening, especially on raking views.
  float halfWindow=min(mix(.42,.60,house.x),m.x*.5-.3);
  float y0=mix(.72,.98,house.y),y1=y0+mix(1.4,1.85,house.z);
  float x=abs(pos.x-m.x*.5);
  float arch=(sn&7)==1?halfWindow*.75*(1.-sqrt(max(0.,1.-pow(min(1.,x/max(.01,halfWindow)),2.)))):0.;
  float surround=house.x>.8?.03:.15;
  float casing=fbx(x,-.5,halfWindow+surround,fw.x)*fbx(pos.y,y0-.08,y1+surround-arch,fw.y);
  if(house.x<.42&&m.x*.5>halfWindow*2.)
   casing=max(casing,fbx(x,halfWindow,halfWindow*2.,fw.x)*fbx(pos.y,y0,y1,fw.y));
  d.xy=mix(d.xy,vec2(.5),detail*casing*.97);
  // Recessed joints in alternating rusticated piers.
  float joint=abs(fract(pos.y*2.5)-.5)*.4;
  float pier=house.x>.48?fbx(edge,-.4,.12+.035*step(.5,fract(pos.y*1.25)),fw.x):0.;
  float groove=fbx(joint,-.1,.014,fw.y);
  float lip=fbx(pos.y,.18,.245,fw.y);
  float bevel=fbx(pos.y,.24,.28,fw.y);
  c.rgb=mix(c.rgb,limestone*(.9-.45*groove),pier*detail*.75);
  c.rgb*=1.-.38*detail*fbx(pos.y,.136,.19,fw.y);
  c.rgb=mix(c.rgb,limestone*(.82+bevel*.34),detail*min(1.,lip+bevel));
  // Relief on the outside of each pier and the upper arris.
  d.xy+=detail*vec2(sign(pos.x-m.x*.5)*pier*.09,.16*(bevel-lip));
 }
}
#endif
`;

// Simulate a reflected roofline in the upper glazing. Work in diffuse
// colour so the existing sunlight and night exposure still control it.
export const SURVEY_PANES=`
#if QL>0
if((fl&8)!=0 && vU.y>=1. && gl>.001){
 float closePane=1.-smoothstep(.055,.29,max(w.x,w.y));
 float grazing=1.-clamp(-dot(vd,Nw),0.,1.);
 float across=dot(vd,T)*8.+sd+tl.x*.1;
 float elevation=vd.y+tl.y*.045;
 float roof=.16+.15*fract(floor(across)*.731);
 float sky=smoothstep(roof-.04,roof+.02,elevation);
 vec3 reflection=mix(vec3(.12,.10,.085),vec3(.22,.34,.46),sky);
 float drape=.5+.5*cos(vU.x*71.+sd);
 float rib=mix(.92,1.08,drape)*(1.-smoothstep(.03,.09,w.x));
 c.rgb*=1.+gl*closePane*(rib-.98)*(1.-smoothstep(.025,.045,w.x));
 c.rgb=mix(c.rgb,reflection,gl*closePane*min(.76,.18+.32*sky+.3*grazing));
}
#endif
`;
