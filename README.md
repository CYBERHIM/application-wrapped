# Application Wrapped

Turn a year of applications, interviews, rejections and cold emails into cards worth posting.

**Live:** https://application-wrapped-2026.vercel.app

![The start screen: the title has fallen into a pile with envelopes, stamps and cards](docs/start.png)

## What it does

1. **Start.** Load a Gmail export from Google Takeout, or type your numbers.
2. **Check.** Clear results are counted. Anything unclear is shown with the email behind it, and you decide.
3. **Style.** Add a name, a photo and one of 13 colour themes, or pick your own two colours.
4. **Share.** Download a PDF carousel, MP4, GIF or single image, with a caption.

| Check | Style | Phone |
| --- | --- | --- |
| ![Answering a question about an unclear email](docs/check.png) | ![Choosing a palette](docs/style.png) | ![The start screen on a phone](docs/phone.png) |

## Privacy

There is no server. The export is read in the browser by a web worker, and the site's security policy (`connect-src 'none'`) blocks the page from sending data anywhere. Organisation names are only shown on the Check step, never on the cards.

## How emails are sorted

The sorter is in [`src/lib/sort.js`](src/lib/sort.js). It works from wording, with no AI model.

- **Each sentence is judged alone.** "If you are selected" is not an acceptance.
- **The earliest news in an email wins,** because that is usually its point.
- **Clear evidence counts. Everything else is a question.** Scholarship accounts, form receipts, renewals, group emails and unfamiliar wording are left out of the totals until the person confirms them.
- **Emails about one application are joined** by thread, program name, then organisation.
- **Months with almost no email are flagged,** since deleted mail can't be found.
- **No result after 60 days** counts as ghosted.

### How accurate is it?

The tests hold about 100 invented emails, plus 23 with harder wording that are scored separately. A test fails if any of those 23 gets a false result; being asked is allowed. The harder set was also used to improve the safety net, so treat it as a regression check, not an independent accuracy figure.

Known limits: English only, and it can't see applications that never sent an email. If you find a miss, add the wording (with names removed) to [`tests/cases.js`](tests/cases.js) and adjust the rules until it passes.

## Built with

React and Vite, Matter.js for the falling title, Canvas for the cards, and jsPDF, gifenc, mp4-muxer and WebCodecs for the downloads. People who prefer reduced motion get a still version.

```
src/
  App.jsx               layout and steps
  state.js              reducer and totals
  components/           one file per screen, plus Playground, Stage and Dance
  lib/
    mailbox.js          streams .zip and .mbox files of any size
    sort.js             finds applications, results and cold emails
    reader.worker.js    runs both off the main thread
    deck.js             draws the cards
    palettes.js         the themes, and the maker that turns two colours into a readable palette
    export.js video.js  PDF, PNG, GIF and MP4
tests/
```

## Run it

```bash
npm install
npm run dev      # start locally
npm test         # run the tests
npm run build    # build to dist/
```

Every push to `main` is tested, built and put on a [GitHub Pages mirror](https://cyberhim.github.io/application-wrapped/) by [`.github/workflows/site.yml`](.github/workflows/site.yml). The main site is on Vercel (`vercel.json`); `netlify.toml` is there for Netlify. Made by [CYBERHIM](https://github.com/CYBERHIM). Not connected to Google, LinkedIn or Spotify.
