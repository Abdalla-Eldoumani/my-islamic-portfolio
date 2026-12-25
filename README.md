# My Islamic portfolio

One page with my nine Islamic software projects. Each one gets a plate that says what it's for, gives three figures about it, and says where its religious text comes from.

![The title page of the catalogue, with the basmala over the heading and the contents list](src/app/opengraph-image.png)

It's at https://my-islamic-portfolio.vercel.app

## Checking the figures

I wrote the seerah plate on October 10, changed that project three hours later, and the plate was wrong. So a script counts them now:

```bash
npm run figures
```

```
22 figures checked on 9 plates, 0 out of date
```

It reads the projects' own files on GitHub and counts the lessons, questions, events, passages, cities and ayahs. A speed or a sound level can't be counted, so for those it checks that the project's docs still say the number. It exits 1 and names the plate when something is off. GitHub runs it on every push and every Monday.

The number of reciters in the browser extension comes from live catalogues, so the script leaves that one alone.

## Running it

You need Node 22.6 or newer.

```bash
git clone https://github.com/Abdalla-Eldoumani/my-islamic-portfolio.git
cd my-islamic-portfolio
npm ci
npm run dev
```

Then open http://localhost:3000. `npm run lint`, `npm run typecheck` and `npm run build` are the other checks.

## Changing a plate

Everything a plate says is in [src/data/projects.ts](src/data/projects.ts), in the order of the plates. The page is static, and it reads fine without JavaScript. The Arabic in it is typed into the source once and nothing generates any.

The pictures come from the live sites, so after a project changes its look, take its picture again:

```bash
node scripts/capture-screenshots.mjs --only seerah
```

That needs Playwright, which the site itself doesn't use. The top of the [script](scripts/capture-screenshots.mjs) says how to point it at a copy you already have. The extension, the prayer widget, Sukoon and the video tool have no site to photograph, so their pictures are put together from their own screenshots.

## License

[MIT](LICENSE)
