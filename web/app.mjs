import {axes,scenario,calculate,exportSeries} from './model.mjs';
const $=id=>document.getElementById(id);
const el=(type,text)=>{const n=document.createElement(type);n.textContent=text;return n};
const fmt=n=>n.toLocaleString('en-CA',{maximumFractionDigits:2});
const full=n=>(n<0?'−':'')+'$'+fmt(Math.abs(n));
const money=n=>Math.abs(n)>=1e12?full(n/1e12)+'T':Math.abs(n)>=1e9?full(n/1e9)+'B':Math.abs(n)>=1e6?full(n/1e6)+'M':full(n);
const signed=(n,f)=>(n>0?'+':'')+f(n);
const id=r=>r.released+'-'+r.sha256.slice(0,10);
function run(config){
  let url=new URLSearchParams(location.hash.slice(1)), state=scenario(url,config);
  let release=config.releases.find(r=>id(r)===url.get('release'))??config.releases.at(-1), year=url.get('year');
  const pre=[];
  for(const p of config.presets){
    const b=el('button',p.name);
    b.onclick=()=>{for(const k of axes)state[k]=p[k];update()};
    $('presets').append(b);pre.push([b,p]);
  }
  const names=['Core defence','Broader security','Comparison baseline'];
  axes.forEach((k,i)=>{
    const row=el('div',''), label=el('label',names[i]), out=el('output',''), input=el('input','');
    label.htmlFor=k;out.id=k+'Value';out.htmlFor.add(k);
    Object.assign(input,{id:k,type:'range',step:'0.01',min:'0',max:config.limits[k]});
    input.oninput=()=>{state[k]=+input.value;update()};
    row.append(label,out,input);$('controls').append(row);
  });
  for(const [i,r] of [...config.releases.entries()].reverse())$('edition').append(new Option(r.released+' · #'+(i+1),id(r)));
  $('edition').onchange=()=>{release=config.releases.find(r=>id(r)===$('edition').value);resetYears()};
  $('year').onchange=()=>{year=$('year').value;update()};
  function resetYears(){
    const years=Object.keys(release.millions);
    if(!years.includes(year))year=years.at(-1);
    $('edition').value=id(release);
    $('year').replaceChildren(...years.slice().reverse().map(y=>new Option(y,y)));
    $('from').textContent=years[0];$('to').textContent=years.at(-1);
    $('plot').replaceChildren(...years.map(y=>{
      const bar=el('button','');bar.dataset.year=y;
      bar.append(el('span',''),el('span',''));
      bar.onclick=()=>{year=y;update()};
      return bar;
    }));
    update(false);
  }
  function update(sync=true){
    const d=calculate(release.millions[year],state);
    $('year').value=year;
    for(const k of axes){
      $(k).value=state[k];$(k+'Value').textContent=fmt(state[k])+'%';
      $(k).setAttribute('aria-valuetext',fmt(state[k])+' percent of GDP');
      $(k).style.setProperty('--fill',100*state[k]/config.limits[k]+'%');
    }
    for(const [b,p] of pre)b.setAttribute('aria-pressed',axes.every(k=>p[k]===state[k]));
    $('gdp').textContent=money(d.gdp)+' GDP';
    $('headline').textContent=fmt(d.share)+'% of GDP';
    $('yearTag').textContent=year+' GDP';
    $('amount').textContent=money(d.total);
    $('primary').style.width=(d.total?100*d.core/d.total:0)+'%';
    $('extra').style.width=(d.total?100*d.security/d.total:0)+'%';
    $('a').textContent=money(d.core);$('b').textContent=money(d.security);$('c').textContent=money(d.base);
    $('versus').textContent='Baseline at '+fmt(state.base)+'%';
    $('difference').textContent=signed(d.gap,money);
    $('points').textContent=signed(d.pp,fmt)+' percentage point'+(Math.abs(d.pp)===1?'':'s')+' vs. baseline';
    $('one').textContent='One percentage point of '+year+' GDP equals '+full(d.point)+'.';
    $('historyAmount').textContent=year+' · '+money(d.total);
    const max=Math.max(...Object.values(release.millions)), rows=[];
    for(const bar of $('plot').children){
      const y=bar.dataset.year, value=release.millions[y], r=calculate(value,state);
      bar.title=y+' · '+full(r.total);bar.setAttribute('aria-label',bar.title);
      bar.setAttribute('aria-pressed',y===year);
      bar.firstChild.style.height=(d.share?100*value/max*state.core/d.share:0)+'%';
      bar.lastChild.style.height=(d.share?100*value/max*state.security/d.share:0)+'%';
      const tr=el('tr','');tr.classList.toggle('current',y===year);
      tr.append(el('th',y),...['gdp','core','security','total','base','gap'].map(k=>el('td',full(r[k]))));rows.push(tr);
    }
    $('rows').replaceChildren(...rows.reverse());
    const first=config.releases.find(r=>r.millions[year]);
    $('revision').textContent='Nominal GDP for '+year+' was '+full(d.gdp)+' in this release.'+
      (first===release?' This is the first saved release for this year.':' Change from the earliest saved release for this year: '+signed(d.gdp-first.millions[year]*1e6,full)+'.');
    $('sourceDate').textContent='Table released '+release.released+'. Saved '+release.observed+'. Last checked '+config.checked+'.';
    $('copied').textContent='';
    if(sync)history.replaceState(null,'','#'+new URLSearchParams({...state,year,release:id(release)}));
  }
  $('copy').onclick=async()=>{
    update();
    try{await navigator.clipboard.writeText(location.href);$('copied').textContent='Link copied.'}
    catch{$('copied').textContent=location.href}
  };
  $('download').onclick=()=>{
    const a=el('a','');a.download='defence-scenario-'+release.released+'.csv';
    a.href=URL.createObjectURL(new Blob([exportSeries(release,state)],{type:'text/csv'}));a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  resetYears();$('tool').hidden=false;$('error').hidden=true;
}
fetch('./gdp.json').then(r=>r.json()).then(run).catch(e=>{
  $('error').textContent='Could not load the GDP series. Retry or open the Statistics Canada source below.';console.error(e);
});
