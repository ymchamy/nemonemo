document.addEventListener('DOMContentLoaded', function() {
    const submitBtn = document.getElementById('submitBtn');
    const robotInput = document.getElementById('robotInput');
    
    // 入力フィールドの変更を監視
    function checkInput() {
      const robotValue = robotInput.value.trim();
      
      // 「私はロボットではありません」が入力された場合のみボタンを有効化
      if (robotValue === '私はロボットではありません') {
        submitBtn.disabled = false;
      } else {
        submitBtn.disabled = true;
      }
    }
    
    // 入力フィールドの変更を監視
    robotInput.addEventListener('input', checkInput);
    
    // 送信ボタンのクリックイベント
    submitBtn.addEventListener('click', function() {
      // ローディング状態に変更
      submitBtn.innerHTML = '<span class="loading"></span>認証中...';
      submitBtn.disabled = true;
      
      // 2秒後に百度へ遷移
      setTimeout(function() {
        window.location.href = 'https://www.google.com';
      }, 2000);
    });
    
    // Enterキーで送信
    document.addEventListener('keypress', function(e) {
      if (e.key === 'Enter' && !submitBtn.disabled) {
        submitBtn.click();
      }
    });
  });