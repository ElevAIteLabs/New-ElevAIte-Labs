<?php
/**
 * HTML and plain-text bodies for the four contact form emails. Each builder
 * returns ['subject', 'html', 'text'] and sends nothing; mailer.php does that.
 *
 * Email clients are not browsers: layout is tables with inline styles, no
 * flexbox and no SVG (Gmail drops it), so icons are PNGs on the live site
 * and every image and link uses an absolute https URL. The design is in the
 * "Emails" page of the booking design canvas.
 *
 * Copy rule: no em or en dashes anywhere in what a reader sees.
 */

const MAIL_SITE = 'https://elevaitelabs.in';
const MAIL_IMG = MAIL_SITE . '/pictures/email/';
const MAIL_IST = 'Asia/Kolkata';

const C_INK = '#0F0F0F';
const C_TEXT = '#4A4A4A';
const C_MUTED = '#6F6A60';
const C_FAINT = '#8A857A';
const C_LINE = '#F0EEE8';
const C_BLUE = '#1E88E5';
const C_BLUE_DARK = '#1565C0';
const C_BLUE_SOFT = '#E3EFFC';
const C_PAPER = '#FAF9F6';
const FONT = "'Plus Jakarta Sans',Arial,Helvetica,sans-serif";
const FONT_DISPLAY = "'Bricolage Grotesque',Arial,Helvetica,sans-serif";

/* ---------------------------------------------------------------------- *
 * Small helpers
 * ---------------------------------------------------------------------- */

function m_e($v): string {
    return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
}

function m_first_name(string $name): string {
    $parts = preg_split('/\s+/', trim($name));
    return $parts[0] !== '' ? $parts[0] : 'there';
}

function m_is_india_tz(string $tz): bool {
    return in_array($tz, ['Asia/Kolkata', 'Asia/Calcutta'], true);
}

function m_valid_tz(?string $tz): ?string {
    $tz = trim((string) $tz);
    return $tz !== '' && in_array($tz, DateTimeZone::listIdentifiers(), true) ? $tz : null;
}

/** "America/New_York" -> "New York" */
function m_city(string $tz): string {
    if (m_is_india_tz($tz)) return 'India';
    $pos = strrpos($tz, '/');
    return str_replace('_', ' ', $pos === false ? $tz : substr($tz, $pos + 1));
}

/** "EST", "BST", "IST"; zones PHP only knows as "+04" become "GMT+4". */
function m_abbr(DateTimeImmutable $t, string $tz): string {
    if (m_is_india_tz($tz)) return 'IST';
    $l = $t->setTimezone(new DateTimeZone($tz));
    $abbr = $l->format('T');
    if (preg_match('/^[A-Z]{2,5}$/', $abbr)) return $abbr;
    $off = $l->getOffset();
    $sign = $off < 0 ? '-' : '+';
    $off = abs($off);
    $h = intdiv($off, 3600);
    $m = intdiv($off % 3600, 60);
    return 'GMT' . $sign . $h . ($m ? ':' . str_pad((string) $m, 2, '0', STR_PAD_LEFT) : '');
}

/** "9:30 to 10:00 AM EST", or "11:30 AM to 12:00 PM EST" across noon. */
function m_range(DateTimeImmutable $a, DateTimeImmutable $b, string $tz, bool $withZone = true): string {
    $z = new DateTimeZone($tz);
    $la = $a->setTimezone($z);
    $lb = $b->setTimezone($z);
    $first = $la->format('A') === $lb->format('A') ? $la->format('g:i') : $la->format('g:i A');
    return $first . ' to ' . $lb->format('g:i A') . ($withZone ? ' ' . m_abbr($a, $tz) : '');
}

/** wa.me link for a phone number, or null when it is too short to be one. */
function m_whatsapp(string $phone, string $region): ?string {
    $digits = preg_replace('/\D+/', '', $phone);
    if (strlen($digits) < 8) return null;
    // A bare 10-digit Indian mobile number needs the country code.
    if (strlen($digits) === 10 && preg_match('/^[6-9]/', $digits) && $region !== 'global') {
        $digits = '91' . $digits;
    }
    return 'https://wa.me/' . $digits;
}

function m_booking_url(array $lead, string $region): string {
    return MAIL_SITE . '/contact?' . http_build_query([
        'book' => (int) $lead['id'],
        't' => booking_token((int) $lead['id'], $lead['email']),
        'region' => $region === 'global' ? 'global' : 'india',
    ]);
}

function m_ics_url(array $lead): string {
    return MAIL_SITE . '/api/contact.php?' . http_build_query([
        'ics' => (int) $lead['id'],
        't' => booking_token((int) $lead['id'], $lead['email']),
    ]);
}

/* ---------------------------------------------------------------------- *
 * Building blocks
 * ---------------------------------------------------------------------- */

function m_btn(string $href, string $label, string $kind = 'primary'): string {
    $styles = [
        'primary' => 'background:' . C_BLUE . ';color:#ffffff;border:1.5px solid ' . C_BLUE . ';',
        'green'   => 'background:#1B7F3B;color:#ffffff;border:1.5px solid #1B7F3B;',
        'outline' => 'background:#ffffff;color:' . C_INK . ';border:1.5px solid #E2DFD8;',
    ][$kind];
    return '<a href="' . m_e($href) . '" style="display:inline-block;' . $styles
        . 'font-family:' . FONT . ';font-size:15px;font-weight:700;line-height:20px;text-decoration:none;'
        . 'padding:13px 22px;border-radius:10px;margin:0 8px 10px 0;">' . m_e($label) . '</a>';
}

function m_buttons(array $buttons): string {
    return '<tr><td class="m-sec" style="padding:0 0 12px;">' . implode('', $buttons) . '</td></tr>';
}

/** One block of the card body. Every block sits in its own row with a gap below. */
function m_row(string $html, int $gap = 24): string {
    return '<tr><td style="padding:0 0 ' . $gap . 'px;">' . $html . '</td></tr>';
}

function m_p(string $html, string $style = ''): string {
    return '<p style="margin:0;font-family:' . FONT . ';font-size:15px;line-height:1.6;color:' . C_TEXT . ';' . $style . '">' . $html . '</p>';
}

function m_kicker(string $text): string {
    return '<p style="margin:0 0 14px;font-family:' . FONT . ';font-size:12px;font-weight:700;letter-spacing:.08em;color:' . C_BLUE_DARK . ';">' . m_e($text) . '</p>';
}

/** Numbered steps in blue circles. $steps: [[title, detail], ...] */
function m_steps(string $kicker, array $steps): string {
    $rows = '';
    foreach (array_values($steps) as $i => [$title, $detail]) {
        $rows .= '<tr>'
            . '<td width="28" valign="top" style="padding:0 14px 14px 0;">'
            . '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
            . '<td width="28" height="28" align="center" valign="middle" style="width:28px;height:28px;border-radius:50%;background:' . C_BLUE_SOFT . ';font-family:' . FONT . ';font-size:13px;font-weight:700;color:' . C_BLUE_DARK . ';">' . ($i + 1) . '</td>'
            . '</tr></table></td>'
            . '<td valign="top" style="padding:3px 0 14px;font-family:' . FONT . ';">'
            . '<strong style="display:block;font-size:15px;line-height:1.4;color:' . C_INK . ';">' . m_e($title) . '</strong>'
            . '<span style="display:block;font-size:14px;line-height:1.5;color:' . C_MUTED . ';margin-top:2px;">' . m_e($detail) . '</span>'
            . '</td></tr>';
    }
    return m_kicker($kicker) . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' . $rows . '</table>';
}

/** Label and value rows in a bordered card. $rows: [label => value html] */
function m_detail_card(array $rows, string $extra = ''): string {
    $html = '';
    $n = count($rows);
    $i = 0;
    foreach ($rows as $label => $value) {
        $last = ++$i === $n && $extra === '';
        $border = $last ? '' : 'border-bottom:1px solid ' . C_LINE . ';';
        $html .= '<tr>'
            . '<td valign="top" style="padding:11px 12px 11px 0;' . $border . 'font-family:' . FONT . ';font-size:15px;color:' . C_MUTED . ';white-space:nowrap;">' . m_e($label) . '</td>'
            . '<td valign="top" align="right" style="padding:11px 0;' . $border . 'font-family:' . FONT . ';font-size:15px;font-weight:700;color:' . C_INK . ';text-align:right;word-break:break-word;">' . $value . '</td>'
            . '</tr>';
    }
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1.5px solid #ECE9E2;border-radius:14px;">'
        . '<tr><td style="padding:6px 20px 12px;">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' . $html . '</table>'
        . $extra
        . '</td></tr></table>';
}

/** A rounded pill. $icon is a file in pictures/email, shown at 15px. */
function m_chip(string $text, string $bg, string $color, ?string $icon = null): string {
    $img = $icon
        ? '<img src="' . MAIL_IMG . $icon . '" width="15" height="15" alt="" style="display:inline-block;width:15px;height:15px;vertical-align:-3px;margin-right:7px;border:0;">'
        : '';
    return '<span style="display:inline-block;font-family:' . FONT . ';font-size:12.5px;font-weight:700;line-height:18px;'
        . 'padding:5px 12px;border-radius:99px;background:' . $bg . ';color:' . $color . ';margin:0 6px 8px 0;white-space:nowrap;">'
        . $img . m_e($text) . '</span>';
}

function m_region_chip(string $region, ?string $tz): string {
    if ($region === 'global') {
        $label = 'Global client' . ($tz && !m_is_india_tz($tz) ? ' · ' . m_city($tz) : '');
    } else {
        $label = 'India client';
    }
    return m_chip($label, C_INK, '#ffffff', 'icon-globe.png');
}

/** Arkin's round face beside a speech bubble, for the team emails. */
function m_arkin_bubble(string $bold, string $rest): string {
    return '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
        . '<td width="44" valign="middle" style="padding-right:12px;"><img src="' . MAIL_IMG . 'arkin-blue-face.png" width="44" height="44" alt="Arkin" style="display:block;width:44px;height:44px;border-radius:50%;border:0;"></td>'
        . '<td valign="middle" style="padding:10px 14px;border-radius:4px 14px 14px 14px;background:' . C_PAPER . ';border:1px solid ' . C_LINE . ';font-family:' . FONT . ';font-size:14.5px;line-height:1.5;color:' . C_TEXT . ';">'
        . '<span style="display:block;font-size:12px;font-weight:700;color:' . C_BLUE_DARK . ';">ARKIN</span>'
        . '<strong style="color:' . C_INK . ';">' . m_e($bold) . '</strong> ' . m_e($rest)
        . '</td></tr></table>';
}

/** The "Got a quick question?" panel in the client emails. */
function m_arkin_panel(): string {
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' . C_PAPER . ';border:1px solid ' . C_LINE . ';border-radius:14px;"><tr>'
        . '<td width="48" valign="middle" style="padding:14px 0 14px 16px;"><img src="' . MAIL_IMG . 'arkin-blue-face.png" width="48" height="48" alt="Arkin" style="display:block;width:48px;height:48px;border-radius:50%;border:0;"></td>'
        . '<td valign="middle" style="padding:14px 16px 14px 14px;font-family:' . FONT . ';font-size:14px;line-height:1.55;color:' . C_TEXT . ';">'
        . '<strong style="color:' . C_INK . ';">Got a quick question?</strong> Arkin, our AI guide, answers any time on '
        . '<a href="' . MAIL_SITE . '" style="color:' . C_BLUE_DARK . ';">elevaitelabs.in</a>.'
        . '</td></tr></table>';
}

function m_signature(string $before = ''): string {
    return m_p(($before !== '' ? m_e($before) . '<br>' : '') . 'Premsai Kilaru<br><span style="color:' . C_MUTED . ';font-size:14px;">Founder, ElevAIte Labs</span>', 'color:' . C_INK . ';');
}

/** Headline beside an Arkin pose. $pose: [file, width] at 180px tall. */
function m_hero(string $headline, string $lede, array $pose, string $above = ''): string {
    [$file, $w] = $pose;
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
        . '<td valign="bottom" style="padding:0 12px 0 0;">'
        . $above
        . '<h1 class="m-h1" style="margin:0 0 10px;font-family:' . FONT_DISPLAY . ';font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-.015em;color:' . C_INK . ';">' . m_e($headline) . '</h1>'
        . m_p(m_e($lede), 'font-size:16px;line-height:1.65;')
        . '</td>'
        . '<td class="m-pose" width="' . $w . '" valign="bottom" align="right" style="width:' . $w . 'px;">'
        . '<img class="m-pose-img" src="' . MAIL_IMG . $file . '" width="' . $w . '" height="180" alt="Arkin, the ElevAIte Labs mascot" style="display:block;width:' . $w . 'px;height:180px;border:0;">'
        . '</td></tr></table>';
}

/**
 * The whole document: grey page, white card with the blue top bar, logo on
 * the left and a status block on the right.
 *
 * $status: [title, subtitle, icon file, dark (team) or blue (client)]
 */
function m_shell(string $title, string $preheader, array $status, string $rows, string $footer): string {
    [$sTitle, $sSub, $sIcon, $dark] = $status;
    $circle = $dark ? C_INK : C_BLUE;
    $halo = $dark ? C_LINE : C_BLUE_SOFT;

    // Gmail and Apple Mail honour these; clients that do not just show the
    // desktop layout, which still reads fine at phone width.
    $css = '@media only screen and (max-width:600px){'
        . '.m-card-pad{padding:26px 20px 24px !important}'
        . '.m-head-pad{padding:18px 20px 16px !important}'
        . '.m-h1{font-size:25px !important}'
        . '.m-pose,.m-pose-img{width:64px !important;height:auto !important}'
        . '.m-status-text{display:none !important}'
        . '.m-big{font-size:25px !important}'
        . '}';

    return '<!DOCTYPE html><html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head>'
        . '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">'
        . '<title>' . m_e($title) . '</title>'
        . '<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet">'
        . '<style>' . $css . '</style>'
        . '</head><body style="margin:0;padding:0;background:' . C_LINE . ';-webkit-text-size-adjust:100%;">'
        // Inbox preview line, then padding so the body text does not follow it.
        . '<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">' . m_e($preheader) . str_repeat('&#8199;&#65279;&#847; ', 40) . '</div>'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' . C_LINE . ';"><tr><td align="center" style="padding:28px 12px 32px;">'
        . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">'

        // Card
        . '<tr><td style="background:#ffffff;border-radius:18px;overflow:hidden;">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">'
        . '<tr><td height="5" style="height:5px;line-height:5px;font-size:0;background:' . C_BLUE . ';border-radius:18px 18px 0 0;">&nbsp;</td></tr>'

        // Header: logo, status
        . '<tr><td class="m-head-pad" style="padding:22px 36px 20px;border-bottom:1px solid ' . C_LINE . ';">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
        . '<td valign="middle"><a href="' . MAIL_SITE . '"><img src="' . MAIL_IMG . 'logo.png" width="102" height="42" alt="ElevAIte Labs" style="display:block;width:102px;height:42px;border:0;"></a></td>'
        . '<td valign="middle" align="right">'
        . '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
        . '<td class="m-status-text" valign="middle" align="right" style="padding-right:17px;font-family:' . FONT . ';text-align:right;">'
        . '<strong style="display:block;font-size:14.5px;line-height:1.35;color:' . C_INK . ';">' . m_e($sTitle) . '</strong>'
        . '<span style="display:block;font-size:12.5px;line-height:1.4;color:' . C_MUTED . ';">' . m_e($sSub) . '</span>'
        . '</td>'
        . '<td valign="middle" style="padding:5px;background:' . $halo . ';border-radius:50%;">'
        . '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
        . '<td width="36" height="36" align="center" valign="middle" style="width:36px;height:36px;background:' . $circle . ';border-radius:50%;">'
        . '<img src="' . MAIL_IMG . $sIcon . '" width="16" height="16" alt="" style="display:block;width:16px;height:16px;margin:0 auto;border:0;">'
        . '</td></tr></table>'
        . '</td></tr></table>'
        . '</td></tr></table>'
        . '</td></tr>'

        // Body
        . '<tr><td class="m-card-pad" style="padding:32px 36px 14px;">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' . $rows . '</table>'
        . '</td></tr>'
        . '</table>'
        . '</td></tr>'

        // Footer
        . '<tr><td align="center" style="padding:20px 20px 0;font-family:' . FONT . ';font-size:12.5px;line-height:1.7;color:' . C_MUTED . ';">' . $footer . '</td></tr>'
        . '</table>'
        . '</td></tr></table>'
        . '</body></html>';
}

function m_client_footer(): string {
    $a = 'color:' . C_BLUE_DARK . ';';
    return '<strong style="color:' . C_TEXT . ';">ElevAIte Labs</strong> · HITEC City, Hyderabad, India<br>'
        . '<a href="mailto:contact@elevaitelabs.in" style="' . $a . '">contact@elevaitelabs.in</a> · '
        . '<a href="https://wa.me/917569954054" style="' . $a . '">WhatsApp +91 75699 54054</a> · '
        . '<a href="' . MAIL_SITE . '" style="' . $a . '">elevaitelabs.in</a><br>'
        . 'You\'re getting this because you sent an enquiry on elevaitelabs.in.';
}

const M_TEAM_FOOTER = 'Internal notification from the elevaitelabs.in contact form.';

/* ---------------------------------------------------------------------- *
 * The four emails
 * ---------------------------------------------------------------------- */

/** To the client, when the form is submitted. */
function email_client_enquiry(array $lead, array $ctx): array {
    $first = m_first_name($lead['name']);
    $region = ($ctx['region'] ?? '') === 'global' ? 'global' : 'india';
    $tz = m_valid_tz($ctx['tz'] ?? null) ?? MAIL_IST;
    $now = new DateTimeImmutable('now', new DateTimeZone($tz));
    $ref = '#' . (int) $lead['id'];
    $budget = $lead['budget'] !== '' && $lead['budget'] !== 'Not specified' ? $lead['budget'] : 'Not specified';
    $phone = $lead['phone'] !== '' ? $lead['phone'] : 'Email only';
    $message = trim((string) $lead['message']);
    $bookUrl = m_booking_url($lead, $region);

    $idea = $message !== ''
        ? '<p style="margin:14px 0 6px;font-family:' . FONT . ';font-size:13px;font-weight:700;color:' . C_MUTED . ';">Your idea</p>'
          . '<p style="margin:0;padding:14px 16px;border-radius:10px;background:' . C_PAPER . ';font-family:' . FONT . ';font-size:15px;line-height:1.6;color:' . C_INK . ';">' . nl2br(m_e($message)) . '</p>'
        : '';

    $steps = [
        ['We read your idea', 'Today. If anything is unclear we\'ll ask one or two quick questions.'],
        ['You get a scope, timeline and fixed price', 'Within one business day, in writing.'],
        ['A 30-minute call, if you\'d like one', 'On Google Meet, at a time that suits you.'],
    ];

    $rows = m_row(m_hero(
            "We got your enquiry, {$first}.",
            'Thanks for reaching out. A real person from our team reads every enquiry and replies within one business day, usually much faster.',
            ['arkin-blue-hello.png', 112]
        ))
        . m_row(m_detail_card([
            'Building' => m_e($lead['service']),
            'Budget' => m_e($budget),
            'Phone' => m_e($phone),
        ], $idea))
        . m_row(m_steps('WHAT HAPPENS NEXT', $steps), 10)
        . m_buttons([m_btn($bookUrl, 'Book a 30-minute call'), m_btn(MAIL_SITE . '/work', 'See our work', 'outline')])
        . m_row(m_p('Want to add something? Just reply to this email.', 'font-size:14px;color:' . C_MUTED . ';'))
        . m_row(m_arkin_panel())
        . m_row(m_signature());

    $html = m_shell(
        'We got your enquiry',
        'A real person replies within one business day. Here is what you sent.',
        ['Enquiry received', $now->format('j M Y') . ' · Ref ' . $ref, 'icon-check.png', false],
        $rows,
        m_client_footer()
    );

    $text = "Hi {$first},\n\n"
        . "We got your enquiry. A real person from our team reads every enquiry and replies within one business day, usually much faster.\n\n"
        . "What you sent (ref {$ref})\n"
        . "Building: {$lead['service']}\nBudget:   {$budget}\nPhone:    {$phone}\n"
        . ($message !== '' ? "Your idea:\n{$message}\n" : '')
        . "\nWhat happens next\n";
    foreach ($steps as $i => [$t, $d]) $text .= ($i + 1) . ". {$t}. {$d}\n";
    $text .= "\nBook a 30-minute call: {$bookUrl}\nSee our work: " . MAIL_SITE . "/work\n\n"
        . "Want to add something? Just reply to this email.\n\n"
        . "Premsai Kilaru\nFounder, ElevAIte Labs\nHITEC City, Hyderabad, India\n";

    return ['subject' => "We got your enquiry, {$first}", 'html' => $html, 'text' => $text];
}

/** To the team, when the form is submitted. */
function email_team_enquiry(array $lead, array $ctx): array {
    $first = m_first_name($lead['name']);
    $region = ($ctx['region'] ?? '') === 'global' ? 'global' : 'india';
    $tz = m_valid_tz($ctx['tz'] ?? null);
    $page = (string) ($ctx['page'] ?? '');
    $nowIst = new DateTimeImmutable('now', new DateTimeZone(MAIL_IST));
    $hasBudget = $lead['budget'] !== '' && $lead['budget'] !== 'Not specified';
    $message = trim((string) $lead['message']);
    $a = 'color:' . C_BLUE_DARK . ';';

    $chips = m_region_chip($region, $tz)
        . ($lead['service'] !== '' ? m_chip($lead['service'], C_LINE, C_TEXT) : '')
        . ($hasBudget ? m_chip($lead['budget'], C_LINE, C_TEXT) : '');

    $contact = '<a href="mailto:' . m_e($lead['email']) . '" style="' . $a . '">' . m_e($lead['email']) . '</a>'
        . ($lead['phone'] !== '' ? ' · <a href="tel:' . m_e(preg_replace('/[^\d+]/', '', $lead['phone'])) . '" style="' . $a . '">' . m_e($lead['phone']) . '</a>' : '');
    $local = '';
    if ($tz && !m_is_india_tz($tz)) {
        $local = '<span style="display:block;margin-top:4px;font-size:13.5px;color:' . C_MUTED . ';">Local time for them: '
            . $nowIst->setTimezone(new DateTimeZone($tz))->format('g:i A') . ', ' . m_e(m_city($tz)) . '</span>';
    }
    $who = '<h1 class="m-h1" style="margin:0 0 6px;font-family:' . FONT_DISPLAY . ';font-size:28px;line-height:1.15;font-weight:600;letter-spacing:-.015em;color:' . C_INK . ';">' . m_e($lead['name']) . '</h1>'
        . '<p style="margin:0;font-family:' . FONT . ';font-size:15px;line-height:1.5;color:' . C_TEXT . ';">' . $contact . $local . '</p>';

    $want = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F4F8FD;border:1px solid #DCE8F7;border-radius:16px;"><tr>'
        . '<td width="36" valign="top" style="padding:18px 0 18px 20px;">'
        . '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="36" height="36" align="center" valign="middle" style="width:36px;height:36px;background:' . C_BLUE . ';border-radius:10px;">'
        . '<img src="' . MAIL_IMG . 'icon-quote.png" width="18" height="18" alt="" style="display:block;width:18px;height:18px;margin:0 auto;border:0;"></td></tr></table></td>'
        . '<td valign="top" style="padding:18px 20px 18px 14px;font-family:' . FONT . ';">'
        . '<span style="display:block;font-size:12px;font-weight:700;letter-spacing:.07em;color:' . C_BLUE_DARK . ';margin-bottom:6px;">WHAT THEY WANT</span>'
        . '<span style="display:block;font-size:16px;line-height:1.6;color:' . ($message !== '' ? C_INK : C_MUTED) . ';">'
        . ($message !== '' ? nl2br(m_e($message)) : 'No details yet. They\'ll explain on the call.') . '</span>'
        . '</td></tr></table>';

    $noCall = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1.5px dashed #E2DFD8;border-radius:12px;"><tr>'
        . '<td width="18" valign="middle" style="padding:12px 0 12px 16px;"><img src="' . MAIL_IMG . 'icon-clock.png" width="18" height="18" alt="" style="display:block;width:18px;height:18px;border:0;"></td>'
        . '<td valign="middle" style="padding:12px 16px 12px 10px;font-family:' . FONT . ';font-size:14px;line-height:1.5;color:' . C_MUTED . ';">No call booked yet. You\'ll get a separate email if they pick a time.</td>'
        . '</tr></table>';

    $reply = 'mailto:' . $lead['email'] . '?subject=' . rawurlencode('Re: Your enquiry to ElevAIte Labs');
    $wa = $lead['phone'] !== '' ? m_whatsapp($lead['phone'], $region) : null;
    $buttons = [m_btn($reply, "Reply to {$first}")];
    if ($wa) $buttons[] = m_btn($wa, 'WhatsApp', 'green');
    $buttons[] = m_btn(MAIL_SITE . '/admin', 'Open in admin', 'outline');

    $meta = ['Source: Website contact form'];
    if ($page !== '') $meta[] = 'Page: ' . $page;
    if ((ELEVAITE_CONFIG['kredoo_webhook'] ?? '') !== '') $meta[] = 'Also sent to Kredoo CRM';
    $metaHtml = '<p style="margin:0;padding-top:14px;border-top:1px solid ' . C_LINE . ';font-family:' . FONT . ';font-size:12.5px;line-height:1.7;color:' . C_FAINT . ';">'
        . implode(' &nbsp;·&nbsp; ', array_map('m_e', $meta)) . '</p>';

    $rows = m_row(m_arkin_bubble('New lead just came in.', 'Reply within one business day, sooner wins more.'))
        . m_row($chips, 14)
        . m_row($who)
        . m_row($want, 16)
        . m_row($noCall)
        . m_buttons($buttons)
        . m_row($metaHtml);

    $subject = 'New lead: ' . $lead['name'] . ' · ' . $lead['service'] . ($hasBudget ? ' · ' . $lead['budget'] : '');
    $html = m_shell(
        $subject,
        ($region === 'global' ? 'Global' : 'India') . ' client. Reply within one business day.',
        ['New lead', '#' . (int) $lead['id'] . ' · ' . $nowIst->format('j M, g:i A') . ' IST', 'icon-bell.png', true],
        $rows,
        M_TEAM_FOOTER
    );

    $text = "New lead #{$lead['id']} (" . ($region === 'global' ? 'global' : 'India') . ")\n\n"
        . "Name:    {$lead['name']}\nEmail:   {$lead['email']}\nPhone:   " . ($lead['phone'] ?: 'Not provided') . "\n"
        . "Service: {$lead['service']}\nBudget:  " . ($lead['budget'] ?: 'Not specified') . "\n"
        . ($tz && !m_is_india_tz($tz) ? 'Their zone: ' . $tz . "\n" : '')
        . ($page !== '' ? "Page:    {$page}\n" : '')
        . "\nWhat they want:\n" . ($message !== '' ? $message : 'No details yet.') . "\n\n"
        . "No call booked yet. You'll get a separate email if they pick a time.\n"
        . 'Admin: ' . MAIL_SITE . "/admin\n";

    return ['subject' => $subject, 'html' => $html, 'text' => $text];
}

/** Google Calendar "new event" link for the slot. */
function m_gcal(DateTimeImmutable $start, DateTimeImmutable $end, string $title, string $details, ?string $guest = null): string {
    $q = [
        'action' => 'TEMPLATE',
        'text' => $title,
        'dates' => $start->format('Ymd\THis\Z') . '/' . $end->format('Ymd\THis\Z'),
        'details' => $details,
    ];
    if ($guest) $q['add'] = $guest;
    return 'https://calendar.google.com/calendar/render?' . http_build_query($q);
}

/** "Today", "Tomorrow" or "In 4 days", counted in India dates. */
function m_days_away(DateTimeImmutable $slot): string {
    $z = new DateTimeZone(MAIL_IST);
    $today = new DateTimeImmutable('today', $z);
    $day = new DateTimeImmutable($slot->setTimezone($z)->format('Y-m-d'), $z);
    $n = (int) $today->diff($day)->format('%r%a');
    return $n <= 0 ? 'Today' : ($n === 1 ? 'Tomorrow' : "In {$n} days");
}

/** To the client, when they pick a call time. */
function email_client_call(array $lead, array $call): array {
    $first = m_first_name($lead['name']);
    $slot = $call['slot'];
    $end = $slot->modify('+30 minutes');
    $tz = m_valid_tz($call['tz']) ?? MAIL_IST;
    $inIndia = m_is_india_tz($tz);
    $local = $slot->setTimezone(new DateTimeZone($tz));
    $ist = $slot->setTimezone(new DateTimeZone(MAIL_IST));
    $range = m_range($slot, $end, $tz);
    $ref = '#' . (int) $lead['id'];
    $inviter = trim((string) ($call['inviter'] ?? ''));

    $gcal = m_gcal($slot, $end, 'Call with ElevAIte Labs',
        "30-minute intro call on Google Meet.\nOur team sends the confirmed invite with the Meet link. Ref {$ref}.");
    $ics = m_ics_url($lead);

    $pill = '<p style="margin:0 0 12px;"><span style="display:inline-block;font-family:' . FONT . ';font-size:12.5px;font-weight:700;line-height:18px;padding:5px 11px;border-radius:99px;background:#FBEFDF;color:#8A4B00;">Awaiting confirmation</span></p>';

    $hyd = $inIndia ? '' : '<span style="display:block;font-size:13.5px;color:' . C_MUTED . ';margin-top:4px;">' . $ist->format('g:i A') . ' in Hyderabad, where our team is</span>';
    $date = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1.5px solid ' . C_BLUE . ';border-radius:16px;"><tr>'
        . '<td width="72" valign="middle" style="padding:20px 0 20px 22px;">'
        . '<table role="presentation" width="72" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #E2DFD8;border-radius:14px;">'
        . '<tr><td align="center" style="background:' . C_BLUE . ';border-radius:13px 13px 0 0;padding:5px 0;font-family:' . FONT . ';font-size:12.5px;font-weight:700;color:#ffffff;">' . strtoupper($local->format('M')) . '</td></tr>'
        . '<tr><td align="center" style="padding:4px 0 6px;font-family:' . FONT_DISPLAY . ';font-size:30px;line-height:1.1;font-weight:700;color:' . C_INK . ';">' . $local->format('j') . '</td></tr>'
        . '</table></td>'
        . '<td valign="middle" style="padding:20px 22px 20px 18px;font-family:' . FONT . ';">'
        . '<strong style="display:block;font-size:19px;line-height:1.35;color:' . C_INK . ';">' . m_e($local->format('l') . ', ' . $range) . '</strong>'
        . '<span style="display:block;font-size:14.5px;color:' . C_TEXT . ';margin-top:4px;">30 minutes · Google Meet</span>'
        . $hyd
        . '</td></tr></table>';

    $steps = [
        ['Watch for our invite', $inviter !== '' ? "It comes from {$inviter} with the Google Meet link." : 'It comes from our team with the Google Meet link.'],
        ['Have a rough goal in mind', 'What should this do for you in the first 3 months? Examples you like help too.'],
        ['Bring anyone who decides', 'Forward the invite to them. No app needed, Meet runs in the browser.'],
    ];

    $rows = m_row(m_hero(
            "Your call request is in, {$first}.",
            'We\'ll confirm shortly with a calendar invite and the Google Meet link.',
            ['arkin-blue-point.png', 77],
            $pill
        ))
        . m_row($date, 20)
        . m_buttons([m_btn($gcal, 'Add to Google Calendar'), m_btn($ics, 'Add to Outlook or Apple', 'outline')])
        . m_row(m_steps('BEFORE THE CALL', $steps), 10)
        . m_row('<p style="margin:0;padding:14px 16px;border-radius:12px;background:' . C_PAPER . ';font-family:' . FONT . ';font-size:14.5px;line-height:1.6;color:' . C_TEXT . ';">Need a different time? Reply to this email with two or three times that work and we\'ll move it.</p>')
        . m_row(m_arkin_panel())
        . m_row(m_signature('See you soon,'));

    $short = $local->format('D j M, g:i A') . ' ' . m_abbr($slot, $tz);
    $html = m_shell(
        'Your call request',
        'We will confirm with a Google Meet invite shortly.',
        ['Call requested', $local->format('D j M') . ' · Ref ' . $ref, 'icon-cal.png', false],
        $rows,
        m_client_footer()
    );

    $text = "Hi {$first},\n\nYour call request is in. We'll confirm shortly with a calendar invite and the Google Meet link.\n\n"
        . $local->format('l, j F') . ', ' . $range . "\n30 minutes, Google Meet\n"
        . ($inIndia ? '' : $ist->format('g:i A') . " in Hyderabad, where our team is\n")
        . "\nAdd to Google Calendar: {$gcal}\nAdd to Outlook or Apple: {$ics}\n\nBefore the call\n";
    foreach ($steps as $i => [$t, $d]) $text .= ($i + 1) . ". {$t}. {$d}\n";
    $text .= "\nNeed a different time? Reply to this email with two or three times that work and we'll move it.\n\n"
        . "See you soon,\nPremsai Kilaru\nFounder, ElevAIte Labs\n";

    return ['subject' => "Your call request: {$short}", 'html' => $html, 'text' => $text];
}

/** To the team, when a client picks a call time. */
function email_team_call(array $lead, array $call): array {
    $first = m_first_name($lead['name']);
    $slot = $call['slot'];
    $end = $slot->modify('+30 minutes');
    $tz = m_valid_tz($call['tz']) ?? MAIL_IST;
    $region = $call['region'] === 'global' ? 'global' : 'india';
    $inIndia = m_is_india_tz($tz);
    $ist = $slot->setTimezone(new DateTimeZone(MAIL_IST));
    $a = 'color:' . C_BLUE_DARK . ';';
    $hasBudget = $lead['budget'] !== '' && $lead['budget'] !== 'Not specified';

    $gcal = m_gcal($slot, $end, 'ElevAIte Labs x ' . $lead['name'],
        "Intro call about: {$lead['service']}\nWebsite lead #{$lead['id']}", $lead['email']);

    $chips = m_chip('Needs your confirmation', '#FBEFDF', '#8A4B00')
        . m_region_chip($region, $tz)
        . m_chip(m_days_away($slot), C_LINE, C_TEXT);

    $theirs = $inIndia
        ? 'Same for them, they\'re in India.'
        : 'Their time: <strong style="color:#E8E6E1;">' . m_e(m_range($slot, $end, $tz)) . '</strong> (' . m_e(m_city($tz)) . ')';
    $block = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' . C_INK . ';border-radius:16px;"><tr>'
        . '<td style="padding:24px;font-family:' . FONT . ';">'
        . '<span style="display:block;font-size:13px;font-weight:700;letter-spacing:.06em;color:#7FB8F0;">OUR TIME (IST)</span>'
        . '<strong class="m-big" style="display:block;margin-top:4px;font-family:' . FONT_DISPLAY . ';font-size:32px;line-height:1.2;font-weight:600;letter-spacing:-.01em;color:#ffffff;">'
        . m_e($ist->format('D j M') . ', ' . m_range($slot, $end, MAIL_IST, false)) . '</strong>'
        . '<span style="display:block;margin-top:8px;font-size:15px;line-height:1.5;color:#A9A59C;">' . $theirs . '</span>'
        . '</td></tr></table>';

    $invite = m_btn($gcal, 'Create the Google Calendar invite')
        . m_p("Opens Google Calendar with the time and {$first} as a guest. Add Google Meet, then Save and send.", 'font-size:13.5px;color:' . C_MUTED . ';');

    $details = m_detail_card([
        'Client' => m_e($lead['name']),
        'Email' => '<a href="mailto:' . m_e($lead['email']) . '" style="' . $a . '">' . m_e($lead['email']) . '</a>',
        'Phone' => m_e($lead['phone'] !== '' ? $lead['phone'] : 'Not provided'),
        'Building' => m_e($lead['service']),
        'Budget' => m_e($hasBudget ? $lead['budget'] : 'Not specified'),
    ]);

    $reply = 'mailto:' . $lead['email'] . '?subject=' . rawurlencode('Your call with ElevAIte Labs');
    $links = m_p('<a href="' . m_e($reply) . '" style="' . $a . 'font-weight:700;">Reply to ' . m_e($first) . '</a>'
        . ' &nbsp;&nbsp; <a href="' . MAIL_SITE . '/admin" style="' . $a . 'font-weight:700;">Open lead #' . (int) $lead['id'] . ' in admin</a>', 'font-size:14px;');

    $rows = m_row(m_arkin_bubble("{$first} picked a call time.", 'Send the invite so it\'s confirmed.'))
        . m_row($chips, 14)
        . m_row($block, 20)
        . m_row($invite)
        . m_row($details)
        . m_row($links);

    $whenIst = $ist->format('D j M, g:i A') . ' IST';
    $subject = 'Call: ' . $lead['name'] . ' · ' . $whenIst;
    $html = m_shell(
        $subject,
        'Send the Google Meet invite to confirm.' . ($inIndia ? '' : ' ' . $slot->setTimezone(new DateTimeZone($tz))->format('g:i A') . ' ' . m_abbr($slot, $tz) . ' for them.'),
        ['Call to confirm', '#' . (int) $lead['id'] . ' · ' . $whenIst, 'icon-bell.png', true],
        $rows,
        M_TEAM_FOOTER
    );

    $text = "Call requested (lead #{$lead['id']}). Send a Google Meet invite to confirm.\n\n"
        . 'Our time (IST): ' . $ist->format('D j M') . ', ' . m_range($slot, $end, MAIL_IST, false) . "\n"
        . ($inIndia ? "Same for them (India)\n" : 'Their time: ' . m_range($slot, $end, $tz) . ' (' . $tz . ")\n")
        . "\nClient:   {$lead['name']}\nEmail:    {$lead['email']}\nPhone:    " . ($lead['phone'] ?: 'Not provided')
        . "\nBuilding: {$lead['service']}\nBudget:   " . ($hasBudget ? $lead['budget'] : 'Not specified') . "\n\n"
        . "Create the invite: {$gcal}\n";

    return ['subject' => $subject, 'html' => $html, 'text' => $text];
}

/** An .ics file for the client's slot, for Outlook and Apple Calendar. */
function call_ics(array $lead, DateTimeImmutable $slot): string {
    $end = $slot->modify('+30 minutes');
    $esc = static fn($s) => addcslashes(str_replace(["\r\n", "\n"], '\\n', $s), ',;');
    $lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//ElevAIte Labs//Call booking//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        'UID:call-' . (int) $lead['id'] . '-' . $slot->format('Ymd\THis\Z') . '@elevaitelabs.in',
        'DTSTAMP:' . gmdate('Ymd\THis\Z'),
        'DTSTART:' . $slot->format('Ymd\THis\Z'),
        'DTEND:' . $end->format('Ymd\THis\Z'),
        'SUMMARY:' . $esc('Call with ElevAIte Labs'),
        'DESCRIPTION:' . $esc("30-minute intro call on Google Meet.\nOur team sends the confirmed invite with the Meet link. Ref #" . (int) $lead['id'] . '.'),
        'LOCATION:Google Meet',
        'URL:' . MAIL_SITE,
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Call with ElevAIte Labs',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
    ];
    return implode("\r\n", $lines) . "\r\n";
}
