"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";

type MysteryKey = "joyful" | "luminous" | "sorrowful" | "glorious";

interface MysterySet {
  key: MysteryKey;
  uk: string;
  en: string;
  daysUk: string;
  daysEn: string;
  items: { uk: string; en: string; ref: string; fruitUk: string; fruitEn: string }[];
}

const MYSTERIES: MysterySet[] = [
  {
    key: "joyful",
    uk: "Радісні таїнства",
    en: "Joyful Mysteries",
    daysUk: "Понеділок · Субота",
    daysEn: "Monday · Saturday",
    items: [
      { uk: "Благовіщення Пресвятої Богородиці", en: "The Annunciation", ref: "Лк. 1:26–38", fruitUk: "Покора", fruitEn: "Humility" },
      { uk: "Відвідини святої Єлизавети", en: "The Visitation", ref: "Лк. 1:39–56", fruitUk: "Любов до ближнього", fruitEn: "Love of Neighbor" },
      { uk: "Різдво Господа нашого Ісуса Христа", en: "The Nativity of Our Lord", ref: "Лк. 2:1–20", fruitUk: "Убогість духа", fruitEn: "Poverty of Spirit" },
      { uk: "Стрітення Господнє у храмі", en: "The Presentation in the Temple", ref: "Лк. 2:22–38", fruitUk: "Послух Богові", fruitEn: "Obedience" },
      { uk: "Віднайдення Ісуса у храмі", en: "Finding Jesus in the Temple", ref: "Лк. 2:41–52", fruitUk: "Радість єдності з Христом", fruitEn: "Joy in Finding Jesus" },
    ],
  },
  {
    key: "luminous",
    uk: "Таїнства Світла",
    en: "Luminous Mysteries",
    daysUk: "Четвер",
    daysEn: "Thursday",
    items: [
      { uk: "Хрещення Ісуса Христа в Йордані", en: "The Baptism in the Jordan", ref: "Мт. 3:13–17", fruitUk: "Відкритість на Святого Духа", fruitEn: "Openness to the Holy Spirit" },
      { uk: "Весілля в Кані Галилейській", en: "The Wedding at Cana", ref: "Йо. 2:1–11", fruitUk: "Довіра до Ісуса через Марію", fruitEn: "To Jesus through Mary" },
      { uk: "Проголошення Божого Царства", en: "Proclamation of the Kingdom", ref: "Мр. 1:14–15", fruitUk: "Навернення серця", fruitEn: "Conversion of Heart" },
      { uk: "Преображення Господнє на Таворі", en: "The Transfiguration", ref: "Лк. 9:28–36", fruitUk: "Прагнення святості", fruitEn: "Desire for Holiness" },
      { uk: "Встановлення Пресвятої Євхаристії", en: "Institution of the Holy Eucharist", ref: "Лк. 22:14–20", fruitUk: "Адорація та любов до Літургії", fruitEn: "Eucharistic Adoration" },
    ],
  },
  {
    key: "sorrowful",
    uk: "Страсні таїнства",
    en: "Sorrowful Mysteries",
    daysUk: "Вівторок · П’ятниця",
    daysEn: "Tuesday · Friday",
    items: [
      { uk: "Молитва Ісуса в Гетсиманському саду", en: "The Agony in the Garden", ref: "Мт. 26:36–46", fruitUk: "Жаль за гріхи", fruitEn: "Sorrow for Sin" },
      { uk: "Бичування Ісуса Христа", en: "The Scourging at the Pillar", ref: "Йо. 19:1", fruitUk: "Чистота серця", fruitEn: "Purity of Heart" },
      { uk: "Увінчання терням", en: "The Crowning with Thorns", ref: "Мт. 27:27–31", fruitUk: "Моральна відвага", fruitEn: "Courage" },
      { uk: "Хресна дорога на Голготу", en: "The Carrying of the Cross", ref: "Йо. 19:17", fruitUk: "Терпеливість у випробуваннях", fruitEn: "Patience" },
      { uk: "Розп’яття і смерть Ісуса на Хресті", en: "The Crucifixion and Death", ref: "Йо. 19:25–30", fruitUk: "Прощення і любов", fruitEn: "Perseverance & Forgiveness" },
    ],
  },
  {
    key: "glorious",
    uk: "Славні таїнства",
    en: "Glorious Mysteries",
    daysUk: "Середа · Неділя",
    daysEn: "Wednesday · Sunday",
    items: [
      { uk: "Славне Воскресіння Ісуса Христа", en: "The Resurrection", ref: "Мт. 28:1–10", fruitUk: "Жива віра", fruitEn: "Faith" },
      { uk: "Вознесіння Господнє на небо", en: "The Ascension", ref: "Ді. 1:6–11", fruitUk: "Надія на вічне життя", fruitEn: "Hope" },
      { uk: "Зіслання Святого Духа", en: "Descent of the Holy Spirit", ref: "Ді. 2:1–13", fruitUk: "Любов і дари Святого Духа", fruitEn: "Wisdom & Love of God" },
      { uk: "Успіння Пресвятої Богородиці", en: "The Dormition / Assumption", ref: "Од. 12:1", fruitUk: "Благодать доброї смерті", fruitEn: "Grace of a Happy Death" },
      { uk: "Увінчання Богородиці Царицею неба", en: "Coronation of the Theotokos", ref: "Од. 12:1", fruitUk: "Довіра заступництву Марії", fruitEn: "Trust in Mary's Intercession" },
    ],
  },
];

function todayMysteryKey(): MysteryKey {
  const day = new Date().getDay(); // 0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat
  if (day === 1 || day === 6) return "joyful";
  if (day === 4) return "luminous";
  if (day === 2 || day === 5) return "sorrowful";
  return "glorious";
}

export default function RosaryPage() {
  const { lang, t } = useI18n();
  const [selectedSet, setSelectedSet] = useState<MysteryKey>(() => todayMysteryKey());
  const [decadeIndex, setDecadeIndex] = useState(0); // 0..4
  const [beadIndex, setBeadIndex] = useState(0); // 0=Our Father, 1..10=Hail Mary, 11=Glory Be + Fatima

  const currentSet = useMemo(
    () => MYSTERIES.find((m) => m.key === selectedSet) || MYSTERIES[0],
    [selectedSet],
  );
  const currentMystery = currentSet.items[decadeIndex];

  const nextBead = () => {
    if (beadIndex < 11) {
      setBeadIndex(beadIndex + 1);
    } else if (decadeIndex < 4) {
      setDecadeIndex(decadeIndex + 1);
      setBeadIndex(0);
    }
  };

  const currentPrayer = useMemo(() => {
    if (beadIndex === 0) {
      return {
        label: t("Велика намистина — Отче наш", "Large Bead — Our Father"),
        text: t(
          "Отче наш, Ти, що єси на небесах, нехай святиться ім’я Твоє, нехай прийде Царство Твоє, нехай буде воля Твоя, як на небі, так і на землі. Хліб наш насущний дай нам днесь; і прости нам довги наші, як і ми прощаємо довжникам нашим; і не введи нас у спокусу, але ізбав нас від лукавого. Амінь.",
          "Our Father, Who art in heaven, hallowed be Thy name; Thy kingdom come; Thy will be done on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.",
        ),
      };
    }
    if (beadIndex >= 1 && beadIndex <= 10) {
      return {
        label: t(`Намистина ${beadIndex} з 10 — Богородице Діво`, `Bead ${beadIndex} of 10 — Rejoice, O Virgin Theotokos`),
        text: t(
          "Богородице Діво, радуйся, благодатная Маріє, Господь з Тобою. Благословенна Ти між жінками і благословенний плід лона Твого, бо Ти породила Христа Спаса, Ізбавителя душ наших.",
          "Rejoice, O Virgin Theotokos, Mary full of grace, the Lord is with you. Blessed are you among women, and blessed is the fruit of your womb, for you have borne Christ the Savior, the Redeemer of our souls.",
        ),
      };
    }
    return {
      label: t("Завершення десятка — Слава Отцю і Фатімська молитва", "End of Decade — Glory Be & Fatima Prayer"),
      text: t(
        "Слава Отцю, і Сину, і Святому Духові, і нині, і повсякчас, і на віки вічні. Амінь.\n\nО наш любий Ісусе, прости нам наші гріхи, захорони нас від пекельного вогню, провадь усі душі до неба, а особливо ті, що найбільше потребують Твого милосердя.",
        "Glory be to the Father, and to the Son, and to the Holy Spirit, now and ever, and forever. Amen.\n\nO my Jesus, forgive us our sins, save us from the fires of hell, lead all souls to heaven, especially those most in need of Thy mercy.",
      ),
    };
  }, [beadIndex, t]);

  const steps = [
    {
      num: "1",
      title: t("На Хрестику — Знак Хреста і «Вірую»", "On the Cross — Sign of the Cross & Creed"),
      desc: t(
        "Перехрестіться: «В ім’я Отця, і Сина, і Святого Духа. Амінь» і помоліться Символ віри («Вірую в єдиного Бога Отця…»).",
        "Make the Sign of the Cross and pray the Nicene Creed ('I believe in one God, the Father Almighty...').",
      ),
    },
    {
      num: "2",
      title: t("Перша велика намистина — «Отче наш»", "First Large Bead — Our Father"),
      desc: t(
        "Молимося «Отче наш» у наміренні Святішого Отця, Глави УГКЦ, нашої єпархії та миру в Україні.",
        "Pray one Our Father for the intentions of the Holy Father, the UGCC, our Eparchy, and peace in Ukraine.",
      ),
    },
    {
      num: "3",
      title: t("Три малі намистини — 3× «Богородице Діво» + «Слава Отцю»", "Three Small Beads — 3× Hail Mary + Glory Be"),
      desc: t(
        "Просимо про примноження трьох богословських чеснот: Віри, Надії та Любові. Завершуємо «Слава Отцю… І нині…».",
        "Pray three Hail Marys for an increase in Faith, Hope, and Charity, followed by Glory Be.",
      ),
    },
    {
      num: "4",
      title: t("П’ять десятків (5 Таїнств дня)", "Five Decades (5 Mysteries of the Day)"),
      desc: t(
        "Перед кожним десятком називаємо Таїнство, молимося 1× «Отче наш», 10× «Богородице Діво», «Слава Отцю» та Фатімську молитву «О наш любий Ісусе…».",
        "Announce each Mystery, pray 1 Our Father, 10 Hail Marys, 1 Glory Be, and the Fatima Prayer.",
      ),
    },
    {
      num: "5",
      title: t("Завершення Вервиці — «Достойно є» або «Під Твою милість»", "Closing — 'It is Truly Right' or 'Beneath Your Compassion'"),
      desc: t(
        "«Достойно є воістину величати блаженною Тебе, Богородицю…» або «Під Твою милість прибігаємо, Богородице Діво…».",
        "Conclude with 'It is truly right to bless you, O Theotokos...' or 'Beneath your compassion we take refuge...'.",
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          {t("ПОКРОКОВИЙ ПОСІБНИК УГКЦ", "UGCC STEP-BY-STEP GUIDE")}
        </p>
        <h1 className="font-serif-title text-3xl font-semibold text-navy md:text-4xl">
          {t("Як молитися на Вервиці", "How to Pray the Holy Rosary")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#616057]">
          {t(
            "Проста покрокова інструкція для початківців і щоденної молитви у візантійсько-українській традиції УГКЦ з інтерактивним лічильником намистин.",
            "A clear step-by-step guide in the Byzantine Ukrainian Catholic tradition with an interactive bead-by-bead prayer tracker.",
          )}
        </p>
      </div>

      {/* Step-by-step visual guide */}
      <section className="rounded-2xl border border-borderWarm bg-white p-6">
        <h2 className="font-serif-title text-2xl font-semibold text-navy">
          {t("Порядок молитви на Вервиці (5 кроків)", "Order of the Rosary (5 Steps)")}
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-5">
          {steps.map((s) => (
            <div key={s.num} className="rounded-xl border border-borderWarm bg-parchment p-4">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-navy text-xs font-bold text-goldLight">
                {s.num}
              </span>
              <h3 className="mt-3 font-serif-title text-lg font-semibold leading-snug text-navy">
                {s.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#616057]">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Rosary Bead Counter & Mystery Selector */}
      <section className="rounded-2xl border border-borderWarm bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borderWarm pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              <Sparkles className="h-3.5 w-3.5" />
              {t("ІНТЕРАКТИВНА ВЕРВИЦЯ", "INTERACTIVE ROSARY TRACKER")}
            </p>
            <h2 className="font-serif-title text-2xl font-semibold text-navy">
              {t("Оберіть Таїнства та моліться крок за кроком", "Choose Mysteries & Pray Bead by Bead")}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setDecadeIndex(0);
              setBeadIndex(0);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-borderWarm bg-parchment px-3.5 py-2 text-xs font-semibold text-navy hover:bg-elevated"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t("Почати спочатку", "Reset")}
          </button>
        </div>

        {/* Mystery Cycle Tabs */}
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {MYSTERIES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => {
                setSelectedSet(m.key);
                setDecadeIndex(0);
                setBeadIndex(0);
              }}
              className={`rounded-xl border p-3 text-left transition ${
                selectedSet === m.key
                  ? "border-navy bg-navy text-white shadow"
                  : "border-borderWarm bg-parchment/70 text-navy hover:border-navy/40"
              }`}
            >
              <p className="font-serif-title text-lg font-semibold">{lang === "uk" ? m.uk : m.en}</p>
              <p className={`text-[11px] ${selectedSet === m.key ? "text-goldLight" : "text-[#616057]"}`}>
                {lang === "uk" ? m.daysUk : m.daysEn}
              </p>
            </button>
          ))}
        </div>

        {/* Decade Selector (1..5) */}
        <div className="mt-5 flex flex-wrap gap-2">
          {currentSet.items.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setDecadeIndex(idx);
                setBeadIndex(0);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                decadeIndex === idx
                  ? "bg-gold text-white"
                  : "border border-borderWarm bg-parchment text-navy hover:bg-elevated"
              }`}
            >
              {idx + 1}. {lang === "uk" ? item.uk : item.en}
            </button>
          ))}
        </div>

        {/* Current Mystery Card + Bead Row */}
        <div className="mt-5 rounded-2xl border border-borderWarm bg-parchment p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                {t(`Десяток ${decadeIndex + 1} з 5`, `Decade ${decadeIndex + 1} of 5`)} · {currentMystery.ref}
              </p>
              <h3 className="font-serif-title text-2xl font-semibold text-navy">
                {lang === "uk" ? currentMystery.uk : currentMystery.en}
              </h3>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-navy">
              {t("Плід таїнства:", "Fruit:")} <strong>{lang === "uk" ? currentMystery.fruitUk : currentMystery.fruitEn}</strong>
            </span>
          </div>

          {/* 12 Interactive Beads (0=Our Father, 1..10=Hail Mary, 11=Glory Be) */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {Array.from({ length: 12 }, (_, idx) => {
              const isLarge = idx === 0 || idx === 11;
              const done = idx < beadIndex;
              const active = idx === beadIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setBeadIndex(idx)}
                  aria-label={`Bead ${idx}`}
                  className={`flex items-center justify-center rounded-full border font-semibold transition ${
                    isLarge ? "h-10 w-10 text-xs" : "h-8 w-8 text-[11px]"
                  } ${
                    active
                      ? "scale-110 border-navy bg-navy text-goldLight shadow"
                      : done
                        ? "border-gold bg-gold text-white"
                        : "border-borderWarm bg-white text-navy hover:border-navy/40"
                  }`}
                >
                  {idx === 0 ? "О" : idx === 11 ? "С" : idx}
                </button>
              );
            })}
          </div>

          {/* Active Bead Prayer Text */}
          <div className="mt-5 rounded-xl border border-borderWarm bg-white p-5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gold">
              <BookOpen className="h-4 w-4" />
              {currentPrayer.label}
            </p>
            <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-[#202020]">
              {currentPrayer.text}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={nextBead}
                className="inline-flex items-center gap-2 rounded-lg bg-navy px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-navyLight"
              >
                <CheckCircle2 className="h-4 w-4 text-goldLight" />
                {decadeIndex === 4 && beadIndex === 11
                  ? t("Вервицю завершено — Слава Богу!", "Rosary Complete — Glory to God!")
                  : t("Наступна намистина →", "Next Bead →")}
              </button>
              <span className="text-xs text-[#616057]">
                {t("Прогрес:", "Progress:")} {decadeIndex * 12 + beadIndex + 1} / 60
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
