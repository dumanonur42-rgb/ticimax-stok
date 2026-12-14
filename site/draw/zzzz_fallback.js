/* Son çare: standart geometri modülüne girmeyen ürünler için ölçülü/teknik şematik görünüm.
   Yalnızca ürün verisinde bulunan değerleri gösterir; ölçü uydurmaz. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function nz(s){return String(s==null?'':s).replace(/[İIı]/g,'i').toLowerCase().replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/\s+/g,' ').replace(/^ | $/g,'')}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function trim(s,n){s=String(s||'').replace(/\s+/g,' ').replace(/^ | $/g,'');return s.length>n?s.slice(0,n-1)+'…':s}
function rows(ctx){var out=[],seen={},arr=(ctx.specs||[]).concat(ctx.onyazi||[]),i,l,n,v;
 for(i=0;i<arr.length&&out.length<6;i++){l=trim(arr[i].l,30);v=trim(arr[i].v,46);n=nz(l);
  if(!l||!v||seen[n+'|'+v])continue;
  if(/stok kodu|barkod|min\. siparis|fiyat|kategori/.test(n))continue;
  if(!/cap|capi|olcu|genislik|yukseklik|uzunluk|boy|dis|strok|volt|kapasite|hacim|agirlik|basinc|devir|sicaklik|malzeme|sertlik|profil|kanal|baglanti|mil|model|tip|seri|renk|tasima|tork|orani|adim|hatve|disli|modul|guc|akim|uyumlu|parca no|urun kodu/.test(n))continue;
  seen[n+'|'+v]=1;out.push({l:l,v:v});}
 if(ctx.title){var tt=String(ctx.title),ax=tt.match(/[Øø]\s*(\d+(?:[.,]\d+)?)\s*mm/i),ts=tt.match(/\b(\d+(?:\.\d+)?-\d+)\s*(\d+PR)?\b/i),dm=tt.match(/\b(\d+(?:[.,]\d+)?(?:\s*[xX×]\s*\d+(?:[.,]\d+)?)+)\s*mm\b/),ad=tt.match(/\((\d+)\s*adet\)/i),mt=tt.match(/\bM\d+(?:[.,]\d+)?(?:\s*x\s*\d+(?:[.,]\d+)?)?\b/i),hc=tt.match(/\b(\d+(?:[.,]\d+)?)\s*(ml|lt|l|kg|gr|g)\b/i),kp=tt.match(/^\s*(\d{3})\s+(.+kaplin(?:\s+lastiği)?)/i);if(dm)out.unshift({l:'Ölçü',v:dm[1].replace(/\s+/g,'')+' mm'});if(mt)out.unshift({l:'Diş/Ölçü',v:mt[0].replace(/\s+/g,' ')});if(ax)out.unshift({l:'Aks/Delik Çapı',v:ax[1].replace('.',',')+' mm'});if(ts)out.unshift({l:'Lastik Ölçüsü',v:ts[1]+(ts[2]?' '+ts[2]:'')});if(kp){out.unshift({l:'Kaplin Boyutu',v:kp[1]});out.push({l:'Kaplin Tipi',v:trim(kp[2],32)})}if(hc)out.unshift({l:/kg|gr|g/i.test(hc[2])?'Ambalaj Ağırlığı':'Hacim',v:hc[1].replace('.',',')+' '+hc[2].toUpperCase()});if(ad)out.push({l:'Set İçeriği',v:ad[1]+' adet'})}
 if(!out.length&&ctx.title)out.push({l:'Ürün',v:trim(ctx.title,48)});
 return out.slice(0,5)}
function metric(rows,re){for(var i=0;i<rows.length;i++)if(re.test(nz(rows[i].l)))return rows[i];return null}
function txt(ctx){return nz((ctx.crumbs||[]).join(' ')+' '+(ctx.title||''))}
function draw(ctx,opt){ctx=ctx||{};opt=opt||{};var rs=rows(ctx),dim=opt.dim||'#0a2350',id=String(opt.id||'yf').replace(/[^a-zA-Z0-9_-]/g,''),t=txt(ctx),fluid=/sprey|yag|gres|temizleyici|sivi|kimyasal|boya|sabitleyici|sivi conta/.test(t),round=/ring|pul|kece|conta|teker|rulman|mastar|o-ring|segman|salmastra/.test(t),tool=/kumpas|mikrometre|freze|matkap|uc |uclari|sentil|ray|kilavuz/.test(t);
 var g=[],cx=128,cy=108;function raw(x){g.push(x)}function ln(x1,y1,x2,y2,st){raw('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+(st||'')+'/>')}function text(x,y,s,anc,size){raw('<text x="'+x+'" y="'+y+'" fill="'+dim+'" font-size="'+(size||11)+'" font-weight="700" text-anchor="'+(anc||'middle')+'" font-family="inherit" stroke="#fff" stroke-width="3" paint-order="stroke">'+esc(s)+'</text>')}
 raw('<svg viewBox="0 0 460 230" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" fill="'+dim+'"/></marker></defs>');
 if(fluid){raw('<path d="M105 58h46v24c14 9 21 22 21 42v72c0 13-9 22-22 22h-44c-13 0-22-9-22-22v-72c0-20 7-33 21-42z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><rect x="111" y="38" width="34" height="20" rx="3" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>');ln(84,110,172,110,'stroke="'+L+'" stroke-width=".8" opacity=".45"')}
 else if(round){raw('<circle cx="'+cx+'" cy="'+cy+'" r="70" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><circle cx="'+cx+'" cy="'+cy+'" r="40" fill="#fff" stroke="'+L+'" stroke-width="1.5"/>');ln(cx-82,cy,cx+82,cy,'stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".7"');ln(cx,cy-82,cx,cy+82,'stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".7"')}
 else if(tool){raw('<rect x="48" y="92" width="164" height="32" rx="7" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/><rect x="66" y="100" width="70" height="16" rx="3" fill="#fff" stroke="'+L+'" stroke-width="1.1" opacity=".9"/>');ln(48,140,212,140,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"')}
 else{raw('<rect x="62" y="58" width="132" height="108" rx="9" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><rect x="82" y="78" width="92" height="68" rx="5" fill="#fff" stroke="'+L+'" stroke-width="1.2" opacity=".88"/>');ln(62,184,194,184,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"')}
 text(128,214,fluid?'TEKNİK ŞEMA · AMBALAJ':round?'TEKNİK ŞEMA · KESİT':tool?'TEKNİK ŞEMA · ÜRÜN':'TEKNİK ŞEMA', 'middle',10);
 var x=238,y=58,i,r,keys=[];raw('<rect x="226" y="38" width="210" height="152" rx="7" fill="none" stroke="'+L+'" stroke-width="1" opacity=".45"/>');
 for(i=0;i<rs.length;i++){r=rs[i];text(x,y,trim(r.l,22)+':','start',10);text(x+92,y,trim(r.v,24),'start',10);y+=26;keys.push({k:'p'+i,l:r.l,v:r.v})}
 raw('</svg>');return {svg:g.join(''),keys:keys}}
Y['zzzz_fallback']={match:function(ctx){return !!(ctx&&ctx.title)},draw:draw};
})();
