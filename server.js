const express = require('express')
const axios = require('axios')
const cors = require('cors')
const path = require('path')
const fs = require('fs')
const os = require('os')
const AdmZip = require('adm-zip')
const multer = require('multer')

const app = express()
app.use(cors())
app.use(express.json({limit:'50mb'}))
app.use(express.static(path.join(__dirname)))

const API_KEY = 'sk-Obhv5liE2DOD4TQECdgJVd5H2mGwHuTErtWNZ2VnUkmBsFF3'
const API_URL = 'https://gpt-agent.cc/v1/chat/completions'

const upload = multer({dest:os.tmpdir()})

async function readFiles(files){
  let all = ''
  for(const f of files){
    try{
      if(f.originalname.endsWith('.zip')){
        const zip = new AdmZip(f.path)
        const entries = zip.getEntries()
        for(const e of entries){
          if(!e.isDirectory){
            const name = e.entryName
            if(name.match(/\.(txt|js|ts|html|css|json|md|py|java|php|go|sh)$/)){
              try{
                const c = e.getData().toString('utf8')
                all += `\n=== ${name} ===\n${c.slice(0,20000)}\n`
              }catch(e){}
            }
          }
        }
      }else{
        const c = fs.readFileSync(f.path,'utf8')
        all += `\n=== ${f.originalname} ===\n${c.slice(0,20000)}\n`
      }
    }catch(e){}
    fs.unlink(f.path,()=>{})
  }
  return all
}

app.post('/api/chat', upload.array('files'), async (req,res)=>{
  try{
    const prompt = req.body.prompt || ''
    const model = req.body.model || 'kimi-k2.5'
    const files = req.files || []

    const fileContent = await readFiles(files)
    const finalPrompt = (prompt + '\n' + fileContent).trim()

    const r = await axios.post(API_URL,{
      model,
      messages:[{role:'user',content:finalPrompt}],
      temperature:0.7
    },{
      headers:{Authorization:`Bearer ${API_KEY}`},
      timeout:120000
    })

    res.json({reply: r.data.choices?.[0]?.message?.content || '无返回'})
  }catch(e){
    console.error(e)
    res.json({reply:'请求失败：'+e.message})
  }
})

app.listen(3000,()=>{
  console.log('✅ 启动成功：http://localhost:3000')
  console.log('✅ 支持：图片 + 多文件 + ZIP 自动解析')
})