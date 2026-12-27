function totals(data){
 const [up,mo,months,extras,mo2,months2,extras2]=data
 if(data.length!==7||data.some((s,i)=>![2,5].includes(i)? !/^\d{1,7}([.,]\d{1,2})?$/.test(s): !/^\d{1,2}$/.test(s)||Number(s)>12))return null
 const cents=x=>Math.round(Number(x.replace(',','.'))*100)
 const first=cents(up)+cents(mo)*Number(months)+cents(extras)
 const second=cents(mo2)*Number(months2)+cents(extras2)
 return [first,second,first+second]
}
function attach(form){
 const es=form.lang==='es'
 const currency=new Intl.NumberFormat(es?'es-US':'en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2})
 const money=n=>currency.format(n/100)
 const inputs=[...form.querySelectorAll('input')]
 function update(){
  let values=[]
  for(const col of ['A','B']){
   let nums=inputs.filter(x=>x.dataset.col===col).map(x=>{
    const valid=x.checkValidity()&&(!x.dataset.month||Number(x.value)<=12)
    x.setAttribute('aria-invalid',String(!valid))
    return x.value.trim()
   })
   let sums=totals(nums)
   values.push(sums)
   form.querySelectorAll('[data-out="'+col+'"]').forEach((x,i)=>x.textContent=sums?money(sums[i]):'—')
  }
  function delta(i){
   const d=values[0][i]-values[1][i]
   if(!d)return es?'Mismo costo.':'Same cost.'
   const low=d>0?'B':'A'
   return es?low+' cuesta '+money(Math.abs(d))+' menos.':low+' costs '+money(Math.abs(d))+' less.'
  }
  form.querySelector('output').textContent=values.includes(null)?(es?'Completa los campos. Usa importes positivos o cero y de 0 a 12 meses enteros.':'Enter amounts of zero or more and whole months from 0 to 12.'):(es?'Año 1 • ':'Year 1 • ')+delta(0)+(es?'   Dos años • ':'   Two years • ')+delta(2)
 }
 form.addEventListener('input',update)
 form.onsubmit=e=>e.preventDefault()
 form.querySelector('button').onclick=()=>{form.reset();update()}
 update()
}
document.querySelectorAll('article.cost form').forEach(attach)
