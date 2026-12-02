/* ==========================================================================
   Event Checker: registrations, camera QR scans, search, and confirmed check-ins.
   Attendee data is scoped to the organizer's event.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var activeEventId = '';
  var candidate = null;
  var candidateMethod = 'search';
  var managerOpen = false;
  var cameraRun = null;
  var selectedCamera = '';
  var cameraListRequest = 0;
  var query = '';
  var boundRoot = null;
  var boundClick = null;
  var boundSubmit = null;
  var boundSearch = null;

  function escape(value) { return ui.escapeHtml(value == null ? '' : value); }

  function checkedInHtml(event) {
    var checkIns = store.getCheckInsForEvent(event.id);
    if (!checkIns.length) {
      return '<div class="checker-empty"><span class="checker-empty__icon">' + ui.icon('users-round') + '</span><strong>No attendees checked in yet</strong><p>Confirmed QR scans and name searches will appear here.</p></div>';
    }
    return '<div class="checker-attendee-list">' + checkIns.map(function (checkIn) {
      var registration = store.getRegistration(checkIn.registrationId);
      if (!registration) return '';
      var time = new Date(checkIn.checkedInAt);
      return '<article class="checker-attendee"><span class="checker-attendee__avatar" aria-hidden="true">' + escape(registration.name.trim().split(/\\s+/).map(function (part) { return part.charAt(0); }).slice(0, 2).join('').toUpperCase()) + '</span>' +
        '<span class="checker-attendee__identity"><strong>' + escape(registration.name) + '</strong><span>Checked in ' + escape(time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })) + '</span></span>' +
        '<span class="badge badge--success">Present</span></article>';
    }).join('') + '</div>';
  }

  function managerHtml(event) {
    if (!managerOpen && !event.archived) return '';
    var registrations = store.getRegistrationsForEvent(event.id);
    return '<section class="checker-registration-manager" aria-labelledby="checkerRegistrationTitle">' +
      '<div class="checker-section-heading"><div><span class="section-mini-title">Event roster</span><h3 id="checkerRegistrationTitle">Registered attendees</h3></div><span class="badge">' + registrations.length + '</span></div>' +
       (event.archived ? '' : '<form class="checker-registration-form" id="checkerRegistrationForm"><label for="checkerAttendeeName">Attendee name</label><div><input id="checkerAttendeeName" name="name" required maxlength="100" placeholder="Enter a registered attendee name"><button class="btn btn--primary btn--sm" type="submit">Add attendee</button></div></form>') +
      (registrations.length ? '<div class="checker-registration-list">' + registrations.map(function (registration) {
        return '<article class="checker-registration"><div><strong>' + escape(registration.name) + '</strong><span>' + (store.getCheckInsForEvent(event.id).some(function (c) { return c.registrationId === registration.id; }) ? 'Checked in' : 'Not checked in') + '</span></div>' +
           (event.archived ? '' : '<button type="button" class="btn btn--secondary btn--sm" data-show-qr="' + escape(registration.id) + '">Show QR</button><div class="checker-qr-code" id="checkerQr-' + escape(registration.id) + '" hidden></div>') + '</article>';
       }).join('') + '</div>' : '<p class="muted checker-registration-empty">' + (event.archived ? 'No attendees were registered.' : 'Add the names that are registered for this event. Each attendee receives a unique QR code.') + '</p>') +
      '</section>';
  }

  function render(event) {
    if (activeEventId && activeEventId !== event.id) { managerOpen = false; query = ''; selectedCamera = ''; }
    activeEventId = event.id;
    candidate = null;
    var count = store.getCheckInsForEvent(event.id).length;
    return '<div class="checker-layout">' +
      '<section class="card checker-attendance-card" aria-labelledby="checkerAttendanceTitle">' +
        '<div class="checker-section-heading"><div><span class="section-mini-title">' + (event.archived ? 'Saved attendance' : 'Live attendance') + '</span><h2 class="section-heading" id="checkerAttendanceTitle">Checked-in attendees</h2></div><span class="badge badge--success" id="checkerCount">' + count + ' present</span></div>' +
        '<div id="checkerAttendanceList">' + checkedInHtml(event) + '</div>' +
      '</section>' +
      (event.archived ? '<div class="card">' + managerHtml(event) + '</div>' :
      '<div class="checker-tools">' +
        '<section class="card checker-scanner-card" aria-labelledby="checkerScannerTitle">' +
          '<span class="section-mini-title">Organizer check-in</span><h2 class="section-heading" id="checkerScannerTitle">QR code scanner</h2>' +
          '<div class="checker-camera" id="checkerCameraFrame"><video id="checkerCameraVideo" playsinline muted aria-label="Live camera view for scanning attendee QR codes"></video><div class="checker-camera__placeholder" id="checkerCameraPlaceholder"><span>' + ui.icon('scan-line') + '</span><strong>Camera is off</strong><small>Start the camera to scan an attendee QR code.</small></div><span class="checker-camera__corners" aria-hidden="true"></span></div>' +
          '<p class="checker-camera-status" id="checkerCameraStatus" role="status">Start the camera and hold the attendee’s QR code inside the frame.</p>' +
           '<div class="checker-camera-controls">' +
             '<div class="checker-camera-choice" id="checkerCameraChoice" hidden><label for="checkerCameraSelect">Camera</label><select id="checkerCameraSelect" aria-describedby="checkerCameraHint"></select></div>' +
             '<p class="checker-camera-hint" id="checkerCameraHint">Automatic uses the rear camera when available.</p>' +
             '<div class="checker-camera-actions"><button class="btn btn--primary btn--sm" id="checkerStartCamera" type="button">' + ui.icon('camera') + ' Start camera</button><button class="btn btn--secondary btn--sm" id="checkerStopCamera" type="button" hidden>Stop camera</button></div>' +
           '</div>' +
          '<div class="checker-candidate" id="checkerCandidate" aria-live="polite"></div>' +
        '</section>' +
        '<section class="card checker-search-card" aria-labelledby="checkerSearchTitle">' +
          '<span class="section-mini-title">Manual check-in</span><h2 class="section-heading" id="checkerSearchTitle">Find a registered name</h2>' +
          '<label class="checker-search-field"><span class="sr-only">Search registered attendees</span>' + ui.icon('search') + '<input type="search" id="checkerSearch" value="' + escape(query) + '" placeholder="Search registered names" autocomplete="off"></label>' +
          '<div class="checker-search-results" id="checkerSearchResults" aria-live="polite"></div>' +
          '<button type="button" class="btn btn--secondary btn--sm checker-manage-button" id="checkerManageRegistrations" aria-expanded="' + managerOpen + '">' + ui.icon('users-round') + (managerOpen ? 'Hide registrations' : 'Manage registrations') + '</button>' +
          '<div id="checkerRegistrationManager">' + managerHtml(event) + '</div>' +
        '</section>' +
      '</div>') +
    '</div>';
  }

  function stopCamera() {
    var run = cameraRun;
    cameraRun = null;
    if (run) {
      run.controls?.stop();
      if (run.video.srcObject === run.stream) run.video.srcObject = null;
      run.stream?.getTracks().forEach(function (track) { track.stop(); });
    }
    showCameraState(false);
  }

  function showCameraState(running) {
    var placeholder = document.getElementById('checkerCameraPlaceholder');
    if (!placeholder) return;
    placeholder.hidden = running;
    document.getElementById('checkerStartCamera').hidden = running;
    document.getElementById('checkerStopCamera').hidden = !running;
  }

  async function listCameras() {
    var select = boundRoot?.querySelector('#checkerCameraSelect');
    if (!select || !global.navigator.mediaDevices?.enumerateDevices) return;
    var request = ++cameraListRequest;
    var devices;
    try {
      devices = (await global.navigator.mediaDevices.enumerateDevices()).filter(function (device) {
        return device.kind === 'videoinput' && device.deviceId;
      });
    } catch (error) {
      return; // The default camera can still be used when device names are unavailable.
    }
    if (request !== cameraListRequest) return;
    if (selectedCamera && devices.length && !devices.some(function (device) { return device.deviceId === selectedCamera; })) {
      selectedCamera = '';
    }
    select.replaceChildren(new Option('Automatic', ''));
    devices.forEach(function (device, index) {
      select.add(new Option(device.label || 'Camera ' + (index + 1), device.deviceId));
    });
    select.value = cameraRun?.deviceId || selectedCamera;
    if (select.selectedIndex === -1) select.selectedIndex = 0;
    select.parentElement.hidden = devices.length < 2;
  }

  function status(message, isError) {
    var el = document.getElementById('checkerCameraStatus');
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('is-error', !!isError);
  }

  function showCandidate(registration, method) {
    candidate = registration;
    candidateMethod = method;
    var mount = document.getElementById('checkerCandidate');
    if (!mount) return;
    if (!registration) {
      mount.innerHTML = '';
      return;
    }
    var alreadyChecked = registration.checkedIn ?? store.getCheckInsForEvent(activeEventId).some(function (c) { return c.registrationId === registration.id; });
    mount.innerHTML = '<div class="checker-match' + (alreadyChecked ? ' is-present' : '') + '"><div><span class="section-mini-title">' + (alreadyChecked ? 'Already checked in' : 'Registration found') + '</span><strong>' + escape(registration.name) + '</strong></div>' +
      (alreadyChecked ? '<span class="badge badge--success">Present</span>' : '<button class="btn btn--primary btn--sm" type="button" id="checkerConfirmCheckIn">Confirm check-in</button>') + '</div>';
  }

  async function resolveToken(run, token) {
    token = String(token || '').trim();
    if (!token || run.lookingUp || (run.lastToken === token && Date.now() - run.lastAttempt < 2000)) return;
    run.lastToken = token;
    run.lastAttempt = Date.now();
    if (!/^[a-f0-9]{48}$/.test(token)) {
      status('That QR code is not registered for this event. Search the event roster or scan another code.', true);
      return;
    }
    run.lookingUp = true;
    try {
      var registration = await store.lookupTicket(activeEventId, token);
      if (cameraRun !== run) return;
      if (!registration) {
        status('That QR code is not registered for this event. Search the event roster or scan another code.', true);
        return;
      }
      stopCamera();
      showCandidate(registration, 'qr');
      status(registration.checkedIn ? 'Attendance has already been recorded.' : 'QR code matched. Confirm the attendee before recording attendance.');
    } catch (error) {
      if (cameraRun === run) {
        status(error instanceof TypeError ? 'Could not connect to EventsHub. Try scanning again or search by name.' : error.message, true);
      }
    } finally {
      run.lookingUp = false;
    }
  }

  async function startCamera() {
    if (!global.isSecureContext) {
      status('To scan on your phone, open EventsHub using its trusted HTTPS address. You can still search by name.', true);
      return;
    }
    if (!global.ZXingBrowser || !global.ZXingBrowser.BrowserQRCodeReader) {
      status('The QR scanner library could not load. Use the registered-name search below.', true);
      return;
    }
    if (!global.navigator.mediaDevices || !global.navigator.mediaDevices.getUserMedia) {
      status('Camera access is unavailable in this browser or connection. Use the registered-name search below.', true);
      return;
    }
    stopCamera();
    var deviceId = selectedCamera;
    var run = { video: document.getElementById('checkerCameraVideo'), deviceId: deviceId };
    cameraRun = run;
    showCandidate(null);
    showCameraState(true);
    status('Requesting camera access…');
    try {
      var video = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: 'environment' } };
      var stream = await global.navigator.mediaDevices.getUserMedia({ audio: false, video: video });
      if (cameraRun !== run) {
        stream.getTracks().forEach(function (track) { track.stop(); });
        return;
      }
      run.stream = stream;
      var track = stream.getVideoTracks()[0];
      run.deviceId = track.getSettings?.().deviceId || deviceId;
      track.addEventListener('ended', function () {
        if (cameraRun !== run) return;
        selectedCamera = '';
        stopCamera();
        status('The camera disconnected. Reconnect it or choose another camera, then start scanning again.', true);
        listCameras();
      }, { once: true });
      run.video.srcObject = stream;
      listCameras();
      var reader = new global.ZXingBrowser.BrowserQRCodeReader();
      var controls = await reader.decodeFromVideoElement(run.video, function (result) {
        if (cameraRun === run && result) resolveToken(run, result.getText());
      });
      if (cameraRun !== run) {
        controls.stop();
        return;
      }
      run.controls = controls;
      if (!run.lastToken) status('Using ' + (track.label || 'your camera') + '. Hold an attendee QR code inside the frame.');
    } catch (error) {
      if (cameraRun !== run) return;
      stopCamera();
      var name = error?.name;
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        status('Camera permission was denied. Allow camera access or use the registered-name search.', true);
      } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        selectedCamera = '';
        listCameras();
        status('No matching camera was found. Reconnect it or choose another camera.', true);
      } else {
        status('Could not start the camera. Close other apps using it, try another camera, or search by name.', true);
      }
    }
  }

  function renderSearchResults(event, value) {
    var mount = document.getElementById('checkerSearchResults');
    if (!mount) return;
    var term = String(value || '').trim().toLocaleLowerCase();
    if (!term) { mount.innerHTML = '<p class="checker-search-hint">Search this event’s registered attendee list.</p>'; return; }
    var matches = store.getRegistrationsForEvent(event.id).filter(function (r) { return r.name.toLocaleLowerCase().indexOf(term) >= 0; }).slice(0, 8);
    if (!matches.length) { mount.innerHTML = '<p class="checker-search-hint">No registered attendee matches “' + escape(value) + '”.</p>'; return; }
    mount.innerHTML = matches.map(function (r) {
      var present = store.getCheckInsForEvent(event.id).some(function (c) { return c.registrationId === r.id; });
      return '<button class="checker-search-result" type="button" data-select-registration="' + escape(r.id) + '"><span><strong>' + escape(r.name) + '</strong><small>' + (present ? 'Already checked in' : 'Registered attendee') + '</small></span><span>' + (present ? '<span class="badge badge--success">Present</span>' : ui.icon('arrow-right')) + '</span></button>';
    }).join('');
    if (EP.ui) EP.ui.hydrateIcons(mount);
  }

  function hydrateQRCodes(root, event) {
    if (!global.QRCode) {
      root.querySelectorAll('[data-show-qr]').forEach(function (button) { button.disabled = true; button.title = 'QR generator unavailable. Check your internet connection.'; });
      return;
    }
    root.querySelectorAll('[data-show-qr]').forEach(function (button) {
      button.addEventListener('click', function () {
        var id = button.getAttribute('data-show-qr');
        var registration = store.getRegistration(id);
        var code = root.querySelector('#checkerQr-' + id);
        if (!registration || !code) return;
        code.hidden = !code.hidden;
        if (!code.hidden && !code.dataset.generated) {
          new global.QRCode(code, { text: registration.token, width: 148, height: 148, correctLevel: global.QRCode.CorrectLevel.M });
          code.dataset.generated = 'true';
        }
        button.textContent = code.hidden ? 'Show QR' : 'Hide QR';
      });
    });
  }

  function init(root, event) {
    if (!root) return;
    if (boundRoot) destroy();
    activeEventId = event.id;
    var search = root.querySelector('#checkerSearch');
    if (search) renderSearchResults(event, search.value);
    hydrateQRCodes(root, event);
    boundRoot = root;
    root.querySelector('#checkerCameraSelect')?.addEventListener('change', selectCamera);
    global.navigator.mediaDevices?.addEventListener?.('devicechange', listCameras);
    global.addEventListener('pagehide', stopCamera);
    listCameras();
    boundClick = async function (e) {
      if (e.target.closest('#checkerStartCamera')) { startCamera(); return; }
      if (e.target.closest('#checkerStopCamera')) { stopCamera(); status('Camera stopped.'); return; }
      if (e.target.closest('#checkerManageRegistrations')) {
        managerOpen = !managerOpen;
        var manager = root.querySelector('#checkerRegistrationManager');
        var button = root.querySelector('#checkerManageRegistrations');
        if (manager) manager.innerHTML = managerHtml(event);
        if (button) { button.setAttribute('aria-expanded', String(managerOpen)); button.innerHTML = ui.icon('users-round') + (managerOpen ? 'Hide registrations' : 'Manage registrations'); }
        if (manager && EP.ui) EP.ui.hydrateIcons(manager);
        if (manager) hydrateQRCodes(manager, event);
        return;
      }
      var result = e.target.closest('[data-select-registration]');
      if (result) {
        stopCamera();
        var registration = store.getRegistration(result.getAttribute('data-select-registration'));
        showCandidate(registration, 'search');
        if (registration) status('Registration found. Confirm the attendee before recording attendance.');
        return;
      }
      var confirm = e.target.closest('#checkerConfirmCheckIn');
      if (confirm && candidate) {
        var attendee = candidate;
        confirm.disabled = true;
        try {
          await store.checkInAttendee(attendee.id, candidateMethod, event.id);
          ui.toast(attendee.name + ' checked in');
        } catch (error) {
          confirm.disabled = false;
          ui.toast(error.message, 'warning');
        }
        return;
      }
      var qrButton = e.target.closest('[data-show-qr]');
      if (qrButton) return;
    };
    root.addEventListener('click', boundClick);
    boundSubmit = async function (e) {
      if (e.target.id !== 'checkerRegistrationForm') return;
      e.preventDefault();
      var input = e.target.elements.name;
      try {
        var registration = await store.addRegistration(event.id, input.value);
        ui.toast('Registration added for ' + registration.name);
        query = '';
      } catch (error) { ui.toast(error.message, 'warning'); }
    };
    root.addEventListener('submit', boundSubmit);
    boundSearch = function () { query = search.value; renderSearchResults(event, query); };
    if (search) search.addEventListener('input', boundSearch);
  }

  function selectCamera(event) {
    selectedCamera = event.target.value;
    if (cameraRun) startCamera();
  }

  function destroy() {
    stopCamera();
    cameraListRequest += 1;
    if (boundRoot) {
      boundRoot.removeEventListener('click', boundClick);
      boundRoot.removeEventListener('submit', boundSubmit);
      var search = boundRoot.querySelector('#checkerSearch');
      if (search && boundSearch) search.removeEventListener('input', boundSearch);
      boundRoot.querySelector('#checkerCameraSelect')?.removeEventListener('change', selectCamera);
      global.navigator.mediaDevices?.removeEventListener?.('devicechange', listCameras);
      global.removeEventListener('pagehide', stopCamera);
    }
    boundRoot = null;
    boundClick = null;
    boundSubmit = null;
    boundSearch = null;
    candidate = null;
  }

  EP.components = EP.components || {};
  EP.components.planner = { render: render, init: init, destroy: destroy };
})(window);
