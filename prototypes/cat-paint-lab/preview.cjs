const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const entry='/prototypes/cat-paint-lab/index.html';
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const key=url.pathname==='/'?entry:url.pathname;
 if(key!==entry&&!/^\/app\/assets\/(?:cats|cat-roll)\/[a-z0-9-]+\.webp$/.test(key)){
  res.writeHead(404).end();return;
 }
 const src=fs.createReadStream(path.join(root,key));
 src.once('open',()=>{res.setHeader('Content-Type',key===entry?'text/html; charset=utf-8':'image/webp');res.setHeader('Cache-Control','no-store');src.pipe(res);});
 src.once('error',()=>res.writeHead(404).end());
});
server.listen(47189,'127.0.0.1',()=>console.log('http://127.0.0.1:47189'+entry));

