/* FAG/INA rulman yatak gövdeleri: Schaeffler ana/ab measürleriyle flanşlı ve iki parçalı gövde çizimi.
   Yazılan her ölçü ctx.data içindeki ürün katalog değeridir; eksik oranlar çizime yazılmaz. */
(function(){
var L='#16203a',HT='#9aa6bd',VW=460;
function nz(s){return String(s||'').replace(/[ıİi]/g,'I').replace(/[şŞ]/g,'S').replace(/[ğĞ]/g,'G').replace(/[üÜ]/g,'U').replace(/[öÖ]/g,'O').replace(/[çÇ]/g,'C').toUpperCase()}
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function pth(d,fill,w){return '<path d="'+d+'" fill="'+(fill||'none')+'" stroke="'+L+'" stroke-width="'+(w||1.5)+'" stroke-linejoin="round"/>'}
function ln(x1,y1,x2,y2,w,ex){return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+L+'" stroke-width="'+(w||1.3)+'"'+(ex||'')+'/>'}
function ci(x,y,r,fill,w){return '<circle cx="'+x+'" cy="'+y+'" r="'+Math.max(r,.6)+'" fill="'+(fill||'none')+'" stroke="'+L+'" stroke-width="'+(w||1.3)+'"/>'}
function cl(x1,y1,x2,y2){return ln(x1,y1,x2,y2,.6,' stroke-dasharray="10 3 2 3" opacity=".7"')}
function dm(id,x1,y1,x2,y2,t,vert){var s='<g class="hl" data-k="'+id+'"><line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="{{DIM}}" stroke-width="1" marker-start="url(#{{ID}}a)" marker-end="url(#{{ID}}a)"/>';
 var tx=(x1+x2)/2,ty=(y1+y2)/2;if(vert){tx=x1+13;s+='<text x="'+tx+'" y="'+ty+'" fill="{{DIM}}" font-size="12" font-weight="700" text-anchor="middle" transform="rotate(-90 '+tx+' '+ty+')" paint-order="stroke" stroke="#fff" stroke-width="3">'+t+'</text>'}
 else s+='<text x="'+tx+'" y="'+(ty-4)+'" fill="{{DIM}}" font-size="12" font-weight="700" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="3">'+t+'</text>';
 return s+'</g>'}
function ex(x1,y1,x2,y2){return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="{{DIM}}" stroke-width=".6" opacity=".65"/>'}
function ttl(x,y,t){return '<text x="'+x+'" y="'+y+'" fill="{{DIM}}" font-size="10" letter-spacing="1.4" text-anchor="middle" opacity=".75">'+t+'</text>'}
function finish(body,vh,id,dim){var defs='<defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0,1.2 L10,5 L0,8.8z" fill="'+dim+'"/></marker></defs>';
 return ('<svg viewBox="0 0 '+VW+' '+vh+'" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg" font-family="inherit">'+defs+body+'</svg>').replace(/\{\{DIM\}\}/g,dim).replace(/\{\{ID\}\}/g,id)}
function keyarr(z,list){var o=[];list.forEach(function(q){if(z[q[0]]>0)o.push({k:q[0],l:q[1],v:f(z[q[0]])+' mm'})});return o}
/* üç delikli üçgen flanşlı gövde */
function flans(z,id,dim){
 var d=z.d||z.d1,D=z.D,a=z.a,h1=z.h1,h=z.h,m=z.m,c=z.c||0,g=z.g2||(c+(z.g4||0));if(!(d>0&&D>0&&a>0&&h1>0&&h>0&&m>0&&g>0))return null;
 var s=Math.min(190/a,165/h1,105/g),cx=120,yb=205,cy=yb-h*s,aw=a/2*s,H=h1*s,R=D/2*s,rd=d/2*s,rm=m/2*s,body='',keys=[];
 body+=pth('M'+(cx-aw)+','+yb+' Q'+cx+','+(yb+H*.08)+' '+(cx+aw)+','+yb+' L'+(cx+aw*.48)+','+(yb-H*.55)+' Q'+cx+','+(yb-H*1.08)+' '+(cx-aw*.48)+','+(yb-H*.55)+' Z','#fff',1.7);
 body+=ci(cx,cy,R,'url(#'+id+'h)',1.5)+ci(cx,cy,rd,'#fff',1.6);
 [90,210,330].forEach(function(q){var an=q*Math.PI/180,x=cx+rm*Math.cos(an),y=cy+rm*Math.sin(an);body+=ci(x,y,Math.max(3.5,m*s*.035),'#fff',1.2)+cl(x-6,y,x+6,y)+cl(x,y-6,x,y+6)});
 body+=cl(cx-aw-8,cy,cx+aw+8,cy)+cl(cx,yb-H-8,cx,yb+8);
 /* yan görünüş: flanş plakası + gövde boşluğu */
 var x0=290,x1=x0+c*s,x2=x0+g*s,yc=cy;
 body+=pth('M'+x0+','+(yc-H/2)+'L'+x1+','+(yc-H/2)+'L'+x1+','+(yc+R*1.18)+'L'+x2+','+(yc+R*1.18)+'L'+x2+','+(yc-R*1.18)+'L'+x1+','+(yc-R*1.18)+'L'+x1+','+(yc+H/2)+'L'+x0+','+(yc+H/2)+'Z','url(#'+id+'h)',1.6);
 body+=pth('M'+x1+','+(yc-rd)+'L'+x2+','+(yc-rd)+'L'+x2+','+(yc+rd)+'L'+x1+','+(yc+rd)+'Z','#fff',1.1)+cl(x0-8,yc,x2+8,yc);
 body+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl((x0+x2)/2,14,'YAN GÖRÜNÜŞ');
 var o=ex(cx-aw,yb,cx-aw,yb+22)+ex(cx+aw,yb,cx+aw,yb+22)+dm('a',cx-aw,yb+18,cx+aw,yb+18,f(a));
 o+=ex(cx+aw*.45,yb-H,cx+aw+18,yb-H)+ex(cx+aw,yb,cx+aw+18,yb)+dm('h1',cx+aw+14,yb-H,cx+aw+14,yb,f(h1),1);
 o+=ex(cx-aw*.55,cy,cx-aw-18,cy)+ex(cx-aw,yb,cx-aw-18,yb)+dm('h',cx-aw-15,yb,cx-aw-15,cy,f(h),1);
 o+=dm('m',cx-rm,cy+rm*.7,cx+rm,cy+rm*.7,'ø'+f(m));
 o+=dm('D',cx-R,cy-R*.45,cx+R,cy-R*.45,'ø'+f(D));
 o+=dm(z.d?'d':'d1',x2+12,yc-rd,x2+12,yc+rd,'ø'+f(d),1);
 if(c>0)o+=dm('c',x0,yb+18,x1,yb+18,f(c));if(z.g2)o+=dm('g2',x0,yb+32,x2,yb+32,f(z.g2));else if(z.g4)o+=dm('g4',x1,yb+18,x2,yb+18,f(z.g4));
 body+=o;
 var ks=keyarr(z,[['d','Mil Çapı (d)'],['d1','Mil Çapı (d1)'],['D','Rulman Dış Çapı / Yuva (D)'],['a','Flanş Genişliği (a)'],['h1','Flanş Yüksekliği (h1)'],['h','Mil Ekseni Yüksekliği (h)'],['m','Bağlantı Delik Bölüm Dairesi (m)'],['c','Flanş Kalınlığı (c)'],['g2','Kapaklı Toplam Genişlik (g2)'],['g4','Flanş - Rulman Yuvası Mesafesi (g4)']]);
 return {svg:finish(body,240,id,dim),keys:ks};
}
/* iki parçalı ayaklı gövde (SNV/SNS/SES) */
function blok(z,id,dim){
 var a=z.a,b=z.b,g=z.g,h=z.h,h1=z.h1,m=z.m,D=z.D,u=z.u||0;if(!(a>0&&g>0&&h>0&&h1>0&&m>0&&D>0))return null;
 var s=Math.min(190/a,165/h1,115/g),cx=118,yb=206,cy=yb-h*s,aw=a/2*s,R=D/2*s,H=h1*s,body='';
 body+=pth('M'+(cx-aw)+','+yb+'L'+(cx+aw)+','+yb+'L'+(cx+aw)+','+(yb-H*.22)+'L'+(cx+R*1.15)+','+(yb-H*.42)+'Q'+(cx+R*1.15)+','+(cy-R)+' '+cx+','+(cy-R)+'Q'+(cx-R*1.15)+','+(cy-R)+' '+(cx-R*1.15)+','+(yb-H*.42)+'L'+(cx-aw)+','+(yb-H*.22)+'Z','#fff',1.7);
 body+=ci(cx,cy,R,'url(#'+id+'h)',1.5)+ci(cx,cy,R*.72,'none',.8);
 [-1,1].forEach(function(q){var x=cx+q*m/2*s,r=Math.max(3,(u||a*.07)/2*s);body+=ci(x,yb-H*.11,r,'#fff',1.2)+cl(x-r-5,yb-H*.11,x+r+5,yb-H*.11)+cl(x,yb-H*.11-r-5,x,yb-H*.11+r+5)});
 body+=cl(cx-aw-8,cy,cx+aw+8,cy)+cl(cx,yb-H-8,cx,yb+8);
 var x0=292,x1=x0+g*s,bw=(b||g)/2*s;
 body+=pth('M'+x0+','+(cy-R*1.05)+'L'+x1+','+(cy-R*1.05)+'L'+x1+','+yb+'L'+x0+','+yb+'Z','url(#'+id+'h)',1.6);
 body+=pth('M'+x0+','+(cy-R*.62)+'L'+x1+','+(cy-R*.62)+'L'+x1+','+(cy+R*.62)+'L'+x0+','+(cy+R*.62)+'Z','#fff',1.1)+cl(x0-8,cy,x1+8,cy);
 body+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl((x0+x1)/2,14,'YAN GÖRÜNÜŞ');
 var o=ex(cx-aw,yb,cx-aw,yb+22)+ex(cx+aw,yb,cx+aw,yb+22)+dm('a',cx-aw,yb+18,cx+aw,yb+18,f(a));
 o+=ex(cx+aw,yb,cx+aw+18,yb)+ex(cx,yb-H,cx+aw+18,yb-H)+dm('h1',cx+aw+14,yb-H,cx+aw+14,yb,f(h1),1);
 o+=ex(cx-aw,cy,cx-aw-18,cy)+ex(cx-aw,yb,cx-aw-18,yb)+dm('h',cx-aw-15,yb,cx-aw-15,cy,f(h),1);
 o+=dm('m',cx-m/2*s,yb+34,cx+m/2*s,yb+34,f(m));
 o+=dm('D',cx-R,cy-R*.42,cx+R,cy-R*.42,'ø'+f(D));
 o+=dm('g',x0,yb+18,x1,yb+18,f(g));if(u>0)o+=dm('u',cx+m/2*s-u/2*s,yb-H*.11-13,cx+m/2*s+u/2*s,yb-H*.11-13,'ø'+f(u));
 body+=o;
 var ks=keyarr(z,[['d','Mil Çapı (d)'],['D','Rulman Dış Çapı / Yuva (D)'],['a','Toplam Uzunluk (a)'],['g','Toplam Genişlik (g)'],['h1','Toplam Yükseklik (h1)'],['h','Mil Ekseni Yüksekliği (h)'],['m','Cıvata Aralığı (m)'],['u','Cıvata Deliği (u)'],['b','Taban Genişliği (b)'],['c','Taban Kalınlığı (c)']]);
 return {svg:finish(body,240,id,dim),keys:ks};
}
(window.YDRAW=window.YDRAW||{}).govde={
 match:function(ctx){var t=nz(ctx.title),z=ctx.data||{};if(!/RULMAN YATAG|YATAK GOVDESI|FLANSLI RULMAN YATAK|YATAK UNITESI/.test(t))return false;if(/YATAKLI RULMAN/.test(t)&&!/GOVDE/.test(t))return false;return !!(z.a>0&&z.h1>0&&z.h>0&&z.D>0&&(z.g>0||z.g2>0||z.g4>0))},
 draw:function(ctx,opt){var z=ctx.data||{},id=(opt&&opt.id)||'gv',dim=(opt&&opt.dim)||'#0a2350';var r=(z.b>0&&z.g>0)?blok(z,id,dim):flans(z,id,dim);if(!r||/NaN|undefined|Infinity/.test(r.svg))return null;return r}
};
})();
