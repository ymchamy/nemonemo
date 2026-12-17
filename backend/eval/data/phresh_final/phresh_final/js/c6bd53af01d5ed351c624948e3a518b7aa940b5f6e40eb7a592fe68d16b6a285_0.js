// This demo intentionally blocks any network activity and warns the user.
    function demoSubmit(e){
      e.preventDefault();
      const user = document.getElementById('demo-user').value.trim();
      if(!user){ alert('Demo: enter a username or email to continue (this is non-functional).'); return false; }
      const ok = confirm('This is a demo login that does NOT connect to Ledger Live. Do NOT enter real passwords or recovery phrases. Press OK to acknowledge.');
      if(!ok){ document.getElementById('demo-warning').style.display = 'block'; return false; }
      alert('Acknowledged. This demo does not transmit or store data.');
      return false;
    }
    function showTips(){
      alert('Security tips:\\n• Use official ledger.com downloads.\\n• Never disclose your 24-word recovery phrase.\\n• Keep firmware and app updated.');
    }