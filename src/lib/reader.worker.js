import { readMailbox } from "./mailbox.js";
import { sortMail } from "./sort.js";

// Reading happens off the main thread, so the page stays smooth on big mailboxes.
self.onmessage = async ({ data: { files, year } }) => {
  try {
    let last = 0;
    const { mails, count } = await readMailbox(files, year, (p, n) => {
      const now = performance.now();
      if (now - last > 120) { last = now; self.postMessage({ type: "progress", p, n }); }
    });
    self.postMessage({ type: "done", count, inYear: mails.length, ...sortMail(mails) });
  } catch (e) {
    self.postMessage({ type: "error", message: e?.name === "Error" ? e.message : "Couldn't read that file. Download it from Google Takeout again, or type your numbers." });
  }
};
