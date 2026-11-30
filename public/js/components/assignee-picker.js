(function (global) {
  'use strict';

  var EP = global.EP;
  var escape = EP.ui.escapeHtml;

  function markup(id) {
    return '<div class="assignee-picker" data-assignee-picker>' +
      '<label for="' + id + '">Search members by name</label>' +
      '<input id="' + id + '" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" ' +
        'aria-controls="' + id + '-results" autocomplete="off" maxlength="80" placeholder="e.g. Eli or Galarpe">' +
      '<div class="assignee-picker__suggestions" hidden>' +
        '<p class="assignee-picker__status" role="status"></p>' +
        '<ul id="' + id + '-results" role="listbox" aria-label="Matching members" hidden></ul>' +
      '</div>' +
      '<ul class="assignee-picker__selected" aria-label="Assigned members" hidden></ul>' +
      '</div>';
  }

  function memberLabel(member) {
    return '<span>' + escape(member.name) + '</span>' +
      (member.emailHint ? '<small>' + escape(member.emailHint) + '</small>' : '');
  }

  function mount(root, options) {
    var input = root.querySelector('input');
    var suggestions = root.querySelector('.assignee-picker__suggestions');
    var status = root.querySelector('[role="status"]');
    var list = root.querySelector('[role="listbox"]');
    var chips = root.querySelector('.assignee-picker__selected');
    var selected = new Map(options.selected.map(function (member) { return [member.id, member]; }));
    var results = [];
    var active = -1;
    var timer;
    var request;

    function renderChips() {
      chips.hidden = selected.size === 0;
      chips.innerHTML = Array.from(selected.values(), function (member) {
        var label = 'Remove ' + member.name + (member.emailHint ? ' (' + member.emailHint + ')' : '');
        return '<li><input type="hidden" name="assigneeIds" value="' + escape(member.id) + '">' +
          '<button type="button" data-remove-member="' + escape(member.id) + '" aria-label="' + escape(label) + '">' +
            memberLabel(member) + '<span class="assignee-picker__remove" aria-hidden="true">×</span>' +
          '</button></li>';
      }).join('');
    }

    function renderResults(members, message, announceOnly) {
      results = members;
      active = -1;
      input.removeAttribute('aria-activedescendant');
      input.setAttribute('aria-expanded', String(results.length > 0));
      list.hidden = results.length === 0;
      status.classList.toggle('sr-only', !!announceOnly);
      status.textContent = message;
      list.innerHTML = results.map(function (member, index) {
        return '<li role="option" aria-selected="false" id="' + list.id + '-' + index + '" data-member-option="' + index + '">' +
          memberLabel(member) + '</li>';
      }).join('');
    }

    function cancelSearch() {
      global.clearTimeout(timer);
      if (request) request.abort();
      request = null;
    }

    function close() {
      cancelSearch();
      suggestions.hidden = true;
      renderResults([], '');
    }

    function update() {
      cancelSearch();
      suggestions.hidden = false;
      var query = input.value.trim();
      if (!query) {
        var teammates = options.teammates().filter(function (member) { return !selected.has(member.id); })
          .sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }); }).slice(0, 5);
        renderResults(teammates, teammates.length ? 'Event teammates' : 'Type a first or last name.');
        return;
      }

      renderResults([], 'Searching…');
      timer = global.setTimeout(async function () {
        if (!root.isConnected) return;
        request = new AbortController();
        var signal = request.signal;
        var params = new URLSearchParams({ q: query });
        selected.forEach(function (_, id) { params.append('exclude[]', id); });
        try {
          var response = await global.fetch(EP.workspaceUrl + '/assignees?' + params, { signal: signal, cache: 'no-store' });
          var data = await response.json();
          if (signal.aborted || !root.isConnected) return;
          if (!response.ok) {
            renderResults([], data.error || 'Could not search for members. Try again.');
            return;
          }
          renderResults(data.members, data.members.length
            ? data.members.length + (data.members.length === 1 ? ' matching member' : ' matching members')
            : 'No registered users match that name.', data.members.length > 0);
        } catch {
          if (!signal.aborted && root.isConnected) {
            renderResults([], 'Could not search for members. Try again.');
          }
        }
      }, 180);
    }

    function changed() {
      renderChips();
      if (options.onChange) options.onChange(Array.from(selected.values()));
      if (document.activeElement === input) update(); else input.focus();
    }

    function choose(member) {
      if (!member || selected.has(member.id)) return;
      selected.set(member.id, member);
      input.value = '';
      changed();
    }

    input.addEventListener('focus', update);
    input.addEventListener('click', function () { if (suggestions.hidden) update(); });
    input.addEventListener('blur', close);
    input.addEventListener('input', function (event) { if (!event.isComposing) update(); });
    input.addEventListener('compositionend', update);
    input.addEventListener('keydown', function (event) {
      if (event.isComposing) return;
      if (event.key === 'Escape' && !suggestions.hidden) {
        event.preventDefault();
        event.stopPropagation();
        close();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        choose(results[active]);
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (suggestions.hidden) update();
        if (!results.length) return;
        event.preventDefault();
        if (active >= 0) list.children[active].setAttribute('aria-selected', 'false');
        var direction = event.key === 'ArrowDown' ? 1 : -1;
        active = active < 0 && direction < 0 ? results.length - 1 : (active + direction + results.length) % results.length;
        var option = list.children[active];
        option.setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', option.id);
        option.scrollIntoView({ block: 'nearest' });
      }
    });

    list.addEventListener('mousedown', function (event) { event.preventDefault(); });
    list.addEventListener('click', function (event) {
      var option = event.target.closest('[data-member-option]');
      if (option) choose(results[Number(option.dataset.memberOption)]);
    });
    chips.addEventListener('click', function (event) {
      var button = event.target.closest('[data-remove-member]');
      if (button && selected.delete(button.dataset.removeMember)) changed();
    });

    renderChips();
  }

  EP.components = EP.components || {};
  EP.components.assigneePicker = { markup: markup, mount: mount };
})(window);
