<div class="overlay overlay--search" id="searchOverlay" role="dialog" aria-modal="true" aria-labelledby="searchDialogTitle" hidden>
  <div class="search-panel" role="document">
    <div class="search-panel__head">
      <i data-lucide="search" aria-hidden="true"></i>
      <h2 class="sr-only" id="searchDialogTitle">Search pages, events, tasks and venues</h2>
      <input type="text" id="searchInput" placeholder="Search pages, events, tasks, venues…" autocomplete="off" aria-label="Search query" aria-controls="searchResults">
      <button type="button" class="btn btn--ghost btn--sm" id="searchCloseBtn">Esc</button>
    </div>
    <div class="search-results" id="searchResults" role="listbox" aria-label="Search results"></div>
    <div class="search-panel__foot">
      <span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span>
      <span><kbd>Enter</kbd> to open</span>
      <span><kbd>Esc</kbd> to close</span>
    </div>
  </div>
</div>
