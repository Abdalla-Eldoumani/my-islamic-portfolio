// Writes src/data/pieces and public/pieces from the projects' own files, so nothing on the page is typed in by hand.
//
//   node --experimental-strip-types scripts/gather.mjs ..                 clones of the projects beside this one
//   node --experimental-strip-types scripts/gather.mjs .. asmaa maqra     only these pieces
//   node --experimental-strip-types scripts/gather.mjs .. --peaks peaks.json
//   node --experimental-strip-types scripts/gather.mjs .. --video 94-5-6.mp4
//   node --experimental-strip-types scripts/gather.mjs .. --cache folder   keep what's fetched, and use it again
//
// The verses and their translation come from the Quran.com API, the mushaf's fonts from the Quran Foundation,
// and scripts/outlines.py draws them. Religious text is copied, never changed.

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : null);
const peaks = option("--peaks");
const cache = option("--cache");
const video = option("--video");
const [clones, ...only] = args;
if (!clones) throw new Error("say where the clones of the projects are");

const OUT = new URL("../src/data/pieces/", import.meta.url);
// What a room fetches when it's near: pictures, and the pages of the popup.
const PUBLIC = new URL("../public/pieces/", import.meta.url);
const scratch = await mkdtemp(path.join(tmpdir(), "gather-"));

// Two of the projects leave .ts off their imports, as their bundler lets them.
registerHooks({
  resolve(name, context, next) {
    const file = name.startsWith(".") && context.parentURL && fileURLToPath(new URL(`${name}.ts`, context.parentURL));
    return file && existsSync(file) ? { url: pathToFileURL(file).href, format: "module-typescript", shortCircuit: true } : next(name, context);
  },
});

const from = (repo, file) => path.resolve(clones, repo, file);
const load = (repo, file) => import(pathToFileURL(from(repo, file)).href);
const json = async (repo, file) => JSON.parse(await readFile(from(repo, file), "utf8"));

async function get(url) {
  const kept = cache && path.join(cache, encodeURIComponent(url));
  if (kept && existsSync(kept)) return new Response(await readFile(kept));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  const body = Buffer.from(await response.arrayBuffer());
  if (kept) await writeFile(kept, body);
  return new Response(body);
}

/** A verse as quran.com has it. The translation is Saheeh International without its footnote marks. */
async function verse(key) {
  const { verse } = await (await get(`https://api.quran.com/api/v4/verses/by_key/${key}?fields=text_qpc_hafs&translations=20`)).json();
  return { text: verse.text_qpc_hafs, english: verse.translations[0].text.replace(/<sup.*?<\/sup>/g, "") };
}

const draw = (jobs) =>
  JSON.parse(
    execFileSync("python3", [fileURLToPath(new URL("outlines.py", import.meta.url))], { input: JSON.stringify(jobs), maxBuffer: 1 << 28 }),
  );

const hafs = () => from("noor-guide", "src/fonts/UthmanicHafs1Ver18.woff2");
// The outline and how far it reaches, without the lists a single ink doesn't need.
const plain = ({ space, words }) => ({ space, words: words.map(({ width, box, paths }) => ({ width, box, d: paths[0][1] })) });

/** A folder for the pictures of one room. */
async function pictures(name) {
  const { default: sharp } = await import("sharp");
  const folder = fileURLToPath(new URL(`${name}/`, PUBLIC));
  await mkdir(folder, { recursive: true });
  return { sharp, to: (file) => path.join(folder, file) };
}

const PIECES = {
  async noor() {
    const { HOURS } = await load("noor-guide", "src/lib/hours.ts");
    const { modules } = await json("noor-guide", "src/data/content/learning-path.json");
    const { sharp, to } = await pictures("wall");
    for (const hour of HOURS) {
      const wall = (size) => from("noor-guide", `public/wall/${hour}-wide-${size}.avif`);
      // The two sizes there are too small and too large for two thirds of a laptop's window.
      await sharp(wall(2400)).resize(1440).avif({ quality: 75, chromaSubsampling: "4:4:4", effort: 6 }).toFile(to(`${hour}-1440.avif`));
      await copyFile(wall(800), to(`${hour}-800.avif`));
    }
    return { parts: modules.map(({ title_en, lessons }, i) => ({ hour: HOURS[i], title: title_en, lessons: lessons.length })) };
  },

  async asmaa() {
    const { namesData } = await load("asmaa", "names.js");
    const { sheets, papers } = await load("asmaa", "papers.js");
    const { sharp, to } = await pictures("sheets");
    // The names of al-Hashr 22 to 24 that open the list, one to a sheet.
    const names = namesData.slice(0, 13);
    if (names.some(({ where, pairedWith }) => !where.ref.startsWith("59:") || pairedWith)) throw new Error("the list starts with other names");
    const drawn = draw(names.map(({ arabic }) => ({ font: from("asmaa", "fonts/hafs.woff2"), text: arabic })));
    for (const { number } of names) {
      const { sheet, tall } = { sheet: from("asmaa", `papers/${number}-page.avif`), tall: from("asmaa", `papers/${number}-tall.avif`) };
      await sharp(sheet).resize(1200, 780).avif({ quality: 40, effort: 4 }).toFile(to(`${number}-1200.avif`));
      await sharp(tall).resize(900, 720).avif({ quality: 40, effort: 4 }).toFile(to(`${number}-900.avif`));
      console.log(`sheet ${number}`);
    }
    return {
      names: names.map(({ number, arabic, transliteration, meaning, where }, i) => {
        const [{ width, d }] = plain(drawn[i]).words;
        return { number, arabic, latin: transliteration, meaning: meaning.en, ref: where.ref, url: where.url, paper: papers[sheets.find(({ id }) => id === number).paper], width, d };
      }),
    };
  },

  async basmala() {
    const text = (await verse("1:1")).text.replace(/\s+[\u0660-\u0669]+$/, "");
    return { source: "Al-Fatihah 1:1, text_qpc_hafs", text, ...plain(draw([{ font: hafs(), text }])[0]) };
  },

  async maqra() {
    const key = "73:4";
    const file = "073004.mp3";
    const { reciters: sets } = await json("maqra", "manifests/reciters.json");
    const wrong = await readFile(from("maqra", "manifests/wrong-files.csv"), "utf8");
    const people = Map.groupBy(
      sets.filter((set) => set.kind === "recitation" && set.language === "ar"),
      (set) => set.reciter_key,
    );
    const reciters = [];
    for (const [person, theirs] of people) {
      const choices = [];
      for (const set of theirs) {
        const { files } = await json("maqra", `manifests/audio/${set.slug}.json`);
        if (files.some(([name]) => name === file) && !wrong.includes(`${set.slug},${file}`)) choices.push(set);
      }
      // The Hafs text stands beside it, so Hafs before Warsh. Then the plain style, and a small file that isn't thin.
      const rank = (set) => [
        set.riwayah !== "hafs",
        ["murattal", "unknown", "mujawwad", "muallim"].indexOf(set.style),
        /quranexplorer/.test(set.slug),
        set.bitrate_kbps < 40,
        set.status !== "complete",
        set.bitrate_kbps,
      ];
      const [set] = choices.sort((a, b) => {
        const [x, y] = [rank(a), rank(b)];
        return x.map((value, i) => value - y[i]).find((difference) => difference) ?? 0;
      });
      // His voice disappears when the two channels are mixed, as on a phone with one speaker.
      const silent = person === "abdullah-al-juhani";
      reciters.push({ name: set.name.split(/,| \(/)[0], set: silent ? null : set.slug, warsh: set.riwayah === "warsh" || undefined });
    }
    reciters.sort((a, b) => a.name.localeCompare(b.name, "en"));
    const { text, english } = await verse(key);
    return { verse: key, file, text, english, reciters, ...plain(draw([{ font: hafs(), text }])[0]) };
  },

  // The sky that stands in the strip where no script can paint one: Makkah's on the day that the room names.
  async sky() {
    const { skyColour } = await import("../src/lib/sky.ts");
    const { sunHeight } = await import("../src/lib/sun.ts");
    const { dayStart } = await import("../src/lib/strip.ts");
    const { CITIES } = await import("../src/data/cities.ts");
    const { sharp, to } = await pictures("sky");
    const { lat, lon, zone } = CITIES.find(({ name }) => name === "Makkah");
    const [start, end] = [dayStart(2026, 12, 27, zone), dayStart(2026, 12, 28, zone)];
    for (const [name, length, depth, upright] of [["wide", 1064, 236, false], ["tall", 332, 375, true]]) {
      const [width, height] = upright ? [depth, length] : [length, depth];
      const pixels = Buffer.alloc(width * height * 3);
      for (let along = 0; along < length; along += 1) {
        const sun = sunHeight(start + ((along + 0.5) / length) * (end - start), lat, lon);
        for (let across = 0; across < depth; across += 1) {
          const colour = skyColour(sun, 90 * (1 - (across + 0.5) / depth));
          pixels.set(colour.map(Math.round), 3 * (upright ? along * width + across : across * width + along));
        }
      }
      await sharp(pixels, { raw: { width, height, channels: 3 } }).avif({ quality: 80, chromaSubsampling: "4:4:4" }).toFile(to(`makkah-${name}.avif`));
    }
    return null;
  },

  async tajweed() {
    const key = "71:15";
    const reciter = 6;
    const { PALETTE_ENTRIES } = await load("tajweed-trainer", "src/lib/inks.ts");
    const { layOutVerse, ABOVE } = await load("tajweed-trainer", "src/lib/verse-layout.ts");
    const { pageFontUrl } = await load("tajweed-trainer", "src/lib/page-font.ts");
    const { RECITATIONS } = await load("tajweed-trainer", "src/lib/reciters.ts");
    const words = await readFile(from("tajweed-trainer", "src/lib/i18n.ts"), "utf8");
    const { p: page, w: raw } = (await json("tajweed-trainer", "src/data/verse-glyphs.json"))[key];

    const pageFont = path.join(scratch, `p${page}.woff2`);
    await writeFile(pageFont, Buffer.from(await (await get(pageFontUrl(page))).arrayBuffer()));
    const inkOf = Object.fromEntries(Object.entries(PALETTE_ENTRIES).flatMap(([ink, entries]) => entries.map((entry) => [entry, ink])));
    // 12 is the paper inside the verse's marker and 13 its lines. 10, 11 and 14 are off on the site too.
    Object.assign(inkOf, { 0: "ink", 12: "paper", 13: "soft" });
    // Lengths are hundredths of the letter size there.
    const glyphs = raw.map(([glyph, width, depth, ...parts]) => ({
      glyph,
      width: width / 100,
      depth: depth / 100,
      parts: parts.map(([entry, x, y]) => ({ ink: inkOf[entry], x: x / 100, y: y / 100 })),
    }));

    const note = (ink) => words.match(new RegExp(`"note\\.${ink}": \\{ en: "([^"]+)"`))[1];
    const notes = [...new Set(glyphs.flatMap((word) => word.parts.map((part) => part.ink)))].map(note);
    const markazi = process.env.MARKAZI ?? path.join(scratch, "MarkaziText.ttf");
    if (!process.env.MARKAZI) {
      const url = "https://raw.githubusercontent.com/google/fonts/main/ofl/markazitext/MarkaziText%5Bwght%5D.ttf";
      await writeFile(markazi, Buffer.from(await (await get(url)).arrayBuffer()));
    }
    const [letters, ...drawn] = draw([
      { font: pageFont, glyphs: glyphs.map((word) => word.glyph).join("") },
      ...notes.map((text) => ({ font: markazi, axes: { wght: 500 }, text })),
    ]);
    const wide = Object.fromEntries(
      notes.map((text, i) => {
        const { space, words } = drawn[i];
        let x = 0;
        const parts = words.map(({ width, paths }) => {
          const part = [x, paths[0][1]];
          x += width + space;
          return part;
        });
        return [text, { width: x - space, parts }];
      }),
    );

    // One line for a laptop, and as many as it takes for a phone.
    const layouts = [
      { width: 1280, min: 42, max: 128, noteSize: 20 },
      { width: 700, min: 42, max: 128, noteSize: 19 },
      { width: 335, min: 42, max: 128, noteSize: 17 },
    ].map((frame) => {
      const { size, lines } = layOutVerse(glyphs, {
        ...frame,
        spread: true,
        noteFor: (part) => note(part.ink),
        measure: (text) => (wide[text].width * frame.noteSize) / 1000,
      });
      let top = 0;
      const out = { width: frame.width, size, noteSize: frame.noteSize, words: [], notes: [] };
      for (const line of lines) {
        const own = glyphs.slice(line.start, line.start + line.words);
        const natural = own.reduce((sum, word) => sum + word.width, 0) + line.space * (own.length - 1);
        let edge = frame.width - (frame.width - natural * size) / 2;
        own.forEach((word, i) => {
          edge -= word.width * size;
          out.words.push({ word: line.start + i, x: round(edge), y: round(top + ABOVE * size) });
          edge -= line.space * size;
        });
        for (const { word, parts, text, lines: stems, top: under, left } of line.notes) {
          out.notes.push({ word, ink: parts[0].ink, text, x: round(left), y: round(top + under), stems: stems.map((stem) => [round(stem.x), round(top + stem.from)]) });
        }
        top += line.height;
      }
      return { ...out, height: round(top) };
    });

    const { text, english } = await verse(key);
    const { audio_files: [audio] } = await (await get(`https://api.quran.com/api/v4/recitations/${reciter}/by_ayah/${key}?fields=segments`)).json();
    return {
      verse: key,
      text,
      english,
      reciter: RECITATIONS.find(({ id }) => id === String(reciter)).nameEn,
      audio: new URL(audio.url, "https://verses.quran.com/").href,
      // When each word starts and ends, in milliseconds.
      timing: audio.segments.map((segment) => segment.slice(-2)),
      words: letters.words.map(({ width, box, paths }) => ({
        width,
        box,
        paths: paths.filter(([entry]) => entry in inkOf).map(([entry, d]) => [inkOf[entry], d]),
      })),
      notes: wide,
      layouts,
    };
  },

  async companion() {
    const { dhikrCollection } = await load("islam-extension", "shared/dhikr.js");
    const { hadithPage, dhikrPage } = await load("islam-extension", "shared/popup/page.js");
    const { sunnahNumber, isUsableHadith, splitArabic, splitArabicRuns, splitLatin } = await load("islam-extension", "shared/hadith.js");
    const { sourceLabel, sourceUrl, gradeLabel } = await load("islam-extension", "shared/sources.js");
    const { translate } = await load("islam-extension", "shared/i18n.js");
    const code = await readFile(from("islam-extension", "shared/hadith.js"), "utf8");
    const pin = code.match(/HADITH_PIN = '(\w+)'/)[1];

    // Short ones, so that the Arabic fits on a page with its chain too, and none that ends inside a quotation: the
    // dataset leaves out the mark that would close it. The numbers are the dataset's. For Muslim they aren't
    // sunnah.com's, so the extension works those out.
    const HADITH = [["bukhari", 2446], ["bukhari", 6462], ["muslim", 2420], ["bukhari", 6005], ["bukhari", 6015], ["bukhari", 3563]];
    const ADHKAR = [0, 5, 6, 10, 4];

    // As the popup cuts a line: Arabic inside English on its own, words that stay together, and a doubled space
    // that is kept but not shown. The parts in a row are the text again, letter for letter.
    const cut = (text, lang) => {
      const parts = (
        lang === "ar" ? splitArabic(text) : splitArabicRuns(text).flatMap((run) => (run.arabic ? run : splitLatin(run.text)))
      ).map((part) => (part.arabic ? { ar: part.text } : part.glued ? { glued: part.text } : part.spare ? { spare: part.text } : part.text));
      if (parts.map((part) => (typeof part === "string" ? part : Object.values(part)[0])).join("") !== text) throw new Error(`cut wrong: ${text}`);
      return parts;
    };
    const set = ({ lines, notes }, lang) => ({
      lines: lines.map((line) => ({ kind: line.kind, lang: line.lang, note: line.note || undefined, parts: cut(line.text, line.lang) })),
      notes: notes.map(({ source, credit }) => ({
        label: sourceLabel(source, lang),
        url: sourceUrl(source),
        after: [gradeLabel(source, lang), credit].filter(Boolean),
      })),
    });

    const LANGS = ["en", "fr", "ar"];
    const EDITION = { en: "eng", fr: "fra", ar: "ara" };
    const hadith = [];
    for (const [collection, entry] of HADITH) {
      const page = {};
      for (const lang of LANGS) {
        const url = `https://raw.githubusercontent.com/fawazahmed0/hadith-api/${pin}/editions/${EDITION[lang]}-${collection}/${entry}.min.json`;
        const found = (await (await get(url)).json()).hadiths[0];
        const one = { text: found.text, collection, number: sunnahNumber(collection, found) };
        if (!isUsableHadith(one)) throw new Error(`the extension wouldn't show ${collection} ${entry}`);
        page[lang] = set(hadithPage(one, lang), lang);
      }
      hadith.push(page);
    }
    const dhikr = ADHKAR.map((i) => Object.fromEntries(LANGS.map((lang) => [lang, set(dhikrPage(dhikrCollection[i], lang), lang)])));

    const { audio_file: surah } = await (await get("https://api.quran.com/api/v4/chapter_recitations/7/67")).json();
    const WORDS = ["hadith", "dhikr", "nextHadith", "nextDhikr", "languageLabel", "play", "pause", "resume"];
    return {
      entries: HADITH,
      hadith,
      dhikr,
      words: Object.fromEntries(LANGS.map((lang) => [lang, Object.fromEntries(WORDS.map((key) => [key, translate(lang, key)]))])),
      surah: { url: surah.audio_url, label: { en: "Al-Mulk, Mishari Rashid al-`Afasy", fr: "Al-Mulk, Mishari Rashid al-`Afasy", ar: "الملك، مشاري راشد العفاسي" }, name: "الملك" },
    };
  },

  async video() {
    if (!video) return null;
    // A video as the project renders it, made small enough for a page, and its first picture.
    const { sharp, to } = await pictures("video");
    const ffmpeg = (...args) => execFileSync("ffmpeg", ["-v", "error", "-y", "-i", video, ...args]);
    const still = path.join(scratch, "first.png");
    ffmpeg("-frames:v", "1", still);
    await sharp(still).resize(720).avif({ quality: 48 }).toFile(to("94-5-6.avif"));
    ffmpeg("-vf", "scale=720:-2", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", "-map_metadata", "-1", to("94-5-6.mp4"));
    const verses = await Promise.all(["94:5", "94:6"].map(verse));
    return { verses: "94:5-6", text: verses.map(({ text }) => text).join(" "), english: verses.map(({ english }) => english).join(" ") };
  },

  async sukoon() {
    if (!peaks) return null;
    // Sukoon writes this file for every recording it cleans. This one is its own test clip, half a minute of
    // speech over a beat, after the Fast model.
    const { seconds, voice, removed } = JSON.parse(await readFile(peaks, "utf8"));
    const BARS = 640;
    const loudest = Math.max(...voice.map(Math.abs), ...removed.map(Math.abs));
    const bars = (values) =>
      Array.from({ length: BARS }, (_, i) => {
        const [a, b] = [i, i + 1].map((at) => Math.floor((at / BARS) * (values.length / 2)));
        return Math.round((100 * Math.max(...values.slice(2 * a, 2 * Math.max(b, a + 1)).map(Math.abs))) / loudest);
      });
    return { seconds, voice: bars(voice), music: bars(removed) };
  },
};

const round = (value) => Math.round(value * 10) / 10;

for (const [name, gather] of Object.entries(PIECES)) {
  if (only.length && !only.includes(name)) continue;
  const piece = await gather();
  if (!piece) {
    console.log(`${name}: no words of its own`);
    continue;
  }
  // One line for each entry, so a change can be read in a diff.
  const lines = Object.entries(piece).map(([key, value]) =>
    Array.isArray(value) && typeof value[0] === "object"
      ? `${JSON.stringify(key)}: [\n${value.map((item) => `    ${JSON.stringify(item)}`).join(",\n")}\n  ]`
      : `${JSON.stringify(key)}: ${JSON.stringify(value)}`,
  );
  const text = `{\n  ${lines.join(",\n  ")}\n}\n`;
  await writeFile(new URL(`${name}.json`, ["companion", "asmaa"].includes(name) ? PUBLIC : OUT), text);
  console.log(`${name}.json  ${(text.length / 1000).toFixed(1)} kB`);
}
