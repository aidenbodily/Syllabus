# Job search

Discover now searches public job listings using a role/skill query, an optional
location, remote-only preference and a student-opportunities or internships-only
filter. Undergraduate-accessible internships rank ahead of internships with no
stated degree level, followed by graduate-focused internships. US locations only
is enabled by default; uncheck it to include other
locations from the configured sources. Results include the original posting link, source and level explanation.
Save role uses the existing authenticated application collection. Resumes and
Firebase tokens are never sent to job providers.

Run `npm run dev` and open Discover. `npm run preview` also serves the search API.
No extra dependencies or job-provider keys are required for these sources.

## Sources

The registry in `server/jobs/sources.js` has **316 feeds across ten interfaces**:
262 employer boards (129 on Workday), 47 aggregate feeds from two boards, one Vansh / CSCareers
list, five seasonal partitions of one Keryx list, and one NYC dataset. Seasonal
partitions and search filters are not independent job marketplaces.

| Interface         | Enabled coverage                                                                                                                         | Access                                                                                                                                                                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Greenhouse        | 78 employers, including Databricks, Waymo, Beam Therapeutics, Stoke Space, Vast, Oklo, Epic Games, Riot Games, Neuralink and Together AI | Public board JSON with descriptions. [Docs](https://docs.greenhouse.io/job-board)                                                                                                                                                                                    |
| Lever             | 12 employers, including Spotify, Palantir, Stand Together, SFMOMA, Sierra Club, Metropolitan Opera and The Athletic                      | Public posting JSON and bounded offset pages. [Docs](https://github.com/lever/postings-api)                                                                                                                                                                          |
| Ashby             | 18 employers, including 1Password, Semgrep, Cohere, Modal, Physical Intelligence, ClickHouse, Sierra and Fizz                            | Public listed postings. [Docs](https://developers.ashbyhq.com/docs/public-job-posting-api)                                                                                                                                                                           |
| SmartRecruiters   | 25 employers, including AbbVie, Bosch, AECOM, Intuitive, SGS, Veolia, CRB, Avery Dennison, Fortune Brands, Egis and Coffman Engineers    | Public US intern search and bounded full posting details. [Docs](https://developers.smartrecruiters.com/docs/endpoints)                                                                                                                                              |
| Himalayas         | US remote internship and entry-level filters, plus 22 field queries                                                                      | Daily refresh, supplied application links, visible source credit, exact expiry. [API](https://himalayas.app/api), [terms](https://himalayas.app/terms)                                                                                                               |
| Jobicy            | US remote jobs                                                                                                                           | Public feed with source links. [Docs](https://jobicy.com/jobs-rss-feed)                                                                                                                                                                                              |
| Vansh / CSCareers | Active Summer2027, spring, winter and off-season internships in its structured list                                                      | Public JSON, active/visible checks and date/US filtering. [Repository](https://github.com/vanshb03/Summer2027-Internships), [MIT notice](third-party-notices.md)                                                                                                     |
| Keryx             | Summer2027, spring2027, winter2027, fall2026 and unscheduled internships                                                                 | Five smaller Markdown exports; direct Apply rows only. Discovery-site links excluded. [Repository](https://github.com/GodlyDonuts/keryx), [MIT notice](third-party-notices.md)                                                                                       |
| NYC Open Data     | External agency internships and student/college-aide placements                                                                          | Public Socrata JSON with fixed field projection, excluding internal postings and recruitment contacts. [Dataset](https://data.cityofnewyork.us/City-Government/Jobs-NYC-Postings/kpav-sd4t), [terms](https://data.cityofnewyork.us/stories/s/Terms-of-Use/k9k7-3cje) |

### Coverage beyond STEM

#### Workday employer sites and major search (November 6, 2026, third pass)

Most non-technical internships at hospitals, insurers, banks, retailers, school
districts, universities, museums and nonprofits are posted on Workday, not on
the tech-focused boards above. The Workday connector reads 129 career sites
through the same public search JSON their career pages call
(`POST /wday/cxs/{tenant}/{site}/jobs` with a fixed `searchText: "intern"`
body). Each site's robots.txt was checked; 16 sites that disallow the path
(including Disney, Allstate, PIMCO and Fidelity) were left out. Sites came from
394 Workday sites linked from existing community listings plus targeted web
searches for hospitals, schools, museums, arts and youth services. Two sites that
regularly took more than 12 s per page were removed.

- Up to three 20-row pages per site; non-internship titles are dropped. Page 2
  and 3 added 812 of about 2,100 internships in testing, so the cap was kept.
- US eligibility: 47 sites accept Workday's US country filter, so Workday
  returns US postings only; 65 sites listed only US places and are treated as
  US-only; mixed sites read the public detail JSON (up to 10 per site, four at a
  time) for rows such as "3 Locations". Rows whose country is still unknown are
  never treated as US. Two-letter prefixes like "DE - Monheim" can be countries.
- Rows are marked as sparse; the background posting reader fills requirements
  for top results. Workday's "Posted N Days Ago" becomes an approximate date;
  "30+ Days Ago" stays unknown.
- Examples: International Rescue Committee, Youth Villages, YAI (speech-language
  pathology), Rogers Behavioral Health (dietitian and therapist internships),
  Mass General Brigham, NewYork-Presbyterian, Travelers, The Hartford, Federal
  Reserve System, Hy-Vee, Walmart, Crystal Bridges, the Met, Boston Symphony
  Orchestra, Live Nation, Wasserman, Marriott Vacations Worldwide, HEI Hotels,
  Chesterfield County Public Schools and several universities. Some arts and
  sports sites post internships seasonally and can be empty in November.

Search now maps about 120 majors and fields to the roles their graduates fill,
using the same title/department evidence rule. Examples: speech pathology →
speech-language, audiology and early-intervention roles; pre-physical therapy →
rehabilitation, sports medicine and patient-care roles; liberal arts →
communications, marketing, writing, HR and sales; philosophy → ethics, policy and
legal roles; gender, ethnic and American studies → DEI, community, advocacy and
policy roles; criminology → victim services, courts and fraud roles. Multi-word
majors ("nonprofit management", "medical laboratory science") become one concept
instead of separate required words. Bare words that also name technical roles
("research", "learning", "design", "mining") were removed from non-technical
majors.

Measured on one live snapshot (US, internships only), majors with fewer than 10
internships fell from 63 of 132 to 8. Remaining thin areas: dental hygiene,
French, American Sign Language, theater, dance, forestry, animal science and
pre-physical therapy. Most clinical placements for these fields are arranged by
schools rather than posted. A full cold load of all 316 feeds took about 72 s in
testing, with first results after about 3 s.

#### Field feeds and major search (November 6, 2026, second pass)

Unfiltered Himalayas pages fill with software roles; the two original feeds read
60 of about 4,800 US entry-level listings. Forty-four field feeds now query
Himalayas for internships and entry-level roles in marketing, communications,
journalism, writing, design, education, healthcare, public health, mental health,
social work, nonprofit, policy, government, legal, finance, accounting, human
resources, sales, hospitality, supply chain, environmental and sports. Each feed
keeps the existing three-page/60-row cap and daily refresh. Keyless callers share
one Himalayas allowance and parallel requests returned HTTP 429, so Himalayas
feeds share their own one-request-at-a-time lane, which starts alongside the other
providers instead of taking their workers. A rate-limited page is retried after 2 s
and then 4 s. In testing, back-to-back requests in one lane passed without fixed
pauses, while two or three lanes were rate limited on 15-50% of requests, so one
lane is the practical floor. A full cold load of all 187 feeds took 40-60 s before Workday was added
(Himalayas finishes last and varies with its shared allowance); first results
arrive after about 3 s and everything else loads in about 35 s. Pages 2-3 add
about half of the unique Himalayas listings, so the page cap was kept. A free
Himalayas API key gives its own allowance (60 requests/minute) but is not
configured.

A sweep of 509 non-STEM employer candidates (media, agencies, retail, hospitality,
nonprofits, museums, policy, health, education and sports) kept 20 boards with
current US non-technical internships or entry-level roles: Hearst, Sotheby's,
Ogilvy, Teneo, AEG, Later, SeatGeek, Roku, Charles River Associates, Bridgewater,
Gusto, Sierra Club (Lever and SmartRecruiters), EMILY's List, Metropolitan Opera,
The Athletic, Match Group, Amplify, Patreon and Headway. Many other boards (Axios,
ProPublica, Brookings, Human Rights Watch, Achievement First, Planned Parenthood)
had no student roles in November; non-STEM internships mostly post in winter and
spring, so a repeat sweep then should find more.

Search also recognizes majors and fields whose names rarely appear in titles:
marketing, advertising, sales, business, consulting, finance, economics, law and
pre-law, policy, government, political science, international relations,
nonprofit, English, writing, history, art history, art, music, film, theater,
media, broadcast, fashion, retail, library, sociology, anthropology, criminal
justice, environmental science, agriculture, supply chain, real estate, sports
management, events, linguistics, urban planning, architecture, early childhood
and recreation. Like the earlier fields, each needs evidence in the role title or
department; boilerplate such as "work history", "applicable law" or "fluent
English" does not count.

On November 6, 2026, 23 additional employer feeds were enabled through the existing
public APIs. The registry now includes sources for these fields:

| Field                                                 | Additional employer sources                                                                               |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Communications, marketing, PR and beauty              | Method Communications, FGS Global, AMOREPACIFIC US, Power Digital, Game Seven, CarGurus Early Careers     |
| Journalism, editorial, design and arts                | The New York Times, Nex, San Francisco Museum of Modern Art                                               |
| Public service, advocacy, social sciences and policy  | ACLU Internships, Stand Together, Center for Strategic and International Studies, RTW Institute           |
| Education, events, agriculture and business           | Compeer Financial, Environmental Science Associates, Syngenta Group                                       |
| Healthcare administration, public health and wellness | Northwestern Medicine, The MJ Companies, RTW Institute                                                    |
| Fitness, kinesiology and sports                       | Equinox, FC Cincinnati, Major League Baseball, Monumental Sports & Entertainment, Excel Sports Management |

These are employer channels, not an exhaustive list of majors or separate general
job boards. The same source can cover several fields. Current opportunities vary
by recruiting season. Equinox's public postings include undergraduate personal
training placements; FC Cincinnati supplies sports science/athletic development;
Northwestern Medicine includes undergraduate patient-access and communications
programs. Applicants still need to check course-credit, compensation, degree and
clinical requirements in the original posting. Museum and professional clinical
programs can require graduate study; requirements are not assumed when absent.

Field aliases recognize HR/human resources, PR/public relations, newsroom roles,
teaching, social services, visual design, bookkeeping, healthcare/patient access,
population health, behavioral health, dietetics, exercise science and hospitality.
Lever/Ashby department/team labels and municipal job categories are retained,
so generic titles such as Summer Intern or College Aide remain discoverable by
field. Broad field aliases require evidence in the role title or department. Related
roles can also qualify when the posting explicitly mentions the major: nutrition
for public-health/wellness roles, journalism for communications/editorial roles,
and social work for community/behavioral-health roles. A medical
insurance benefit or generic education requirement does not make a software job
a healthcare or education internship. More specific free-text queries still work.

Resume recognition now includes concrete creative, business, education, community
service, medical and fitness skills: copyediting, grant writing, InDesign,
Premiere Pro, case management, lesson planning, medical terminology, patient
education, CPR, nutrition assessment and exercise prescription, among others.
Recognizing a skill name does not verify a license or certification. All fields
use the same transparent skill-overlap ranking; raw resumes stay in the browser.

US/undergraduate priority, deduplication and fetch limits are retained. Required
medical/law/pharmacy/physical-therapy graduate programs rank below undergraduate
placements. US state-prefix locations such as MN-Mankato and WI-Sun Prairie are
recognized without treating In-Office as a geographic location.

The previous ten employer additions are Applied Intuition, Aurora Innovation,
ARCO National Holdings, BGE, DRW, General Matter, HPR (Hyannis Port Research),
ID.me University Recruiting, Schonfeld and LLNL. Each public feed was checked on
November 5, 2026 and returned US internship matches: 101 listing records combined
before cross-source deduplication. That is not a claim of 101 new unique jobs;
some already appear in the community lists. Direct feeds improve the availability
of full requirements and employer data. The BGE campus copy and duplicate or
empty employer boards were not registered just to reach the count.

A larger sweep checked 389 additional employer board candidates; 23 had usable US
internships and were added after the first 15 employer additions. Missing, empty,
non-US-only and failed boards were excluded. This adds lab, manufacturing,
construction, environment, logistics, finance, energy, games and security roles.
An Anduril board exceeded the existing 16MiB bound; the limit was retained.

The earlier 62-feed live run returned 11,798 normalized records, 2,409 US internship
matches and 124 cybersecurity matches. A subsequent Keryx-only run found 6,369
US internship matches across the five direct-link partitions before cross-source
deduplication. These are dated upstream listing counts, not guaranteed unique
open applications. Direct ATS data wins URL deduplication before Keryx entries;
short community links can still overlap direct requisition URLs.

Annual community records need active/visible flags where provided and valid
posting timestamps within the last year; over-one-day future timestamps are
rejected. Neither repository code nor page scripts are executed. Source membership
does not establish undergraduate eligibility or complete requirements.

NYC college-aide records remain student placements rather than being automatically
called internships. Use Student opportunities to include them. Published work
addresses are retained without guessing a borough; exact Job ID search links were
verified on the official city site. Post-until dates are parsed strictly. Three
100-record pages are allowed, newest updates first; internal records and contact
fields are rejected even if an upstream response unexpectedly includes them.

Himalayas uses at most three pages/60 rows per feed. SmartRecruiters scans at most
three public list pages and reads up to20 student posting details per employer,
four at a time.
Partial page/detail coverage is labeled in the UI. The earlier Europe/UK
Arbeitnow defaults remain removed; normal US filtering applies to all sources.

### BYU–Idaho employer directory

The supplied [Top 500 STEM Employers](https://content.byui.edu/file/53ec9126-9609-4130-a8db-715f0e2a6156/1/stem_top_500_interactive.html)
was read and its embedded data parsed as JSON without executing scripts. It
contains 500 unique employer names, sector/field tags and career links. Sixteen
company names exactly match configured employers, including AECOM, AbbVie,
Cloudflare, Rocket Lab and ServiceNow; this is a conservative name comparison,
not a claim that all subsidiaries or all jobs are covered.

Use it to identify additional employers, verify their hiring systems and add
working interfaces to the registry. It is not a live vacancy feed, and its rank
is not a resume-fit score. We have not copied its dataset into the app, enabled
500 feeds, or treated generic career-page URLs as structured job endpoints.

The reference [Job-pipeline](https://github.com/0xDaniiel/Job-pipeline) informed the
fetch → normalize → filter → deduplicate structure. No source code or personal
configuration was copied. Its developer-focused scoring was replaced.
Remotive is not enabled: its public-feed terms prohibit collecting registrations
to show listings, which conflicts with Syllabus’s mandatory sign-in.
[Remotive terms](https://github.com/remotive-com/remote-jobs-api)

## Matching

- All meaningful query terms must match; aliases cover common variations such as
  engineer/engineering/developer and JavaScript/JS. Matching uses word boundaries.
- Internships/co-ops/apprenticeships rank first, with a +35 adjustment. Entry-level
  gets +10; unspecified levels get zero. Experienced titles/provider levels are
  excluded. These are ordering rules, not a match probability or resume score.
- Within internships, undergraduate eligibility ranks first, unstated degree
  requirements stay neutral, and graduate-focused (master's/MBA/PhD) internships
  rank lower but remain available. This ordering precedes keyword relevance, so
  extra keyword matches cannot move a PhD-only role above an undergrad role.
  Degree adjustments are +15 / 0 / -15 respectively; these are ordering rules,
  not probability scores.
- Degree classification uses titles and enrollment/eligibility language in the
  description. Mixed bachelor/master/PhD enrollment paths qualify for undergrad
  priority. Preferred PhDs, mentions of mentors, or a completed bachelor's degree
  required before PhD enrollment do not prove undergrad eligibility. Generic
  "graduate intern" titles alone stay neutral. This is a text heuristic, not an
  eligibility guarantee; applicants must review the posting. Labels and ranking
  reasons expose the inference. This degree inference uses the posting, not the applicant’s education.
- US-only filtering uses structured country codes when present, otherwise
  explicit US country names, city/state pairs or a short list of recognizable US
  cities. Unspecified/ambiguous remote and worldwide listings are excluded by
  default. This conservative inference can miss US jobs with incomplete locations;
  uncheck US locations only to include them. It does not prove work authorization
  or sponsorship. A secondary US location also qualifies a posting.
- In-Office, Hybrid and Remote are workplace modes, not cities. When the location
  is only a mode or is absent, a geographic title suffix is used, including
  `Product Manager Intern (2027) - Austin, TX` and `(Boston, MA)`. Real provider
  geography takes precedence. Without geographic evidence, show Location not
  specified rather than guessing. The title itself is preserved.
- Optional location text filtering still matches the normalized location, with
  NYC/New York normalization.
- Duplicate posting URLs (ignoring tracking parameters) are combined. Distinct
  requisition URLs remain distinct even when employer/title/location match.
- Published deadlines are retained and expired ones excluded. Missing dates and
  eligibility details are not invented. The default includes unspecified levels
  for review; users can select internships only.

## Backend and limits

`src/hooks/useJobSearch.js` owns cancellation/loading/error state and calls the
service; components do not fetch providers or call Firebase. The Node service
uses fixed source endpoints, validates search fields, bounds requests to sixteen
concurrent upstream requests (fifteen feed workers plus the Himalayas lane), 12 seconds per source, three pages and 16 MiB per response.
A failed feed is retried once right away in the same refresh (Lever and
SmartRecruiters are intermittently slow). If a later page fails, earlier pages are
kept and the feed is marked partial. A timeout also fails a stalled response body;
previously a stalled SmartRecruiters body could leave the refresh running forever,
so failed feeds were never retried and the demo stopped short of all feeds.
The main site starts downloading feeds on mount, including before sign-in; the
demo does the same. `POST /api/jobs/warm` acknowledges immediately while a shared
server refresh runs. The browser repeats that check every five minutes while the
site stays open. Most fresh feeds are reused for one hour; Himalayas uses its documented daily cadence, checks do not force another
download. Concurrent warm/search requests share one refresh, fifteen source workers and the Himalayas lane.

Searches return existing cached listings immediately while expired feeds refresh.
If the cache is entirely cold, the first search waits at most 3 seconds and
returns whatever feeds have loaded; slower feeds join the polled results. While refresh is in progress, active search
results update every five seconds without another click. New searches and page
navigation cancel that polling. Partial totals are labeled "so far" and the empty
state waits until downloading finishes.

Download order follows the latest search. `server/jobs/sourceHints.json` records,
per source, how many US student postings matched each field the last time it was
indexed (counts only, no listings). When a search names a field or major, the
feed workers and the Himalayas lane take the not-yet-downloaded sources with the
most matches for it next; free-text queries and sources without hints keep
registry order. Hints affect speed, never which results are shown. In a cold-start
test, results available after 3 s rose from 1 to 18 for "social work", 0 to 27 for
"nursing" and 1 to 13 for "museum studies"; final totals were unchanged.
With several users searching at once, the most recent search sets the order.
Run `npm run jobs:hints` after adding or removing sources (about a minute); a
source that is unavailable during that run keeps its previous hints.

If a refresh fails, the last successful snapshot remains searchable for at most
24 hours from its original download. Source details show the cached date and
refresh failure. Older snapshots are excluded. Failures cool down for one minute,
and unavailable sources are reported without substituting fake jobs. All of this
cache is shared within the Node process; it resets when the server restarts.
No browser storage, disk cache, Firebase calls or search-as-you-type behavior was
added.
The API returns at most 100 ranked jobs; the screen displays them 20 at a time.

The Vite plugin supplies `/api/jobs` in development and preview. **A static-only
production deployment cannot run this API.** Run `npm run jobs:server` on a Node
host (loopback port 8788, configurable with `JOBS_PORT`) and reverse-proxy
`/api/jobs` from the frontend origin to it. Vite preview is a verification server,
not a production deployment. No deployment or Firebase rule changes were made.
The standalone API has no CORS wildcard and uses bounded per-IP rate limiting;
a production proxy should preserve a deliberate rate-limit policy. Cache state
is process-local, so shared caching is needed before scaling to many instances.

## Adding coverage

Add verified employer board slugs to the fixed registry, rather than accepting
arbitrary URLs from a user. Verify a response and applicable provider terms first;
retain original links/source credit. Existing multi-field source candidates are
in `references/syllabus/job-source-access-audit.md` in the parent workspace.
That research inventory is not an enabled feed list.

Not enabled: [The Muse API](https://www.themuse.com/developers/api/v2) requires
app registration beyond testing. USAJOBS needs registered API credentials. No
accounts, credentials or paid access were created. Empty/broken candidate boards
were not added just to increase the source count.

Potential next sources:

- USAJOBS for federal Pathways/student roles: registered API key and identifying
  User-Agent required. [Official search API](https://developer.usajobs.gov/api-reference/get-api-search).
- Adzuna for broad US listings: credentials, attribution and ongoing-product
  licensing review required; its free tier is evaluation, not blanket production
  permission. [Terms](https://developer.adzuna.com/docs/terms_of_service).
- Careerjet publisher search: publisher account/key and required visitor
  IP/User-Agent/referrer need a privacy and product review before integration.
  [Publisher API](https://www.careerjet.com/partners/api/).
- Simplify Summer2027 and its off-season list: useful discovery references, but
  current repository metadata declares no license; automated compilation import
  remains pending reuse permission. [Repository](https://github.com/SimplifyJobs/Summer2027-Internships).
- More verified university, healthcare, manufacturing and business ATS boards.
  Large boards need a supported bounded access route; an Anduril response exceeded
  the current16MiB cap, which was kept intact.

No accounts, credentials, permission requests or paid subscriptions were created. Accounts, credentials,
partner agreements or bot challenges must not be silently worked around.

The app does not submit applications or prove work authorization. Users apply
at the original source.

## Resume skill ranking

Discover reads the default uploaded resume, with a picker to choose another or
switch back to standard order. It automatically extracts text from PDF/DOCX file
bytes. Manually entered library tags do not contribute. Cloud file links or
in-memory demo uploads use the same reader; file access still depends on existing
Firebase permissions. Reading a resume does not fix the separate application
permission-denied issue.

Only plain text is extracted in the browser. PDF.js loads lazily and uses a local
worker; Mammoth parses DOCX in an isolated worker with a timeout. No document HTML
is rendered. Limits are 10 MB, 20 PDF pages and 100,000 analyzed text characters.
A scanned/empty PDF or legacy binary DOC gets a clear message; no match is
invented. The original library upload/open behavior remains available.

A fixed shared vocabulary recognizes concrete skills across software, security,
data, design, engineering, lab work and business. Email addresses/URLs are removed
before extraction. The browser sends only allowlisted skill IDs to Syllabus's
own search API, never raw resume text, file bytes, contact details or a filename.
Job providers receive fixed feed requests and requests for public posting requirements; neither includes resume skills or raw search text. Analysis stays in memory
and is cleared on navigation/account changes; nothing new is saved to browser
storage or Firebase.

Eligibility/role tier stays first, then undergraduate/unspecified/graduate degree
tier, then search-topic strength (title, department tags, then description), then
balanced skill overlap and keyword relevance/date. Overlap uses twice the shared
skill count divided by the combined resume/posting skill counts, so a posting
listing only Python does not receive a perfect score against a broad resume.
Resume selection never broadens the matching candidate pool. Cybersecurity
searches require a cyber role title or actual cyber duties; generic security
mentions, company boilerplate and awareness training do not qualify. Skill ranking is
computed across all cached matching jobs before the top-100 response cap. Public
posting skills are indexed during background loading and memoized independently
of users; personal scores are not shared or cached. Matching reads recognized
skills from the full supplied description, including context beyond formal
requirements, so applicants must review the listing.

Cards show matched/listed counts and the skill names missing from the extracted
text. Postings without recognizable skills, or without retrieved requirements, remain unscored. This is a transparent
keyword overlap, not an employer ATS score, a resume grade or a probability of
being hired. Selecting a different resume takes effect on the next Search jobs.

Parser packages: pdfjs-dist 6.5.438 and mammoth 1.13.0, pinned and loaded only when
needed. Node 22.13+ is required by PDF.js. The production dependency audit returned
zero vulnerabilities in this verification.

Loading indicators use the reviewed LoaderCircle icon from
[Lucide React](https://lucide.dev/guide/react/) 1.69.0. Shared labeled status
messages cover search, feed refresh, resume reading and workspace loading;
buttons show their busy state. The animation stops under reduced-motion settings.

## Visible results and loading more

The header reports actual visible cards versus total matches. Results reveal 20
at a time; the footer reports visible versus loaded rows and the next batch size.
Keyboard focus moves to the first newly revealed heading. If the backend returns
its top 100 from a larger match set, a separate note explains the cap and suggests
narrowing filters. This does not claim that 100 cards are already visible.

## Original posting requirements

Community results trigger a bounded background reader for their original postings.
Search returns immediately; the UI shows Reading original posting requirements,
then polls every five seconds while relevant detail work remains. Retrieved
requirements update descriptions, degree inference and resume skill ranking.
The LLNL example was verified through its community short link and the official
SmartRecruiters detail API, returning a real7,990-character description.

Supported routes use public Greenhouse, Lever, SmartRecruiters and Ashby JSON.
Known Workday, Oracle, iCIMS and Jobvite pages can supply JobPosting JSON-LD.
Scripts are never executed, login walls are not bypassed, and no session cookies,
Firebase tokens or resume data are sent. Unsupported pages keep the original
link and an explicit requirements-unavailable message. No skill score is shown
for sparse records while requirements are missing.

Only the known Vansh shortener is resolved; targets must be HTTPS on a recognized
ATS domain, without credentials or custom ports. API URLs are constructed from
validated board/posting IDs rather than following supplied API URLs. Public HTML
redirects remain within the same host policy. Arbitrary URLs, localhost and
lookalike hosts are rejected before a request. JSON/board responses are bounded
to16MiB, HTML to2MiB, and each detail lookup to12seconds.

Two detail workers share the sixteen-upstream-request budget with feeds, including
response-body reads. Each search schedules up to8 newly relevant sparse postings,
with at most24 queued/running and500 cached records. Successful public requirements
are cached for one hour; failed/unsupported reads cool down for30minutes. Only
the current top100 candidates are scheduled; this is not a full crawl of every
job on the internet. Descriptions may change result order as evidence arrives.

## Duplicate roles

Shared `jobPostingKey` logic identifies Greenhouse, SmartRecruiters, Lever, Ashby,
Workday and Oracle postings by employer/requisition identity. Tracking parameters,
locale/site variants and optional URL slugs do not create extra roles. Resolved
community short links use the original employer URL for deduplication; even a
page without readable JSON-LD can contribute its resolved identity. Unsupported
or failed short links can still remain unresolved until the employer link works.

Complete postings take precedence over sparse copies. All merged source record
IDs and original URLs are retained as aliases, so a role saved through another
source is still marked saved. Existing application data is not deleted or
rewritten. Distinct requisitions/employers remain distinct even when their titles
match. This is identity-based deduplication; similar job titles alone are not
proof of the same vacancy.

## Search interface

Search and location stay beside the Search jobs action in an unboxed toolbar. Search options contains
experience, US-only and remote filters; its closed summary shows the current
choices. When uploaded resumes exist, the resume picker stays visible, with skill
names and the privacy note available in a full-width disclosure below it. Expanding
skills does not move the picker or the search inputs.

Results use one list: company, role, location, eligibility, a short description,
and Save role / Open posting. Job details expands requirements and ranking
evidence. Source attribution stays visible on each role. Detailed source coverage
and the explanation of ranking appear after the results and pagination. Background
feed refresh and requirement reads share one status line.
