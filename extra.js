const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){toast('Sem espaço para guardar.');return false}};
let X={pause:{},notes:{},theme:'auto',quotes:[],...read('extra',{})},B=read('board',[]),tab='today',range='month',month=new Date(now().getFullYear(),now().getMonth(),1,12),sel=key(now());
const saveX=()=>write('extra',X);
const QUOTES=['Um passo pequeno hoje ainda é um passo.','Não precisa de ser perfeito para contar.','Falhar um dia não apaga os outros.','Começa pelos primeiros dois minutos.','A consistência vale mais do que a pressa.','Descansar também faz parte do caminho.','Faz hoje o que te facilita o amanhã.'];
const next=(s,p)=>p==='month'?new Date(s.getFullYear(),s.getMonth()+1,1,12):add(s,p==='week'?7:1);
const met=(h,s)=>h.type==='good'?total(h,s)>=h.goal:total(h,s)<=h.goal;
const first=h=>parse([h.since,...Object.keys(h.log)].sort()[0]);
function neutral(h,s){let n=0,p=0;for(let d=s,e=next(s,h.per);d<e;d=add(d,1)){n++;if(X.pause[key(d)])p++}return p*2>=n}
function rate(h,a,b){
  let n=0,m=0;const f=start(first(h),h.per),c=+start(now(),h.per);
  for(let s=start(a,h.per);s<=b&&s<=now();s=next(s,h.per)){
    if(s<f||neutral(h,s))continue;
    const ok=met(h,s);if(!ok&&h.type==='good'&&+s===c)continue;
    n++;if(ok)m++;
  }
  return n?Math.round(m/n*100):null;
}
streak=h=>{let s=start(now(),h.per),n=met(h,s)?1:0;for(let i=0;i<1000;i++){s=start(add(s,-1),h.per);if(total(h,s)>=h.goal)n++;else if(!neutral(h,s))break}return n};
function best(h){
  let c=0,b=0;const p=h.type==='good'?h.per:'day';
  for(let s=start(first(h),p);s<=now();s=next(s,p)){
    if(h.type==='bad')c=h.log[key(s)]?0:c+1;
    else if(met(h,s))c++;else if(!neutral(h,s)&&+s!==+start(now(),p))c=0;
    b=Math.max(b,c);
  }
  return b;
}
const habits=()=>Object.values(H).sort((a,b)=>a.created-b.created);
const avg=a=>{a=a.filter(v=>v!==null);return a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):null};
function bounds(back){
  const t=now(),y=t.getFullYear(),m=t.getMonth();
  if(range==='week'){const a=add(start(t,'week'),-7*back);return[a,add(a,6)]}
  if(range==='month')return[new Date(y,m-back,1,12),new Date(y,m-back+1,0,12)];
  return[new Date(y-back,0,1,12),new Date(y-back,11,31,12)];
}
const btn=(attr,val,text,on)=>`<button data-${attr}="${val}" aria-pressed="${!!on}">${text}</button>`;
function vMonth(){
  const y=month.getFullYear(),m=month.getMonth(),days=new Date(y,m+1,0).getDate();
  let s=`<div class="acts">${btn('a','prev','‹')}<b>${month.toLocaleDateString('pt-PT',{month:'long',year:'numeric'})}</b>${btn('a','next','›')}</div><div class="cal">`+[...'STQQSSD'].map(d=>`<small>${d}</small>`).join('')+'<span></span>'.repeat((month.getDay()+6)%7);
  for(let i=1;i<=days;i++){
    const k=key(new Date(y,m,i,12));
    const dots=habits().filter(h=>h.type==='good'&&(h.log[k]||0)>=(h.per==='day'?h.goal:1)).map(h=>`<i style="background:${esc(h.color)}"></i>`).join('');
    s+=btn('d',k,`${i}${X.pause[k]?' ⏸':''}<span>${dots}</span>`,k===sel);
  }
  const done=habits().filter(h=>h.log[sel]).map(h=>`<li>${h.type==='bad'?'Recaída: ':''}${esc(h.name)}: ${+h.log[sel]} ${esc(h.unit)}</li>`).join('');
  return s+`</div><h2>${parse(sel).toLocaleDateString('pt-PT',{day:'numeric',month:'long'})}</h2><ul>${done}</ul><label>Nota do dia<textarea id="dnote" rows="3">${esc(X.notes[sel]||'')}</textarea></label><div class="acts">${btn('a','pause',X.pause[sel]?'Tirar pausa':'Marcar dia de pausa')}</div>`;
}
function vStats(){
  if(!habits().length)return'<p>Cria um hábito para veres o teu progresso.</p>';
  let s='<div class="seg">'+[['week','Semana'],['month','Mês'],['year','Ano']].map(([v,t])=>btn('r',v,t,v===range)).join('')+'</div>';
  for(const h of habits()){
    const p=rate(h,...bounds(0)),q=rate(h,...bounds(1)),d=p!==null&&q!==null?p-q:null;
    s+=`<div class="stat"><b>${esc(h.name)}</b> ${p===null?'sem dados':p+'%'}<div class="bar"><i style="width:${p||0}%;background:${esc(h.color)}"></i></div><small>${d===null?'':`${d>0?'+':''}${d} pontos face ao período anterior. `}Recorde: ${best(h)} ${h.type==='bad'?'dias sem':plural[h.per][1]}</small></div>`;
  }
  const w=[...Array(12)].map((_,i)=>{const a=add(start(now(),'week'),-7*(11-i));return avg(habits().map(h=>rate(h,a,add(a,6))))});
  s+=`<h2>Evolução, últimas 12 semanas (%)</h2><svg viewBox="-24 -8 334 116" width="100%" fill="currentColor" font-size="10"><text x="-24" y="4">100</text><text x="-24" y="104">0</text><path d="M0 0H300M0 50H300M0 100H300" stroke="var(--line)"/><polyline fill="none" stroke="currentColor" stroke-width="3" points="${w.map((v,i)=>v===null?'':`${i*300/11},${100-v}`).join(' ')}"/>${w.map((v,i)=>v===null?'':`<circle cx="${i*300/11}" cy="${100-v}" r="4"/>`).join('')}</svg>`;
  const good=habits().filter(h=>h.type==='good');
  s+='<h2>O teu último ano</h2><div class="year">';
  for(let d=add(start(now(),'week'),-364);d<=now();d=add(d,1)){const k=key(d),f=good.length?good.filter(h=>h.log[k]).length/good.length:0;s+=`<i title="${k}" style="opacity:${.12+.88*f}"></i>`}
  s+='</div><h2>Falhas por dia da semana (90 dias)</h2>';
  const day=good.filter(h=>h.per==='day'),n=Array(7).fill(0),f=Array(7).fill(0);
  for(let i=1;i<=90;i++){const d=add(now(),-i),j=(d.getDay()+6)%7;if(!X.pause[key(d)])day.filter(h=>d>=first(h)).forEach(h=>{n[j]++;if(!met(h,d))f[j]++})}
  if(!n.some(v=>v))return s+'<p>Precisa de hábitos diários com pelo menos um dia de histórico.</p>';
  return s+['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map((t,j)=>{const p=n[j]?Math.round(f[j]/n[j]*100):0;return`<div class="stat">${t} ${n[j]?p+'%':''}<div class="bar"><i style="width:${p}%;background:#e5484d"></i></div></div>`}).join('');
}
function vBoard(){
  return'<label>Nova frase ou objetivo<input id="btext" maxlength="200"></label><div class="acts">'+btn('a','addtext','Juntar texto')+'<label>Juntar foto<input type="file" id="photo" accept="image/*"></label></div><div class="board">'+B.map((x,i)=>`<figure>${x.img?.startsWith('data:image/')?`<img src="${esc(x.img)}" alt="">`:`<p>${esc(x.t||'')}</p>`}${btn('x',i,'Remover')}</figure>`).join('')+'</div>';
}
function vSet(){
  return'<h2>Tema</h2><div class="seg wrap">'+['auto','claro','escuro','pastel','vintage'].map(t=>btn('t',t,t,t===X.theme)).join('')+'</div><h2>Ordem dos hábitos</h2><ul>'+habits().map((h,i)=>`<li class="acts">${esc(h.name)}<span>${btn('up',i,'↑')}</span></li>`).join('')+`</ul><h2>Frase do dia</h2><label>Acrescentar uma tua<input id="qtext" maxlength="200"></label><div class="acts">${btn('a','addq','Juntar frase')}</div><ul>`+X.quotes.map((q,i)=>`<li class="acts">${esc(q)}${btn('q',i,'Remover')}</li>`).join('')+`</ul><h2>Cópia de segurança</h2><div class="acts">${btn('a','export','Exportar')}<label>Importar<input type="file" id="imp" accept=".json"></label></div>`;
}
function theme(){
  const r=document.documentElement,t=X.theme;
  if(t==='auto')delete r.dataset.theme;else r.dataset.theme=t==='escuro'?'dark':'light';
  r.dataset.skin=t;
}
const oRender=render;
render=()=>{
  oRender();
  document.querySelectorAll('#list ul').forEach(ul=>{
    ul.querySelectorAll('.cat').forEach(e=>e.remove());
    const by={};[...ul.children].forEach(li=>{const c=H[li.querySelector('[data-open]').dataset.open]?.cat||'';(by[c]||=[]).push(li)});
    Object.keys(by).sort().forEach(c=>{if(c){const t=document.createElement('li');t.className='cat';t.textContent=c;ul.append(t)}ul.append(...by[c])});
  });
  const home=tab==='today';
  ['#list','#note','#quote','#new'].forEach(q=>$(q).hidden=!home);
  const all=[...QUOTES,...X.quotes];
  $('#quote').textContent=all[Math.floor(now()/864e5)%all.length];
  if(!home)$('#date').textContent={month:'Mês',stats:'Progresso',board:'Vision board',set:'Ajustes'}[tab];
  $('#view').innerHTML=home?'':{month:vMonth,stats:vStats,board:vBoard,set:vSet}[tab]();
  press($('#nav'),tab);
};
const oDetail=drawDetail;
drawDetail=()=>{oDetail();if(H[cur])$('#dinfo').textContent+=`. Recorde: ${best(H[cur])}`};
const oForm=openForm;
openForm=h=>{oForm(h);$('#cat').value=h?.cat||''};
const oOk=$('#ok').onclick;
$('#ok').onclick=()=>{
  const old=new Set(Object.keys(H)),c=$('#cat').value.trim();oOk();
  const id=cur||Object.keys(H).find(k=>!old.has(k));
  if(H[id]&&!$('#form').open){H[id]={...H[id],cat:c};commit(id)}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.parentElement.id==='nav')tab=d.v;
  else if(d.d)sel=d.d;
  else if(d.r)range=d.r;
  else if(d.t){X.theme=d.t;saveX();theme()}
  else if(d.x){B.splice(+d.x,1);write('board',B)}
  else if(d.q){X.quotes.splice(+d.q,1);saveX()}
  else if(d.up){const l=habits(),i=+d.up;if(!i)return;const a=l[i],p=l[i-1];H[a.id]={...a,created:p.created};H[p.id]={...p,created:a.created};commit(a.id);commit(p.id)}
  else if(d.a==='prev'||d.a==='next')month=new Date(month.getFullYear(),month.getMonth()+(d.a==='next'?1:-1),1,12);
  else if(d.a==='pause'){if(X.pause[sel])delete X.pause[sel];else X.pause[sel]=1;saveX()}
  else if(d.a==='addtext'){const t=$('#btext').value.trim();if(t){B.push({t});write('board',B)}}
  else if(d.a==='addq'){const t=$('#qtext').value.trim();if(t){X.quotes.push(t);saveX()}}
  else if(d.a==='export'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({habits:H,extra:X,board:B})],{type:'application/json'}));a.download=`habitos-${key(now())}.json`;a.click();return}
  else return;
  render();
});
document.addEventListener('input',e=>{if(e.target.id==='dnote'){X.notes[sel]=e.target.value;saveX()}});
document.addEventListener('change',async e=>{
  const f=e.target.files?.[0];if(!f)return;
  try{
    if(e.target.id==='photo'){
      const i=await createImageBitmap(f),k=Math.min(1,700/Math.max(i.width,i.height)),c=document.createElement('canvas');
      c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);
      B.push({img:c.toDataURL('image/jpeg',.72)});if(!write('board',B))B.pop();
    }else if(e.target.id==='imp'){
      const j=JSON.parse(await f.text());if(!j.habits)throw 0;
      if(!confirm('Substituir os dados atuais por esta cópia?'))return;
      H=j.habits;X={...X,...j.extra};B=j.board||[];write('habits',H);saveX();write('board',B);theme();toast('Cópia importada');
    }
    render();
  }catch(err){toast('Não consegui ler esse ficheiro.')}
});
theme();render();
