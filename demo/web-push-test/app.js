const el = id => document.getElementById(id);
const statusText = message => {el('status').textContent = message;};
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let registration, key;
function showSubscription(sub) {
  el('token').value = JSON.stringify(sub.toJSON());
  el('paired').hidden = false;
  el('subscribe').hidden = true;
}
async function init() {
  if (ios && !standalone) {el('guide').textContent='Safari의 공유 메뉴에서 ‘홈 화면에 추가’를 선택한 뒤, 새 아이콘으로 다시 열어 주세요.';return;}
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) {statusText('이 브라우저에서는 웹 푸시를 사용할 수 없습니다.');return;}
  await navigator.serviceWorker.register('./web-push-test-sw.js', {scope:'./web-push-test.html'});
  registration = await navigator.serviceWorker.ready;
  const data = await fetch('./web-push-test/public-key.json', {cache:'no-store'}).then(r => r.json());
  key = Uint8Array.from(atob(data.publicKey.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
  const sub = await registration.pushManager.getSubscription();
  if (sub) showSubscription(sub);
  el('subscribe').disabled=false;
}
el('subscribe').onclick = async () => {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {statusText('알림 권한이 필요합니다. 기기 또는 브라우저 설정에서 이 웹앱의 알림을 허용해 주세요.');return;}
    showSubscription(await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key}));
    statusText('알림 수신 준비가 됐습니다.');
  } catch(e) {statusText('알림 등록 실패 · '+e.message);}
};
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('token').value);statusText('수신 정보를 복사했습니다.');}catch{el('token').select();statusText('선택한 수신 정보를 직접 복사해 주세요.');}};
const expires = Number(new URLSearchParams(location.search).get('until'));
function home(text){history.replaceState(null,'',location.pathname);el('invite').hidden=true;el('setup').hidden=false;statusText(text);}
if(expires>Date.now()){el('setup').hidden=true;el('invite').hidden=false;}else if(expires){home('이 테스트 신청은 만료되었습니다.');}
el('accept').onclick=()=>home(Date.now()>=expires?'이 테스트 신청은 만료되었습니다.':'수락 화면까지 확인했습니다. 음성 연결은 이번 테스트 범위 밖입니다.');
el('dismiss').onclick=()=>home('신청을 닫았습니다.');
init().catch(e=>statusText('준비 실패 · '+e.message));
