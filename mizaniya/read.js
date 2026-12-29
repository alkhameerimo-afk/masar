/* Turns a line someone typed, a bank message, or the text of a photo into the fields of one entry. Runs on the device only. */
(root=>{
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12,'يناير':1,'فبراير':2,'مارس':3,'أبريل':4,'ابريل':4,'مايو':5,'يونيو':6,'يوليو':7,'أغسطس':8,'اغسطس':8,'سبتمبر':9,'أكتوبر':10,'اكتوبر':10,'نوفمبر':11,'ديسمبر':12};
const CUR='(?:BHD|BH\\.?D|B\\.?D\\.?|د\\s?\\.\\s?ب\\.?|دينار(?:\\s?بحريني)?|دنانير)';
const digits=s=>String(s??'').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/(\d)٫(\d)/g,'$1.$2').replace(/(\d)٬(\d)/g,'$1,$2').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'');
const norm=s=>digits(s).toLowerCase().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[\u064b-\u0652ـ]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const fils=t=>{t=t.replace(/,(?=\d{3}(?:\D|$))/g,'');if(!/^\d{1,7}(\.\d{1,3})?$/.test(t))return 0;const[a,b='']=t.split('.');return +a*1000+ +b.padEnd(3,'0')};
/* What people type by hand: "500 fils" is half a dinar, and a comma before the last digits is a decimal point. */
const typedMoney=t=>digits(t).replace(new RegExp('(\\d{1,6})\\s*'+CUR+'\\s*و?\\s*(\\d{1,3})\\s*(?:فلس|fils)(?!\\p{L})','giu'),(_,a,b)=>`${a}.${b.padStart(3,'0')} BHD`).replace(/(?<![\d.,])(\d{1,6})\s*(?:فلس|fils)(?!\p{L})/giu,(_,a)=>(a/1000).toFixed(3)+' BHD');
const comma=t=>t.replace(/(?<![\d.,])(\d{1,5}),(\d{1,3})(?![\d.,])/g,'$1.$2');
/* Places people here know, with the group each belongs to */
const PLACES=[['food','Texas Chicken','تكساس'],['food','كيتا','keeta'],['food','طلبات','talabat'],['food','جاهز','jahez'],['food','Jasmis','جاسمز'],['food',"McDonald's",'mcdonald|ماكدونالد|ماك'],['food','KFC','kfc|كنتاكي'],['food','Starbucks','starbucks|ستاربكس'],['food','التميمي','tamimi|تميمي'],['food','لولو','lulu|لولو هايبر'],['food','كارفور','carrefour|كارفور'],['food','الجزيرة','al jazira|الجزيره سوبر'],
['car','بابكو','bapco|بابكو'],['car','Uber','uber|اوبر'],['car','كريم','careem'],['me','Jashanmal','jashanmal|جاشنمال'],['me','Ramez','ramez|رامز'],['me','نون','noon'],['me','Amazon','amazon|امازون'],['me','SHEIN','shein|شي ان'],['claude','Claude','claude|anthropic']].map(([g,n,w])=>[g,n,new RegExp('(^| )('+norm(n)+'|'+w+')( |$)')]);
const WORDS={food:/(^| )(ال)?(اكل|غدا|غداء|عشا|عشاء|ريوق|فطور|مطعم|قهوه|كوفي|كافيه|كافي|كرك|شاي|سوبرماركت|بقاله|برادات|مخبز|خباز|حلويات|ايسكريم|ايس كريم|طلعه|طلعات|سينما|restaurant|rest|cafe|coffee|cold store|supermarket|market|bakery|grill|burger|pizza|chicken|shawarma|sweets|icecream|ice cream|cinema|food)( |$)/,
car:/(^| )(ال)?(بنزين|بترول|سياره|موقف|مواقف|تاكسي|باص|غسيل سياره|غسيل السياره|fuel|petrol|gas station|car wash|parking|taxi|garage|tyre|tyres)( |$)/,
uni:/(^| )(ال)?(جامعه|كتاب|كتب|ملزمه|ملازم|طباعه|قرطاسيه|رسوم دراسيه|university|polytechnic|bookshop|stationery|printing)( |$)/,
gift:/(^| )(ال)?(هديه|هدايا|صدقه|تبرع|عيديه|ورد|gift|gifts|flowers|charity|donation)( |$)/,
emg:/(^| )(ال)?(طوارئ|دكتور|مستشفي|عياده|صيدليه|علاج|pharmacy|hospital|clinic|medical)( |$)/,
me:/(^| )(ال)?(ملابس|ثوب|نعال|جوتي|حلاق|حلاقه|عطر|لعبه|العاب|جيم|نادي|barber|salon|clothes|perfume|game|games|gym)( |$)/};
function amount(txt,typed){
  const c=[];
  txt.split('\n').forEach((l,i,a)=>{
    const up=i&&!/\d/.test(a[i-1])?a[i-1]:'';
    const add=(m,cur)=>{ // judge each number by the words right before it, or by the label on the line above
      const v=fils(m[1]),at=m.index,b=l.slice(Math.max(0,at-32),at),pre=/\p{L}{3}/u.test(b)?b:b+' '+up,near=pre+' '+l.slice(at+m[0].length,at+m[0].length+14);
      const incl=/total|amount|الإجمالي|الاجمالي|المجموع|المبلغ/i.test(pre)&&/incl|\binc\b|\bwith\b|شامل|مع الضريب/i.test(pre);
      const bad=/balance|available|limit|الرصيد|رصيد|المتاح|\bchange\b|\bcash\b|sub\s*-?total|الفرعي/i.test(pre)||!typed&&(/\bfees?\b|رسوم/i.test(pre)||/\bvat\b|\btax\b|ضريب/i.test(pre)&&!incl||/discount|savings?\b(?!\s*(?:a\/?c|account))|\bsaved\b(?!\s*card)|(?<!تم\s*)خصم(?!\s*(?:مبلغ|من))|وفرت|توفير/i.test(pre)&&!/after|net|بعد/i.test(pre)),top=/total|amount|المبلغ|مبلغ|الإجمالي|الاجمالي|المجموع|الصافي/i.test(near);
      const unit=typed&&/^\s*(?:x|×|لتر|لترات|حبه|حبة|حبات|كيلو|قطع|قطعه|قطعة|اشخاص|أشخاص|شخص|علب|كوب|اكواب)(?!\p{L})/iu.test(l.slice(at+m[0].length));
      if(v>0)c.push({v,s:(bad?-20:0)+(top?6:0)+(cur?4:0)+(typed&&!cur?(m[1].includes('.')?2:0)-(unit?1:0):0),i,at,grand:/total|الإجمالي|المجموع|الصافي/i.test(near)});
    };
    let hit=false;
    for(const m of l.matchAll(new RegExp((typed?'(?<!\\d\\s?)':'')+CUR+'\\s*[:=]?\\s*[-−+]?\\s*(\\d[\\d,]*(?:\\.\\d{1,3})?)(?![\\d/:])','gi'))){add(m,1);hit=true}
    for(const m of l.matchAll(new RegExp('(?<![\\d.,/:])(\\d[\\d,]*(?:\\.\\d{1,3})?)\\s*'+CUR,'gi'))){add(m,1);hit=true}
    if(!hit)for(const m of l.matchAll(typed?/(?<![\d.,/:\-])(\d[\d,]*(?:\.\d{1,3})?)(?![\d/:.\-])/g:/(?<![\d.,/:\-])(\d[\d,]*\.\d{3})(?![\d/:.\-])/g))add(m,0);
  });
  if(!c.length)return 0;
  c.sort((a,b)=>b.s-a.s||(b.grand-a.grand)||(a.grand?b.v-a.v:typed&&a.i===b.i?b.at-a.at:a.i-b.i));
  return c[0].s<-5?0:c[0].v;
}
const BEFORE=/(^|\s)(?:(?:أول|اول|قبل)\s+(?:أمس|امس|البارحة|البارحه)|(?:أمس|امس|البارحة|البارحه)\s+(?:الأول|الاول))(?=\s|$)/;
function date(txt,now){
  const p=n=>String(n).padStart(2,'0'),mk=(y,m,d)=>{y=+y;if(y<100)y+=2000;const t=new Date(y,m-1,d),a=(now-t)/864e5;return m>=1&&m<=12&&t.getMonth()===m-1&&a>-1.5&&a<740?`${y}-${p(m)}-${p(d)}`:''};
  let m,r;
  if((m=/(?<!\d)(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(txt))&&(r=mk(m[1],+m[2],+m[3])))return r;
  if((m=/(?<![\d.])(\d{1,2})[-/](\d{1,2})[-/](20\d\d|\d\d)(?!\d)/.exec(txt)||/(?<![\d.])(\d{1,2})\.(\d{1,2})\.(20\d\d)(?!\d)/.exec(txt)||/(?<![\d.])(\d\d)\.(\d\d)\.(\d\d)(?![\d.])/.exec(txt))&&(r=mk(m[3],+m[2],+m[1])||mk(m[3],+m[1],+m[2])))return r;
  if((m=/(?<!\d)(\d{1,2})[\s\-]*(\p{L}{3,9})\.?[\s,\-]*(20\d\d|\d\d)(?!\d)/u.exec(txt))){const k=MON[m[2].toLowerCase()]||MON[m[2].slice(0,3).toLowerCase()];if(k&&(r=mk(m[3],k,+m[1])))return r}
  if((m=/(?<!\p{L})([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(20\d\d)/u.exec(txt))){const k=MON[m[1].slice(0,3).toLowerCase()];if(k&&(r=mk(m[3],k,+m[2])))return r}
  const back=BEFORE.test(txt)?2:/(^|\s)(أمس|امس|البارحة|البارحه)(\s|$)/.test(txt)?1:/(^|\s)(اليوم)(\s|$)/.test(txt)?0:-1;
  if(back>=0){const t=new Date(now);t.setDate(t.getDate()-back);return `${t.getFullYear()}-${p(t.getMonth()+1)}-${p(t.getDate())}`}
  return '';
}
const tidy=s=>s.replace(new RegExp('[-−+]?\\s*'+CUR+'\\s*[\\d.,]+|[\\d.,]+\\s*'+CUR,'gi'),' ').replace(/[*#|_~<>"“”«»]+/g,' ').replace(/\b(bahrain|manama|bhr|bh|w\.?l\.?l|b\.?s\.?c|co\.?)\b\.?/gi,' ').replace(/\s{2,}/g,' ').replace(/^[\s:،,.\-–]+|[\s:،,.\-–]+$/g,'').slice(0,60);
const okPlace=s=>(s.match(/\p{L}/gu)||[]).length>=3&&!/^(bank|iban|account|current|savings|available|balance|amount|date|fees?|الرصيد|رصيد|المبلغ|التاريخ|الرسوم|المستفيد|حساب|بنك|رقم)/i.test(s)&&!/\d{6,}/.test(s);
function place(txt,typed){
  const L=txt.split('\n').map(s=>s.trim()).filter(Boolean);
  const lab=/^(?:to|pa(?:id|y(?:ment)?) to|transfer(?:red)? to|sent to|beneficiary(?:'?s)?(?: name)?|merchant(?: name)?|recipient(?: name)?|receiver(?: name)?|إلى|الى|المستفيد|اسم المستفيد|المستلم|اسم المستلم|التاجر|اسم التاجر|المتجر)(?![\p{L}])\s*[:：\-]?\s*(.*)$/iu;
  for(let i=0;i<L.length;i++){const m=lab.exec(L[i]);if(m){const a=tidy(m[1]);if(okPlace(a))return a;const b=tidy(L[i+1]||'');if(okPlace(b)&&!lab.test(L[i+1]))return b}}
  const flat=L.join(' ');let m;
  if(m=/(?:\bat|\bto|\bfrom|لدى|لدي|إلى|الى)\s+([\p{L}&'][\p{L}\p{N}&'’.\- ]{2,50}?)(?=\s+(?:on|dated|using|with|ref|via|for|in|بتاريخ|في|بواسطة|ببطاقة)(?!\p{L})|\s*[,،;:]|\.\s|\.?$|\s+\d)/iu.exec(flat)){const a=tidy(m[1]);if(okPlace(a)&&!/^(your|you|the|حسابك|بطاقتك)/i.test(a))return a}
  if(typed)return '';
  for(const l of L.slice(0,4)){const a=tidy(l);if(okPlace(a)&&!/\d{1,2}:\d\d|receipt|invoice|فاتورة|إيصال|ايصال|transfer|success|تحويل|تم |ناجح|details|تفاصيل|amount|total|date/i.test(l))return a}
  return '';
}
function group(t){const n=norm(t);if(!n)return null;for(const[g,name,re]of PLACES)if(re.test(n))return{g,name};for(const g of['car','emg','uni','gift','me','food'])if(WORDS[g].test(n))return{g};return null}
/* text: from a photo or typed. note: what the person added in their own words, which always wins.
   cats: [{id,name}]. past: entries already saved, newest first, so a place goes where it went last time. */
const GEN=n=>!n.includes(' ')&&!PLACES.some(p=>p[2].test(n))&&Object.values(WORDS).some(w=>w.test(n));
/* Money coming in. A receipt often prints its return policy, which is not that. */
const BACK=/رجع لي|رجّع لي|رجعوا لي|refund(?:ed)?\s+(?:of|to|amount|total|processed|successful|credited)|(?:amount|been)\s+refunded|(?:you(?:'ve| have)?|has been)\s+received|received\s+from|(?:been|was)\s+credited|credited\s+(?:to|with|into)|وصلك|استلمت|إيداع في حسابك|تم إيداع|تم ايداع|تم استرجاع|تم استرداد|^\s*refund\s*$/i;
const POLICY=/\b(?:no(?![.:]|\s*\d)|not|without|within|policy|days|exchange|non)\b|(?<!\p{L})(?:لا|غير|بدون|سياسة|خلال|يمكن|الاستبدال)(?!\p{L})/iu;
const back=(t,typed)=>typed?/رجع لي|رجّع|رجعوا|استرداد|استرجاع|refund|received|credited|وصلك|استلمت/i.test(t)||BACK.test(t):t.split('\n').some(l=>BACK.test(l)&&!(/refund|استرجاع|استرداد/i.test(l)&&POLICY.test(l)));
function read(text,{note='',cats=[],past=[],typed=false,now=new Date()}={}){
  text=digits(text);note=comma(typedMoney(note));typed=typed&&!/\n|\b(bhd|account|card|iban)\b|حسابك|بطاقتك/i.test(text);if(typed)text=comma(typedMoney(text));
  const all=note+'\n'+text,nt=norm(text),nn=norm(note),has=i=>cats.some(c=>c.id===i),byName=t=>t&&cats.find(c=>{const n=norm(c.name);return(' '+t+' ').includes(' '+n+' ')||n.split(' ').some(w=>w.length>3&&(' '+t+' ').includes(' '+w+' '))});
  const o={amt:amount(note,true)&&new RegExp(CUR,'i').test(note)?amount(note,true):amount(text,typed)||amount(note,true),date:date(note,now)||date(text,now),place:'',cat:'',kind:'exp'};
  if(back(note,true)||back(text,typed))o.kind='ref';
  else if(/(^|\s)(قسط|سداد|سددت|دين|installment|instalment)(\s|$)/i.test(all))o.kind='pay';
  const known=group(note)?.name?group(note):group(text);
  const seen=past.filter(p=>{const n=norm(p.place);return n.length>2&&(' '+nn+' '+nt+' ').includes(' '+n+' ')}),long=(a,b)=>norm(b.place).length-norm(a.place).length;
  const old=seen.filter(p=>!GEN(norm(p.place))).sort(long)[0],plainOld=seen.find(p=>GEN(norm(p.place))); // a shop beats a bare word such as coffee
  o.place=old?.place||known?.name||place(text,typed)||'';
  if(!o.place&&typed){ // what is left of a short typed line once the amount, date and category words are out
    let s=text.replace(new RegExp('(\\d[\\d.,]*)\\s*'+CUR+'?','gi'),' ').replace(new RegExp(CUR,'gi'),' ')
      .replace(BEFORE,' ').replace(/(^|\s)(من|في|عند|على|حق|أمس|امس|البارحة|اليوم|دفعت|شريت|صرفت|رجع لي|رجّع لي|سداد|قسط)(?=\s|$)/g,' ').replace(/\s{2,}/g,' ').trim();
    const keep=s.split(' ').filter(w=>!/^(أكل|اكل|بنزين|غدا|عشا|ريوق|جامعة|هدية)$/.test(w)).join(' ');o.place=tidy(keep||s);
  }
  const from=byName(nn)?.id||group(note)?.g||old?.cat||(!known?.name&&plainOld?.cat)||(typed&&byName(nt)?.id)||past.find(p=>o.place&&norm(p.place||p.note)===norm(o.place))?.cat||known?.g||group(o.place)?.g||'';
  o.cat=has(from)?from:'';
  return o;
}
/* The things bought, one per line of a receipt: a name and the last price on that line. */
const NOITEM=/\b(?:sub\s*-?totals?|totals?|amount|balance|vat|tax|cash|change|cards?|visa|master(?:card)?|benefit(?:pay)?|paid|payment|tender(?:ed)?|discounts?|savings?|saved|service|fees?|round(?:ing|ed)?|due)\b|المجموع|الإجمالي|الاجمالي|المبلغ|ضريب|خصم|الرصيد|الباقي|المدفوع|نقد|بطاقة|رسوم|خدمة|الصافي/i;
function items(txt){
  const o=[];for(const l of digits(txt).split('\n')){
    if(NOITEM.test(l))continue;const n=[...l.matchAll(/(?<![\d.,/:])\d[\d,]*\.\d{3}(?![\d/:.])/g)];if(!n.length)continue;
    const p=fils(n[n.length-1][0]),name=l.replace(/(?<![\d.,/:])\d[\d,]*\.\d{3}(?![\d/:.])/g,' ').replace(new RegExp(CUR,'gi'),' ').replace(/^\W*\d+\s*[x×*]?\s+/i,' ').replace(/^\s*[x×]{1,2}\s+/i,' ').replace(/\s\d+\s*[x×*]?(?=\s|$)/gi,' ').replace(/[.·_|:=]{2,}|[|*#]/g,' ').replace(/\s+/g,' ').replace(/^[\s.\-:]+|[\s.\-:]+$/g,'').slice(0,40);
    if(p>0&&(name.match(/\p{L}/gu)||[]).length>=2)o.push({n:name,p});
  }return o.slice(0,40);
}
/* "I paid half", "split between 3", "my share is 2.500": what part of the total is the person's. rest is the text without those words. */
const CNT={'اثنين':2,'ثنين':2,'شخصين':2,'ثلاث':3,'ثلاثه':3,'اربع':4,'اربعه':4,'خمس':5,'خمسه':5,'سته':6};
function share(txt,typed){
  const t=comma(typedMoney(txt)),E='(?![\\p{L}\\d])',B='(?<![\\p{L}\\d.])';let m;const cut=(i,n,o)=>({...o,rest:(t.slice(0,i)+' '+t.slice(i+n)).replace(/\s+/g,' ').trim()}),out=(x,o)=>cut(x.index,x[0].length,o);
  if(m=new RegExp(B+'(و?(?:قسمنا\\p{L}*|تقاسمنا\\p{L}*|مقسوم\\p{L}*|قطينا\\p{L}*|بينا|بيننا)(?:\\s+احنا)?)'+E+'(?:(\\s*(?:على|بين))?\\s*(\\d{1,2}(?![\\d.])|\\p{L}+)'+E+')?','iu').exec(t)){
    const w=m[3]||'',n=+w||CNT[norm(w).replace(/^ال/,'')]||0,other=/\d/.test(t.slice(0,m.index)+t.slice(m.index+m[0].length)); // a bare number is a head count only when the price is somewhere else
    if(n>=2&&n<=20&&(m[2]||!/\d/.test(w)||!typed||other))return out(m,{div:n});
    if(!m[2])return cut(m.index,m[1].length,{div:2});
  }
  const V='(?:(?:أنا\\s+)?(?:دفعت|دافع|حصتي|نصيبي|علي|paid)\\s+(?:بس\\s+)?)',NOT='(?!\\s*(?:كيلو|درزن|دينار|ساع|سن|لتر|kilo|kg|dozen))',part=x=>({div:/ثلث/.test(x)?3:/ربع/.test(x)?4:2});
  if(m=new RegExp(B+V+'(النص|نصه|نصها|نصف|نص|الثلث|ثلثه|ثلث|الربع|ربعه|ربع|half)'+E+NOT,'iu').exec(t))return out(m,part(m[1]));
  if(!typed&&(m=new RegExp(B+'(النص|نصه|نصها|الثلث|ثلثه|الربع|ربعه)'+E,'iu').exec(t)||/^\s*(نص|نصف|ثلث|ربع|half)\s*$/i.exec(t)))return out(m,part(m[1])); // "half a kilo" is what was bought, not what was paid
  if(m=new RegExp(B+'(?:(?:أنا\\s+)?(?:دفعت|دافع|حصتي|نصيبي)\\s+)(?:بس\\s+|منه\\s+|منها\\s+)*(\\d+(?:\\.\\d{1,3})?)\\s*(?:'+CUR+')?\\s*(منه|منها|من|بس)?'+E,'iu').exec(t)){const p=fils(m[1]);if(p&&(!typed||m[2]==='من'&&/\d/.test(t.slice(m.index+m[0].length))))return out(m,{paid:p})}
  return null;
}
/* "the pepsi is not mine": which of the read items those words name */
function notMine(txt,list){
  const no=new Set();for(const part of digits(txt).split(/[،,.\n]|\sو(?=ال)/)){const m=/^(.*?)\s*(?:مو|مب|مهو|not)\s*(?:لي|حقي|مالي|مالتي|تابع لي|mine)/i.exec(part);if(!m)continue;const w=norm(m[1]).split(' ').map(x=>x.replace(/^ال(?=.{3})/,'')).filter(x=>x.length>2);list.forEach((it,i)=>{const n=norm(it.n);if(w.some(x=>n.includes(x)))no.add(i)})}
  return[...no];
}
/* ---- photo to text: Tesseract, served from this site, loaded the first time it is needed ---- */
let worker=null,digitsOnly=null;const dir=new URL('ocr/',root.document?.currentScript?.src||'http://localhost/').href;let tell=()=>{};
async function engine(langs,mode){
  if(!root.Tesseract)await new Promise((ok,no)=>{const s=document.createElement('script');s.src=dir+'tesseract.min.js';s.onload=ok;s.onerror=()=>{s.remove();no(new Error('load'))};document.head.append(s)});
  // the library keeps quiet when a download fails, so the files are fetched here first and a stuck start is given up on
  await Promise.all(langs.map(async l=>{const x=await fetch(dir+l+'.traineddata.gz');if(!x.ok)throw new Error('load');await x.arrayBuffer()}));
  const base=dir.replace(/\/$/,'');let t;const w=await Promise.race([new Promise((ok,no)=>{t=setTimeout(()=>no(new Error('load')),60000);root.Tesseract.createWorker(langs,1,{workerPath:dir+'worker.min.js',corePath:base,langPath:base,workerBlobURL:false,logger:m=>tell(m),errorHandler:e=>no(new Error('load'))}).then(ok,no)})]).finally(()=>clearTimeout(t));
  await w.setParameters({tessedit_pageseg_mode:mode});return w;
}
/* A photo of paper has shadows and a tilt that a screenshot does not. Both are taken out, and an even, level picture is left as it is. */
function even(p,w,h){
  const N=Math.max(24,Math.round(Math.max(w,h)/32)),gw=Math.ceil(w/N),gh=Math.ceil(h/N),G=new Float32Array(gw*gh);
  for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const v=[];for(let y=j*N;y<Math.min(h,(j+1)*N);y+=4)for(let x=i*N;x<Math.min(w,(i+1)*N);x+=4)v.push(p[(y*w+x)*4]);v.sort((a,b)=>a-b);G[j*gw+i]=Math.max(40,v[Math.floor(v.length*.85)])}
  const s=[...G].sort((a,b)=>a-b);if(s[Math.floor(s.length*.9)]-s[Math.floor(s.length*.1)]<30)return;
  for(let y=0;y<h;y++){const v=Math.min(gh-1,Math.max(0,y/N-.5)),j=Math.min(gh-1,v|0),j2=Math.min(gh-1,j+1),fy=v-j;for(let x=0;x<w;x++){const u=Math.min(gw-1,Math.max(0,x/N-.5)),i=u|0,i2=Math.min(gw-1,i+1),fx=u-i,b=(G[j*gw+i]*(1-fx)+G[j*gw+i2]*fx)*(1-fy)+(G[j2*gw+i]*(1-fx)+G[j2*gw+i2]*fx)*fy,k=(y*w+x)*4,r=p[k]/b;p[k]=p[k+1]=p[k+2]=Math.max(0,Math.min(255,(r-.35)*425))}}
}
function straight(c){
  const k=Math.min(1,700/c.width),w=Math.round(c.width*k),h=Math.round(c.height*k),t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,w,h);
  const p=x.getImageData(0,0,w,h).data,pts=[];for(let y=0;y<h;y++)for(let i=0;i<w;i++)if(p[(y*w+i)*4]<110)pts.push(i-w/2,y);
  if(pts.length<400||pts.length>w*h*.6)return c;
  const score=a=>{const s=Math.tan(a*Math.PI/180),H=new Float64Array(h+w);for(let i=0;i<pts.length;i+=2)H[Math.round(pts[i+1]-pts[i]*s+w/2)]++;let v=0;for(const n of H)v+=n*n;return v};
  let best=0,top=score(0)*1.06;for(let a=-6;a<=6;a+=.25){const v=score(a);if(v>top){top=v;best=a}}
  if(!best)return c;
  const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const g=o.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);g.translate(o.width/2,o.height/2);g.rotate(-best*Math.PI/180);g.drawImage(c,-c.width/2,-c.height/2);return o;
}
async function picture(file){
  const url=URL.createObjectURL(file);
  try{
    const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('image'));i.src=url});
    const long=Math.max(im.naturalWidth,im.naturalHeight),want=Math.min(2200,Math.max(long,1500)),k=Math.min(want/long,2.5),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
    const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);
    const d=x.getImageData(0,0,c.width,c.height),p=d.data;let sum=0;for(let i=0;i<p.length;i+=4){const g=p[i]*.3+p[i+1]*.59+p[i+2]*.11;p[i]=p[i+1]=p[i+2]=g;sum+=g}
    if(sum/(p.length/4)<110)for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=255-p[i]; // dark screenshots read better as dark on light
    even(p,c.width,c.height);x.putImageData(d,0,0);return straight(c);
  }finally{URL.revokeObjectURL(url)}
}
/* The readers take a lot of memory, so they are let go a minute after the last photo. */
let rest=0;
const NUM=/(?<![\d.,/:])\d[\d,]*\.\d{3}(?![\d/:.])/g,DAY=/(?<!\d)(?:\d{1,2}[-/.]\d{1,2}[-/.]20\d\d|20\d\d[-/]\d{1,2}[-/]\d{1,2})(?!\d)/;
function drop(){for(const p of[worker,digitsOnly])p?.then(w=>w.terminate()).catch(()=>{});worker=digitsOnly=null}
/* One photo at a time: a newer one makes the older stop at its next step. */
let line=Promise.resolve(),latest=0,open=0;
function ocr(file,onStep){
  const n=++latest,old=()=>{if(n!==latest)throw new Error('old')};open++;clearTimeout(rest);
  const job=line.then(async()=>{old();let t;try{return await Promise.race([scan(file,onStep,old),new Promise((_,no)=>{t=setTimeout(()=>{drop();no(new Error('slow'))},120000)})])}finally{clearTimeout(t)}}).finally(()=>{if(!--open)rest=setTimeout(drop,60000)});
  line=job.catch(()=>{});return job;
}
async function scan(file,onStep=()=>{},old=()=>{}){
  const c=await picture(file);
  tell=m=>onStep(m.status==='recognizing text'?Math.round(m.progress*100):-1);onStep(-1);
  worker??=engine(['eng','ara'],'4');let w;try{w=await worker}catch(e){worker=null;throw e}
  old();const main=(await w.recognize(c)).data;old();
  if(!/[\u0600-\u06ff]/.test(main.text)&&amount(digits(main.text)))return main.text;
  // next to Arabic words the mixed reader drops digits, so each row is cut out and its numbers are read again by the English one
  digitsOnly??=engine(['eng'],'7');let e;try{e=await digitsOnly}catch(x){digitsOnly=null;return main.text||''}
  const E=[],R=rows(c),say=async x=>(await e.recognize(x)).data.text.trim();
  for(const r of R){
    old();let t=await say(r.c); // a number can melt into the currency beside it: then its words are read one at a time
    if(!t.match(NUM)&&!DAY.test(t)&&r.n<7&&(!t||/\d/.test(t))){const l=[];for(const x of r.words())l.push(await say(x));t=l.join('  ')}
    E.push({t,a:r.a,b:r.b});
  }
  const A=lines(main),lost=R.filter(r=>!A.some(l=>over(l,r)));
  if(lost.length){await w.setParameters({tessedit_pageseg_mode:'7'});try{for(const r of lost){old();A.push({t:(await w.recognize(r.c)).data.text.trim(),a:r.a,b:r.b})}}finally{await w.setParameters({tessedit_pageseg_mode:'4'})}}
  return mend(A.filter(l=>l.t),E);
}
function rows(c){
  const w=c.width,h=c.height,p=c.getContext('2d').getImageData(0,0,w,h).data,ink=[],R=[];
  const cols=[];for(let x=0;x<w;x+=2){let n=0;for(let y=0;y<h;y+=4)if(p[(y*w+x)*4]<120)n++;cols.push(n>h/4*.6||x<w*.015||x>w*.985)} // the edge of the paper is not writing
  for(let y=0;y<h;y++){let n=0;for(let x=0;x<w;x+=2)if(!cols[x/2]&&p[(y*w+x)*4]<120)n++;ink.push(n>w*.0015&&n<w*.4)}
  for(let y=0,a=-1,last=0;y<=h;y++){if(ink[y]){if(a<0)a=y;last=y}else if(a>=0&&(y-last>5||y===h)){if(last-a>=10&&last-a<h/4)R.push([a,last+1]);a=-1}}
  const cut=(a,b,l,r)=>{l=Math.max(0,l-4);const W=Math.min(w,r+6)-l,k=Math.min(2,44/(b-a)),m=20,o=document.createElement('canvas');o.width=Math.round(W*k)+2*m;o.height=Math.round((b-a)*k)+2*m;
    const x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,o.width,o.height);x.imageSmoothingQuality='high';x.drawImage(c,l,a,W,b-a,m,m,o.width-2*m,o.height-2*m);return o};
  return R.slice(0,45).map(([a,b])=>{ // cut to the writing, since a long empty strip confuses the reader, and note where its words are
    const W=[];for(let x=0;x<w;x+=2){if(cols[x/2])continue;let n=0;for(let y=a;y<b;y++)if(p[(y*w+x)*4]<120)n++;if(!n)continue;const g=W[W.length-1];if(g&&x-g[1]<=(b-a)*.22)g[1]=x;else W.push([x,x])}
    return{a,b,c:W.length?cut(a,b,W[0][0],W[W.length-1][1]):null,words:()=>W.map(([l,r])=>cut(a,b,l,r)),n:W.length}}).filter(r=>r.c);
}
const over=(o,e)=>Math.min(o.b,e.b)-Math.max(o.a,e.a)>.5*Math.min(o.b-o.a,e.b-e.a);
const lines=d=>(d.lines||(d.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines))).map(l=>({t:l.text.trim(),a:l.bbox.y0,b:l.bbox.y1})).filter(l=>l.t);
function mend(A,E){
  const out=A.map(l=>({...l,t:digits(l.t)}));
  for(const e of E){
    const n=e.t.match(NUM),day=DAY.exec(e.t)?.[0];
    if(day){const l=out.find(o=>over(o,e));if(!l)out.push({t:day,a:e.a,b:e.b});else if(!DAY.test(l.t))l.t=l.t.replace(/\S*\d\S*/g,' ').trim()+' '+day}
    if(!n)continue;
    const l=out.find(o=>over(o,e));
    if(!l)out.push({t:n.join('  '),a:e.a,b:e.b});
    else if(n.length===1&&!(l.t.match(NUM)||[]).includes(n[0])){const cur=new RegExp('[\\d.,]*\\s*'+CUR,'i');l.t=cur.test(l.t)?l.t.replace(cur,' '+n[0]+' د.ب '):l.t.replace(NUM,' ')+' '+n[0]}
  }
  return out.sort((x,y)=>x.a-y.a).map(l=>l.t).join('\n');
}
root.Reader={read,ocr,norm,digits,items,share,notMine};
if(typeof module!=='undefined')module.exports=root.Reader;
})(typeof window!=='undefined'?window:globalThis);
