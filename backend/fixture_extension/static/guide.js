'use strict';
(async () => {
  const spec = await fetch('/cases.json', {cache:'no-store'}).then(r => r.json());
  const byId = (id) => document.getElementById(id);
  let serial = 0;
  const makeToken = () => {
    // Deterministic session counter, no random behavior. Timestamp is identity only,
    // never a visual/behavior branch. Existing token collisions require a fresh session.
    serial += 1;
    byId('token').value = 'fixture_' + Date.now().toString(36) + '_' + serial.toString(36).padStart(4,'0') + '_notice';
  };
  const update = () => {
    const c = spec.cases.find(c => c.case_id === byId('case').value);
    if (!c) return;
    const path = '/c/' + c.case_id + '/' + byId('token').value;
    byId('purpose').textContent = c.purpose;
    byId('expected').textContent = c.expected_verdict + ' / ' + c.expected_completion + '（명세）';
    byId('android').textContent = c.requires_real_android.join(' · ');
    byId('limitations').textContent = c.limitations.join(' · ');
    byId('android-url').value = 'http://10.0.2.2:8877' + path;
    byId('host-url').value = location.origin + path;
    byId('observations').href = '/observations/' + byId('token').value;
  };
  const filter = () => {
    const options = spec.cases.filter(c => byId('group').value === 'all' || c.group === byId('group').value);
    byId('case').replaceChildren(...options.map(c => { const o = document.createElement('option'); o.value=c.case_id; o.textContent=c.case_id + ' — ' + c.purpose; return o; }));
    makeToken(); update();
  };
  byId('group').addEventListener('change', filter);
  byId('case').addEventListener('change', () => {makeToken(); update();});
  byId('new-token').addEventListener('click', () => {makeToken(); update();});
  for (const [button,input] of [['copy-android','android-url'],['copy-host','host-url']]) {
    byId(button).addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(byId(input).value); byId('feedback').textContent='복사했습니다.'; }
      catch { byId(input).focus(); byId(input).select(); byId('feedback').textContent='선택된 URL을 Ctrl+C로 복사하세요.'; }
    });
  }
  filter();
})();
