<?php
declare(strict_types=1);

/**
 * ITOO contact / careers form handler — proxies to Web3Forms (access key stays server-side).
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
  itoo_json(200, ['ok' => true, 'message' => 'Message sent successfully.']);
}

$configFile = __DIR__ . '/mail-config.php';
if (!is_file($configFile)) {
  itoo_json(500, ['ok' => false, 'error' => 'Mail is not configured.']);
}

$config = require $configFile;
$accessKey = trim((string) ($config['web3forms_access_key'] ?? ''));
if ($accessKey === '' || $accessKey === 'PASTE_WEB3FORMS_ACCESS_KEY_HERE') {
  itoo_json(500, ['ok' => false, 'error' => 'Mail config incomplete.']);
}

function itoo_clean(string $value): string
{
  $value = strip_tags($value);
  $value = str_replace(["\r", "\n", "%0a", "%0d"], ' ', $value);
  return trim($value);
}

$skip = ['website', 'submit', 'access_key', 'botcheck'];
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
$fromName = itoo_clean((string) ($config['from_name'] ?? 'ITOO Technologies'));

$payload = $fields;
$payload['access_key'] = $accessKey;
$payload['from_name'] = $fromName;
$payload['subject'] = $mailSubject;
$payload['name'] = $name;
$payload['email'] = $email;
$payload['botcheck'] = '';
$payload['page'] = itoo_clean($_SERVER['HTTP_REFERER'] ?? 'unknown');

$hasResume = false;
$resumePath = null;
$resumeFilename = null;
$resumeMime = null;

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

    $mimeMap = [
      'pdf' => 'application/pdf',
      'doc' => 'application/msword',
      'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    $hasResume = true;
    $resumePath = $tmp;
    $resumeFilename = $originalName !== '' ? $originalName : ('resume.' . $ext);
    $resumeMime = $mimeMap[$ext];
    $payload['resume_note'] = 'Resume attached: ' . $resumeFilename;
  }
}

if (($fields['enquiry_type'] ?? '') === 'Careers Application' && !$hasResume) {
  itoo_json(400, ['ok' => false, 'error' => 'Please attach your resume (PDF, DOC, or DOCX).']);
}

if (!function_exists('curl_init')) {
  itoo_json(500, ['ok' => false, 'error' => 'Server cannot send mail (cURL missing).']);
}

$ch = curl_init('https://api.web3forms.com/submit');
if ($ch === false) {
  itoo_json(500, ['ok' => false, 'error' => 'Unable to send right now. Please try again.']);
}

if ($hasResume && $resumePath !== null) {
  if (!class_exists('CURLFile')) {
    itoo_json(500, ['ok' => false, 'error' => 'Resume upload is not supported on this server.']);
  }
  $payload['attachment'] = new CURLFile($resumePath, (string) $resumeMime, (string) $resumeFilename);
}

curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_POSTFIELDS => $payload,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT => 30,
  CURLOPT_HTTPHEADER => [
    'Accept: application/json',
  ],
]);

$raw = curl_exec($ch);
$errno = curl_errno($ch);
$status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($errno !== 0 || $raw === false) {
  itoo_json(500, [
    'ok' => false,
    'error' => 'Unable to send right now. Please email info@itootechnologies.com.',
  ]);
}

$data = json_decode($raw, true);
if (!is_array($data)) {
  itoo_json(500, ['ok' => false, 'error' => 'Unable to send right now. Please try again.']);
}

$success = !empty($data['success']);
if (!$success || $status >= 400) {
  $error = (string) ($data['message'] ?? $data['error'] ?? 'Unable to send right now. Please try again.');
  // Free Web3Forms plans reject file attachments — surface a clearer careers hint.
  if ($hasResume && stripos($error, 'attach') !== false) {
    $error = 'Resume attachments require a Web3Forms plan upgrade. Contact forms still work.';
  }
  itoo_json(400, ['ok' => false, 'error' => $error]);
}

itoo_json(200, [
  'ok' => true,
  'message' => (string) ($data['message'] ?? 'Message sent successfully.'),
]);
