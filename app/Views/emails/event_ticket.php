<?= $this->extend('emails/layout') ?>

<?= $this->section('title') ?>Your event ticket<?= $this->endSection() ?>

<?= $this->section('content') ?>
<h1 style="margin:0 0 8px; color:#141714; font-size:28px; line-height:34px; overflow-wrap:anywhere;"><?= esc($title) ?></h1>
<p style="margin:0 0 16px; color:#177a51; font-size:15px; line-height:22px; font-weight:bold;">Admit one · <?= esc($attendee) ?></p>
<table role="presentation" cellspacing="0" cellpadding="0" style="background-color:#ffffff;">
  <tr>
    <td align="center">
      <img src="cid:<?= esc($qrCid, 'attr') ?>" alt="Check-in QR code" width="224" style="display:block; width:224px; max-width:100%; height:auto; border:0;">
    </td>
  </tr>
</table>
<p style="margin:12px 0 4px; color:#141714; font-size:16px; line-height:24px; font-weight:bold;">Show this code at check-in.</p>
<p style="margin:0 0 24px; color:#545f56; font-size:13px; line-height:20px;">You can also open the attached PNG to show the code full-screen.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:2px dashed #ccd6ce;">
  <tr>
    <td align="center" style="padding-top:20px; color:#141714; font-size:15px; line-height:23px;">
      <strong><?= esc($date) ?> · <?= esc($time) ?></strong><br>
      <?= esc($venue) ?>
    </td>
  </tr>
</table>
<?= $this->endSection() ?>

<?= $this->section('footer') ?>
<?= esc($fallback) ?>
<?= $this->endSection() ?>
