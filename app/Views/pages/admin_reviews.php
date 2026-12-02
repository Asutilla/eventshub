<section aria-labelledby="reviewQueueTitle">
  <header class="page-header">
    <div>
      <span class="eyebrow">Campus administration</span>
      <h1 class="page-title" id="reviewQueueTitle">Event review queue</h1>
      <p class="page-subtitle">Review upcoming submissions. Venue warnings help you decide; the organizer opens registration after approval.</p>
    </div>
  </header>

  <?php if ($reviewError): ?>
    <p class="card admin-notice account-form__error" role="alert"><?= esc($reviewError) ?></p>
  <?php endif; ?>
  <?php if ($reviewNotice): ?>
    <p class="card admin-notice" role="status"><?= esc($reviewNotice) ?></p>
  <?php endif; ?>
  <p id="adminReviewQueueStatus" class="meta-text" role="status"></p>
  <div id="adminReviewQueue" data-url="<?= esc(site_url('admin/reviews/queue'), 'attr') ?>">
    <?= view('components/admin_review_queue', $queue, ['saveData' => false]) ?>
  </div>
</section>
