# QuietBrief

Private meeting notes without the awkward bot.

QuietBrief is a local-first meeting notepad for people who take sensitive calls. You jot rough bullets, enhance them into a structured brief and a client recap, and recall promises across meetings. Everything stays in the browser. No meeting bot joins the room. No account or API key is required.

**Live demo:** [https://shelly6243346.github.io/quietbrief/](https://shelly6243346.github.io/quietbrief/)

## Screenshots

Landing page:

![QuietBrief landing page](./assets/landing.png)

Meeting workspace:

![QuietBrief app workspace](./assets/app.png)

## Pain point

On advisory, recruiting, healthcare, and deal calls, a visible recording bot changes the conversation. Clients hedge, counsel asks who else is listening, and the meeting becomes a discussion about the tool.

The notes that do get taken are usually fragments: a promise to send a redlined agreement, a risk that legal will slip the kickoff, a candidate’s 90-day plan. Those fragments scatter across docs and chats. By the next call, the client remembers the commitment better than the person who made it.

Cloud notetakers also ask teams to upload transcripts they are not allowed to share. Many people go back to typing and hoping.

## Target users

QuietBrief is for people who run client-facing conversations and have to follow through afterwards:

- Consultants and independent advisors
- Agency and account leads
- Recruiters running candidate interviews
- Founders and operators on customer or hiring calls
- Anyone who needs a private notebook across a small client roster

## Why it's fundable now

Bot-free, local-first meeting notes are drawing both open-source attention and venture funding.

- GitHub Trending Daily and Weekly on 22 December 2026 listed [fastrepl/anarlog](https://github.com/fastrepl/anarlog), an open-source, local-first, bot-free AI meeting notepad alternative to Granola, at 13,199 stars, with +803 stars that day and +2,079 stars that week. See [GitHub Trending](https://github.com/trending) and [GitHub Trending weekly](https://github.com/trending?since=weekly).
- Granola raised a $43M Series B at a $250M valuation in May 2025. [TechCrunch, 14 May 2025](https://techcrunch.com/2025/05/14/ai-note-taking-app-granola-raises-43m-at-250m-valuation-launches-collaborative-features/)
- Granola raised a $125M Series C at a $1.5B valuation on 25 March 2026, led by Index Ventures with participation from Kleiner Perkins, Lightspeed, Spark, and NFDG. [Granola Series C announcement](https://www.granola.ai/blog/series-c)
- Quill Meetings raised a $6.5M seed round on 25 February 2026, led by Basis Set Ventures with participation from 500 Global, Naval Ravikant, Morado Ventures, and AME Cloud Ventures, for an on-device sovereign meeting notetaker. [PR Newswire, 25 February 2026](https://www.prnewswire.com/news-releases/quill-launches-sovereign-chief-of-ai-staff-agent-and-raises-6-5m-302696537.html)

QuietBrief is a static, browser-only demonstration of that product shape: no bot, no backend, and a notebook that stays on the device.

## What the demo includes

- Marketing site with How it works, Features, Privacy, illustrative Pricing, waitlist, FAQ, and Privacy / Terms placeholders
- Live app with five sample client meetings, including two Meridian Health calls so cross-meeting memory works immediately
- Meeting workspace: rough notes, timestamped transcript, Simulate Live Call, optional mic dictation, Enhance Notes, and a client recap email
- Action Items tracker, Ask Memory search, and Privacy & Storage controls
- JSON export / import, sample reset, and a full local wipe

Pricing on the landing page is illustrative and hypothetical. No payment is collected.

## How to run

Open the site locally:

1. Clone this repository.
2. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://127.0.0.1:8080/`.

Or use the hosted demo: [https://shelly6243346.github.io/quietbrief/](https://shelly6243346.github.io/quietbrief/)

The app link is `./app/index.html`. All paths are relative so the same files work from disk and from GitHub Pages.

## Next steps

- BYOK: optional bring-your-own model key for richer synthesis, still with notes stored locally
- Local Whisper: on-device transcription from a user-supplied recording, without a meeting bot
- Calendar integration: create a meeting from an upcoming event without uploading the notebook
