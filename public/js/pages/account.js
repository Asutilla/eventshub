/* ========================================================================
   Account forms backed by the EventsHub account service.
   ======================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};

  function initials(name) {
    return String(name || 'EventsHub').trim().split(/\s+/).map(function (part) { return part.charAt(0); }).slice(0, 2).join('').toUpperCase();
  }

  function setAvatar(user) {
    var button = document.getElementById('avatarBtn');
    if (!button || !user) return;
    button.textContent = initials(user.name);
    button.setAttribute('aria-label', 'Account: ' + user.name);
    button.title = user.name;
  }

  function init(root, route) {
    if (!root) return;
    var account = EP.account;
    var loginForm = root.querySelector('#accountLoginForm');
    var signupForm = root.querySelector('#accountSignUpForm');
    var profileForm = root.querySelector('#accountProfileForm');
    var passwordForm = root.querySelector('#accountPasswordForm');
    var authCard = root.querySelector('#accountAuthCard');
    var profileCard = root.querySelector('#accountProfileCard');
    var switchLine = root.querySelector('#accountModeSwitch');
    var modeLabel = root.querySelector('#accountModeLabel');
    var title = root.querySelector('#accountFormTitle');
    var subtitle = root.querySelector('#accountFormSubtitle');
    var next = route.registrationEventId
      ? EP.navigation.publicEventUrl(route.registrationEventId)
      : EP.baseUrl + 'home#home';

    function showMode(mode) {
      var signup = mode === 'signup';
      loginForm.hidden = signup;
      signupForm.hidden = !signup;
      modeLabel.textContent = signup ? 'Get started' : 'Welcome back';
      title.textContent = signup ? 'Create your account' : 'Sign in';
      subtitle.textContent = signup ? 'Create your EventsHub account.' : 'Use your EventsHub account to continue.';
      switchLine.innerHTML = signup
        ? 'Already have an account? <button type="button" data-account-mode="login">Sign in</button>'
        : 'New to EventsHub? <button type="button" data-account-mode="signup">Create an account</button>';
      root.querySelectorAll('.account-form__error').forEach(function (error) { error.hidden = true; error.textContent = ''; });
      if (EP.ui) EP.ui.hydrateIcons(root);
    }

    function showProfile(user) {
      authCard.hidden = true;
      profileCard.hidden = false;
      root.querySelector('#accountProfileInitials').textContent = initials(user.name);
      root.querySelector('#accountProfileName').textContent = user.name;
      root.querySelector('#accountProfileEmail').textContent = user.email;
      profileForm.querySelector('[name="name"]').value = user.name;
      profileForm.querySelector('[name="email"]').value = user.email;
      setAvatar(user);
    }

    root.addEventListener('click', function (event) {
      var modeButton = event.target.closest('[data-account-mode]');
      if (modeButton) { showMode(modeButton.getAttribute('data-account-mode')); return; }
    });

    loginForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(loginForm);
      var error = root.querySelector('#accountLoginError');
      account.login({ email: data.get('email'), password: data.get('password') }).then(function (result) {
        if (!result.ok) { error.textContent = result.error; error.hidden = false; return; }
        loginForm.reset();
        setAvatar(result.user);
        if (EP.ui) EP.ui.toast('Welcome back, ' + result.user.name);
        global.location.assign(next);
      });
    });

    signupForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(signupForm);
      var error = root.querySelector('#accountSignUpError');
      account.signUp({ name: data.get('name'), email: data.get('email'), password: data.get('password') }).then(function (result) {
        if (!result.ok) { error.textContent = result.error; error.hidden = false; return; }
        signupForm.reset();
        setAvatar(result.user);
        if (EP.ui) EP.ui.toast('Your account is ready, ' + result.user.name);
        global.location.assign(next);
      });
    });

    profileForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(profileForm);
      var error = root.querySelector('#accountProfileError');
      account.updateProfile({ name: data.get('name'), email: data.get('email') }).then(function (result) {
        if (!result.ok) { error.textContent = result.error; error.hidden = false; return; }
        error.textContent = '';
        error.hidden = true;
        showProfile(result.user);
        if (EP.ui) EP.ui.toast('Your profile has been updated');
      });
    });

    passwordForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(passwordForm);
      var error = root.querySelector('#accountPasswordError');
      account.changePassword({ currentPassword: data.get('currentPassword'), newPassword: data.get('newPassword') }).then(function (result) {
        if (!result.ok) { error.textContent = result.error; error.hidden = false; return; }
        passwordForm.reset();
        error.textContent = '';
        error.hidden = true;
        if (EP.ui) EP.ui.toast('Your password has been updated');
      });
    });

    showMode('login');
    account.getCurrentUser().then(function (user) { if (user) showProfile(user); });
    if (EP.ui) EP.ui.hydrateIcons(root);
    if (EP.animations) EP.animations.reveal(root);
  }

  EP.pages = EP.pages || {};
  EP.pages.account = { init: init };
})(window);
