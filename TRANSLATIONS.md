# Translations

How the app's text is translated, and how translations keep up when the
English changes.

- [Current state](#current-state)
- [For developers: adding new text](#for-developers-adding-new-text)
- [For developers: changing existing text](#for-developers-changing-existing-text)
- [For maintainers: telling translators](#for-maintainers-telling-translators)
- [For translators: a simple guide](#for-translators-a-simple-guide), which can
  be sent to translators on its own

## Current state

As of 31 December 2026 (version 1.3.1, branch `make-i18n`):

| Language             | State                                                               |
| -------------------- | ------------------------------------------------------------------- |
| English              | The original: 670 messages, 24 of them with plural forms            |
| French               | Complete, but not yet reviewed by a native speaker                  |
| Brazilian Portuguese | Draft glossary, waiting for review; no translation yet              |
| Simplified Chinese   | Complete; terms reviewed by a native speaker, the full text not yet |

For today's numbers, run `npm run i18n:status`.

### The files

Everything is in `locales/`:

| File                 | What it is                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| `en.json`            | All the English text. The only file a developer has to change.                                 |
| `en.notes.json`      | Explanations for translators, for messages that are unclear on their own.                      |
| `en.ignore.json`     | Text in the code that is right as it is, such as names, with the reason.                       |
| `<code>.json`        | One language, such as `fr.json`. Same keys as `en.json`, translated text.                      |
| `<code>.source.json` | Written by a script: the English each translation was made from. Commit it, but never edit it. |
| `glossary-<code>.md` | The words chosen for the app's main terms, and the tone.                                       |

### How it works

- Each message has a **key** and a text: `"tab.points": "Survey points"`. The
  code asks for the key, and `t()` (in `src/lib/i18n/`) returns the text in the
  user's language.
- A message that has no translation shows in English. Nothing breaks.
- The app uses the language chosen in **Settings**, else the system's or
  browser's, else English.
- Logs, the MCP server, and messages from the operating system or iperf3 are
  not translated.

### The commands

| Command                                | What it does                                                                                        |
| -------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `npm run i18n:status -- fr`            | Lists what is missing or out of date in French. Without `-- fr`, all languages.                     |
| `npm run i18n:record -- fr`            | After translating: records that new and edited French texts fit today's English.                    |
| `npm run i18n:record -- fr tab.points` | Records that this translation still fits, though the English changed. Use `all` for every language. |
| `npm run check:i18n`                   | Finds mistakes: unknown or unused keys, broken `{placeholders}` and tags, missing plural forms.     |
| `npm run i18n:find`                    | Lists text in the source code that is not in `en.json`.                                             |
| `npm run dev:pseudo`                   | Runs the app in a made-up language, to find text that is not in `en.json`.                          |

`check:i18n` is part of `npm run verify` and runs on every pull request. It
does **not** fail when a translation is missing or out of date; it only prints
the count. So a developer never has to wait for a translator.

## For developers: adding new text

You may write a new feature with its text directly in the code:

```tsx
<Button>Copy link</Button>
```

Before the pull request, move each text into `en.json`:

1. **Add the text to `locales/en.json`** under a new key, next to related ones:

   ```json
   "heatmaps.copyLink": "Copy link",
   ```

2. **Use the key in the code:**

   ```tsx
   const t = useT();
   // ...
   <Button>{t("heatmaps.copyLink")}</Button>;
   ```

   Include `title`, `placeholder`, `aria-label`, toasts and error messages. For
   text outside a component, text from the server, or a sentence with a link
   in it, see "Text and translations" in
   [CONTRIBUTING.md](CONTRIBUTING.md#text-and-translations).

3. **Write whole sentences.** Use placeholders for values and plural forms for
   counts; never join pieces of text:

   ```json
   "example.saved": {
     "one": "{count} point saved to {name}.",
     "other": "{count} points saved to {name}."
   }
   ```

4. **Add a note to `locales/en.notes.json`**, under the same key, if the text is
   unclear on its own. Is "Download" a button or a speed?

5. **Look for text you missed** with `npm run i18n:find` (see below).

6. **Run `npm run verify`.**

Don't add anything to the other languages' files. `i18n:status` lists the new
message as missing in each of them.

### Finding text that is not in `en.json`

You don't have to remember every text yourself. `npm run i18n:find` reads the
source code and lists them:

```text
src/components/ShareButton.tsx:14: "Copy link"
src/components/ShareButton.tsx:20: "Cancel" (en.json has it: "common.cancel")
```

For each one, either:

- **move it to `en.json`**, as above. If `en.json` has the same text already,
  the list names its key. Use that key only if the meaning is the same too; or
- **leave it in the code** if it should not be translated, such as a name. Then
  add it to `locales/en.ignore.json`, under its file, with the reason.

To search only some files, name them: `npm run i18n:find -- src/components/New.tsx`.

The command looks at where a text is used, so it skips logs, class names and
the like. It can still miss some:

- **Server and shared code** (most of `src/lib`): it finds error answers there,
  but not a text that is returned by a function first.
  `npm run i18n:find -- --all` lists those too, among many that are fine.
- **The desktop app's** menu and start page (`desktop/`) are not searched.

`npm run dev:pseudo` is a good second look: in the running app, text from
`en.json` appears accented and in `[brackets]`, so plain English stands out.

`i18n:find` is not part of `npm run verify`. Run it yourself before a pull
request that adds text.

## For developers: changing existing text

Edit the text in `en.json`. What else to do depends on the change:

| Change                                       | What to do                                                                                                  |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Typo**; translations are still right       | Run `npm run i18n:record -- all the.key` and commit the `.source.json` files. Translators are not bothered. |
| **Reworded**; translations may need a change | Nothing. Translations stay in use, and are listed as out of date.                                           |
| **New meaning**                              | Use a new key and delete the old one from every language, so an old translation can't say the wrong thing.  |
| **Renamed `{placeholder}`**                  | Rename it in every language too, or `check:i18n` fails.                                                     |

If you're not sure whether a translation still fits, do nothing: a translator
will look at it.

### How a change is noticed

`fr.source.json` holds the English that each French text was made from. When
that differs from `en.json`, the French is out of date. For example, after
rewording one message and adding another, `npm run i18n:status -- fr` prints:

```text
fr: 1 missing, 1 out of date

  Missing (shown in English):
  heatmaps.copyLink
    en:   Copy link

  Out of date (the English changed since):
  tab.points
    was:  Survey points
    now:  Measured points
    fr:   Points de mesure
```

If there is a note for a message, it is printed as well.

## For maintainers: telling translators

**Translators are not notified automatically.** Someone has to send them the
list. Do this before each release, early enough for them to answer:

1. Make the list for each language:

   ```bash
   npm run -s i18n:status -- fr > fr-todo.txt
   ```

2. Send it to the translator, or post it in a GitHub issue. Include the
   language's glossary and the
   [simple guide](#for-translators-a-simple-guide) below.
3. Put the answers in `<code>.json`.
4. Run `npm run i18n:record -- <code>`. This records only the texts that were
   added or edited.
5. If the translator says an out-of-date text **is still right**, name its key:
   `npm run i18n:record -- <code> the.key`. Otherwise it stays on the list.
6. Run `npm run check:i18n`, then commit `<code>.json` and
   `<code>.source.json` together.

A translator who has the code and [Node.js](https://nodejs.org) can run
`npm run i18n:status` at any time without waiting for the list.

To add a new language, see
[locales/README.md](locales/README.md#add-a-language).

---

## For translators: a simple guide

Thank you for helping! You do not need to be a programmer.

### What you do

1. We send you a list of texts.
2. You write each text in your language.
3. You send the list back to us.
4. We put your texts in the app.
5. You look at the app and tell us what is wrong.

When the English text changes, we send you a new, short list.

### The first time: important words

Before you start, we send you a list of important words, such as "floor plan"
and "heat map". This list is the **glossary**. Please correct it first. Then
use the same words everywhere.

### How to read the list

The list can have two parts.

**Missing** texts are new. Please translate them.

```text
heatmaps.copyLink
  en:   Copy link
```

- The first line is the **key**. It is the name of the text. Do not change it.
- `en` is the English text. Translate this.
- `note`, if there is one, explains the text.

**Out of date** texts have a translation, but the English changed.

```text
tab.points
  was:  Survey points
  now:  Measured points
  fr:   Points de mesure
```

- `was` is the old English text.
- `now` is the new English text.
- The last line is the translation we have now.

Is the translation still right? Write "OK". If not, write a new one.

### How to answer

Write the key and your text:

```text
heatmaps.copyLink: Copier le lien
tab.points: OK
```

You can use email or a GitHub issue. If you know GitHub, you can also change the
file yourself: see [locales/README.md](locales/README.md).

### Rules

1. **Do not change words in braces**, like `{name}` or `{count}`. The app puts a
   name or a number there. You can move them in the sentence.

   - English: `{name} is now the current floor plan.`
   - Right: `{name} est maintenant le plan actuel.`
   - Wrong: `{nom} est maintenant le plan actuel.`

2. **Keep marks like `<link>` and `</link>`.** Translate the words between them.

   - English: `Open <link>Settings</link>.`
   - Right: `Ouvrez les <link>Paramètres</link>.`

3. **Do not translate names and commands**, like WiFi Heatmapper, GitHub or
   `iperf3 -s`.

4. **Keep buttons short.** There is not much space.

5. **Translate the meaning, not each word.** Write what sounds natural in your
   language.

6. **Some texts have more than one form**, for example for 1 point and for 2
   points. `one` and `other` are names for these forms. Do not translate the
   names. Your language may need more forms, or only one. If you are not sure,
   ask us.

### Questions

If you do not understand a text, please ask. Do not guess. If the English is not
clear, that is our mistake, and we will fix it.

You do not have to finish everything. A text without a translation shows in
English, and the app still works.
