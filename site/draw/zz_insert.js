/* ISO 1832 değişebilir kesici uç kodları: şekil, boşluk açısı ve köşe radyüsü standart koddan okunur. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function nz(s){return String(s==null?'':s).replace(/[İIı]/g,'i').toLowerCase().replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/\s+/g,' ').replace(/^ | $/g,'')}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function txt(x,y,s,dim,anc,size){return '<text x="'+x+'" y="'+y+'" fill="'+dim+'" font-size="'+(size||11)+'" font-weight="700" text-anchor="'+(anc||'middle')+'" font-family="inherit" stroke="#fff" stroke-width="3" paint-order="stroke">'+esc(s)+'</text>'}
function poly(cx,cy,R,shape){var pts=[],i,n,a;if(shape=='R')return '<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#INSH)" stroke="'+L+'" stroke-width="1.8"/>';n=shape=='T'?3:shape=='S'||shape=='C'||shape=='D'||shape=='V'?4:6;for(i=0;i<n;i++){a=-Math.PI/2+i*Math.PI*2/n;if(shape=='C'||shape=='D'||shape=='V'){var sy=shape=='V'?.55:shape=='D'?.7:.82;pts.push((cx+Math.cos(a)*R).toFixed(1)+','+(cy+Math.sin(a)*R*sy).toFixed(1))}else pts.push((cx+Math.cos(a)*R*.92).toFixed(1)+','+(cy+Math.sin(a)*R*.92).toFixed(1))}return '<polygon points="'+pts.join(' ')+'" fill="url(#INSH)" stroke="'+L+'" stroke-width="1.8" stroke-linejoin="round"/>'}
function shapeInfo(c){return {C:'80° Eşkenar Dörtgen',D:'55° Eşkenar Dörtgen',S:'90° Kare',T:'60° Üçgen',V:'35° Eşkenar Dörtgen',W:'80° Trigon',R:'Yuvarlak'}[c]}
function match(ctx){if(!ctx||!ctx.title)return false;var t=String(ctx.title).toUpperCase(),a=nz((ctx.crumbs||[]).join(' ')+' '+ctx.title);return /\b(CCMT|CCGT|CNMG|CNGG|DCMT|DCGT|DNMG|SCMT|SNMG|TCMT|TCGT|TNMG|TPGT|TPMR|VBMT|VCMT|VNMG|WNMG)\s*-?\s*[0-9T]{4,6}\b/.test(t)&&/uc|insert|torna/.test(a)}
function draw(ctx,opt){if(!match(ctx))return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=String(opt.id||'zi').replace(/[^a-zA-Z0-9_-]/g,''),T=String(ctx.title).toUpperCase(),m=T.match(/\b(CCMT|CCGT|CNMG|CNGG|DCMT|DCGT|DNMG|SCMT|SNMG|TCMT|TCGT|TNMG|TPGT|TPMR|VBMT|VCMT|VNMG|WNMG)\s*-?\s*([0-9T]{4,6})\b/);if(!m)return null;
 var fam=m[1],num=m[2],sh=fam[0],cl=fam[1],clmap={A:3,B:5,C:7,D:15,E:20,F:25,G:30,N:0,P:11},radCode=num.slice(-2),rad=/^\d\d$/.test(radCode)?(+radCode/10):NaN,shape=shapeInfo(sh),g=[],cx=142,cy=112,R=67;
 g.push('<svg viewBox="0 0 460 230" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern></defs>');
 var body=poly(cx,cy,R,sh).replace(/id="INSH"/g,'id="'+id+'h"').replace('url(#INSH)','url(#'+id+'h)');
 g.push(body+'<circle cx="'+cx+'" cy="'+cy+'" r="18" fill="#fff" stroke="'+L+'" stroke-width="1.4"/><circle cx="'+cx+'" cy="'+cy+'" r="8" fill="none" stroke="'+L+'" stroke-width=".9" opacity=".55"/>');
 g.push('<line x1="'+(cx-R-14)+'" y1="'+cy+'" x2="'+(cx+R+14)+'" y2="'+cy+'" stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".6"/><line x1="'+cx+'" y1="'+(cy-R-14)+'" x2="'+cx+'" y2="'+(cy+R+14)+'" stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".6"/>');
 var rows=[['ISO Kodu',fam+' '+num],['Şekil',shape],['Boşluk Açısı',clmap[cl]!=null?clmap[cl]+'°':cl]];if(rad>=0)rows.push(['Köşe Radyüsü',String(rad).replace('.',',')+' mm']);
 var x=282,y=62;g.push('<rect x="268" y="40" width="164" height="132" rx="7" fill="none" stroke="'+L+'" opacity=".45"/>');for(var i=0;i<rows.length;i++){g.push(txt(x,y,rows[i][0]+':',dim,'start',10)+txt(x+374,y,rows[i][1],dim,'end',10));y+=29}
 g.push(txt(142,211,'DEĞİŞEBİLİR UÇ · ISO 1832',dim,'middle',10)+'</svg>');
 var keys=[{k:'kod',l:'ISO Uç Kodu',v:fam+' '+num},{k:'shape',l:'Uç Şekli',v:shape},{k:'clr',l:'Boşluk Açısı',v:clmap[cl]!=null?clmap[cl]+'°':cl}];if(rad>=0)keys.push({k:'rad',l:'Köşe Radyüsü',v:String(rad).replace('.',',')+' mm'});
 return {svg:g.join(''),keys:keys}}
Y['zz_insert']={match:match,draw:draw};
})();
