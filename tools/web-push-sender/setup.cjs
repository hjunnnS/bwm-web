const fs = require('node:fs');
const push = require('web-push');
fs.mkdirSync('.local', {recursive:true, mode:0o700});
const file = '.local/vapid.json';
if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(push.generateVAPIDKeys()), {flag:'wx', mode:0o600});
const {publicKey} = JSON.parse(fs.readFileSync(file));
fs.writeFileSync('../../demo/web-push-test/public-key.json', JSON.stringify({publicKey})+'\n');
