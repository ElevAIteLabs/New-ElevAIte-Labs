/**
 * Fifth batch.
 *
 *  - Kredoo vs Zoho vs HubSpot. Kredoo already has three articles (the
 *    /blog-kredoo story, the Meta Ads capture piece, and the closing section
 *    of the CRM selection guide), so a fourth "what is Kredoo" would compete
 *    with them. A comparison targets the queries none of them answer -
 *    "zoho crm alternative", "hubspot alternative india" - which are typed
 *    by people already choosing. It says where the other two win, because a
 *    comparison that never concedes anything is an advert and reads as one.
 *    Competitor prices are list prices at the time of writing and are dated
 *    as such in the copy. HubSpot's WhatsApp requirement is from HubSpot's
 *    own knowledge base; Zoho's from Zoho's help centre.
 *  - Building Arkin. First-hand: every detail is from the commits that built
 *    him. Nobody else can write this article, which is the point.
 *
 * Usage:  node content/seed-posts-5.mjs        # prints SQL to stdout
 */

const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "''");

export const POSTS = [
  {
    slug: 'kredoo-vs-zoho-vs-hubspot',
    title: 'Kredoo vs Zoho CRM vs HubSpot: An Honest Comparison for Indian Sales Teams',
    tag: 'Kredoo',
    read_time: '10 min read',
    author: 'ElevAIte Labs',
    excerpt:
      'We built Kredoo, so read this with that in mind. It is still a fair comparison: what each CRM costs a five-person team in rupees, how each handles WhatsApp and ad leads, and the cases where Zoho or HubSpot is simply the better choice.',
    content: `
<p>We built Kredoo, so you should read this knowing that. We also build automation on top of existing CRMs for clients, HubSpot among them, and for plenty of businesses we recommend staying where they are. This is the comparison we give people on scoping calls, written down.</p>
<p>The short version: Zoho is the best all-rounder if you want one vendor for sales, accounts and support. HubSpot is the best choice if marketing is the engine of your business and you can afford its upper tiers. Kredoo is for teams whose sales start with an ad lead and end with a WhatsApp conversation, and who want that working this week rather than after a configuration project.</p>
<blockquote>
<p><strong>Try the Kredoo demo for free.</strong> The quickest way to judge a WhatsApp-first CRM is to be the lead. Message our demo number and you will get the same instant reply and follow-up your customers would.</p>
<p><a href="https://wa.me/917989174629" target="_blank" rel="noopener"><strong>Start the free demo on WhatsApp →</strong></a></p>
</blockquote>
<p>The rest of this article is the reasoning, so you can check it against your own situation.</p>

<h2>The three products are not trying to be the same thing</h2>
<p>Most comparison tables line up features as though every CRM is aiming at the same target. These three are not.</p>
<ul>
  <li><strong>Zoho CRM</strong> is one part of a very large suite - Books, Desk, Campaigns, Analytics and dozens more - from a company headquartered in Chennai. Its strength is breadth and customisation. You can make it do almost anything, provided someone configures it.</li>
  <li><strong>HubSpot</strong> started as marketing software and built its CRM around that. Its strength is the connection between content, email marketing, the website and the sales pipeline, wrapped in the most polished interface of the three.</li>
  <li><strong>Kredoo</strong> is narrower on purpose. It is built around one sales motion: a lead arrives from a Meta or Google ad, gets an instant reply on WhatsApp, is followed up automatically until it responds, and books a call. Everything else is secondary.</li>
</ul>
<p>So the useful question is not which CRM is best. It is which of those three shapes your sales process most resembles.</p>

<h2>What it costs a five-person team</h2>
<p>Pricing is where the structural difference shows most clearly, because Zoho and HubSpot charge per user and Kredoo does not.</p>

<h3>Zoho CRM</h3>
<p>At the time of writing, Zoho's Indian list prices, billed annually, are roughly ₹800 per user per month for Standard, ₹1,400 for Professional and ₹2,400 for Enterprise, with 18% GST on top. Monthly billing costs noticeably more. There is a free edition for up to three users, but it is limited and does not include the WhatsApp integration.</p>
<p>For five people on Professional, which is where most growing teams end up, that is about ₹7,000 a month before tax. The price is reasonable. The cost people underestimate is configuration: Zoho rewards a partner or an in-house admin who sets up layouts, workflows and blueprints properly, and many Indian businesses pay an implementation partner for exactly that.</p>

<h3>HubSpot</h3>
<p>HubSpot's free CRM is genuinely good and is the best free option of the three. Sales Hub Starter is inexpensive per seat. The jump comes at Professional, which is where sequences, serious automation and most of what a growing sales team wants actually live. At that tier HubSpot is priced in dollars per seat per month rather than hundreds of rupees, and Professional plans have historically carried a one-time onboarding fee as well.</p>
<p>The detail that catches Indian teams out is WhatsApp. HubSpot's own documentation lists connecting WhatsApp to the inbox as available with <strong>Marketing Hub or Service Hub, Professional or Enterprise</strong>. Sales Hub alone, at any tier, does not include it. If WhatsApp is your main sales channel, you are buying a second hub at its professional tier to get it.</p>

<h3>Kredoo</h3>
<p>Kredoo has a single plan at a flat monthly price with unlimited team members, so a five-person team and a fifteen-person team pay the same. The plan includes the WhatsApp Business number, the Instagram inbox, automation flows and booking links rather than selling them as add-ons. There is a 14-day free trial, no setup fee, and it does not auto-renew: you pay for a term, and it reminds you before the term ends. Current pricing is on <a href="https://kredoo.in/pricing" rel="noopener">kredoo.in/pricing</a>.</p>

<h3>The cost that applies to all three</h3>
<p>WhatsApp messages sent through the official Business Platform are billed by Meta, per message, whichever CRM sends them. Marketing messages cost more than utility messages, and GST applies. Any comparison that leaves this out is understating the running cost of a WhatsApp-led sales process, whichever tool you pick.</p>

<h2>WhatsApp: built in, connected, or bought separately</h2>
<p>For most Indian sales teams this matters more than anything else in the comparison, because it is where the conversations actually happen.</p>
<ul>
  <li><strong>Zoho CRM</strong> has a native WhatsApp Business integration in its trial and paid editions. It works well once set up, but setup expects you to arrive with a verified Meta Business account and a WhatsApp Business API number already in place, and an administrator has to do it.</li>
  <li><strong>HubSpot</strong> connects WhatsApp to its conversations inbox, with the subscription requirement described above.</li>
  <li><strong>Kredoo</strong> treats WhatsApp as the primary channel rather than an integration. WhatsApp and Instagram messages arrive in one shared team inbox, attached to the lead record, and follow-up sequences stop automatically when the lead replies.</li>
</ul>
<p>That last behaviour matters more than it sounds. A follow-up that keeps sending after the customer has answered is the fastest way to make automation feel like spam. We covered why in <a href="/learn/automate-lead-follow-up-hubspot">why speed beats persistence in lead follow-up</a>.</p>

<h2>Getting ad leads in</h2>
<p>If you spend on Meta or Google lead ads, the gap between the form being submitted and a person or system responding is where the money goes. We have written about that gap in detail in <a href="/learn/crm-that-captures-meta-ads-leads">our piece on auto-capturing Meta Ads leads</a>.</p>
<ul>
  <li><strong>HubSpot</strong> handles this well. Its ads tools sync Facebook and Google lead forms into the CRM directly.</li>
  <li><strong>Zoho</strong> can do it through Zoho Social or through connectors such as Zapier or Make. It works, but it is one more thing to set up, pay for and monitor.</li>
  <li><strong>Kredoo</strong> connects to Meta and Google once, and new leads appear in the pipeline within seconds, ready for the first WhatsApp message to go out automatically.</li>
</ul>

<h2>Where Zoho is the better choice</h2>
<ul>
  <li><strong>You want one vendor for everything.</strong> If invoicing in Zoho Books, support tickets in Zoho Desk and the CRM all need to share data, nothing else here comes close.</li>
  <li><strong>Your process is complex and unusual.</strong> Custom modules, approval blueprints, territory rules, multi-currency, detailed role hierarchies. Zoho can model it. Kredoo deliberately does not try.</li>
  <li><strong>You have an admin.</strong> Zoho is at its best with someone who owns its configuration. Without that person it tends to drift into a database nobody trusts.</li>
</ul>

<h2>Where HubSpot is the better choice</h2>
<ul>
  <li><strong>Marketing drives your pipeline.</strong> If leads come mainly from content, SEO, webinars and email nurture rather than paid lead forms, HubSpot's marketing and sales tools working together are its real advantage.</li>
  <li><strong>You sell internationally, mostly over email.</strong> HubSpot's assumptions fit a US or European buyer very well. That is not a weakness, just a different market.</li>
  <li><strong>You are starting from nothing and want free.</strong> The free CRM is a sensible place to begin, provided you know where the paid tiers start.</li>
</ul>

<h2>Where Kredoo is the better choice</h2>
<ul>
  <li><strong>Paid ads are your main lead source</strong> and response speed decides whether you win the deal. Real estate, education, healthcare, coaching and local services are the clearest fits.</li>
  <li><strong>Your customers reply on WhatsApp</strong>, not email, and your team works from their phones.</li>
  <li><strong>Your team is growing</strong> and per-seat pricing is starting to decide who gets access to the CRM. Flat pricing means the person answering enquiries on a Saturday gets a login too.</li>
  <li><strong>You want it working this week.</strong> The basic setup takes minutes, not a configuration project.</li>
</ul>

<h2>Where Kredoo is not the right answer</h2>
<p>A comparison written by a vendor should say this part clearly.</p>
<ul>
  <li>It is a young product and still in public beta. Zoho and HubSpot have well over a decade of edge cases behind them.</li>
  <li>It has no accounting, help desk or marketing suite attached. If you need those connected to sales, Zoho or HubSpot will serve you better.</li>
  <li>Reporting and customisation are deliberately simpler. Long, committee-driven enterprise sales with heavy forecasting needs a different kind of tool.</li>
  <li>The plan includes one WhatsApp Business number. A business running several brands or branches on separate numbers should check that against its setup first.</li>
</ul>

<h2>How to decide in an afternoon</h2>
<p>Write down where your last twenty leads came from and which channel each one replied on. If most came from paid ads and replied on WhatsApp, <a href="https://wa.me/917989174629" target="_blank" rel="noopener">try the free Kredoo demo on WhatsApp</a>, then connect your ad account the same day. You will know within a week whether it fits. If they came from your website, content and email, try HubSpot's free CRM. If your problem is less about leads and more about connecting sales to invoicing and support, talk to a Zoho partner.</p>
<p>And if you are already on Zoho or HubSpot and the real complaint is that leads arrive late or follow-ups get missed, you may not need to switch at all. Our <a href="/learn/crm-for-indian-sales-teams">guide to choosing a CRM for an Indian sales team</a> explains how to tell an intake problem from a fit problem, and we regularly build that intake layer on top of CRMs our clients keep.</p>
<blockquote>
<p><strong>See it for yourself, free.</strong> Send a message to the Kredoo demo on WhatsApp and experience the instant reply and the follow-up from the customer's side. No sign-up, no card.</p>
<p><a href="https://wa.me/917989174629" target="_blank" rel="noopener"><strong>Try the Kredoo demo on WhatsApp →</strong></a></p>
</blockquote>
<p>You can also see <a href="/products">what Kredoo does</a> on our products page, or <a href="/contact">book a call</a> and we will tell you honestly which of the three we would pick for your team.</p>
`,
  },
  {
    slug: 'ai-chatbot-for-website',
    title: 'Putting an AI Assistant on Your Website: What We Learned Building Our Own',
    tag: 'AI Agents',
    read_time: '9 min read',
    author: 'ElevAIte Labs',
    excerpt:
      'We built Arkin, the assistant on this site, the way we would build one for a client. What we kept out of the browser, why there is no vector database, how a public chat window avoids becoming a bill, and what the first real conversations showed us.',
    content: `
<p>The assistant in the corner of this site is called Arkin. We built him the way we would build one for a client, and the first week of real conversations taught us more than the planning did. This is what we did, what went wrong, and what we would tell any business adding an AI assistant to its website.</p>

<h2>Start with what it is for</h2>
<p>A website assistant has three possible jobs: answer questions about the business, capture leads, or handle support. Doing all three badly is easy. Arkin does the first two. He answers questions from what we have published, and when a visitor wants to talk to us he takes their details and sends them to the same inbox as a contact form enquiry.</p>
<p>He does not quote prices, commit us to timelines, agree to a scope or offer discounts. Most of his instructions are a list of things not to do, and that list matters more than anything telling him what to do.</p>

<h2>Keep everything that matters off the browser</h2>
<p>The single most common mistake we see in website chatbots is an API key that ships to the visitor's browser. Build tools such as Vite inline certain environment variables straight into the public JavaScript, so a key placed there is published with the site for anyone who opens developer tools.</p>
<p>In Arkin's case the browser sends exactly two things: the visitor's message and a conversation token. The key, the instructions, the knowledge, the model choice and every limit live on our server. A visitor can type anything they like, but they cannot change what Arkin knows or how much he is allowed to spend.</p>

<h2>Why there is no vector database</h2>
<p>The standard advice is to split your content into chunks, store them in a vector database, and retrieve the few most relevant chunks for each question. That is the right design when you have thousands of documents. Most business websites do not.</p>
<p>Everything we have published - services, case studies, the product, every article and the main pages - comes to roughly 27,000 tokens. That fits in a single request with plenty of room left over, so Arkin reads all of it every time. There is no retrieval step to get wrong.</p>
<p>This matters because retrieval fails quietly. When it picks the wrong chunks, the assistant tells a visitor it does not know about something you have published a whole guide on, and nobody finds out. Reading everything removes that failure entirely, and at this size it costs a fraction of a cent per reply.</p>
<p>The knowledge is rebuilt from the live database every fifteen minutes, so an article published through our writing portal reaches Arkin without anyone changing code. Drafts never do, and every HTML and script tag is stripped before the model sees the content.</p>

<h2>A public chat window is a tap connected to your bank account</h2>
<p>Every message costs money, and a chat window on a public website can be used by anyone, including a script running all night. Before spending a single token, Arkin checks:</p>
<ul>
  <li><strong>A monthly spending cap</strong>, kept in the database rather than in memory. A cap that resets when the server restarts is not a cap. If spending cannot be counted for any reason, the request is refused.</li>
  <li><strong>An hourly limit per visitor</strong>, generous enough for a real conversation and useless for a script.</li>
  <li><strong>Limits on conversation length, message length and reply length</strong>, so no single exchange can run away.</li>
</ul>
<p>We also set a limit in the AI provider's own dashboard, because it is the one ceiling a bug in our code cannot get past.</p>
<p>To tell visitors apart, the rate limiter stores only a salted hash of each address. It needs to know that two requests came from the same place, not who sent them.</p>

<h2>Hide it rather than let it fail</h2>
<p>An assistant that opens onto an error message is worse than no assistant, especially on the pages meant to win business. So the chat button does not appear until the server confirms Arkin can actually answer: switched on, configured, database ready, budget remaining.</p>
<p>That check also covers the case nobody plans for. If the monthly cap is reached, Arkin quietly disappears for the rest of the month instead of failing in front of a prospect. We tested five server states - not deployed, disabled, cap reached, network failure and ready - and the button appears in exactly one of them.</p>

<h2>What the first real conversations taught us</h2>
<p>Testing with our own questions caught very little. Real visitors found three problems within days.</p>

<h3>He could not count</h3>
<p>Asked how many projects we had delivered, Arkin said he did not have an exact number, while every case study was sitting in front of him. Counting items buried in 20,000 tokens is something small models do badly, and their attention is weakest in the middle of a long prompt. The fix was to put a short block of key facts at the very top, with the counts stated outright and generated from the same database queries, so they can never fall out of date.</p>

<h3>He did not know who we were</h3>
<p>Asked who founded the company, he said he had no information. The founders are named on our About page, but that page is built into the site's code rather than stored in the database, and the knowledge came only from the database. He now also reads the finished HTML of those pages, with the navigation and footer removed so the same menu does not appear seven times.</p>
<p>That exposed a contradiction. The About page says 35+ projects shipped, while 16 are written up as case studies. Both are true, but with both numbers in front of him Arkin would have picked one at random and contradicted himself a question later. The facts block now says which number is which and tells him not to mix them up. If your site contains two numbers that look like they disagree, an assistant will find them before your visitors do.</p>

<h3>Walls of text on a phone</h3>
<p>We originally told Arkin to avoid bullet points. In a narrow chat window on a phone, his paragraphs did not get read. Now anything with more than two parts becomes a short list, and he answers in the first sentence instead of building up to it.</p>
<p>Formatting brought its own risk. The model writes light markdown, but anything it writes could have been influenced by what a visitor asked it to repeat. So replies are turned into page elements directly and are never treated as HTML, and any link he repeats opens in a new tab and is marked nofollow.</p>

<h2>The transcripts are the best research you will get</h2>
<p>Every conversation is saved, along with the opening question and the month's spending against the cap. Only full administrators can see them, because these are conversations with real people.</p>
<p>This turned out to be one of the most useful parts of the project. Visitors describe their problems in their own words, which is what keyword tools try to estimate and never quite manage. When a question keeps coming up that no page answers well, that is the next article.</p>

<h2>What it costs to run</h2>
<p>Our monthly cap is set at about the price of a team lunch, and each reply costs a fraction of a cent. The real cost is the build: getting the knowledge, the limits, the failure handling and lead capture right. A demo chatbot takes an afternoon. One you would trust in front of a prospect takes considerably longer. Our article on <a href="/learn/ai-automation-cost-india">what AI automation actually costs in India</a> covers how these builds are usually priced.</p>

<h2>If you are adding one to your site</h2>
<ul>
  <li>Decide what it must never say before you decide what it should say.</li>
  <li>Keep the key and the instructions on the server. Check your public JavaScript to make sure.</li>
  <li>If your content fits in a single request, skip retrieval and send all of it.</li>
  <li>Put a spending cap in the database and another in the provider's dashboard.</li>
  <li>Hide the assistant when it cannot answer.</li>
  <li>Read the transcripts every week.</li>
</ul>
<p>If what you need is closer to an assistant that takes actions - booking, qualifying, updating records - than one that answers questions, read <a href="/learn/custom-ai-agent-development-india">when you need an agent rather than a chatbot</a>. And if you want one built for your business, you can <a href="/contact">talk to us</a>, or ask Arkin. He will take your details.</p>
`,
  },
];

// Idempotent: re-running updates the same rows rather than duplicating them.
const sql = POSTS.map((p) => `INSERT INTO posts
  (slug, title, excerpt, content, author, read_time, tag, status, published_at)
VALUES (
  '${esc(p.slug)}',
  '${esc(p.title)}',
  '${esc(p.excerpt)}',
  '${esc(p.content.trim())}',
  '${esc(p.author)}',
  '${esc(p.read_time)}',
  '${esc(p.tag)}',
  'published',
  CURDATE()
)
ON DUPLICATE KEY UPDATE
  title = VALUES(title), excerpt = VALUES(excerpt), content = VALUES(content),
  author = VALUES(author), read_time = VALUES(read_time), tag = VALUES(tag),
  status = VALUES(status);`).join('\n\n');

console.log(sql);
