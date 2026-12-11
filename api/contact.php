<?php
require_once __DIR__ . '/db.php';

/**
 * GET  - the public contact details shown on the site (handled by handleCrud)
 * PUT  - admin editing those details (handled by handleCrud)
 * POST - a contact form submission
 *
 * The submission is written to `leads` before anything else happens. Mail and
 * the Kredoo webhook run afterwards and record their own outcome, so a failure
 * in either never loses the enquiry. The browser previously called EmailJS and
 * the webhook directly, stored nothing, and reported success regardless.
 */

// Calendar file for a requested call, linked from the client's email as
// "Add to Outlook or Apple". The token in the link stands in for a login.
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['ics'])) {
    require_once __DIR__ . '/mailer.php';
    require_once __DIR__ . '/mail-templates.php';
    $id = (int) $_GET['ics'];
    $stmt = $db->prepare('SELECT id, email, call_at FROM leads WHERE id = :id');
    $stmt->execute(['id' => $id]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$row || !booking_token_ok($id, (string) $row['email'], (string) ($_GET['t'] ?? '')) || empty($row['call_at'])) {
        http_response_code(404);
        header('Content-Type: text/plain; charset=utf-8');
        echo 'This calendar link has expired. Reply to our email and we will send a fresh invite.';
        exit();
    }
    $slot = new DateTimeImmutable($row['call_at'], new DateTimeZone('UTC'));
    header('Content-Type: text/calendar; charset=utf-8');
    header('Content-Disposition: attachment; filename="elevaite-labs-call.ics"');
    header('Cache-Control: private, no-store');
    header('X-Robots-Tag: noindex');
    echo call_ics($row, $slot);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    handleCrud($db, 'contact');
    exit();
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Invalid request body']);
    exit();
}

/**
 * True when the address's domain can receive mail: it publishes a real MX
 * record, or (with no MX at all) has an A/AAAA record mail can fall back to.
 * A "null MX" (RFC 7505, e.g. example.com) or a domain that does not exist
 * fails. Any email provider works; this only catches addresses that cannot.
 */
function email_domain_accepts_mail(string $email): bool {
    $at = strrpos($email, '@');
    if ($at === false) return false;
    $domain = strtolower(substr($email, $at + 1));
    if (function_exists('idn_to_ascii')) {
        $ascii = idn_to_ascii($domain, IDNA_DEFAULT, INTL_IDNA_VARIANT_UTS46);
        if ($ascii) $domain = $ascii;
    }
    if ($domain === '' || !function_exists('dns_get_record')) return true;

    $mx = @dns_get_record($domain . '.', DNS_MX);
    if (is_array($mx) && $mx) {
        foreach ($mx as $r) {
            if (rtrim((string) ($r['target'] ?? ''), '.') !== '') return true;
        }
        return false; // null MX: the domain says it takes no mail
    }
    return @checkdnsrr($domain . '.', 'A') || @checkdnsrr($domain . '.', 'AAAA');
}

const EMAIL_CANNOT_RECEIVE = "This address can't receive mail. Please check it or use another one.";

// The form asks this when the visitor leaves the email field, before sending.
if (($input['action'] ?? '') === 'check_email') {
    $e = mb_substr(trim((string) ($input['email'] ?? '')), 0, 191);
    if (!filter_var($e, FILTER_VALIDATE_EMAIL)) {
        echo json_encode(['ok' => false, 'message' => "That doesn't look like an email address yet."]);
    } elseif (!email_domain_accepts_mail($e)) {
        echo json_encode(['ok' => false, 'message' => EMAIL_CANNOT_RECEIVE]);
    } else {
        echo json_encode(['ok' => true]);
    }
    exit();
}

/* ---------------------------------------------------------------------- *
 * Call booking (step 6 of the form, after the enquiry is saved)
 * ---------------------------------------------------------------------- */

/**
 * When the team takes calls, in India time. A copy of CALL_WINDOWS in
 * src/lib/callSlots.js: keep the two in step. Days are 0 = Sunday.
 */
const CALL_WINDOWS = [
    'global' => ['days' => [1, 2, 3, 4, 5], 'start' => '18:30', 'end' => '23:30'],
    'india'  => ['days' => [1, 2, 3, 4, 5, 6], 'start' => '10:00', 'end' => '19:00'],
];
const CALL_SLOT_MINUTES = 30;
const CALL_HORIZON_DAYS = 29;
// The page offers slots 3 hours out; a little slack for a slow submit.
const CALL_MIN_NOTICE_MINUTES = 150;

/** Error message, or null when $slot (UTC) is one the page could have offered. */
function call_slot_problem(DateTimeImmutable $slot, string $region): ?string {
    $win = CALL_WINDOWS[$region] ?? null;
    if (!$win) return 'Unknown region.';
    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
    $diff = $slot->getTimestamp() - $now->getTimestamp();
    if ($diff < CALL_MIN_NOTICE_MINUTES * 60 || $diff > CALL_HORIZON_DAYS * 86400) {
        return 'That time is no longer available. Please pick another.';
    }
    $ist = $slot->setTimezone(new DateTimeZone('Asia/Kolkata'));
    $mins = (int) $ist->format('G') * 60 + (int) $ist->format('i');
    [$sh, $sm] = array_map('intval', explode(':', $win['start']));
    [$eh, $em] = array_map('intval', explode(':', $win['end']));
    if (
        !in_array((int) $ist->format('w'), $win['days'], true)
        || (int) $ist->format('s') !== 0
        || $mins < $sh * 60 + $sm
        || $mins + CALL_SLOT_MINUTES > $eh * 60 + $em
        || ($mins - ($sh * 60 + $sm)) % CALL_SLOT_MINUTES !== 0
    ) {
        return 'That time is outside our call hours. Please pick another.';
    }
    return null;
}

// Slots already requested, so the page can grey them out. Only instants, no
// names or emails.
if (($input['action'] ?? '') === 'call_slots') {
    try {
        $rows = $db->query('SELECT call_at FROM leads WHERE call_at IS NOT NULL AND call_at >= UTC_TIMESTAMP()')
            ->fetchAll(PDO::FETCH_COLUMN);
        $taken = array_map(static fn($t) => str_replace(' ', 'T', (string) $t) . 'Z', $rows);
        echo json_encode(['taken' => array_values($taken)]);
    } catch (Exception $e) {
        // Before migration 007 the column does not exist; nothing is taken.
        echo json_encode(['taken' => []]);
    }
    exit();
}

/** How long the "Book a 30-minute call" link in the enquiry email works. */
const CALL_LINK_DAYS = 30;

// The booking link from the enquiry email opens the call picker for that
// enquiry. The page asks for the lead here, proving it holds the token.
if (($input['action'] ?? '') === 'booking_lead') {
    require_once __DIR__ . '/mailer.php';
    $id = (int) ($input['id'] ?? 0);
    $stmt = $db->prepare('SELECT * FROM leads WHERE id = :id AND created_at > (NOW() - INTERVAL ' . CALL_LINK_DAYS . ' DAY)');
    $stmt->execute(['id' => $id]);
    $lead = $stmt->fetch(PDO::FETCH_ASSOC);
    if (
        !$lead || ($lead['source'] ?? '') === 'Likely bot (honeypot)'
        || !booking_token_ok($id, (string) $lead['email'], (string) ($input['t'] ?? ''))
    ) {
        http_response_code(404);
        echo json_encode(['status' => 'error', 'message' => 'This booking link has expired. Reply to our email, or send a new enquiry below.']);
        exit();
    }
    echo json_encode([
        'status' => 'success',
        'id' => (int) $lead['id'],
        'name' => $lead['name'],
        'email' => $lead['email'],
        'phone' => $lead['phone'],
        'service' => $lead['service'],
        'budget' => $lead['budget'],
        'has_message' => trim((string) $lead['message']) !== '',
        'call_at' => !empty($lead['call_at']) ? str_replace(' ', 'T', $lead['call_at']) . 'Z' : null,
    ]);
    exit();
}

if (($input['action'] ?? '') === 'book_call') {
    $id = (int) ($input['id'] ?? 0);
    $email = mb_substr(trim((string) ($input['email'] ?? '')), 0, 191);
    $region = ($input['region'] ?? '') === 'global' ? 'global' : 'india';
    $tz = mb_substr(trim((string) ($input['tz'] ?? '')), 0, 64);
    if (!in_array($tz, DateTimeZone::listIdentifiers(), true)) $tz = 'Asia/Kolkata';

    $slot = null;
    try {
        $slot = (new DateTimeImmutable((string) ($input['slot'] ?? '')))->setTimezone(new DateTimeZone('UTC'));
    } catch (Exception $e) {
        $slot = null;
    }
    $token = mb_substr(trim((string) ($input['t'] ?? '')), 0, 64);
    if ($id <= 0 || ($email === '' && $token === '') || !$slot) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Something was missing. Please skip this step and we will email you.']);
        exit();
    }
    if ($problem = call_slot_problem($slot, $region)) {
        http_response_code(409);
        echo json_encode(['status' => 'error', 'message' => $problem]);
        exit();
    }

    // Right after the form, the lead id plus its email stands in for a
    // session: only the person who just sent the enquiry knows both, and it
    // works for a day. The link in the enquiry email carries a token instead
    // and works for CALL_LINK_DAYS.
    require_once __DIR__ . '/mailer.php';
    if ($token !== '') {
        $stmt = $db->prepare('SELECT * FROM leads WHERE id = :id AND created_at > (NOW() - INTERVAL ' . CALL_LINK_DAYS . ' DAY)');
        $stmt->execute(['id' => $id]);
        $lead = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($lead && !booking_token_ok($id, (string) $lead['email'], $token)) $lead = false;
    } else {
        $stmt = $db->prepare('SELECT * FROM leads WHERE id = :id AND email = :email AND created_at > (NOW() - INTERVAL 1 DAY)');
        $stmt->execute(['id' => $id, 'email' => $email]);
        $lead = $stmt->fetch(PDO::FETCH_ASSOC);
    }
    if (!$lead || ($lead['source'] ?? '') === 'Likely bot (honeypot)') {
        http_response_code(404);
        echo json_encode(['status' => 'error', 'message' => 'We could not find your enquiry. Please skip this step and we will email you.']);
        exit();
    }

    $callAt = $slot->format('Y-m-d H:i:s');
    try {
        $db->prepare(
            'UPDATE leads SET call_at = :at, call_tz = :tz, call_region = :region, call_requested_at = NOW(), call_mail_status = :ms WHERE id = :id'
        )->execute(['at' => $callAt, 'tz' => $tz, 'region' => $region, 'ms' => 'pending', 'id' => $id]);
    } catch (PDOException $e) {
        // 23000: the unique index on call_at. Someone took it a moment ago.
        if ($e->getCode() === '23000') {
            http_response_code(409);
            echo json_encode(['status' => 'error', 'message' => 'Someone just took that time. Please pick another.']);
        } else {
            http_response_code(500);
            echo json_encode([
                'status' => 'error',
                'message' => 'We could not save that time. Please skip this step and we will email you.',
                'detail' => ELEVAITE_CONFIG['debug'] ? $e->getMessage() : null,
            ]);
        }
        exit();
    }

    $mail = send_call_mail($lead, $slot, $tz, $region);
    try {
        $db->prepare('UPDATE leads SET call_mail_status = :ms, call_mail_error = :me WHERE id = :id')
            ->execute(['ms' => $mail['ok'] ? 'sent' : 'failed', 'me' => $mail['error'], 'id' => $id]);
    } catch (Exception $e) {
        // The booking is saved; bookkeeping must not fail the request.
    }

    echo json_encode(['status' => 'success', 'call_at' => $slot->format('Y-m-d\TH:i:s\Z'), 'delivery' => ['mail' => $mail['ok'] ? 'sent' : 'failed']]);
    exit();
}

// Bots fill in every field they find. Real users never see this one, but
// browser autofill and form-filler extensions sometimes do fill it, so a
// filled trap no longer discards the submission. It is stored, tagged, and
// kept out of email, the CRM and GA4. Before this, 84 "leads" reached GA4
// against 12 rows here, and nobody could check whether any were genuine.
$trap = trim((string) ($input['cf_extra'] ?? $input['website'] ?? ''));
$isTrapped = $trap !== '';

$clean = static function ($v, $max) {
    return mb_substr(trim((string) ($v ?? '')), 0, $max);
};

$lead = [
    'name'    => $clean($input['name'] ?? '', 191),
    'email'   => $clean($input['email'] ?? '', 191),
    'phone'   => $clean($input['phone'] ?? '', 64),
    'company' => $clean($input['company'] ?? '', 191),
    'role'    => $clean($input['role'] ?? '', 191),
    'service' => $clean($input['service'] ?? '', 191),
    'budget'  => $clean($input['budget'] ?? '', 64),
    'message' => $clean($input['message'] ?? '', 5000),
];

// The step-by-step form asks only for these; role, company and the message
// are optional.
$missing = [];
foreach (['name', 'email', 'service'] as $field) {
    if ($lead[$field] === '') $missing[] = $field;
}
if (!filter_var($lead['email'], FILTER_VALIDATE_EMAIL)) {
    $missing[] = 'a valid email';
}
if ($missing) {
    http_response_code(422);
    echo json_encode(['status' => 'error', 'message' => 'Please provide: ' . implode(', ', array_unique($missing))]);
    exit();
}
if (!$isTrapped && !email_domain_accepts_mail($lead['email'])) {
    http_response_code(422);
    echo json_encode(['status' => 'error', 'field' => 'email', 'message' => EMAIL_CANNOT_RECEIVE]);
    exit();
}

$ip = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? '';

// Light flood protection. Not a substitute for a captcha, but it stops a
// single source hammering the form and filling the table.
try {
    $recent = $db->prepare('SELECT COUNT(*) FROM leads WHERE ip = :ip AND created_at > (NOW() - INTERVAL 1 HOUR)');
    $recent->execute(['ip' => $ip]);
    if ((int) $recent->fetchColumn() >= 8) {
        http_response_code(429);
        echo json_encode(['status' => 'error', 'message' => 'Too many submissions. Please email us directly.']);
        exit();
    }
} catch (Exception $e) {
    // Never block a genuine enquiry because the rate check itself failed.
}

/* 1. Persist first. If this fails the visitor is told, rather than being
      shown a success screen for an enquiry nobody received. */
try {
    $stmt = $db->prepare(
        'INSERT INTO leads (name, email, phone, company, role, service, budget, message, source, ip, user_agent, mail_status, webhook_status)
         VALUES (:name, :email, :phone, :company, :role, :service, :budget, :message, :source, :ip, :ua, :ms, :ws)'
    );
    $stmt->execute($lead + [
        'source' => $isTrapped ? 'Likely bot (honeypot)' : 'Website Contact Form',
        'ip' => $ip,
        'ua' => mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255),
        'ms' => $isTrapped ? 'skipped' : 'pending',
        'ws' => $isTrapped ? 'skipped' : 'pending',
    ]);
    $lead['id'] = (int) $db->lastInsertId();
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'We could not record your enquiry. Please email contact@elevaitelabs.in directly.',
        'detail' => ELEVAITE_CONFIG['debug'] ? $e->getMessage() : null,
    ]);
    exit();
}

/* A trapped submission is saved for review but goes no further: no email,
   no CRM, and `counted: false` tells the page not to report a conversion. */
if ($isTrapped) {
    echo json_encode(['status' => 'success', 'id' => $lead['id'], 'counted' => false]);
    exit();
}

/* 2. Email the team, and confirm to the sender. Region, zone and page are
      only for the emails; the leads table does not store them. */
$page = (string) ($input['page'] ?? '');
$mailContext = [
    'region' => ($input['region'] ?? '') === 'global' ? 'global' : 'india',
    'tz' => mb_substr(trim((string) ($input['tz'] ?? '')), 0, 64),
    'page' => preg_match('#^/[A-Za-z0-9/_\-]{0,120}$#', $page) ? $page : '',
];
require_once __DIR__ . '/mailer.php';
$mail = send_lead_mail($lead, $mailContext);

/* 3. Forward to the CRM. The URL lives in config so it is not exposed in the
      JS bundle, where anyone could read it and post junk leads. */
$webhookStatus = 'skipped';
$webhookError = null;
$webhookUrl = ELEVAITE_CONFIG['kredoo_webhook'] ?? '';
$webhookSecret = ELEVAITE_CONFIG['kredoo_webhook_secret'] ?? '';

if ($webhookUrl !== '' && function_exists('curl_init')) {
    // Kredoo's Custom Webhook takes name/phone/email/city/budget/source/
    // campaign/notes/tags. Fields it has no slot for (company, role, service,
    // the message) go into notes so the sales team sees the whole enquiry.
    $notes = array_filter([
        $lead['service'] !== '' ? 'Service: ' . $lead['service'] : '',
        $lead['company'] !== '' ? 'Company: ' . $lead['company'] : '',
        $lead['role'] !== '' ? 'Role: ' . $lead['role'] : '',
        $lead['message'],
        'Website lead #' . $lead['id'],
    ]);
    $kredooLead = [
        'name'     => $lead['name'],
        'email'    => $lead['email'],
        'phone'    => $lead['phone'],
        'budget'   => $lead['budget'],
        'source'   => 'Website Contact Form',
        'campaign' => 'elevaitelabs.in',
        'notes'    => implode("\n", $notes),
        'tags'     => array_values(array_filter(['website', $lead['service']])),
    ];

    $headers = ['Content-Type: application/json'];
    if ($webhookSecret !== '') $headers[] = 'X-Webhook-Secret: ' . $webhookSecret;

    $ch = curl_init($webhookUrl);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($kredooLead),
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 12,
    ]);
    $body = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    if ($curlError !== '' || $code < 200 || $code >= 300) {
        $webhookStatus = 'failed';
        $webhookError = $curlError !== '' ? $curlError : "HTTP $code: " . mb_substr((string) $body, 0, 300);
    } else {
        $webhookStatus = 'sent';
    }
}

/* 4. Record what happened, so failures are visible in the admin panel. */
try {
    $db->prepare(
        'UPDATE leads SET mail_status = :ms, mail_error = :me, webhook_status = :ws, webhook_error = :we WHERE id = :id'
    )->execute([
        'ms' => $mail['ok'] ? 'sent' : 'failed',
        'me' => $mail['error'],
        'ws' => $webhookStatus,
        'we' => $webhookError,
        'id' => $lead['id'],
    ]);
} catch (Exception $e) {
    // The lead is already saved; a bookkeeping failure must not fail the request.
}

// The enquiry is stored, so this is a success from the visitor's side even if
// a downstream service was unavailable.
echo json_encode([
    'status' => 'success',
    'id' => $lead['id'],
    'counted' => true,
    'delivery' => ['mail' => $mail['ok'] ? 'sent' : 'failed', 'webhook' => $webhookStatus],
]);
