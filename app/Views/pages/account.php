<section class="account-page" aria-labelledby="accountPageTitle" data-account-page data-after-sign-in="<?= esc($afterSignIn, 'attr') ?>">
  <div class="account-page__story">
    <a class="account-page__brand" href="<?= esc($urls['home'], 'attr') ?>" aria-label="EventsHub home">
      <span class="brand__mark">
        <img src="<?= esc(base_url('images/eventshub-mark.svg'), 'attr') ?>" alt="" width="30" height="30">
      </span>
      <span><strong>EventsHub</strong><small>Event planning workspace</small></span>
    </a>
    <div class="account-page__message">
      <span class="eyebrow">Make space for great events</span>
      <h1 id="accountPageTitle">Your plans, all in one place.</h1>
      <p>Sign in to EventsHub or create an account to start planning.</p>
      <div class="account-page__preview" aria-hidden="true">
        <span class="account-page__preview-icon"><i data-lucide="calendar-check-2"></i></span>
        <span><strong>Campus Culture Night</strong><small>Event workspace · Team planning</small></span>
        <span class="badge badge--success">On track</span>
      </div>
    </div>
    <a class="account-page__back" href="<?= esc($urls['home'], 'attr') ?>"><i data-lucide="arrow-left"></i> Back to EventsHub</a>
  </div>

  <div class="account-page__form-side">
    <section class="account-card card" id="accountAuthCard" aria-labelledby="accountFormTitle">
      <div class="account-card__heading">
        <span class="section-mini-title" id="accountModeLabel">Welcome back</span>
        <h2 id="accountFormTitle">Sign in</h2>
        <p id="accountFormSubtitle">Use your EventsHub account to continue.</p>
      </div>

      <form id="accountLoginForm" method="post" class="account-form">
        <label>Email address<input type="email" name="email" autocomplete="email" required placeholder="you@example.com"></label>
        <label>Password<input type="password" name="password" autocomplete="current-password" required placeholder="Enter your password"></label>
        <p class="account-form__error" id="accountLoginError" role="alert" hidden></p>
        <button class="btn btn--primary account-form__submit" type="submit">Sign in <i data-lucide="arrow-right"></i></button>
      </form>

      <form id="accountSignUpForm" method="post" class="account-form" hidden>
        <label>Your name<input type="text" name="name" autocomplete="name" required maxlength="80" placeholder="Alex Reyes"></label>
        <label>Email address<input type="email" name="email" autocomplete="email" required placeholder="you@example.com"></label>
        <label>Password<input type="password" name="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"></label>
        <p class="account-form__error" id="accountSignUpError" role="alert" hidden></p>
        <button class="btn btn--primary account-form__submit" type="submit">Create account <i data-lucide="arrow-right"></i></button>
      </form>

      <p class="account-card__switch" id="accountModeSwitch">New to EventsHub? <button type="button" data-account-mode="signup">Create an account</button></p>
    </section>

    <section class="account-card account-verification card" id="accountVerificationCard" aria-labelledby="verificationTitle" hidden>
      <div class="account-card__heading">
        <h2 id="verificationTitle">Verify your email</h2>
        <p id="verificationInstructions">Enter the 4-digit code sent to <strong id="verificationEmail"></strong>.</p>
      </div>
      <form id="accountVerificationForm" class="account-form" method="post">
        <div class="account-code">
          <label class="sr-only" for="verificationCode">Verification code</label>
          <input class="account-code__input" id="verificationCode" type="text" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{4}" aria-describedby="verificationInstructions verificationExpiry" required>
          <?php for ($digit = 0; $digit < 4; $digit++): ?>
            <span class="account-code__cell" aria-hidden="true"></span>
          <?php endfor; ?>
        </div>
        <p class="badge account-verification__expiry" id="verificationExpiry"></p>
        <p class="account-form__error" id="verificationError" role="alert" hidden></p>
        <button type="submit" class="btn btn--primary account-verification__continue">Continue</button>
        <p class="account-card__switch account-verification__resend">
          Didn’t receive a code? <button type="button" id="verificationResend">Resend code</button>
        </p>
      </form>
      <p class="account-card__switch"><button type="button" id="verificationCancel">Go back</button></p>
    </section>

    <section class="account-card account-profile card" id="accountProfileCard" aria-labelledby="accountProfileTitle" hidden>
      <span class="account-profile__avatar" id="accountProfileInitials">EH</span>
      <span class="section-mini-title">Your account</span>
      <h2 id="accountProfileTitle">My profile</h2>
      <p id="accountProfileName"></p>
      <p class="account-profile__email" id="accountProfileEmail"></p>
      <div class="account-profile__settings">
        <h3>Profile details</h3>
        <form id="accountProfileForm" method="post" class="account-password-form">
          <label>Your name<input type="text" name="name" autocomplete="name" required maxlength="80" placeholder="Your name"></label>
          <label>Email address<input type="email" name="email" autocomplete="email" required placeholder="you@example.com"></label>
          <p class="account-form__error" id="accountProfileError" role="alert" hidden></p>
          <button class="btn btn--primary account-form__submit" type="submit">Save profile</button>
        </form>
      </div>
      <div class="account-profile__settings">
        <h3>Password settings</h3>
        <form id="accountPasswordForm" method="post" class="account-password-form">
          <label>Current password<input type="password" name="currentPassword" autocomplete="current-password" required placeholder="Enter your current password"></label>
          <label>New password<input type="password" name="newPassword" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"></label>
          <p class="account-form__error" id="accountPasswordError" role="alert" hidden></p>
          <button class="btn btn--primary account-form__submit" type="submit">Update password</button>
        </form>
      </div>
    </section>

  </div>
</section>
