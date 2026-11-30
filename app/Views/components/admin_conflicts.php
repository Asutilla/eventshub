<?php use App\Models\CampusSchedule; ?>
<?php if ($conflicts): ?>
  <div class="admin-conflict">
    <strong>Venue overlap</strong>
    <ul>
      <?php foreach ($conflicts as $conflict): ?>
        <li>
          <?= esc($conflict['title']) ?>
          <span class="meta-text">
            · <?= esc((new DateTimeImmutable($conflict['date']))->format('M j, Y') . ', ' . CampusSchedule::timeLabel($conflict)) ?>
          </span>
        </li>
      <?php endforeach; ?>
    </ul>
  </div>
<?php endif; ?>
