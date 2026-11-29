<?php $isEventsList = $contentView === 'pages/events'; ?>
<!doctype html>
<html lang="en" data-theme="light" data-surface="hybrid" data-glass="medium">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="EventsHub — a workspace for planning school events, delegating tasks and organizing schedules.">
    <title><?= esc($title ?? 'EventsHub — Event planning workspace') ?></title>
    <link rel="icon" href="<?= base_url('favicon.ico') ?>">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <script>
      (function () {
        try {
          var p = JSON.parse(localStorage.getItem('ep.appearance.v1') || '{}');
          var r = document.documentElement;
          r.setAttribute('data-theme', p.theme === 'dark' ? 'dark' : 'light');
          r.setAttribute('data-surface', p.surface === 'classic' ? 'classic' : 'hybrid');
          r.setAttribute('data-glass', ['subtle', 'medium', 'strong'].indexOf(p.glass) >= 0 ? p.glass : 'medium');
        } catch (e) { /* defaults stay in the markup */ }
        window.EP = window.EP || {};
        // Path-only base keeps pushState on the same origin when the app is
        // reached through a different host alias (localhost vs 127.0.0.1).
        var basePath = <?= json_encode(rtrim(parse_url(base_url(), PHP_URL_PATH) ?: '/', '/') . '/') ?>;
        window.EP.baseUrl = basePath;
        window.EP.eventsUrl = <?= json_encode(parse_url(site_url('events'), PHP_URL_PATH)) ?>;
        window.EP.workspaceUrl = <?= json_encode(parse_url(site_url('workspace'), PHP_URL_PATH)) ?>;
        window.EP.workspace = <?= json_encode($workspace, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
        window.EP.accountConfig = <?= json_encode([
            'base' => rtrim(parse_url(site_url('account'), PHP_URL_PATH), '/') . '/',
            'user' => $currentUser,
            'csrfName' => csrf_token(),
            'csrf' => csrf_hash(),
        ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
      })();
    </script>
    <link rel="stylesheet" href="<?= base_url('css/themes.css') ?>">
    <link rel="stylesheet" href="<?= base_url('css/style.css') ?>">
    <link rel="stylesheet" href="<?= base_url('css/glass.css') ?>">
    <link rel="stylesheet" href="<?= base_url('css/components.css') ?>">
    <link rel="stylesheet" href="<?= base_url('css/animations.css') ?>">
    <link rel="stylesheet" href="<?= base_url('css/event-wizard.css') ?>">
    <link rel="stylesheet" href="<?= base_url('css/responsive.css') ?>">
</head>
<body<?= $isEventsList ? ' data-events-list' : '' ?>>
    <a class="skip-link" href="#mainContent">Skip to content</a>

    <?= view('components/navbar') ?>

    <main id="mainContent" class="main-content" tabindex="-1">
        <div id="pageContainer" class="page-view" aria-live="polite"
             data-page="<?= esc($activePage ?? 'home', 'attr') ?>"
             data-event-id="<?= esc($eventId ?? '', 'attr') ?>"
             data-tab="<?= esc($tab ?? 'details', 'attr') ?>">
            <?= view($contentView ?? 'pages/home') ?>
        </div>
    </main>

    <?= view('components/footer') ?>
    <?= view('components/event_wizard') ?>

    <div class="toast-region" id="toastRegion" role="status" aria-live="polite" aria-atomic="true"></div>

    <?php
    // Server-rendered page markup. The client clones the matching template on
    // hash navigation so no page content is duplicated in JavaScript.
    foreach ($isEventsList ? [] : ['home', 'event', 'calendar', 'about', 'account'] as $pageView) : ?>
        <template id="view-<?= esc($pageView, 'attr') ?>"><?= view('pages/' . $pageView) ?></template>
    <?php endforeach; ?>

    <script defer src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
    <script defer src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/Flip.min.js"></script>
    <script defer src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>
    <?php if (! $isEventsList): ?>
    <script defer src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
    <script defer src="https://unpkg.com/@zxing/browser@latest"></script>
    <?php endif; ?>

    <script defer src="<?= base_url('js/workspace-options.js') ?>"></script>
    <script defer src="<?= base_url('js/account-store.js') ?>"></script>
    <script defer src="<?= base_url('js/event-store.js') ?>"></script>
    <script defer src="<?= base_url('js/theme.js') ?>"></script>
    <script defer src="<?= base_url('js/appearance.js') ?>"></script>
    <script defer src="<?= base_url('js/animations.js') ?>"></script>
    <script defer src="<?= base_url('js/ui.js') ?>"></script>
    <script defer src="<?= base_url('js/navigation.js') ?>"></script>
    <?php if (! $isEventsList): ?>
    <script defer src="<?= base_url('js/components/schedule.js') ?>"></script>
    <script defer src="<?= base_url('js/components/planner.js') ?>"></script>
    <script defer src="<?= base_url('js/components/tasks.js') ?>"></script>
    <script defer src="<?= base_url('js/components/reports.js') ?>"></script>
    <script defer src="<?= base_url('js/components/ai-assistant.js') ?>"></script>
    <script defer src="<?= base_url('js/pages/home.js') ?>"></script>
    <script defer src="<?= base_url('js/pages/event-workspace.js') ?>"></script>
    <script defer src="<?= base_url('js/pages/calendar.js') ?>"></script>
    <script defer src="<?= base_url('js/pages/about.js') ?>"></script>
    <script defer src="<?= base_url('js/pages/account.js') ?>"></script>
    <?php endif; ?>
    <script defer src="<?= base_url('js/event-wizard.js') ?>"></script>
    <script defer src="<?= base_url('js/app.js') ?>"></script>
</body>
</html>
