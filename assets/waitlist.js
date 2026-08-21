(function () {
  var API = 'https://hezwfdaiwhuhdubovloz.supabase.co/rest/v1/waitlist';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhlendmZGFpd2h1aGR1Ym92bG96Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY5MTYxNjcsImV4cCI6MjEwMjQ5MjE2N30.touAQLuZ0-l39kv3vSqOhH0fTZPRMWxaMGnQmzS_R-k';
  document.querySelectorAll('[data-waitlist]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('input[name=email]');
      var button = form.querySelector('button');
      var note = form.parentElement.querySelector('.note');
      var email = input.value.trim().toLowerCase();
      if (!email) return;
      button.disabled = true;
      fetch(API, {
        method: 'POST',
        headers: {
          'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
          'Content-Type': 'application/json', 'Prefer': 'resolution=ignore-duplicates'
        },
        body: JSON.stringify({ email: email, source: location.pathname })
      }).then(function (r) {
        if (r.ok || r.status === 409) {
          form.style.display = 'none';
          if (note) { note.textContent = "You're on the list. We'll be in touch."; note.className = 'note ok'; }
        } else {
          button.disabled = false;
          if (note) { note.textContent = 'That did not go through. Mind trying once more?'; }
        }
      }).catch(function () {
        button.disabled = false;
        if (note) { note.textContent = 'That did not go through. Mind trying once more?'; }
      });
    });
  });
})();
