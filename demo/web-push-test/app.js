const button = document.getElementById('subscribe');
const status = document.getElementById('status');
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
// Public application server key advertised by the test relay at ntfy.sh/config.js.
const relayKey = Uint8Array.from(atob('BEMjM0sNxh41x0a6Lz3YaqkJ7AUhZefxsOQgw+at69i0fM1CybVBcj7+QQXf4N/tPCgFnOXdRbQ5jrSrr9Yg9Lc='), c => c.charCodeAt(0));
let registration;
let enabled = false;
function usesRelay(sub) {
  const key = new Uint8Array(sub?.options.applicationServerKey);
  return key.length === relayKey.length && key.every((value,i) => value === relayKey[i]);
}
async function registerReceiver(sub) {
  const {endpoint,keys} = sub.toJSON();
  const res = await fetch('https://ntfy.sh/v1/webpush', {
    method:'POST', body:JSON.stringify({endpoint, ...keys, topics:[window.testChatTopic]})
  });
  if (!res.ok) throw Error('알림 서버 등록 실패 (' + res.status + ')');
  enabled = true;
  button.textContent = '새 메시지 알림 끄기';
  status.textContent = '알림이 켜졌어요. 폰을 잠그고 다른 기기에서 메시지를 보내 보세요.';
}
async function init() {
  if (ios && !standalone) {
    status.textContent = '아이폰에서 알림을 받으려면 Safari에서 홈 화면에 추가하고 새 아이콘으로 열어 주세요.';
    return;
  }
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) {
    status.textContent = '이 브라우저에서는 알림을 지원하지 않습니다.';
    return;
  }
  await navigator.serviceWorker.register('./web-push-test-sw.js',{scope:'./web-push-test.html'});
  registration = await navigator.serviceWorker.ready;
  const sub = await registration.pushManager.getSubscription();
  if (sub && usesRelay(sub)) await registerReceiver(sub);
}
button.onclick = async () => {
  button.disabled = true;
  try {
    if (enabled) {
      const sub = await registration.pushManager.getSubscription();
      if (sub && !(await sub.unsubscribe())) throw Error('해제 후 다시 시도해 주세요.');
      enabled = false;
      button.textContent = '새 메시지 알림 켜기';
      status.textContent = '이 기기의 알림을 껐어요.';
      return;
    }
    if (await Notification.requestPermission() !== 'granted') {
      status.textContent = '기기 설정에서 이 웹앱의 알림을 허용해 주세요.';
      return;
    }
    let sub = await registration.pushManager.getSubscription();
    if (sub && !usesRelay(sub)) {await sub.unsubscribe(); sub = null;}
    sub ||= await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:relayKey});
    await registerReceiver(sub);
  } catch (e) {status.textContent = '설정을 완료하지 못했어요. ' + e.message;}
  finally {button.disabled = false;}
};
init().catch(e => {status.textContent='알림 준비 실패 · '+e.message;})
  .finally(() => {button.disabled = !registration;});
