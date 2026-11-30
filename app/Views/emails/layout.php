<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= $this->renderSection('title') ?> · EventsHub</title>
</head>
<body style="margin:0; padding:0; background-color:#f6f7f5; color:#141714; font-family:Arial, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f6f7f5;">
    <tr>
      <td align="center" style="padding:32px 12px;">
        <!--[if mso]><table role="presentation" width="520" align="center" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px; background-color:#ffffff; border:1px solid #dde2dd; border-radius:20px;">
          <tr>
            <td style="padding:18px 24px; border-bottom:2px solid #1f9d68;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <?php if ($logoCid): ?>
                    <td style="padding-right:10px;">
                      <img src="cid:<?= esc($logoCid) ?>" alt="" width="36" height="36" style="display:block; border:0;">
                    </td>
                  <?php endif; ?>
                  <td style="color:#141714; font-size:19px; font-weight:bold;">EventsHub</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:32px 24px;">
              <?= $this->renderSection('content') ?>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 24px; border-top:1px solid #e5e9e5; color:#545f56; font-size:13px; line-height:20px;">
              <?= $this->renderSection('footer') ?>
            </td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>
