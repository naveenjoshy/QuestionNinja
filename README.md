# QuestionNinja

A web app for building exam and question papers. Teachers enter the school
details, add questions (multiple choice, matching, tables, sub-questions),
attach images and formulas, then export the paper to Word, PDF or CSV.

## Run it

Requires Node 20.19 or newer.

```bash
npm ci
npm run dev      # start the app locally
npm run build    # build the static site into dist/
npm run lint     # run oxlint
```

## Tests

The unit tests use Node's built-in test runner:

```bash
node --import ./test/register.mjs --test src/utils/*.test.js
```

## Notes

- Everything runs in the browser. There is no server or database.
- The current draft is saved in the browser's local storage. Export a CSV to keep a copy.
