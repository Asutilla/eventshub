const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function wizard(initialVenue = '') {
  const form = {
    elements: {
      venueChoice: { value: '' },
      otherVenue: { value: '' },
      namedItem(name) { return this[name]; }
    }
  };
  const otherField = { hidden: true };
  const otherInput = { disabled: true, required: false, focus() {} };
  const error = { textContent: '', hidden: true };
  const stage = {
    querySelector(selector) {
      return {
        '#wizardForm': form,
        '#otherVenueField': otherField,
        '#evOtherVenue': otherInput
      }[selector] || null;
    }
  };
  const context = {
    EP: {
      ui: {
        todayISO: () => '2026-12-02',
        escapeHtml: value => String(value).replace(/[&<>"']/g, char =>
          ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
      },
      store: { getCategories: () => ['Workshop'], parseCurrencyToCents: () => 100 },
      components: { assigneePicker: {} },
      campusClock: { timeZone: 'Asia/Manila' }
    },
    document: { getElementById: () => null },
    crypto: { getRandomValues: a => a.fill(1) },
    FormData: class {
      forEach() {}
    },
    console
  };
  context.window = context;
  const original = fs.readFileSync('public/js/event-wizard.js', 'utf8');
  const source = original.replace(
    /  init\(\);\r?\n\}\)\(window\);/,
    `  global.testVenue = {
      initialize(venue) {
        draft = blankDraft(true);
        draft.event.venue = venue;
        initializeVenue();
        stage = global.testStage;
        errorEl = global.testError;
        mode = 'wizard';
        return draft;
      },
      html: stepOne,
      input: handleFieldChange,
      collect: collectStep,
      validate: validateStep
    };
    init();
})(window);`
  );
  assert.notEqual(source, original, 'Wizard test hook must be inserted');
  context.testStage = stage;
  context.testError = error;
  vm.runInNewContext(source, context);
  const draft = context.testVenue.initialize(initialVenue);
  return { api: context.testVenue, draft, form, otherField, otherInput, error };
}

test('venue selector offers all six campus venues and Other', () => {
  const { api } = wizard();
  const html = api.html();
  for (const name of ['Room 505', 'Inday Pining Teatro', 'Inday Terising Auditorium',
    'UV Gymnasium', 'Multimedia Center', 'UV Quadrangle']) {
    assert.match(html, new RegExp('>' + name + '</option>'));
  }
  assert.match(html, /Choose a venue/);
  assert.match(html, /Other \(specify a campus venue\)/);
  assert.match(html, /id="otherVenueField" hidden/);
});

test('unlisted AI suggestions are prefilled under Other, while UV Gym is normalized', () => {
  const suggested = wizard('Library Conference Room');
  assert.equal(suggested.draft.venueChoice, 'other');
  assert.match(suggested.api.html(), /value="Library Conference Room"/);
  assert.match(suggested.api.html(), /name="otherVenue"[^>]*required/);

  const listed = wizard('uv gym');
  assert.equal(listed.draft.venueChoice, 'UV Gymnasium');
  assert.equal(listed.draft.event.venue, 'UV Gymnasium');
  assert.match(listed.api.html(), /value="UV Gymnasium" selected/);
});

test('Other is required, and switching venues preserves the custom name for review', () => {
  const { api, draft, form, otherField, otherInput, error } = wizard();
  Object.assign(draft.event, {
    title: 'Campus workshop', category: 'Workshop', date: '2026-12-20', startTime: '10:00',
    budgetText: '500'
  });
  form.elements.venueChoice.value = 'other';
  api.input({ target: { name: 'venueChoice', value: 'other' } });
  assert.equal(otherField.hidden, false);
  assert.equal(otherInput.required, true);
  assert.equal(api.validate(1), false);
  assert.equal(error.textContent, 'Please enter a campus venue.');

  form.elements.otherVenue.value = 'Library Conference Room';
  api.input({ target: { name: 'otherVenue', value: form.elements.otherVenue.value } });
  assert.equal(api.validate(1), true);
  assert.equal(draft.event.venue, 'Library Conference Room');
  form.elements.venueChoice.value = 'Room 505';
  api.input({ target: { name: 'venueChoice', value: 'Room 505' } });
  assert.equal(otherField.hidden, true);
  assert.equal(otherInput.disabled, true);
  api.collect();
  assert.equal(draft.event.venue, 'Room 505');
  form.elements.venueChoice.value = 'other';
  api.input({ target: { name: 'venueChoice', value: 'other' } });
  api.collect();
  assert.equal(draft.event.venue, 'Library Conference Room');
});
