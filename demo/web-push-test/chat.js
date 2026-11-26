(() => {
  const byId = id => document.getElementById(id);
  const roomPattern = /^#room=([a-f0-9-]{36})$/;
  const fromLink = location.hash.match(roomPattern);
  const room = fromLink?.[1] || crypto.randomUUID();
  if (!fromLink) history.replaceState(null, '', location.pathname + location.search + '#room=' + room);
  window.addEventListener('hashchange', () => location.reload());
  const invitation = location.origin + location.pathname + '#room=' + room;
  const endpoint = 'https://ntfy.sh/bwm-chat-' + room;
  const sender = sessionStorage.getItem('bwm-chat-device') || crypto.randomUUID();
  sessionStorage.setItem('bwm-chat-device', sender);
  const seen = new Set();
  const messages = byId('messages');
  const connection = byId('connection');
  const input = byId('message');
  const send = byId('send');
  let connected = false;
  let sending = false;
  const refresh = () => { send.disabled = sending || !connected || !input.value.trim(); };
  byId('share').onclick = async () => {
    try {
      await navigator.clipboard.writeText(invitation);
      byId('share').textContent = '초대 링크 복사됨';
    } catch {
      const field = byId('link');
      field.value = invitation;
      field.hidden = false;
      field.select();
    }
  };
  function display(event) {
    if (seen.has(event.id) || typeof event.message !== 'string') return;
    let data;
    try { data = JSON.parse(event.message); } catch { return; }
    if (!data || typeof data.text !== 'string' || typeof data.sender !== 'string') return;
    seen.add(event.id);
    byId('empty')?.remove();
    const row = document.createElement('article');
    const label = document.createElement('small');
    const bubble = document.createElement('div');
    const mine = data.sender === sender;
    row.className = mine ? 'mine' : 'theirs';
    label.textContent = (mine ? '나' : '상대') + ' · ' + new Date(event.time * 1000).toLocaleTimeString('ko-KR', {hour:'2-digit', minute:'2-digit'});
    bubble.textContent = data.text.slice(0,400);
    row.append(label,bubble);
    messages.append(row);
    messages.scrollTop = messages.scrollHeight;
  }
  const stream = new EventSource(endpoint + '/sse?since=10m');
  stream.onopen = () => {connected = true; connection.textContent = '채팅방 연결됨'; refresh();};
  stream.onerror = () => {connected = false; connection.textContent = '채팅방에 다시 연결 중…'; refresh();};
  stream.onmessage = e => {try {display(JSON.parse(e.data));} catch { /* Ignore non-message events. */ }};
  input.oninput = refresh;
  byId('compose').onsubmit = async e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || sending || !connected) return;
    sending = true;
    refresh();
    try {
      const response = await fetch(endpoint, {method:'POST', body:JSON.stringify({sender,text})});
      if (!response.ok) throw Error();
      display(await response.json());
      if (input.value.trim() === text) input.value = '';
    } catch {connection.textContent = '전송을 확인하지 못했어요. 대화 내용을 확인해 주세요.';}
    finally {sending = false;refresh();}
  };
})();
