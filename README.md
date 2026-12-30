# Dermity

A daily dermatology quiz for residents. Name one skin picture a day, keep your streak, and work down a learning path drawn as the layers of the skin.

**The clinical text was drafted with AI. Have faculty check it before residents rely on it:** open the app at `#review` to see every question, answer and picture on one page. For education only, not medical advice.

## What is in it

- 92 diagnoses and 192 open-licensed pictures, in nine units (five primary care, four board level)
- Name the diagnosis, describe the rash, urgent or not, next step
- Describing starts as multiple choice and tick boxes. Typed answers begin as each diagnosis gets familiar (change this in Me)
- One shared daily picture, streaks with earned freezes, XP, levels, stars and badges
- Spaced review: missed diagnoses come back sooner
- An atlas that fills up as you answer
- Optional accounts, progress sync and weekly residency leagues (Firebase)
- Installable on a phone; pictures you have already seen work offline

## Run it

```bash
npm install
npm run dev
```

Without Firebase settings it runs fully on the device, with no accounts or leagues.

## Turn on accounts and leagues

1. Create a project at https://console.firebase.google.com.
2. Authentication > Sign-in method: turn on **Google** and **Email/Password**.
3. Create a Firestore database in production mode.
4. Project settings > Your apps: add a web app. Copy `.env.example` to `.env.local` and fill in its four values. These are public identifiers, not secrets; `firestore.rules` is what protects the data.
5. Build and deploy the site and the rules:

```bash
npm run build
npx firebase deploy --only hosting,firestore:rules --project YOUR_PROJECT_ID
```

If you host it somewhere else, add that domain under Authentication > Settings > Authorized domains.

Question reports land in the `flags` collection, readable in the Firebase console.

**Leaderboard limits:** scores are calculated on each person's device, and the rules only reject impossible values. That is fine for friendly competition, not for grading.

## Change the content

- Questions and diagnoses: `src/content.ts`
- Picture descriptions, and other names accepted for typed diagnoses: `src/describe.ts`. Typed answers are graded on the device by matching words, so they can be misjudged; residents can overrule the grade
- Pictures: `public/img/`, with credits in `src/images.json`. `scripts/image_manifest.txt` lists where each one came from.

## Tests

```bash
npm test            # streaks, scheduling, scoring, merging, question checks
npm run test:rules  # security rules, on the local emulator (needs Java 21)
```

## Picture sources and licenses

Every picture shows its credit and license in the app.

- [ISIC Archive](https://www.isic-archive.com/)
- [Google SCIN](https://github.com/google-research-datasets/scin), under the SCIN Data Use License
- Open-access articles in [PubMed Central](https://pmc.ncbi.nlm.nih.gov/), courtesy of the U.S. National Library of Medicine

**Some pictures are licensed for noncommercial use only (CC BY-NC or CC BY-NC-SA). If you ever charge for the app or run ads, remove them first.** Search `src/images.json` for `NC`.

Pictures were resized, and a few were cropped (marked in the app). They keep their own licenses, separate from the code.
