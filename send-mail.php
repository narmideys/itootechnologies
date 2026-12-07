<?php
declare(strict_types=1);

/**
 * ITOO contact / careers form handler — Microsoft 365 SMTP + optional resume attachment.
 */

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');

function itoo_json(int $status, array $payload): void
{
  http_response_code($status);
  echo json_encode($payload, JSON_UNESCAPED_UNICODE);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  itoo_json(405, ['ok' => false, 'error' => 'Method not allowed']);
}

if (!empty($_POST['website'])) {
  itoo_json(200, ['ok' => true]);
}

$configFile = __DIR__ . '/mail-config.php';
if (!is_file($configFile)) {
  itoo_json(500, ['ok' => false, 'error' => 'Mail is not configured.']);
}

$config = require $configFile;
foreach (['to', 'from_email', 'from_name', 'smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass'] as $key) {
  if (empty($config[$key]) || $config[$key] === 'PASTE_APP_PASSWORD_HERE') {
    itoo_json(500, ['ok' => false, 'error' => 'Mail config incomplete.']);
  }
}

function itoo_clean(string $value): string
{
  $value = strip_tags($value);
  $value = str_replace(["\r", "\n", "%0a", "%0d"], ' ', $value);
  return trim($value);
}

$skip = ['website', 'submit'];
$fields = [];
foreach ($_POST as $key => $value) {
  if (in_array($key, $skip, true)) {
    continue;
  }
  if (is_array($value)) {
    $value = implode(', ', $value);
  }
  $fields[$key] = itoo_clean((string) $value);
}

$email = $fields['email'] ?? '';
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
  itoo_json(400, ['ok' => false, 'error' => 'A valid email is required.']);
}

$name = $fields['name']
  ?? trim(($fields['first_name'] ?? '') . ' ' . ($fields['last_name'] ?? ''))
  ?: 'Website visitor';

$enquiryType = $fields['enquiry_type'] ?? 'Website enquiry';
$subjectLine = $fields['subject'] ?? '';
$mailSubject = 'ITOO website: ' . ($subjectLine !== '' ? $subjectLine : $enquiryType);

$bodyLines = [
  'New enquiry from the ITOO Technologies website',
  str_repeat('-', 48),
  'Received: ' . gmdate('Y-m-d H:i:s') . ' UTC',
  'Page: ' . itoo_clean($_SERVER['HTTP_REFERER'] ?? 'unknown'),
  'IP: ' . itoo_clean($_SERVER['REMOTE_ADDR'] ?? 'unknown'),
  '',
];

foreach ($fields as $key => $value) {
  if ($value === '') {
    continue;
  }
  $label = ucwords(str_replace('_', ' ', $key));
  $bodyLines[] = $label . ': ' . $value;
}

$attachment = null;
if (!empty($_FILES['resume']) && is_array($_FILES['resume'])) {
  $file = $_FILES['resume'];
  if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
    if (($file['error'] ?? UPLOAD_ERR_OK) !== UPLOAD_ERR_OK) {
      itoo_json(400, ['ok' => false, 'error' => 'Resume upload failed. Please try another file.']);
    }

    $maxBytes = 5 * 1024 * 1024;
    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0 || $size > $maxBytes) {
      itoo_json(400, ['ok' => false, 'error' => 'Resume must be 5 MB or smaller.']);
    }

    $originalName = itoo_clean((string) ($file['name'] ?? 'resume'));
    $ext = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
    $allowedExt = ['pdf', 'doc', 'docx'];
    if (!in_array($ext, $allowedExt, true)) {
      itoo_json(400, ['ok' => false, 'error' => 'Resume must be PDF, DOC, or DOCX.']);
    }

    $tmp = (string) ($file['tmp_name'] ?? '');
    if ($tmp === '' || !is_uploaded_file($tmp)) {
      itoo_json(400, ['ok' => false, 'error' => 'Invalid resume upload.']);
    }

    $bytes = file_get_contents($tmp);
    if ($bytes === false) {
      itoo_json(400, ['ok' => false, 'error' => 'Could not read uploaded resume.']);
    }

    $mimeMap = [
      'pdf' => 'application/pdf',
      'doc' => 'application/msword',
      'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    $attachment = [
      'filename' => $originalName !== '' ? $originalName : ('resume.' . $ext),
      'mime' => $mimeMap[$ext],
      'content' => $bytes,
    ];
    $bodyLines[] = 'Resume: attached (' . $attachment['filename'] . ')';
  }
}

if (($fields['enquiry_type'] ?? '') === 'Careers Application' && $attachment === null) {
  itoo_json(400, ['ok' => false, 'error' => 'Please attach your resume (PDF, DOC, or DOCX).']);
}

$body = implode("\r\n", $bodyLines);

try {
  itoo_smtp_send($config, $mailSubject, $body, $email, $name, $attachment);
} catch (Throwable $e) {
  itoo_json(500, [
    'ok' => false,
    'error' => 'Unable to send right now. Please email info@itootechnologies.com.',
  ]);
}

itoo_json(200, ['ok' => true, 'message' => 'Message sent successfully.']);

/**
 * @param array<string, mixed> $config
 * @param array{filename:string,mime:string,content:string}|null $attachment
 */
function itoo_smtp_send(
  array $config,
  string $subject,
  string $body,
  string $replyEmail,
  string $replyName,
  ?array $attachment = null
): void {
  $host = (string) $config['smtp_host'];
  $port = (int) $config['smtp_port'];
  $user = (string) $config['smtp_user'];
  $pass = (string) $config['smtp_pass'];
  $to = (string) $config['to'];
  $fromEmail = (string) $config['from_email'];
  $fromName = (string) $config['from_name'];

  $errno = 0;
  $errstr = '';
  $socket = @stream_socket_client(
    "tcp://{$host}:{$port}",
    $errno,
    $errstr,
    30,
    STREAM_CLIENT_CONNECT
  );

  if (!$socket) {
    throw new RuntimeException("SMTP connect failed: {$errstr}");
  }

  stream_set_timeout($socket, 30);

  $read = static function () use ($socket): string {
    $data = '';
    while ($line = fgets($socket, 515)) {
      $data .= $line;
      if (isset($line[3]) && $line[3] === ' ') {
        break;
      }
    }
    return $data;
  };

  $expect = static function (string $response, string $code): void {
    if (strpos($response, $code) !== 0) {
      throw new RuntimeException('SMTP error: ' . trim($response));
    }
  };

  $command = static function (string $cmd) use ($socket, $read): string {
    fwrite($socket, $cmd . "\r\n");
    return $read();
  };

  $expect($read(), '220');
  $expect($command('EHLO itootechnologies.com'), '250');
  $expect($command('STARTTLS'), '220');

  $crypto = stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
  if ($crypto !== true) {
    throw new RuntimeException('SMTP TLS negotiation failed');
  }

  $expect($command('EHLO itootechnologies.com'), '250');
  $expect($command('AUTH LOGIN'), '334');
  $expect($command(base64_encode($user)), '334');
  $expect($command(base64_encode($pass)), '235');

  $expect($command('MAIL FROM:<' . $fromEmail . '>'), '250');
  $expect($command('RCPT TO:<' . $to . '>'), '250');
  $expect($command('DATA'), '354');

  $encodedFromName = sprintf('=?UTF-8?B?%s?=', base64_encode($fromName));
  $encodedSubject = sprintf('=?UTF-8?B?%s?=', base64_encode($subject));
  $encodedReplyName = sprintf('=?UTF-8?B?%s?=', base64_encode($replyName));

  $headers = [
    'Date: ' . date('r'),
    'From: ' . $encodedFromName . ' <' . $fromEmail . '>',
    'To: <' . $to . '>',
    'Reply-To: ' . $encodedReplyName . ' <' . $replyEmail . '>',
    'Subject: ' . $encodedSubject,
    'MIME-Version: 1.0',
    'X-Mailer: ITOO-Website',
  ];

  if ($attachment === null) {
    $headers[] = 'Content-Type: text/plain; charset=UTF-8';
    $headers[] = 'Content-Transfer-Encoding: 8bit';
    $message = implode("\r\n", $headers) . "\r\n\r\n" . $body;
  } else {
    $boundary = 'itoo_' . bin2hex(random_bytes(12));
    $safeName = str_replace(["\r", "\n", '"'], '', $attachment['filename']);
    $headers[] = 'Content-Type: multipart/mixed; boundary="' . $boundary . '"';

    $parts = [];
    $parts[] = '--' . $boundary;
    $parts[] = 'Content-Type: text/plain; charset=UTF-8';
    $parts[] = 'Content-Transfer-Encoding: 8bit';
    $parts[] = '';
    $parts[] = $body;
    $parts[] = '--' . $boundary;
    $parts[] = 'Content-Type: ' . $attachment['mime'] . '; name="' . $safeName . '"';
    $parts[] = 'Content-Transfer-Encoding: base64';
    $parts[] = 'Content-Disposition: attachment; filename="' . $safeName . '"';
    $parts[] = '';
    $parts[] = chunk_split(base64_encode($attachment['content']));
    $parts[] = '--' . $boundary . '--';
    $parts[] = '';

    $message = implode("\r\n", $headers) . "\r\n\r\n" . implode("\r\n", $parts);
  }

  // Dot-stuff lines beginning with "."
  $message = preg_replace('/^\./m', '..', $message) ?? $message;
  $expect($command($message . "\r\n."), '250');
  $command('QUIT');
  fclose($socket);
}
