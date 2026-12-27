// Sahih Muslim 1631, copied from sunnah.com: the narrator's name through the closing quotation mark, with the
// page's own directional marks left in place.
const HADITH = `عَنْ أَبِي هُرَيْرَةَ، أَنَّ رَسُولَ اللَّهِ صلى الله عليه وسلم قَالَ ‏"‏ إِذَا مَاتَ الإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلاَّ مِنْ ثَلاَثَةٍ إِلاَّ مِنْ صَدَقَةٍ جَارِيَةٍ أَوْ عِلْمٍ يُنْتَفَعُ بِهِ أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ ‏"‏`;
// A quotation mark stays on the line of its word.
const MARKS = /(\u200f"\u200f \S+|\S+ \u200f"\u200f$)/;

export function Bottom() {
  return (
    <footer className="bottom">
      <figure>
        <blockquote>
          <p lang="ar" dir="rtl">
            {HADITH.split(MARKS).map((part, i) => (i % 2 ? <span key={i} className="glued">{part}</span> : part))}
          </p>
          <p>
            Abu Huraira (Allah be pleased with him) reported Allah’s Messenger (<span lang="ar" dir="rtl" className="honorific">ﷺ</span>) as saying:
            When a man dies, his acts come to an end, but three, recurring charity, or knowledge (by which people) benefit, or a pious child, who
            prays for him (for the deceased).
          </p>
        </blockquote>
        <figcaption>
          <a href="https://sunnah.com/muslim:1631">Sahih Muslim 1631</a>, English from sunnah.com
        </figcaption>
      </figure>
      <div>
        <p>
          All nine are free and have no advertisements. Only the videos need an account, a free one at Pexels, where their footage comes from. The
          code is open under the MIT licence, and so is <a href="https://github.com/Abdalla-Eldoumani/my-islamic-portfolio">this page’s</a>, so you
          can use it, change it and make something better.
        </p>
        <p>
          I’m <a href="https://abdallaeldoumani.com">Abdalla Eldoumani</a>. If you find a mistake in any of them, please{" "}
          <a href="https://github.com/Abdalla-Eldoumani">tell me</a>.
        </p>
      </div>
    </footer>
  );
}

