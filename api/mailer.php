<?php
/**
 * Outgoing mail for contact form notifications.
 *
 * Uses PHPMailer over authenticated SMTP rather than mail(), so messages are
 * sent through a real authenticated account and are far less likely to be
 * treated as spam. Credentials live in config.php, which is gitignored and
 * excluded from deploys - nothing here ends up in the public JS bundle,
 * which was the problem with sending from the browser via EmailJS.
 */

require_once __DIR__ . '/vendor/autoload.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception as MailException;

/** Header values must never contain newlines, or they can inject headers. */
function mail_safe($value) {
    return trim(preg_replace('/[\r\n]+/', ' ', (string) $value));
}

/**
 * The new-enquiry emails: a notification to the team and a confirmation to
 * the person who filled in the form. $ctx carries what the page knew but the
 * leads table does not store: region (global or india), tz and page.
 *
 * @return array{ok: bool, error: ?string}
 */
function send_lead_mail(array $lead, array $ctx = []) {
    $smtp = ELEVAITE_CONFIG['smtp'] ?? [];
    if (empty($smtp['enabled'])) {
        return ['ok' => false, 'error' => 'SMTP is not enabled in config.php'];
    }
    $name = mail_safe($lead['name']);
    $email = mail_safe($lead['email']);
    // Reject anything that is not a valid address before it reaches a header.
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return ['ok' => false, 'error' => 'Invalid submitter email'];
    }
    $lead['name'] = $name;
    $lead['email'] = $email;

    require_once __DIR__ . '/mail-templates.php';
    $team = email_team_enquiry($lead, $ctx);
    $client = email_client_enquiry($lead, $ctx);

    // Two separate messages, so a failure to reach the submitter still gets
    // the lead in front of the team.
    return smtp_deliver($smtp, [
        // Copies go on the team notification only. The submitter's
        // confirmation deliberately has none: it would expose an internal
        // address to whoever filled in the form.
        ['to' => $smtp['notify'], 'toName' => 'ElevAIte Labs',
         'cc' => (array) ($smtp['notify_cc'] ?? []),
         'subject' => $team['subject'], 'body' => $team['html'], 'text' => $team['text'],
         'replyTo' => $email, 'replyToName' => $name],
        ['to' => $email, 'toName' => $name,
         'subject' => $client['subject'], 'body' => $client['html'], 'text' => $client['text'],
         'replyTo' => $smtp['reply_to'], 'replyToName' => 'ElevAIte Labs'],
    ]);
}

/**
 * Sends each message on its own connection, so one failing (a bad recipient,
 * a timeout) never stops the others. Each message: to, toName, subject, body,
 * text, and optionally cc, replyTo, replyToName.
 *
 * @return array{ok: bool, error: ?string}
 */
function smtp_deliver(array $smtp, array $messages) {
    $errors = [];
    foreach ($messages as $msg) {
        try {
            $mail = new PHPMailer(true);
            $mail->isSMTP();
            $mail->Host = $smtp['host'];
            $mail->Port = (int) $smtp['port'];
            $mail->SMTPAuth = true;
            $mail->Username = $smtp['username'];
            $mail->Password = $smtp['password'];
            $mail->SMTPSecure = $smtp['encryption'] === 'ssl'
                ? PHPMailer::ENCRYPTION_SMTPS
                : PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Timeout = 15;
            $mail->CharSet = 'UTF-8';

            $mail->setFrom($smtp['from_email'], mail_safe($smtp['from_name']));
            $mail->addAddress($msg['to'], mail_safe($msg['toName']));
            foreach ($msg['cc'] ?? [] as $cc) {
                if (trim((string) $cc) !== '') {
                    $mail->addCC(trim($cc));
                }
            }
            if (!empty($msg['replyTo'])) {
                $mail->addReplyTo($msg['replyTo'], mail_safe($msg['replyToName']));
            }

            $mail->isHTML(true);
            $mail->Subject = mail_safe($msg['subject']);
            $mail->Body = $msg['body'];
            $mail->AltBody = $msg['text'];

            $mail->send();
        } catch (MailException $e) {
            $errors[] = $msg['to'] . ': ' . $e->getMessage();
        } catch (Throwable $e) {
            $errors[] = $msg['to'] . ': ' . $e->getMessage();
        }
    }

    return $errors
        ? ['ok' => false, 'error' => implode(' | ', $errors)]
        : ['ok' => true, 'error' => null];
}

/**
 * A visitor picked a call slot. The team gets the time in India time and in
 * the visitor's zone, with a one-click Google Calendar invite; the visitor
 * gets their time, calendar links and what happens next.
 *
 * @return array{ok: bool, error: ?string}
 */
function send_call_mail(array $lead, DateTimeImmutable $slotUtc, string $tz, string $region) {
    $smtp = ELEVAITE_CONFIG['smtp'] ?? [];
    if (empty($smtp['enabled'])) {
        return ['ok' => false, 'error' => 'SMTP is not enabled in config.php'];
    }
    $name = mail_safe($lead['name']);
    $email = mail_safe($lead['email']);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return ['ok' => false, 'error' => 'Invalid submitter email'];
    }
    $lead['name'] = $name;
    $lead['email'] = $email;

    require_once __DIR__ . '/mail-templates.php';
    $call = ['slot' => $slotUtc, 'tz' => $tz, 'region' => $region, 'inviter' => $smtp['notify'] ?? ''];
    $team = email_team_call($lead, $call);
    $client = email_client_call($lead, $call);

    return smtp_deliver($smtp, [
        ['to' => $smtp['notify'], 'toName' => 'ElevAIte Labs',
         'cc' => (array) ($smtp['notify_cc'] ?? []),
         'subject' => $team['subject'], 'body' => $team['html'], 'text' => $team['text'],
         'replyTo' => $email, 'replyToName' => $name],
        ['to' => $email, 'toName' => $name,
         'subject' => $client['subject'], 'body' => $client['html'], 'text' => $client['text'],
         'replyTo' => $smtp['reply_to'], 'replyToName' => 'ElevAIte Labs'],
    ]);
}

/* ---------------------------------------------------------------------- *
 * Booking links. An email to a client carries a link back to the call
 * picker and to a calendar file for their slot. The token is an HMAC of the
 * lead id and email, so it cannot be guessed from the id alone, and nothing
 * new is stored.
 * ---------------------------------------------------------------------- */

function booking_secret(): string {
    $cfg = ELEVAITE_CONFIG;
    if (!empty($cfg['booking_secret'])) return (string) $cfg['booking_secret'];
    // Derived from secrets that already live only in config.php, so the
    // links work without a config change. Setting booking_secret (or
    // changing those passwords) invalidates links already sent.
    return hash('sha256', 'elevaite-booking-v1|' . ($cfg['db']['password'] ?? '') . '|' . ($cfg['db']['name'] ?? ''));
}

function booking_token(int $id, string $email): string {
    return substr(hash_hmac('sha256', $id . '|' . strtolower(trim($email)), booking_secret()), 0, 32);
}

function booking_token_ok(int $id, string $email, string $token): bool {
    return $token !== '' && hash_equals(booking_token($id, $email), $token);
}
