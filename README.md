# My Islamic portfolio

One page with my nine Islamic projects, and each one works right there on the page. You can move the light on a wall through the day, hear a verse with its tajweed marked, see today's prayers in your city, follow the road of the Hijrah, or take the music out of a recording.

![The first screen: the heading and the names of the nine projects, and under them Noor Guide with the light of a window on a wall](docs/top.jpg)

It's at https://my-islamic-portfolio.vercel.app

## Running it

You need Node 22.15 or newer.

```bash
git clone https://github.com/Abdalla-Eldoumani/my-islamic-portfolio.git
cd my-islamic-portfolio
npm ci
npm run dev
```

Then open http://localhost:3000.

The built page is finished HTML without Next's own scripts. Each room has a small script in [src/browser](src/browser) that loads when you're near it. With JavaScript off you can read everything and open the links, but nothing moves or plays.

## Where the rooms come from

The page shows what the projects hold: the light on Noor Guide's wall, the marbled sheets, the list of reciters, the video of 94:5-6. A script copies it from clones of the projects that lie beside this one.

```bash
node --experimental-strip-types scripts/gather.mjs ..
node --experimental-strip-types scripts/gather.mjs .. asmaa maqra
```

The second line gathers only the rooms it names. The script needs ffmpeg, and Python with fonttools and uharfbuzz, because the verses are drawn once and kept as outlines. The verses and their translations come from the Quran.com API. Religious text is copied byte for byte and never changed.

![Noor al-Seerah's room: the road from Makkah to Madinah with its stops, on the mountains it crosses, and the words on the sea beside it](docs/road.jpg)

The ground under the road of the Hijrah is drawn by the seerah project's own code, in a browser, with `scripts/draw-road.mjs`. There are three more scripts:

- `scripts/cut-fonts.py` cuts the fonts down to the letters the page uses. Run it after a text changes.
- `scripts/take-pictures.mjs` takes the two pictures above and the one for link previews.
- `scripts/times-of-the-widget.mjs` writes down the prayer times that the tests compare with.

The first lines of each one say how to run it.

## Checking it

I wrote about the seerah here on October 10, changed that project three hours later, and the page was wrong. So a script checks it now:

```bash
npm run figures
```

```
292 things compared, 0 out of date
```

It reads the projects' own files on GitHub and counts the lessons, questions, events, adhkar, reciters and ayahs. What nobody can count, that project's docs have to say. Then it compares every verse and translation with quran.com, every hadith with the dataset the extension uses, every name with Asmaa's list and every city with the widget's. It exits 1 and says what's off. GitHub runs it on every push and every Monday.

`npm test` works out the prayer times of 131 cities on three days and compares them with the widget's. `npm run lint`, `npm run typecheck` and `npm run build` are the other checks.

The words of the nine rooms are in [src/data/projects.ts](src/data/projects.ts).

## What isn't here

The page has a small part of each project: 13 of the 99 names, six hadith, five adhkar and one verse to recite. The recitations aren't in this repository. They play from Hugging Face and quranicaudio.com, so they need the network.

## Whose the rest is

The code is mine, under the [MIT licence](LICENSE). These parts are other people's:

- The letters of the verses are from the fonts of the King Fahd Complex, by way of the Quran Foundation.
- The English of the verses is Saheeh International's. The hadith are in Muhsin Khan's and Abdul Hamid Siddiqui's English.
- The recitations belong to the reciters.
- The map data is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), and the heights are from [USGS and NOAA](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- The canyon was filmed by the [National Park Service](https://www.nps.gov/grca/learn/photosmultimedia/b-roll_hd02.htm) and is in the public domain.
- The fonts are under the SIL Open Font License. [Whose they are](src/fonts/OFL.txt) lies beside them.
