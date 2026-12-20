# Public site content to confirm before launch

The public pages contain figures, quotes and news that nobody has confirmed. For an investment firm,
publishing unverified performance figures or invented testimonials is a legal and regulatory risk, not
just a marketing one. Each item below needs one of three outcomes: **confirmed** (with a source the
firm can produce on request), **corrected**, or **removed**.

Several items are clearly template filler: the same figures disagree between pages, and the same
person appears as a CEO, an award winner and a private investor.

## 1. Performance and size figures (highest risk)

| Where | Claim | Note |
| --- | --- | --- |
| `src/sections/HeroSection.tsx` (stats row) | $247M assets under management; 9+ portfolio companies; 24% average IRR; 3 countries | First thing every visitor sees |
| `src/sections/IntroSection.tsx` (counters) | 9+ portfolio companies; $250M assets under management; 12 years of experience; 3 countries | AUM differs from the hero's $247M a screen above |
| `src/sections/PerformanceSection.tsx` | 24% portfolio IRR (+3.2%); 45% AUM growth (+12%); 12 active investments; $180M capital deployed (+28M); sector split 31/22/19/15/13% | Performance figures normally need a basis, a period and a "past performance" warning |
| `src/sections/PresenceSection.tsx` | 4 countries; 16 portfolio companies; 1,310 team members; $206M capital deployed; per-country companies, employees and amounts | Contradicts the hero (9+, 3 countries) and Performance (12, $180M) |
| `src/sections/TestimonialsSection.tsx` (bottom stats) | 95% partner satisfaction; 12+ years of experience | Needs a survey or source |
| `src/sections/SustainabilitySection.tsx` | 50% carbon reduction; 100% renewable energy; 2,500+ jobs created; 40% women in leadership; 100% compliance | |
| `src/pages/CaseStudies.tsx` | Results for AfriCapital Finance, GreenEnergy Cameroon, TechVentures Douala, AgriProcess Yaoundé (3.5x revenue, $50M valuation, 12K farmers, …) | Company names differ from the portfolio seed data (e.g. "GreenPower" vs "GreenEnergy") |
| `src/pages/InvestmentCriteria.tsx` | $5M–$50M equity tickets; revenue of $5M+ | Fine if this is the real mandate |

## 2. Testimonials (`src/sections/TestimonialsSection.tsx`)

Four named quotes: Emmanuel Nkono (CEO, Africapital Finance), Jean Pierre Moussa (private investor),
Amara Diallo (founder, GreenPower Cameroon) and Fatima Nkrumah (Douala Logistics Hub). Each needs the
person's written permission to be quoted, or the section should go. The investor quote also praises
"real-time insights" in the portal, which the portal does not offer: values are updated when the team
records a valuation.

## 3. News (`src/pages/News.tsx`)

Six dated articles (Feb 2023 – Feb 2024): a $50M Fund II, a Lagos office, "Jean-Pierre Moussa Named
African CEO of the Year 2023", a 2023 ESG report, and two portfolio milestones. If these did not
happen, publishing them as news is misleading. Replace with real announcements or hide the page.

## 4. Contact details (`src/sections/ContactSection.tsx`)

- Address "123 Boulevard de la Liberté, Douala" and phone "+237 233 123 456" look like placeholders.
- `contact@terravest.cm` and the team addresses in `TeamSection.tsx` / `Leadership.tsx`
  (ceo@, projects@, compliance@, strategy@, analytics@) must be real, monitored mailboxes.
- The contact form is disabled ("Message form unavailable"). Either connect it or remove it; the
  investor portal's messaging covers existing investors.

## 5. Team (`src/sections/TeamSection.tsx`, `src/pages/Leadership.tsx`)

Names, roles, bios and "awards" for five people. Confirm each person agrees to be listed with that
bio. Three have no photo and show initials; send photos to `public/team/` if wanted.

## What was already changed

- Third-party avatar images (ui-avatars.com) replaced with locally drawn initials, so visitors'
  browsers no longer send these names to an outside service.
- Dead "Follow us" social links (they pointed nowhere) removed from the contact section.
- The "Newsletter" section already says "Updates coming soon" and collects nothing.
