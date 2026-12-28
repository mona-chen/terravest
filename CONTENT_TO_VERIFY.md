# Public site content to confirm before launch

The public pages contain figures, quotes and news that nobody has confirmed. For an investment firm,
publishing unverified performance figures or invented testimonials is a legal and regulatory risk, not
just a marketing one. Each item below needs one of three outcomes: **confirmed** (with a source the
firm can produce on request), **corrected**, or **removed**.

Several items are clearly template filler: the same figures disagree between pages, and the same
person appears as a CEO, an award winner and a private investor.

> **December 2026 landing page redesign.** The new landing page (`src/landing/`, copy in
> `src/landing/content.ts`) no longer shows the performance and size figures, sustainability figures,
> testimonials, street address or phone number, because none were confirmed. Add them back only once
> the firm can source them. What it still shows and still needs confirming: the four markets and their
> roles, the email address, the team names and roles, and the governance and portal wording.
> The other five public pages were restyled to match. Their company-wide figures (assets, returns,
> team size, portfolio count, "$2B+ transactions") were removed for the same reason, as was the
> placeholder "lorem ipsum" text in every news article. Their other claims are unchanged, so the items
> below still need an answer.

## 1. Performance and size figures (highest risk)

| Where | Claim | Note |
| --- | --- | --- |
| `src/pages/CaseStudies.tsx` | Results for AfriCapital Finance, GreenEnergy Cameroon, TechVentures Douala, AgriProcess Yaoundé (3.5x revenue, $50M valuation, 12K farmers, …) ; also four named customer quotes, which need written permission | Company names differ from the portfolio seed data (e.g. "GreenPower" vs "GreenEnergy") |
| `src/pages/InvestmentCriteria.tsx` | $5M–$50M equity tickets; revenue of $5M+ | Fine if this is the real mandate |

## 2. Testimonials

Removed from the landing page. Publish quotes only with each person's written permission.

## 3. News (`src/pages/News.tsx`)

Six dated articles (December 2023 – February 2024): a $50M Fund II, a Lagos office, "Jean-Pierre Moussa Named
African CEO of the Year 2023", a 2023 ESG report, and two portfolio milestones. If these did not
happen, publishing them as news is misleading. Replace with real announcements or hide the page.

The 22 January item calls Jean-Pierre Moussa the founder of TerraVest, but the Leadership page names
Ndong Mebenga Octave Nérée as CEO and does not mention a Mr Moussa.

## 3a. Open positions (`src/pages/Careers.tsx`)

Five jobs and six benefits (including carry participation and health cover) are advertised. Remove any
that are not real and open.

## 4. Contact details (`src/landing/content.ts`, `src/pages/Leadership.tsx`)

- `contact@terravest.cm` is now the main contact route, so it must be a real, monitored mailbox. So must
  the team addresses in `Leadership.tsx` (ceo@, projects@, compliance@, strategy@, analytics@).
- The Investment Criteria and Careers pages used addresses at `terravest.co`, a different domain from
  the rest of the site. They now use `contact@terravest.cm`, so applications and pitches arrive there.
- The placeholder address, phone number and disabled contact form were removed from the landing page.

## 5. Team (`src/landing/content.ts`, `src/pages/Leadership.tsx`)

Names, roles, bios and "awards" for five people. Confirm each person agrees to be listed with that
bio. Three have no photo and show initials; send photos to `public/team/` if wanted.

## What was already changed

- Third-party avatar images (ui-avatars.com) replaced with locally drawn initials, so visitors'
  browsers no longer send these names to an outside service.
- Dead "Follow us" social links (they pointed nowhere) removed from the contact section.
- The "Newsletter" section already says "Updates coming soon" and collects nothing.
