// Everything the page says about the nine projects, in the order of the rooms. scripts/check-figures.mjs
// compares the numbers in it with the projects' own files.

export interface Link {
  label: string;
  href: string;
}

export interface Project {
  id: string;
  name: string;
  arabic: string;
  /** What somebody would come to it for, in the list at the top. A phone shows the first part. */
  need: [first: string, rest?: string];
  /** What it does. */
  says: string;
  links: Link[];
  /** Where its text comes from, and who hasn't looked at it yet. */
  sources: string;
}

const code = (repo: string): Link => ({ label: "Code", href: `https://github.com/Abdalla-Eldoumani/${repo}` });

export const projects: Project[] = [
  {
    id: "noor-guide",
    name: "Noor Guide",
    arabic: "نور",
    need: ["first lessons", ", for somebody new to Islam"],
    says: "First lessons in Islam for new Muslims, and for anyone who wants to know what Muslims believe. There are 51 in nine parts, and each part has the light of its own hour. In English, Arabic and French.",
    links: [{ label: "Open Noor Guide", href: "https://noor-guide-dusky.vercel.app" }, code("noor-guide")],
    sources:
      "Every verse and hadith links to its page on quran.com or sunnah.com. The 115 rulings were compared with books of fiqh, and each names the page. No scholar has reviewed them yet, so the lessons send you to an imam or a teacher.",
  },
  {
    id: "tajweed-trainer",
    name: "Tajweed Trainer",
    arabic: "معلّم التجويد",
    need: ["reciting the Qur’an", " properly"],
    says: "Teaches you to recite the Qur’an properly. The words under the letters say what to do with them, here and on all 604 pages of its mushaf. It has nine lessons, 276 questions and 41 reciters.",
    links: [{ label: "Open Tajweed Trainer", href: "https://tajweedtrainer.vercel.app" }, code("tajweed-trainer")],
    sources:
      "The letters and their colours are the King Fahd Complex’s, through the Quran Foundation, and follow Hafs ‘an ‘Asim. Every rule was compared with a printed tajweed mushaf and books on tajweed, and each lesson names them. No teacher has checked them yet.",
  },
  {
    id: "salaat-widget",
    name: "Salaat Widget",
    arabic: "أداة مواقيت الصلاة",
    need: ["the five prayers", ", on the edge of your screen"],
    says: "Sits on the edge of your computer’s screen and shows the five prayers on today’s sky, from midnight to midnight. It counts down to the next one and plays the adhan you choose. For Windows, macOS and Linux.",
    links: [{ label: "Download it", href: "https://github.com/Abdalla-Eldoumani/salaat-widget/releases/latest" }, code("salaat-widget")],
    sources:
      "The times are worked out on your own computer, by the method your country uses. They were compared with AlAdhan’s timetable, and Asr with two astronomy libraries as well.",
  },
  {
    id: "seerah",
    name: "Noor al-Seerah",
    arabic: "نور السيرة",
    need: ["the life of the Prophet ﷺ", ", on the land where it happened"],
    says: "The life of the Prophet ﷺ in 49 events, on the land where they happened. This is the road of the Hijrah, from Makkah to Madinah.",
    links: [{ label: "Open Noor al-Seerah", href: "https://noor-al-seerah.vercel.app" }, code("seerah")],
    sources:
      "The road joins the stops in Ibn Ishaq’s list whose places are known. They passed below Usfan and Amaj, on the side of the sea, and didn’t go through them. Every account on the site was compared with the books of seerah it names. No scholar has reviewed it yet.",
  },
  {
    id: "asmaa",
    name: "Asmaa",
    arabic: "أسماء",
    need: ["the 99 names of Allah", ", to learn and to study"],
    says: "The 99 names of Allah, each on its own sheet of marbled paper, with its meaning and what the scholars say about it. You can study them and take a quiz, in English, Arabic and French.",
    links: [{ label: "Open Asmaa", href: "https://asmaa-alpha.vercel.app" }, code("asmaa")],
    sources:
      "The names follow the list in at-Tirmidhi 3507, which al-Albani graded da’if, with al-Ahad added. Every meaning is my wording of what a scholar says in his book, and the site links the page. It also says whether a name stands in the Qur’an, in a hadith or only in that list.",
  },
  {
    id: "islam-extension",
    name: "Qur’an & Sunnah Companion",
    arabic: "رفيق القرآن والسنة",
    need: ["a hadith", " or a dhikr, in your browser"],
    says: "A browser extension the size of a pocket book. It opens on a hadith or on one of 28 adhkar, plays the Qur’an, and can remind you to make dhikr. In English, French and Arabic.",
    links: [
      {
        label: "Add it to Chrome",
        href: "https://chromewebstore.google.com/detail/quran-sunnah-companion/okkohadnmodfaienacdlfaledjblcbka",
      },
      code("islam-extension"),
    ],
    sources:
      "The hadith are from Sahih al-Bukhari and Sahih Muslim, and the number is a link to sunnah.com. Every page says whose translation it is, and a dhikr from another collection says how al-Albani graded it.",
  },
  {
    id: "sukoon",
    name: "Sukoon",
    arabic: "سكون",
    need: ["a lecture without music", " under it"],
    says: "Takes the music out of a lecture, a recitation or a family video and keeps the voices. It runs on your own computer, and what you give it stays there.",
    links: [{ label: "How to install it", href: "https://github.com/Abdalla-Eldoumani/sukoon#install" }, code("sukoon")],
    sources:
      "The strip is its own test recording, somebody reading over a beat. It’s silent here, because half of it is music. The two models that tell voice from music are other people’s, Kimberley Jensen’s and the Ultimate Vocal Remover team’s. A little music can stay under a voice, so listen before you rely on it.",
  },
  {
    id: "maqra",
    name: "Maqra",
    arabic: "مَقْرَأ",
    need: ["recitations", ", for an app you’re building"],
    says: "A copy of everyayah.com, the Qur’an read verse by verse by 43 reciters, for anybody building an app that plays it. Press a name to hear this verse in that voice.",
    links: [{ label: "The recordings", href: "https://huggingface.co/maqra-project" }, code("maqra")],
    sources:
      "The recordings belong to the reciters. everyayah.com collected them and publishes no licence, so keep them free of charge and unchanged. Each of the 499,631 files has a checksum, and 503 wrong ones are listed with what they really hold.",
  },
  {
    id: "quran-content",
    name: "Quran Verse Videos",
    arabic: "فيديوهات آيات القرآن",
    need: ["videos of verses", ", made from a recitation"],
    says: "Makes videos like this one. Each word lights up as it’s recited, over footage of a landscape. It’s a Python program, and it knows all 6,236 ayahs, in 1,282 passages.",
    links: [code("quran-content")],
    sources:
      "The letters are the ones of the Madinah mushaf, and the text comes from quran.com. The recitations are from AlQuran Cloud.",
  },
];
