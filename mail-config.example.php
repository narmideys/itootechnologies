<?php
/**
 * Copy this file to mail-config.php on the server and fill in values.
 * Never commit mail-config.php (it is gitignored).
 *
 * Microsoft 365 setup:
 * 1. Create an app password for info@itootechnologies.com
 *    (Microsoft 365 Admin / Security → MFA → App passwords)
 * 2. Paste it below as smtp_pass
 * 3. Upload mail-config.php + send-mail.php to public_html
 */
return [
  'to'         => 'info@itootechnologies.com',
  'from_email' => 'info@itootechnologies.com',
  'from_name'  => 'ITOO Website',
  'smtp_host'  => 'smtp.office365.com',
  'smtp_port'  => 587,
  'smtp_user'  => 'info@itootechnologies.com',
  'smtp_pass'  => 'PASTE_APP_PASSWORD_HERE',
];
