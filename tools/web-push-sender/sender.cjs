const http = require('node:http');
const fs = require('node:fs');
const push = require('web-push');
const origin = 'http://127.0.0.1:48761';
const keys = JSON.parse(fs.readFileSync('.local/vapid.json'));
push.setVapidDetails('https://bwm.kr/demo/web-push-test.html', keys.publicKey, keys.privateKey);
const server = http.createServer(async (req,res) => {
  function reply(code, text, type='text/plain') {
    res.writeHead(code, {'content-type':type+'; charset=utf-8','cache-control':'no-store','x-frame-options':'DENY'});
    res.end(text);
  }
  if (req.headers.host !== new URL(origin).host) return reply(403,'로컬 주소를 사용하세요.');
  if (req.method==='GET' && req.url==='/') return reply(200,fs.readFileSync('sender.html'),'text/html');
  if (req.method==='GET' && req.url==='/style.css') return reply(200,fs.readFileSync('../../demo/web-push-test/style.css'),'text/css');
  if (req.method!=='POST' || req.url!=='/send') return reply(404,'요청을 찾을 수 없습니다.');
  if (req.headers.origin!==origin || req.headers['content-type']!=='application/json') return reply(403,'맥 발송 화면에서 시도하세요.');
  try {
    let body='';
    for await (const chunk of req) {body+=chunk;if(body.length>10000)return reply(413,'수신 정보가 너무 깁니다.');}
    const sub=JSON.parse(body);
    const url=new URL(sub.endpoint);
    if(url.protocol!=='https:' || url.port || url.username || url.password || !['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com'].some(host=>url.hostname===host || url.hostname.endsWith('.'+host))) return reply(400,'지원하는 휴대폰 푸시 주소를 확인하세요.');
    if(!sub.keys?.p256dh || !sub.keys?.auth) return reply(400,'수신 정보 전체를 붙여 넣으세요.');
    await push.sendNotification(sub,JSON.stringify({until:Date.now()+120000}),{TTL:120,urgency:'high',timeout:10000});
    reply(200,'푸시 서비스가 접수했습니다. 휴대폰 잠금 화면을 확인하세요.');
  } catch(error) {
    reply(400,error.statusCode===410?'구독이 만료되었습니다. 다시 등록하세요.':'발송 실패 · '+(error.statusCode || error.code || '수신 정보 오류'));
  }
});
server.listen(48761,'127.0.0.1',()=>console.log('맥 발송 화면 '+origin));
