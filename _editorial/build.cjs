const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const sharp=require('sharp'), {quality}=require('./score.cjs')
const origin='https://digitalworldpro.online', langs=['en','es']
const services={'web-design':['Web design','Diseño web'],'local-seo':['Local SEO','SEO local'],'ai-chatbots':['AI chatbots','Chatbots con IA']}
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const valid=s=>typeof s==='string' && s.trim().length>0
const slug=s=>assert(valid(s)&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s),'Invalid slug')
const hub=l=>l==='en'?'/blog/':'/es/blog/'
const url=(a,l)=>hub(l)+a[l].slug+'/'
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
const read=p=>fs.readFileSync(p,'utf8')
function write(p,data){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data)}
function validate(a){
  slug(a.id)
  assert(Object.hasOwn(services,a.topic)&&/^\d{4}-\d\d-\d\d$/.test(a.date)&&new Date(a.date).toISOString().startsWith(a.date))
  assert(a.date<=new Date().toISOString().slice(0,10),'Future publication')
  for(const l of langs){
    const t=a[l]
    assert(t?.approved===true,'Each translation requires approval')
    slug(t.slug)
    assert([t.title,t.description,t.alt,t.intro].every(valid)&&t.description.length<=180&&t.title.length<=90)
    assert(t.sections.length>=2 && t.sections.every(s=>valid(s.heading)&&s.paragraphs.length&&s.paragraphs.every(valid)))
    assert(t.sources.length && t.sources.every(s=>valid(s.label)&&new URL(s.url).protocol==='https:'))
    assert(quality(t.ratings).score>=90,'Below review threshold')
  }
  assert(a.en.title!==a.es.title&&a.en.intro!==a.es.intro,'Missing translation')
}
async function images(file,dir){
  const input=sharp(file).rotate()
  const meta=await input.metadata()
  assert(['png','jpeg','webp'].includes(meta.format)&&Math.min(meta.width,meta.height)>=630&&Math.max(meta.width,meta.height)>=1200,'Need a full size cover')
  for(const w of [480,800,1200]){
    let data
    for(const q of [83,78,72,66]){
      data=await input.clone().resize(w,Math.round(w*.525),{fit:'cover'}).webp({quality:q,effort:5}).toBuffer()
      if(data.length<=150000)break
    }
    if(data.length>150000) console.warn(w,'over target',data.length)
    write(dir+'/'+w+'.webp',data)
  }
}
async function build(root,inbox){
  const file=p=>path.join(root,p)
  const list=file('_editorial/articles.json')
  const posts=JSON.parse(read(list))
  const additions=[]
  if(inbox){
    const a=JSON.parse(read(path.join(inbox,'article.json')))
    validate(a)
    assert(!posts.some(p=>p.id===a.id),'Existing article')
    posts.push(a); additions.push(a)
  }
  const paths=new Set()
  for(const a of posts){
    validate(a)
    for(const l of langs){const u=url(a,l);assert(!paths.has(u),'Duplicate URL');paths.add(u)}
  }
  for(const a of additions)await images(path.join(inbox,'cover.png'),file('/blog/media/'+a.id))
  for(const a of posts)for(const w of [480,800,1200]){
    const m=await sharp(file('/blog/media/'+a.id+'/'+w+'.webp')).metadata()
    assert(m.width===w&&m.height===Math.round(w*.525)&&m.format==='webp')
  }
  posts.sort((a,b)=>b.date.localeCompare(a.date))
  const css=read(path.join(__dirname,'style.css'))
  const sitemap=read(file('sitemap.xml'))
  const urls=[]
  for(const [i,l] of langs.entries()){
    const tr=(en,es)=>i?es:en, other=i?'en':'es'
    const link=(href,label)=>`<a href="${esc(href)}">${esc(label)}</a>`
    const image=(a,hero=false)=>{
      const src='/blog/media/'+a.id+'/'
      return `<img width="1200" height="630" src="${src}1200.webp" srcset="${src}480.webp 480w, ${src}800.webp 800w, ${src}1200.webp 1200w" sizes="(max-width:650px) 90vw, ${hero?'760':'360'}px" ${hero?'fetchpriority="high"':'loading="lazy"'} alt="${esc(a[l].alt)}">`
    }
    function page(a,title,desc,body,ld){
      const route=k=>a?url(a,k):hub(k)
      const loc=origin+route(l)
      urls.push(loc)
      const html=`<!doctype html>
<html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Digital World Pro</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${loc}">
${[...langs,'x-default'].map(k=>`<link rel="alternate" hreflang="${k}" href="${origin+route(k==='x-default'?'en':k)}">`).join('\n')}
<meta property="og:title" content="${esc(title)}"><meta property="og:url" content="${loc}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${a?'article':'website'}">
${a?`<meta property="og:image" content="${origin}/blog/media/${a.id}/1200.webp"><meta name="twitter:card" content="summary_large_image">`:''}
<script type="application/ld+json">${json({'@context':'https://schema.org',url:loc,inLanguage:l,...ld})}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-HDBLMMJFCK"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-HDBLMMJFCK')</script>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;800&family=Open+Sans:wght@400;600&display=swap">
<style>${css}${a?.id==='allentown-website-cost'?read(path.join(__dirname,'allentown-website-cost/article.css')):''}</style></head><body>
<header><a class="brand" href="/"><img src="/1000064432.jpg" width="36" height="36" alt="">Digital World Pro</a><nav>
${link(hub(l),tr('Guides','Guías'))}${link('/#contact',tr('Contact','Contacto'))}<a lang="${other}" href="${route(other)}">${tr('Español','English')}</a></nav></header>
<main>${body}
<aside><small>Digital World Pro</small><h2>${tr('How does your website perform?','¿Cómo funciona tu sitio web?')}</h2>
${link('/website-scanner.html',tr('Run a free website scan →','Analiza tu sitio gratis (en inglés) →'))}</aside></main>
<footer>${link('/','Digital World Pro')}<nav>${Object.keys(services).map(k=>link('/'+k+'.html',services[k][i])).join('')}</nav></footer>
${a?.id==='allentown-website-cost'?'<script>'+read(path.join(__dirname,'allentown-website-cost/calculator.js'))+'</script>':''}
<script src="/lead-tracking.js" defer></script></body></html>\n`
      write(file(route(l)+'index.html'),html)
    }
    const cards=arr=>`<div class="grid">${arr.map(a=>`<a class="card" href="${url(a,l)}">${image(a)}<small>${services[a.topic][i]} · ${a.date}</small><h3>${esc(a[l].title)}</h3><p>${esc(a[l].description)}</p><b>${tr('Read guide','Leer guía')} →</b></a>`).join('')}</div>`
    const title=tr('Small business guides for the Lehigh Valley','Guías para pequeños negocios del valle de Lehigh')
    const desc=tr('Explore a local website example, check your visibility on Google and plan how to handle new inquiries.','Explora un ejemplo de diseño web, revisa tu visibilidad en Google y organiza las consultas de tus clientes.')
    const resources=[
      ['/work/landscaping-website.html',tr('Inside a landscaping website','Un sitio web de jardinería'),tr('See how project photos and a quote form work together.','Descubre cómo combinar fotos de proyectos con un formulario de presupuesto.')],
      ['/local-seo.html',tr('Local search and Maps','Búsquedas locales y Maps'),tr('Review what customers see when they look for nearby services.','Revisa qué ven tus clientes cuando buscan servicios cercanos.')],
      ['/ai-chatbots.html',tr('After-hours inquiries','Consultas fuera de horario'),tr('Explore ways to answer questions while your team is away.','Explora cómo responder preguntas cuando tu equipo no está disponible.')]]
    page(null,title,desc,`<div class="hero"><small>Digital World Pro / ${tr('Field guides','Guías prácticas')}</small><h1>${title}</h1><p>${desc}</p></div>
${posts.length?'<h2>'+tr('Latest guides','Guías recientes')+'</h2>'+cards(posts):''}
<h2>${tr('Explore our work and services','Ejemplos y servicios en inglés')}</h2><div class="grid">${resources.map(([href,name,d],n)=>`<a class="card" href="${href}"><small>0${n+1} / ${services[Object.keys(services)[n]][i]}</small><h3>${name}</h3><p>${d}</p><b>${tr('Explore','Ver detalles')} →</b></a>`).join('')}</div>`,{'@type':'CollectionPage',name:title,description:desc,hasPart:posts.map(p=>({'@type':'BlogPosting',url:origin+url(p,l),headline:p[l].title}))})
    for(const a of posts){
      const t=a[l], related=posts.filter(b=>b.id!==a.id).sort((x,y)=>Number(y.topic===a.topic)-Number(x.topic===a.topic)).slice(0,2)
      // Preserve the reviewed bilingual quote calculator on every rebuild.
      const costGuide=a.id==='allentown-website-cost'
      const part=name=>read(path.join(__dirname,'allentown-website-cost',name))
      const story=costGuide
        ? '<article class="cost">'+part(l+'.html').replace('{{COVER}}',image(a,true))+'</article>'
        : `<article><div class="hero"><small>${services[a.topic][i]} · ${a.date}</small><h1>${esc(t.title)}</h1><p>${esc(t.intro)}</p></div>${image(a,true)}
${t.sections.map(s=>`<h2>${esc(s.heading)}</h2>${s.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')}`).join('')}
<p>${link('/'+a.topic+'.html',services[a.topic][i]+' · Digital World Pro →')}</p>
<h2>${tr('Sources','Fuentes')}</h2><ul>${t.sources.map(s=>'<li>'+link(s.url,s.label)+'</li>').join('')}</ul></article>`
      page(a,t.title,t.description,`${story}
${related.length?'<h2>'+tr('Related guides','Otras guías')+'</h2>'+cards(related):''}`,
      {'@type':'BlogPosting',headline:t.title,description:t.description,datePublished:a.date,mainEntityOfPage:origin+url(a,l),author:{'@type':'Organization',name:'Digital World Pro',url:origin+'/'},image:origin+'/blog/media/'+a.id+'/1200.webp'})
    }
  }
  const map=sitemap.replace(/\s*<!-- guides:start -->[\s\S]*?<!-- guides:end -->\s*/,'\n')
  assert(map.includes('</urlset>'))
  write(file('sitemap.xml'),map.trimEnd().replace(/\s*<\/urlset>$/, '\n  <!-- guides:start -->\n'+urls.map(u=>'  <url><loc>'+u+'</loc></url>').join('\n')+'\n  <!-- guides:end -->\n</urlset>\n'))
  write(list,JSON.stringify(posts,null,2)+'\n')
}
module.exports={build,validate}
if(require.main===module)build(process.cwd(),process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
