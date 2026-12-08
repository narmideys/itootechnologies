<?php
/**
 * Copy this file to mail-config.php on the server and fill in values.
 * Never commit mail-config.php (it is gitignored).
 *
 * Web3Forms setup:
 * 1. Create an access key at https://web3forms.com (use info@itootechnologies.com)
 * 2. Paste it below as web3forms_access_key
 * 3. Upload mail-config.php + send-mail.php to public_html
 *
 * Note: Resume attachments on Careers usually need a paid Web3Forms plan.
 */
return [
  'web3forms_access_key' => 'PASTE_WEB3FORMS_ACCESS_KEY_HERE',
  'from_name' => 'ITOO Technologies',
  'to' => 'info@itootechnologies.com',
];
