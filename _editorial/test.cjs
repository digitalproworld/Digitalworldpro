const fs=require('node:fs'), os=require('node:os'), path=require('node:path'), assert=require('node:assert/strict')
const {build,validate}=require('./build.cjs'),{quality,weights,difficulty}=require('./score.cjs')
const sharp=require('sharp')
async function test(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'guides-'))
  try{
    const p=x=>path.join(dir,x), read=x=>fs.readFileSync(p(x),'utf8')
    fs.mkdirSync(p('_editorial'))
    fs.writeFileSync(p('_editorial/articles.json'),'[]')
    fs.writeFileSync(p('sitemap.xml'),'<urlset><url><loc>https://digitalworldpro.online/</loc></url></urlset>')
    const results=Array.from({length:5},(_,n)=>({url:'https://example.org/'+n,evidence:'fixture',intent:true,local:false,depth:true,established:false}))
    assert.equal(difficulty(results).difficulty,60)
    assert.equal(difficulty([]).difficulty,null)
    assert.equal(quality(weights).score,100)
    const sample=l=>({approved:true,title:l+' title',intro:l+' <script>',slug:l+'-guide',alt:'sample',description:'example',sections:['one','two'].map(heading=>({heading,paragraphs:['sample text']})),sources:[{label:'reference',url:'https://example.org'}],ratings:{...weights}})
    const a={date:'2026-01-01',topic:'web-design',id:'alpha',en:sample('en'),es:sample('es')}
    for(const override of [{approved:false},{ratings:{...weights,intent:0}},{slug:'../bad'},{sources:[{label:'bad',url:'javascript:void(0)'}]}])
      assert.throws(()=>validate({...a,es:{...a.es,...override}}))
    await sharp({create:{width:1400,height:780,channels:3,background:'#063548'}}).png().toFile(p('cover.png'))
    const add=async()=>{fs.writeFileSync(p('article.json'),JSON.stringify(a));await build(dir,dir)}
    await add()
    await assert.rejects(add())
    a.id='beta';a.en.slug='another';a.es.slug='otra'
    await add()
    const map=read('sitemap.xml')
    await build(dir)
    assert.equal(map,read('sitemap.xml'))
    assert.equal(map.match(/<loc>/g).length,7)
    const html=read('blog/en-guide/index.html')
    assert(html.includes('&lt;script&gt;')&&html.includes('/es/blog/es-guide/')&&html.includes('/blog/another/'))
    assert.equal(JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])['@type'],'BlogPosting')
    assert(read('es/blog/index.html').includes('/es/blog/otra/'))
    console.log('Passed scoring, approval, input safety, images, translation, links, schema and sitemap checks.')
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
test().catch(e=>{console.error(e);process.exitCode=1})
