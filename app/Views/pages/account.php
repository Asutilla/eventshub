<section class="account-page" aria-labelledby="accountPageTitle" data-account-page>
  <div class="account-page__story">
    <a class="account-page__brand" href="#home" data-nav-brand aria-label="EventsHub home">
      <span class="brand__mark" aria-hidden="true"><i data-lucide="calendar-days"></i></span>
      <span><strong>EventsHub</strong><small>Event planning workspace</small></span>
    </a>
    <div class="account-page__message">
      <span class="eyebrow">Make space for great events</span>
      <h1 id="accountPageTitle">Your plans, all in one place.</h1>
      <p>Sign in to your local demo account or create one to explore the EventsHub account experience.</p>
      <div class="account-page__preview" aria-hidden="true">
        <span class="account-page__preview-icon"><i data-lucide="calendar-check-2"></i></span>
        <span><strong>Campus Culture Night</strong><small>Event workspace · Team planning</small></span>
        <span class="badge badge--success">On track</span>
      </div>
    </div>
    <a class="account-page__back" href="#home" data-route="home"><i data-lucide="arrow-left"></i> Back to EventsHub</a>
  </div>

  <div class="account-page__form-side">
    <section class="account-card card" id="accountAuthCard" aria-labelledby="accountFormTitle">
      <div class="account-card__heading">
        <span class="section-mini-title" id="accountModeLabel">Welcome back</span>
        <h2 id="accountFormTitle">Sign in</h2>
        <p id="accountFormSubtitle">Use your local demo account to continue.</p>
      </div>

      <form id="accountLoginForm" class="account-form" novalidate>
        <label>Email address<input type="email" name="email" autocomplete="email" required placeholder="you@example.com"></label>
        <label>Password<input type="password" name="password" autocomplete="current-password" required placeholder="Enter your password"></label>
        <p class="account-form__error" id="accountLoginError" role="alert" hidden></p>
        <button class="btn btn--primary account-form__submit" type="submit">Sign in <i data-lucide="arrow-right"></i></button>
      </form>

      <form id="accountSignUpForm" class="account-form" novalidate hidden>
        <label>Your name<input type="text" name="name" autocomplete="name" required maxlength="80" placeholder="Alex Reyes"></label>
        <label>Email address<input type="email" name="email" autocomplete="email" required placeholder="you@example.com"></label>
        <label>Password<input type="password" name="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"></label>
        <p class="account-form__hint">Your demo account is saved in this browser only.</p>
        <p class="account-form__error" id="accountSignUpError" role="alert" hidden></p>
        <button class="btn btn--primary account-form__submit" type="submit">Create account <i data-lucide="arrow-right"></i></button>
      </form>

      <p class="account-card__switch" id="accountModeSwitch">New to EventsHub? <button type="button" data-account-mode="signup">Create an account</button></p>
    </section>

    <section class="account-card account-profile card" id="accountProfileCard" aria-labelledby="accountProfileTitle" hidden>
      <span class="account-profile__avatar" id="accountProfileInitials">EH</span>
      <span class="section-mini-title">Your local account</span>
      <h2 id="accountProfileTitle">My profile</h2>
      <p id="accountProfileName"></p>
      <p class="account-profile__email" id="accountProfileEmail"></p>
      <div class="account-profile__settings">
        <h3>Profile details</h3>
        <form id="accountProfileForm" class="account-password-form" novalidate>
          <label>Your name<input type="text" name="name" autocomplete="name" required maxlength="80" placeholder="Your name"></label>
          <label>Email address<input type="email" name="email" autocomplete="email" required placeholder="you@example.com"></label>
          <p class="account-form__error" id="accountProfileError" role="alert" hidden></p>
          <button class="btn btn--primary account-form__submit" type="submit">Save profile</button>
        </form>
      </div>
      <div class="account-profile__settings">
        <h3>Password settings</h3>
        <form id="accountPasswordForm" class="account-password-form" novalidate>
          <label>Current password<input type="password" name="currentPassword" autocomplete="current-password" required placeholder="Enter your current password"></label>
          <label>New password<input type="password" name="newPassword" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"></label>
          <p class="account-form__error" id="accountPasswordError" role="alert" hidden></p>
          <button class="btn btn--primary account-form__submit" type="submit">Update password</button>
        </form>
      </div>
    </section>

    <p class="account-page__notice"><i data-lucide="shield-check"></i> Demo account data stays in this browser. This page does not connect to a server.</p>
  </div>
</section>
