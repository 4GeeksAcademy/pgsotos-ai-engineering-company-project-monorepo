// Mobile navigation (<details> in the header): it closes after choosing a link, with Escape
// and when clicking outside, so it never stays open over the content.
(function () {
  'use strict';

  var menu = document.querySelector('header details');
  if (!menu) return;
  var toggle = menu.querySelector('summary');

  function close() {
    menu.removeAttribute('open');
  }

  menu.addEventListener('click', function (event) {
    if (event.target.closest('a')) close();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && menu.open) {
      close();
      if (toggle) toggle.focus();
    }
  });

  document.addEventListener('click', function (event) {
    if (menu.open && !menu.contains(event.target)) close();
  });
})();
