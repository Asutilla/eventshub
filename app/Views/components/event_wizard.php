<div class="overlay overlay--wizard" id="wizardOverlay" role="dialog" aria-modal="true" aria-labelledby="wizardTitle" hidden>
  <div class="wizard-panel" role="document">

    <header class="wizard-header">
      <div class="wizard-header__top">
        <div>
          <span class="eyebrow">Create an event</span>
          <h2 class="wizard-title" id="wizardTitle">Event Details</h2>
          <p class="wizard-subtitle" id="wizardSubtitle">Set up the core schedule, venue and budget for your event.</p>
        </div>
        <button type="button" class="icon-btn" id="wizardCloseBtn" aria-label="Close event wizard">
          <i data-lucide="x" aria-hidden="true"></i>
        </button>
      </div>

      <nav class="wizard-stepper" id="wizardStepper" aria-label="Creation steps">
        <button type="button" class="wizard-step is-active" data-wizard-step="1" aria-current="step">
          <span class="wizard-step__num">1</span><span class="wizard-step__label">Event Details</span>
        </button>
        <button type="button" class="wizard-step" data-wizard-step="2">
          <span class="wizard-step__num">2</span><span class="wizard-step__label">Requirements</span>
        </button>
        <button type="button" class="wizard-step" data-wizard-step="3">
          <span class="wizard-step__num">3</span><span class="wizard-step__label">Task Delegation</span>
        </button>
        <button type="button" class="wizard-step" data-wizard-step="4">
          <span class="wizard-step__num">4</span><span class="wizard-step__label">Review &amp; Create</span>
        </button>
      </nav>
    </header>

    <div class="wizard-body" id="wizardBody">
      <div class="wizard-stage" id="wizardStage"></div>
      <p class="wizard-error" id="wizardError" role="alert" hidden></p>
    </div>

    <dialog class="custom-requirement-dialog" id="customRequirementDialog" aria-labelledby="customRequirementTitle">
      <form method="dialog" id="customRequirementForm">
        <h3 id="customRequirementTitle">Add a custom requirement</h3>
        <label for="customRequirementName">Requirement name</label>
        <input id="customRequirementName" name="customRequirementName" required maxlength="80" autocomplete="off">
        <div class="wizard-discard__actions">
          <button type="button" class="btn btn--secondary btn--sm" id="cancelCustomRequirementBtn">Cancel</button>
          <button type="submit" class="btn btn--primary btn--sm">Add Requirement</button>
        </div>
      </form>
    </dialog>

    <footer class="wizard-footer">
      <span class="meta-text" id="wizardFooterMeta">Step 1 of 4</span>
      <div class="wizard-footer__actions">
        <button type="button" class="btn btn--secondary" id="wizardBackBtn" hidden>Back</button>
        <button type="button" class="btn btn--primary" id="wizardContinueBtn">Continue</button>
        <button type="button" class="btn btn--primary" id="wizardCreateBtn" hidden>Create Event</button>
      </div>
    </footer>

    <div class="wizard-discard" id="wizardDiscardOverlay" hidden>
      <div class="wizard-discard__card" role="alertdialog" aria-modal="true" aria-labelledby="wizardDiscardTitle" aria-describedby="wizardDiscardText">
        <h3 id="wizardDiscardTitle">Discard unsaved event?</h3>
        <p id="wizardDiscardText">You have an unsaved draft. Closing now will discard it.</p>
        <div class="wizard-discard__actions">
          <button type="button" class="btn btn--secondary btn--sm" id="wizardKeepEditingBtn">Keep Editing</button>
          <button type="button" class="btn btn--primary btn--sm" id="wizardConfirmDiscardBtn">Discard Draft</button>
        </div>
      </div>
    </div>

  </div>
</div>
