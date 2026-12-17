(function(){
    const quiz = document.getElementById('mpq-sidebar-quiz');
    if (!quiz) return; // Exit if quiz element doesn't exist

    const questions = quiz.querySelectorAll('.mpq-question');
    const resultsContainer = quiz.querySelector('#mpq-results');
    const restartBtn = quiz.querySelector('#mpq-restart');
    let currentQ = 0;
    let answers = {};

    const resultsData = {
      'ONLINE_TASKER': { 
          title: 'Your Profile: The Pocket-Money Pro!', 
          description: 'You excel at making money from your phone or laptop in your spare time. Here is your personalized playbook:', 
          links: [ 
              { text: 'GUIDE: The Highest-Paying Survey Sites', url: 'https://moneypantry.com/get-paid-take-surveys/' }, 
              { text: '🔥 Hot Opportunity: Earn $20+/hr Testing Websites', url: 'https://moneypantry.com/get-paid-to-test-websites/' }, 
              { text: 'TOP DOLLAR: Unlock $50-$200 for University Studies', url: 'https://moneypantry.com/universities-paid-research-studies/' } 
          ] 
      },
      'GIG_ECONOMY_GO_GETTER': { 
          title: 'Your Profile: The Mobile Moneymaker!', 
          description: 'You thrive on flexibility and being on the move. Your phone is your command center for earning cash. Start with these:', 
          links: [ 
              { text: 'Compare Pay: The Best Delivery Gigs (Up to $38/hr)', url: 'https://moneypantry.com/best-delivery-apps-to-work-for/' }, 
              { text: 'The "Get Paid to Shop" Masterlist ($25/hr!)', url: 'https://moneypantry.com/jobs-like-instacart-shopper/' }, 
              { text: 'Shocking But True: Get Paid Just to Walk', url: 'https://moneypantry.com/get-paid-walk/' } 
          ] 
      },
      'HOME_ENTREPRENEUR': { 
          title: 'Your Profile: The Home-Based CEO!', 
          description: 'You have a knack for turning everyday items or skills into real profit. It\'s time to build your empire from home:', 
          links: [ 
              { text: 'Instant Cash: Find Profitable Things to Sell NOW', url: 'https://moneypantry.com/things-you-can-sell-to-make-money/' }, 
              { text: 'What Sells Best on Facebook? (See The Viral Hits)', url: 'https://moneypantry.com/best-selling-items-on-facebook-marketplace/' }, 
              { text: 'Your Guide to Selling Used Books for Max Profit', url: 'https://moneypantry.com/sell-used-books/' } 
          ] 
      }
    };

    function showQuestion(index) {
      questions.forEach((q, i) => {
        q.classList.toggle('mpq-hidden', i !== index);
      });
      // On page load, focus on the question container itself, not a button inside it
      if (questions[index]) {
        questions[index].focus({ preventScroll: true }); // <-- FIX: Added preventScroll
      }
    }

    function showResults() {
      let profile = 'ONLINE_TASKER'; 
      if (answers['2'] === 'in-person' || answers['3'] === 'car') {
        profile = 'GIG_ECONOMY_GO_GETTER';
      } else if (answers['2'] === 'creative' || answers['3'] === 'stuff') {
        profile = 'HOME_ENTREPRENEUR';
      }

      const result = resultsData[profile];
      resultsContainer.innerHTML = `
        <h4>${result.title}</h4>
        <p>${result.description}</p>
        <ul style="padding-left: 1.25rem;">
          ${result.links.map(link => `<li><a href="${link.url}" target="_blank" rel="noopener noreferrer">${link.text}</a></li>`).join('')}
        </ul>`;
      
      questions.forEach(q => q.classList.add('mpq-hidden'));
      resultsContainer.classList.remove('mpq-hidden');
      restartBtn.classList.remove('mpq-hidden');
      resultsContainer.focus({ preventScroll: true });
    }
    
    function restartQuiz() {
        currentQ = 0;
        answers = {};
        resultsContainer.classList.add('mpq-hidden');
        restartBtn.classList.add('mpq-hidden');
        resultsContainer.innerHTML = '';
        showQuestion(currentQ);
    }

    quiz.addEventListener('click', function(e) {
      const option = e.target.closest('.mpq-option');
      const restart = e.target.closest('#mpq-restart');

      if (option) {
        const qNum = option.closest('.mpq-question').dataset.q;
        answers[qNum] = option.dataset.value;
        currentQ++;
        if (currentQ < questions.length) {
          showQuestion(currentQ);
        } else {
          showResults();
        }
      } else if (restart) {
        restartQuiz();
      }
    });

    // We now make the containers focusable in the HTML by adding tabindex="-1"
    questions.forEach(q => q.setAttribute('tabindex', '-1'));
    resultsContainer.setAttribute('tabindex', '-1');

    // Initialize quiz
    showQuestion(currentQ);
  })();