# Translations

These files hold the text the app shows. You don't need to be a programmer to
improve one.

| File                           | What it is                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------- |
| `en.json`                      | The English text. Every other language is translated from it.                 |
| `en.notes.json`                | Explanations of messages that are unclear on their own.                       |
| `en.ignore.json`               | For developers: text in the code that is not to be translated.                |
| `fr.json`                      | French.                                                                       |
| `fr.source.json`               | Made by a script: which English each text was translated from. Don't edit it. |
| `glossary-fr.md`               | The French words chosen for the app's main terms, and the tone.               |
| `zh-CN.*`, `glossary-zh-CN.md` | The same for Simplified Chinese.                                              |

(The files in `data/localization/` are something else: they help the app read
the output of a Windows command.)

## Correct a translation

**Without Git:** [open an issue](https://github.com/hnykda/wifi-heatmapper/issues/new/choose)
and list your corrections: the text you see now and what it should say. A
screenshot helps if you can't find the text in the file.

**On GitHub's website:** open the file, for example `fr.json`, click the pencil
(Edit this file), make your changes, and choose **Propose changes**. GitHub
makes a copy for you and offers to open a pull request.

To find a text, search the file for the words you see in the app. To see what
it is translated from, search `en.json` for the same key, the name on the left.
Look the key up in `en.notes.json` too: it may explain where the text appears.

## The rules

**Change only the text on the right.** The key on the left stays as it is:

```json
"floorplans.addedBody": "{name} est maintenant le plan actuel.",
```

**Keep `{name}` and anything else in braces.** The app puts a value there. You
can move it to where your language needs it, but don't translate it.

**Keep tags such as `<link>` and `</link>`, and translate the words between
them.** They make a link, bold text or code:

```json
"… dans les <link>Paramètres</link>."
```

**Leave commands and names alone:** `iperf3 -s`, `npm run dev`,
`DO_NOT_TRACK=1`, WiFi Heatmapper, GitHub.

**Give every plural form your language has.** Messages with a number have one
text per form, and the app picks the right one:

```json
"ap.points": {
  "one": "{count} point",
  "many": "{count} points",
  "other": "{count} points"
}
```

The names come from the [Unicode plural rules](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html),
which list the forms of each language and the numbers they are for. In French,
`one` is for 0 and 1, and `many` is for exact millions. English only has `one`
and `other`; your language may need more or fewer.

**Keep buttons and labels short**, about as long as the English if you can.

**Use the system's own words** for things that belong to macOS, Windows or
Linux, such as the names of settings.

**Mind the file format.** Each text is in straight quotes, `"like this"`, with a
comma after every line but the last. To write a straight quote inside a text,
put a backslash before it: `\"`. Your language's own quotation marks need no
backslash.

**In French**, the space before `: ; ? ! %` and inside « » is a non-breaking
space, so the sign never starts a new line. It looks like a normal space. If
you can't type one, use a normal space and say so in the pull request.

## See your changes in the app

This is optional, and needs [Node.js](https://nodejs.org) and a copy of the
code (see [CONTRIBUTING.md](../CONTRIBUTING.md)):

```bash
npm install
npm run dev:mock      # http://localhost:3000, with made-up measurements
npm run check:i18n    # finds broken braces, tags and plural forms
```

Choose the language under **Settings > Language**. The check also runs by
itself on every pull request.

## Keep a translation up to date

The English changes as the app does. New texts show in English until someone
translates them, and reworded ones keep their old translation. To see what
needs work, with the old and the new English side by side:

```bash
npm run i18n:status -- fr
```

If you don't have the code on your computer, ask for this list in an issue.
After changing the translations, record that they fit today's English:

```bash
npm run i18n:record -- fr
```

Can't run it? Leave it out; whoever merges your changes can do it.

## Add a language

1. Agree on the main terms first. Copy `glossary-fr.md` to
   `glossary-<code>.md` and fill in your words, so the whole app uses the same
   ones.
2. Copy `en.json` to `<code>.json` and translate it. The code is the language
   alone, such as `de`, unless regions really differ: `pt-BR`, `zh-CN`.
3. Add the language to `src/lib/i18n/catalogs.ts` and
   `desktop/src-tauri/src/i18n.rs`, next to the French lines, and run
   `npm run i18n:record -- <code>`. If you'd rather not touch code, say so in
   the pull request and someone can do it for you.

A new language should be complete, or nearly: what is missing shows in English.
