# MCQ Practice Quiz

**Live site:** https://tinyshelf.github.io/mcq/

A static quiz site that works on phones and desktops. It has no build step and no server code.

| File | What it is |
|---|---|
| `index.html` | The app: layout, styles and logic |
| `banks.json` | The list of quiz types and their question banks |
| `questions.json` | The first IT question bank |
| `banking.json` | The first Banking question bank, same format |
| `banks/` | Question banks added from the site |
| `publish.js` | Adding a question bank from the site: the GitHub commit |
| `sync.js` | Optional cross-device sync: encryption, merging and the GitHub gist calls |
| `sync.json` | Created during sync setup: your GitHub token and the gist id, encrypted with your passphrase |
| `tests/` | Tests for `sync.js` and `publish.js` (`node --test`) |

## Features

- The start screen lets you choose a quiz type: **IT** or **Banking**. Each card shows how many of its questions you have completed, and your most recent unfinished quiz can be resumed from there. A type with no question bank shows "Coming soon".
- **Add a question bank from the site:** pick a JSON file, choose IT or Banking and a name, and tap **Add**. The site saves it to this repository, and every device sees it a minute or two later (see below).
- Each quiz type can have **several question banks**. A type with 2 or more banks opens a list of its banks. Each bank shows its own completed count, accuracy, and any unfinished quiz. Tap a bank to switch to it, and use **‹ IT question banks** (or the phone's back button) to switch to another.
- During a quiz, the bar under the question number shows how many you have completed out of the total (for example `4 / 25 completed`).
- Tap an option to see right or wrong straight away. A wrong pick turns red, the correct option turns green, and the explanation appears below.
- Filter by topic and difficulty. Choose 10, 25, 50, 100 or all questions, with an optional shuffle.
- **Question numbers:** enter a **From** and **To** number to practise only that part of a bank (for example questions 101 to 200). Questions are numbered by their place in the bank's file, and each question shows its number (`Q.No. 175`) during the quiz and in the review. Each bank remembers its own range until you tap **Clear**. The range works together with the other filters.
- **Mistakes** mode practises only the questions you got wrong last time. **Unattempted** mode practises only the ones you have never answered. **Attempted** mode practises every question you have answered before, right or wrong, which is handy for revision (keep **Shuffle** on to mix them up).
- **Revise** (next to **Start** on a bank's menu) shows the bank as one scrolling list for quick revision: each question with its correct answer in green, grouped under topic headings. Tap a question to see all its options and the explanation. It uses the menu's filters (Mistakes, Attempted, question numbers, topics, difficulty), marks questions you got wrong last time in red, and remembers where you were in each bank. The bar at the bottom shows which question you are at; tap it to jump to a question number, or tap **↑ Top** to get back to the search box. **Search** looks through the whole bank (question, options, explanation or a question number), and **Hide answers** turns it into a quick self-test. The list draws 40 questions at a time as you scroll, so even a large bank opens quickly; after a jump, **Show earlier questions** fills in the ones above.
- The results screen shows your score, a breakdown by topic (weakest first), a review of wrong and skipped answers, and a **Retry missed** button.
- Progress is saved in the browser, so you can close the tab and resume later. Each question bank keeps its own unfinished quiz, so starting a quiz in one bank never replaces an unfinished quiz in another.
- Optional **sync** shares progress and the unfinished quizzes between your phone, laptop and any other device (see below).
- On desktop you can use the keyboard: `A`–`D` or `1`–`4` to answer, `Enter`/`→` for the next question, `←` for the previous one.
- Dark mode follows your device setting.

## Changing the questions

To change the questions in a bank, replace its file (for example `questions.json`) with a new file that uses the **same name** and the same format, then redeploy (see below). The site reads the file each time it loads, so the new questions appear right away. To add more questions without replacing any, add a new bank instead (see below).

```json
{
  "title": "Shown as the page heading",
  "syllabus": "Optional subtitle",
  "questions": [
    {
      "id": "LNX-001",
      "topic": "UNIX / Linux Basics",
      "subtopic": "OS architecture",
      "difficulty": "Easy",
      "question": "Which component of Linux directly manages the CPU?",
      "options": { "A": "Window manager", "B": "Shell", "C": "Kernel", "D": "Terminal emulator" },
      "answer": "C",
      "explanation": "The kernel is the core of the OS..."
    }
  ]
}
```

- **Required:** `question`, `options` (2 or more) and `answer`. Everything else is optional.
- `options` can be an object (`{"A": "...", "B": "..."}`) or a list (`["...", "..."]`, which is labelled A, B, C… automatically).
- `answer` can be the option letter (`"C"`), the exact option text, or a 0-based number.
- The `topics` and `total_questions` fields are ignored. Topics and counts are worked out from the questions themselves.
- Questions with a missing or invalid answer are skipped, and the home screen shows how many were skipped.
- Keep the `id` values stable. Saved progress is linked to the id plus the question text.

## Adding question banks

Each quiz type can hold as many question banks as you like, for example IT Set 1, IT Set 2 and IT Set 3. Once a type has 2 or more, it opens a list of its banks, each with its own progress.

### From the site (easiest)

1. Tap **+ Add a question bank**. It is on the start screen, under a quiz type's list of banks, and at the bottom of every bank's menu.
2. Pick the JSON file from your phone or computer. The site checks it and shows how many questions it found.
3. Choose the quiz type, check the bank name, and tap **Add to IT** (or **Add to Banking**).

The site commits the file to `banks/` and adds it to `banks.json`, both in one commit to the `main` branch. The bank opens straight away on that device. Other devices see it in a minute or two, once GitHub Pages has published the commit. If something else was committed in the meantime, the site adds the bank on top of it, so nothing is overwritten.

**The first time on each device**, the site asks for a GitHub token that is allowed to change this repository:

1. Tap **Create the token**. GitHub opens with the name, the `tinyshelf` owner, a 180-day expiry and **Contents: Read and write** already filled in.
2. Under **Repository access**, choose **Only select repositories** and pick **mcq**. GitHub cannot fill this in for you.
3. Click **Generate token**, copy it, paste it into the site and tap **Add**. If `tinyshelf` requires approval for tokens, approve it in the organization's settings first.

About the token:

- It expires after 180 days (about 6 months). After that, **Add** says GitHub rejected the token: create a new one the same way and paste it.
- It is kept only on the device where you paste it, and is never published or synced. With **Remember on this device** off, it is forgotten when the tab closes. Use that on shared computers.
- It can change files in this repository only, and nothing else on your account. Anyone holding it could change the site, so treat it like a password. Paste it only on your own devices.
- Every GitHub Pages site under `tinyshelf.github.io` shares the browser storage where the token is kept, so any of them could read it. That is fine while they are all your own sites, but do not add scripts from other websites (ads, trackers, widgets) to any of them. **Forget the GitHub token on this device** on the upload screen removes it. To cancel it everywhere, delete it at https://github.com/settings/personal-access-tokens.
- The commits are written as `tinyshelf <tinyshelf@users.noreply.github.com>`, like the rest of this repository, not as your GitHub account. To change this, edit `COMMIT_AS` near the top of the script in `index.html`. The repository and branch the site writes to are set in `SITE_REPO` next to it.

**Just trying a file:** on the same screen, **Practise here without adding** opens the file on that device only. Nothing is saved to GitHub, and it is gone when the page reloads.

### By hand

1. Put the questions file in the repository, for example `banks/it-set-2.json`, in the same format as above.
2. Add it to `banks.json` under its quiz type:
   ```json
   {
     "categories": [
       { "name": "IT", "icon": "💻", "banks": [
         { "name": "Set 1", "file": "questions.json" },
         { "name": "Set 2", "file": "banks/it-set-2.json" }
       ] },
       { "name": "Banking", "icon": "🏦", "banks": [
         { "file": "banking.json" }
       ] }
     ]
   }
   ```
   `name` is what the bank is called on the site. Leave it out to use the `title` from the file instead. To add a new quiz type, add a block of your own with a name, an emoji and its banks. A type with no banks shows "Coming soon".
3. Commit to `main`. The site updates in a minute or two.

### Things to know

- Progress is saved per question, using its `id` plus its text. A question that appears in two banks with the same id and text counts as completed in both.
- Keep a bank's file name unchanged once you start using it. Its unfinished quiz is saved under that name, so renaming the file loses only that unfinished quiz. Answers and completed counts are kept.
- A file that is missing or broken shows "Could not load" on its own card. The other banks keep working.
- To remove a bank, delete its line from `banks.json` (and its file, if you like).
- **Reset progress** clears progress and unfinished quizzes in every bank.

**Open one file directly:** `https://your-site/?data=banking.json` skips the start screen and opens that file's menu.

## Testing locally

Opening `index.html` by double-clicking will **not** work, because browsers block loading the JSON from `file://`. Run a tiny local server instead:

```
cd quiz-site
python -m http.server 8000
```

Then open http://localhost:8000.

Run the sync tests with Node 20 or later: `node --test` inside `quiz-site`.

## Syncing progress across devices

Progress lives in one **secret gist** on your GitHub account (`mcq-progress.json`). The site writes to it with a GitHub token that only has `gist` access. The token and the gist's id sit in `sync.json` **encrypted with your passphrase** (AES-256-GCM, key from PBKDF2-SHA256 with 600,000 rounds). The public repository therefore holds no usable secret, and does not point to the gist, which anyone holding its id could read.

### One-time setup (on your own device)

1. Open the site and tap **Set up sync** (top right of "Your progress").
2. Tap **Create a GitHub token**. On GitHub: set Expiration to **No expiration**, keep only **gist** ticked, click **Generate token**, copy it.
3. Back on the site, paste the token, choose a passphrase of 12+ characters, and tap **Encrypt & connect**. This device starts syncing straight away.
4. Copy the text shown under **Last step: publish sync.json** and commit it to this repository as `sync.json`. After a minute or two other devices can unlock. Commit from a computer with a neutral git name if you don't want your GitHub account on the commit; edits made on the GitHub website always show it.

### On every other device

Tap **Unlock sync**, type the passphrase, and tap **Unlock**.

- **Your own phone or laptop:** turn on **Remember on this device**, so you never type the passphrase there again.
- **Shared or public computer:** leave it off. The token is then kept only until the tab closes, and **Lock on this device** forgets it at once.

### How syncing behaves

- The site downloads the latest progress when it opens or when you come back to the tab, and uploads a few seconds after each answer and when you leave the tab.
- For each question, the most recent answer wins. For each question bank, the most recently touched quiz wins too, so you can start on the phone and continue on the laptop. Quizzes in different banks never replace each other.
- **Reset progress** clears progress in every bank on every synced device.
- Without a connection the site keeps working on the device's own copy and catches up on the next sync.

### If something goes wrong

- **Forgot the passphrase, or want a new one:** on a device where sync works, open Sync, tap **Set up again**, and publish the new `sync.json` in place of the old one.
- **Token leaked, or a public computer may have recorded your passphrase:** delete the token at https://github.com/settings/tokens, then run **Set up again** with a new token and a new passphrase. The worst anyone could do with the old token is change your gists. It cannot touch your repositories or account.

## Deploying

### Option A: Netlify Drop (easiest, about 1 minute, no Git needed)

1. Go to https://app.netlify.com/drop and sign up for free (GitHub or email login works).
2. Drag the **`quiz-site` folder** onto the page.
3. You get a URL such as `https://random-name-123.netlify.app`. Open it on your phone.
4. Optional: go to **Site configuration → Change site name** to get a nicer URL.

**To update the questions later:** open the site in Netlify, go to the **Deploys** tab and drag the updated `quiz-site` folder onto the "Need to update your site? Drag and drop your site output folder here" box. The URL stays the same.

### Option B: GitHub Pages (from the browser, no Git commands)

1. Sign in at https://github.com and click **New repository**. Name it, for example, `mcq-quiz`. Choose **Public**, since free GitHub Pages needs a public repository. Click **Create repository**.
2. On the new repository page, click **uploading an existing file**. Drag in all the site files: `index.html`, `banks.json`, `questions.json`, `banking.json`, `sync.js` and `publish.js` (and this README if you want it). Click **Commit changes**.
3. Go to **Settings → Pages**. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to **main**, folder **/ (root)**, then click **Save**.
4. Wait 1–2 minutes and refresh the page. The URL appears at the top: `https://<your-username>.github.io/mcq-quiz/`

**To update the questions later:** in the repository, click **Add file → Upload files**, drag in the new `questions.json` (it replaces the old one) and commit. The site updates within a minute or two.

> GitHub Pages and Netlify sites are public. Anyone with the link can see the questions.

### Option C: GitHub plus Netlify (automatic deploys)

Push the folder to a GitHub repository, then in Netlify choose **Add new site → Import an existing project → GitHub** and pick the repository. Leave the build command empty and set the publish directory to `/`. Every commit, such as a new `questions.json`, then deploys automatically.

## Using it on your phone like an app

Open the site URL, then:

- **Android (Chrome):** ⋮ menu → **Add to Home screen**
- **iPhone (Safari):** Share → **Add to Home Screen**

## Notes

- Without sync, progress is saved in your browser on each device separately. With sync, see the section above.
- **Reset progress** on a bank's menu clears the saved progress of every bank on that device, and on every synced device if sync is set up.
