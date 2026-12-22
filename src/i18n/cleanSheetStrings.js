/**
 * Everything Clean Sheet says, in English, French and Arabic. translations.js
 * serves it as `t.cleanSheet`.
 *
 * The tables are English in every language, headers included, and
 * src/lib/cleanSheetTables.js says why. So a French or Arabic sentence about a
 * column calls it by the header on screen, and `tables` says what the less
 * obvious headers mean. The game keeps its name everywhere, as ALX Pace does.
 *
 * `why` has a sentence for every kind of mistake in every table, made from the
 * values the mistake carries (`say`). `tips` says what the formula beside it
 * does; the three without a formula are whole sentences.
 */

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`
// French counts zero in the singular too: "0 trouvée".
const frCount = (n, one, many) => `${n} ${n < 2 ? one : many}`

/*
  A left-to-right run inside an Arabic sentence. Without it the sentence's own
  direction moves a sign or an operator to the wrong end: "-450" reads "450-",
  and "=MAX(D2:D7)" loses its "=". An isolate (U+2066 … U+2069) changes nothing
  else.
*/
const ltr = (text) => `\u2066${text}\u2069`
const arMisses = (n) =>
  n === 1 ? 'محاولة خاطئة واحدة' : n === 2 ? 'محاولتين خاطئتين' : `${n} محاولات خاطئة`

/** The months whose 31st gets planted, by the short name the tables use. */
const MONTHS = {
  en: { Apr: 'April', Jun: 'June', Sep: 'September', Nov: 'November' },
  fr: { Apr: 'Avril', Jun: 'Juin', Sep: 'Septembre', Nov: 'Novembre' },
  ar: { Apr: 'أبريل', Jun: 'يونيو', Sep: 'سبتمبر', Nov: 'نوفمبر' },
}

/* ---------- sentences several tables share ---------- */

const EN = {
  letterO: () =>
    'That’s the letter O, not a zero, so the sheet reads it as text. The clue: it sits on the left of its cell.',
  word: ({ wrong }) =>
    `“${wrong}” is a word, not a number, so a SUM would skip it. Text sits on the left of a cell, numbers on the right.`,
}
const FR = {
  letterO: () =>
    'C’est la lettre O, pas un zéro\u00a0: la feuille y lit du texte. L’indice\u00a0: elle est à gauche de sa cellule.',
  word: ({ wrong }) =>
    `«\u00a0${wrong}\u00a0» est un mot, pas un nombre\u00a0: SUM l’ignorerait. Le texte se place à gauche de la cellule, les nombres à droite.`,
}
const AR = {
  letterO: () => 'هذا حرف O وليس صفرًا، فيقرؤه الجدول كنص. الدليل: يظهر على يسار الخلية.',
  word: ({ wrong }) =>
    `«${ltr(wrong)}» كلمة وليست رقمًا، فلن تجمعها ${ltr('SUM')}. النص يظهر على يسار الخلية، والأرقام على يمينها.`,
}

export const cleanSheetStrings = {
  en: {
    // The status card's row
    invite: 'Spot today’s 3 mistakes',
    soFar: (found) => `${found} of 3 found so far`,
    doneClean: 'You kept a clean sheet today',
    done: (found) => `${found} of 3 found today`,
    play: 'Play',
    resume: 'Continue',
    view: 'View',

    // The game
    intro: 'Find 3 mistakes before you miss 3 times.',
    sheet: (n) => `Sheet ${n}`,
    levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
    practice: 'Practice',
    close: 'Close',
    found: (n) => `${n} found`,
    missed: (n) => count(n, 'miss', 'misses'),
    prompt: 'Tap a cell that looks wrong, then flag it.',
    flagIt: 'Flag it',
    flag: (at) => `Flag ${at}`,
    empty: 'empty',
    caught: (at) => `Good catch: ${at}`,
    already: (at) => `${at}: already caught`,
    fine: (at) => `${at} is fine`,
    firstMiss: 'That’s one miss. Two more and it’s over.',
    secondMiss: 'That’s two misses. One more and it’s over.',
    checked: 'You’ve checked this one already.',
    endClean: 'You kept a clean sheet!',
    endAll: (missed) => `All three found, with ${missed === 1 ? 'one miss' : 'two misses'}`,
    endOver: (found) => `It’s over: you found ${found} of 3`,
    whatsApp: 'Share on WhatsApp',
    copy: 'Copy result',
    copied: 'Copied',
    copyByHand: 'Selected, now copy it',
    shareClean: 'Kept a clean sheet!',
    shareScore: (found, missed) => `${found} of 3 found, ${count(missed, 'miss', 'misses')}`,
    tomorrow: 'Everyone gets this same sheet today. The next one comes at midnight.',
    another: 'Another one',
    today: 'Today’s sheet',
    row: (n) => `Row ${n}`,
    both: (a, b) => `${a} and ${b}`,
    wasFound: 'found',
    wasMissed: 'missed',
    practiceTitle: 'Practice tables',
    practiceNote: 'A fresh one every time. They don’t change your record.',
    recordTitle: 'Your record',
    recordNote: 'Miss a day and you lose nothing.',
    record: { played: 'Sheets played', clean: 'Clean sheets', found: 'Mistakes caught' },
    foot: 'The daily sheet is easiest on Monday and hardest on Sunday. The names and numbers in the tables are made up.',

    // What a screen reader hears of a cell, after its address, header and value
    onTheLeft: 'aligned left',
    state: {
      hit: 'mistake found',
      near: 'part of a mistake you found',
      lost: 'a mistake you missed',
      nearLost: 'part of a mistake you missed',
      miss: 'nothing wrong here',
    },

    tables: {
      momo: { name: 'Mobile money, Kenya', note: 'Dates are day/month/year.' },
      market: { name: 'Market day, Kumasi (cedis)', note: 'Total = Kg × Price.' },
      rides: { name: 'Boda rides, Kampala (USh)', note: '24-hour clock, all on one day.' },
      weather: { name: 'Weather log, Addis Ababa', note: 'One row for each day.' },
      register: { name: 'School register, Dakar', note: 'Enrolled = Present + Absent.' },
      league: {
        name: 'Five-a-side table, Lagos',
        note: 'Played, won, drawn, lost. A win is 3 points, a draw is 1.',
      },
    },

    why: {
      momo: {
        blank: ({ at }) => `${at} is empty. Don’t guess: ask whoever recorded the transfer.`,
        minus: ({ value }) => `Nobody can send minus KSh ${value}.`,
        scale: ({ wrong, right }) =>
          `KSh ${wrong}, when the other transfers are under 5000. It’s probably ${right} with two extra zeros.`,
        spelling: ({ wrong, right }) =>
          `“${wrong}” is ${right} with two letters swapped. A summary would count it as a separate town.`,
        duplicate: ({ value, a, b }) =>
          `${value} appears twice, in ${a} and ${b}. Every transfer needs its own reference.`,
        year: () =>
          'The other dates are in 2026. This one says 62, which is 26 with the digits swapped.',
        date: ({ month }) =>
          `${MONTHS.en[month]} has 30 days, so this date doesn’t exist. It’s stored as text, which is why it sits on the left.`,
        letterO: EN.letterO,
      },
      market: {
        blank: ({ at, right }) =>
          `${at} is empty. Total ÷ Price says ${right}, but check before you fill it in.`,
        minus: ({ value }) => `Nobody can sell minus ${value} kg.`,
        word: EN.word,
        unit: ({ wrong }) =>
          `“${wrong}” mixes a number with its unit, so the sheet reads it as text. The header already says Kg.`,
        duplicate: ({ a, b, value }) =>
          `Rows ${a} and ${b} are identical, so ${value.toLowerCase()} would be counted twice.`,
        sum: ({ kg, price, right, wrong }) =>
          `${kg} × ${price} is ${right}, not ${wrong}. Two digits got swapped.`,
        letterO: EN.letterO,
      },
      rides: {
        blank: ({ at }) =>
          `${at} is empty. Without it, nobody can work out how long the ride took.`,
        minus: ({ value }) => `A fare can’t be minus USh ${value}.`,
        scale: ({ wrong, right }) =>
          `USh ${wrong} for one ride, when the others cost under 10000. It’s probably ${right} with two extra zeros.`,
        time: ({ wrong }) => `An hour has 60 minutes, so there’s no such time as ${wrong}.`,
        morning: ({ left, wrong, right }) =>
          `This ride left at ${left} and arrived at ${wrong}, hours before it set off. It’s probably ${right}.`,
        order: ({ minutes }) =>
          `This ride arrives ${minutes} minutes before it leaves. The two times are swapped.`,
        letterO: EN.letterO,
      },
      weather: {
        blank: ({ at }) =>
          `${at} is empty. Empty isn’t zero: it could mean no rain, or that nobody checked.`,
        minus: ({ value }) => `There’s no such thing as minus ${value} mm of rain.`,
        scale: ({ wrong, right }) =>
          `${wrong} °C is oven heat. It’s probably ${right} with an extra zero.`,
        fahrenheit: ({ wrong, right }) =>
          `No weather station has ever logged ${wrong} °C. It’s probably in Fahrenheit: ${wrong} °F is about ${right} °C.`,
        swapped: ({ low, high }) =>
          `The low (${low}) is higher than the high (${high}). The two are swapped.`,
        duplicate: ({ value, right }) => `${value} appears twice, and ${right} is missing.`,
        date: ({ month, right }) => `${MONTHS.en[month]} has 30 days, so this should be ${right}.`,
        letterO: EN.letterO,
      },
      register: {
        blank: ({ at, right }) =>
          `${at} is empty. Enrolled minus Absent says ${right}, but check the register.`,
        minus: ({ value }) => `A class can’t have minus ${count(value, 'pupil', 'pupils')} away.`,
        word: EN.word,
        over: ({ wrong, enrolled }) => `${wrong} pupils present in a class of ${enrolled}.`,
        duplicate: ({ value, a, b }) =>
          `${value} is on the register twice, in ${a} and ${b}. One of them is another class.`,
        sum: ({ present, absent, sum, enrolled }) =>
          `${present} present and ${absent} absent makes ${sum}, but ${enrolled} are enrolled.`,
        letterO: EN.letterO,
      },
      league: {
        blank: ({ at, right }) =>
          `${at} is empty. Matches played, minus wins and draws, says ${right}.`,
        minus: ({ value }) => `A team can’t lose minus ${count(value, 'match', 'matches')}.`,
        word: EN.word,
        over: ({ wrong, played, right }) =>
          `${wrong} wins from ${played} matches. It’s probably ${right} with an extra 1 in front.`,
        duplicate: ({ value }) =>
          `${value} are in the table twice, so one of these rows belongs to another team.`,
        points: ({ won, drawn, right, wrong }) =>
          `${count(won, 'win', 'wins')} at 3 points and ${count(drawn, 'draw', 'draws')} at 1 makes ${right} points, not ${wrong}.`,
        sum: ({ won, drawn, lost, sum, played }) =>
          `${won} won, ${drawn} drawn and ${lost} lost makes ${sum} matches, but they played ${played}.`,
      },
    },

    tips: {
      countEmpty: 'counts the empty cells',
      countNegative: 'counts the numbers below zero',
      isNumber: 'checks for a real number',
      countValue: 'counts how often a value appears',
      countSpelling: 'counts how often a spelling appears',
      biggest: 'shows the biggest value',
      arrivesFirst: 'spots an arrival before a departure',
      lowAboveHigh: 'spots a low above its high',
      moreThanEnrolled: 'spots more present than enrolled',
      moreThanPlayed: 'spots more wins than matches',
      totalAgain: 'works the total out again',
      pointsAgain: 'works the points out again',
      matchEnrolled: 'should match the number enrolled',
      matchPlayed: 'should match the number played',
      sortDates: 'Sort the column by date and the odd year jumps to one end.',
      onlyDates: 'Set the column to accept only real dates, with data validation.',
      onlyTimes:
        'Set the column to accept only times from 00:00 to 23:59, with data validation.',
    },
    gives: (value) => `Here it gives ${value}.`,
  },

  fr: {
    invite: 'Trouve les 3 erreurs du jour',
    soFar: (found) => `${frCount(found, 'trouvée', 'trouvées')} sur 3 pour l’instant`,
    doneClean: 'Cage inviolée aujourd’hui\u202f!',
    done: (found) => `${frCount(found, 'trouvée', 'trouvées')} sur 3 aujourd’hui`,
    play: 'Jouer',
    resume: 'Continuer',
    view: 'Voir',

    intro: 'Trouve les 3 erreurs avant de te tromper 3 fois.',
    sheet: (n) => `Feuille ${n}`,
    levels: { easy: 'Facile', medium: 'Moyen', hard: 'Difficile' },
    practice: 'Entraînement',
    close: 'Fermer',
    found: (n) => frCount(n, 'trouvée', 'trouvées'),
    missed: (n) => frCount(n, 'raté', 'ratés'),
    prompt: 'Touche une cellule qui te semble fausse, puis signale-la.',
    flagIt: 'Signaler',
    flag: (at) => `Signaler ${at}`,
    empty: 'vide',
    caught: (at) => `Bien vu\u00a0: ${at}`,
    already: (at) => `${at}\u00a0: déjà trouvée`,
    fine: (at) => `${at} est correcte`,
    firstMiss: 'Premier raté. Encore deux et c’est fini.',
    secondMiss: 'Deuxième raté. Encore un et c’est fini.',
    checked: 'Tu as déjà vérifié cette cellule.',
    endClean: 'Tu as gardé ta cage inviolée\u202f!',
    endAll: (missed) => `Les trois trouvées, avec ${missed === 1 ? 'un raté' : 'deux ratés'}`,
    endOver: (found) => `C’est fini\u00a0: ${frCount(found, 'trouvée', 'trouvées')} sur 3`,
    whatsApp: 'Partager sur WhatsApp',
    copy: 'Copier le résultat',
    copied: 'Copié',
    copyByHand: 'Sélectionné, copie-le',
    shareClean: 'Cage inviolée\u202f!',
    shareScore: (found, missed) =>
      `${frCount(found, 'trouvée', 'trouvées')} sur 3, ${frCount(missed, 'raté', 'ratés')}`,
    tomorrow: 'Tout le monde a cette même feuille aujourd’hui. La prochaine arrive à minuit.',
    another: 'Un autre',
    today: 'Feuille du jour',
    row: (n) => `Ligne ${n}`,
    both: (a, b) => `${a} et ${b}`,
    wasFound: 'trouvée',
    wasMissed: 'manquée',
    practiceTitle: 'Tableaux d’entraînement',
    practiceNote: 'Un nouveau à chaque fois. Ils ne changent pas ton bilan.',
    recordTitle: 'Ton bilan',
    recordNote: 'Si tu sautes un jour, tu ne perds rien.',
    record: { played: 'Feuilles jouées', clean: 'Cages inviolées', found: 'Erreurs trouvées' },
    foot: 'La feuille du jour est la plus facile le lundi et la plus difficile le dimanche. Les noms et les chiffres des tableaux sont inventés. Les formules sont en anglais\u00a0: SOMME y devient SUM.',

    onTheLeft: 'alignée à gauche',
    state: {
      hit: 'erreur trouvée',
      near: 'fait partie d’une erreur trouvée',
      lost: 'erreur manquée',
      nearLost: 'fait partie d’une erreur manquée',
      miss: 'rien de faux ici',
    },

    tables: {
      momo: { name: 'Mobile money, Kenya', note: 'Town = ville. Dates\u00a0: jour/mois/année.' },
      market: {
        name: 'Jour de marché, Kumasi (cedis)',
        note: 'Total = Kg × Price (le prix).',
      },
      rides: {
        name: 'Courses en boda, Kampala (USh)',
        note: 'Left = départ, Arrived = arrivée, le même jour.',
      },
      weather: {
        name: 'Relevé météo, Addis-Abeba',
        note: 'Une ligne par jour. High = maximum, Low = minimum.',
      },
      register: {
        name: 'Registre d’école, Dakar',
        note: 'Enrolled (les inscrits) = Present + Absent.',
      },
      league: {
        name: 'Foot à cinq, Lagos',
        note: 'P joués, W gagnés, D nuls, L perdus. W = 3 points, D = 1.',
      },
    },

    why: {
      momo: {
        blank: ({ at }) =>
          `${at} est vide. Ne devine pas\u00a0: demande à la personne qui a noté le transfert.`,
        minus: ({ value }) => `On ne peut pas envoyer un montant négatif\u00a0: -${value}.`,
        scale: ({ wrong, right }) =>
          `KSh ${wrong}, alors que les autres transferts sont sous 5000. C’est sans doute ${right} avec deux zéros de trop.`,
        spelling: ({ wrong, right }) =>
          `«\u00a0${wrong}\u00a0», c’est ${right} avec deux lettres inversées. Un résumé en ferait une autre ville.`,
        duplicate: ({ value, a, b }) =>
          `${value} apparaît deux fois, en ${a} et en ${b}. Chaque transfert a sa propre référence.`,
        year: () =>
          'Les autres dates sont en 2026. Celle-ci dit 62, c’est-à-dire 26 avec les chiffres inversés.',
        date: ({ month }) =>
          `${MONTHS.fr[month]} a 30 jours, donc cette date n’existe pas. Elle est stockée comme du texte, d’où sa place à gauche.`,
        letterO: FR.letterO,
      },
      market: {
        blank: ({ at, right }) =>
          `${at} est vide. Total ÷ Price donne ${right}, mais vérifie avant de la remplir.`,
        minus: ({ value }) => `On ne peut pas vendre -${value} kg.`,
        word: FR.word,
        unit: ({ wrong }) =>
          `«\u00a0${wrong}\u00a0» mélange un nombre et son unité\u00a0: la feuille y lit du texte. L’en-tête dit déjà Kg.`,
        duplicate: ({ a, b, value }) =>
          `Les lignes ${a} et ${b} sont identiques\u00a0: «\u00a0${value}\u00a0» serait compté deux fois.`,
        sum: ({ kg, price, right, wrong }) =>
          `${kg} × ${price} = ${right}, pas ${wrong}. Deux chiffres ont été inversés.`,
        letterO: FR.letterO,
      },
      rides: {
        blank: ({ at }) =>
          `${at} est vide. Sans elle, impossible de calculer la durée de la course.`,
        minus: ({ value }) => `Le prix d’une course ne peut pas être négatif\u00a0: -${value}.`,
        scale: ({ wrong, right }) =>
          `USh ${wrong} pour une course, alors que les autres coûtent moins de 10000. C’est sans doute ${right} avec deux zéros de trop.`,
        time: ({ wrong }) => `Une heure a 60 minutes\u00a0: ${wrong} n’existe pas.`,
        morning: ({ left, wrong, right }) =>
          `Cette course part à ${left} et arrive à ${wrong}, des heures avant son départ. C’est sans doute ${right}.`,
        order: ({ minutes }) =>
          `Cette course arrive ${minutes} minutes avant de partir. Les deux heures sont inversées.`,
        letterO: FR.letterO,
      },
      weather: {
        blank: ({ at }) =>
          `${at} est vide. Vide ne veut pas dire zéro\u00a0: pas de pluie, ou bien personne n’a relevé.`,
        minus: ({ value }) => `Il ne peut pas tomber -${value} mm de pluie.`,
        scale: ({ wrong, right }) =>
          `${wrong}\u00a0°C, c’est la chaleur d’un four. C’est sans doute ${right} avec un zéro de trop.`,
        fahrenheit: ({ wrong, right }) =>
          `Aucune station météo n’a jamais relevé ${wrong}\u00a0°C. C’est sans doute en Fahrenheit\u00a0: ${wrong}\u00a0°F font environ ${right}\u00a0°C.`,
        swapped: ({ low, high }) =>
          `Le minimum (${low}) dépasse le maximum (${high}). Les deux sont inversés.`,
        duplicate: ({ value, right }) => `${value} apparaît deux fois, et ${right} manque.`,
        date: ({ month, right }) =>
          `${MONTHS.fr[month]} a 30 jours\u00a0: ce devrait être ${right}.`,
        letterO: FR.letterO,
      },
      register: {
        blank: ({ at, right }) =>
          `${at} est vide. Enrolled moins Absent donne ${right}, mais vérifie dans le registre.`,
        minus: ({ value }) => `Le nombre d’absents ne peut pas être négatif\u00a0: -${value}.`,
        word: FR.word,
        over: ({ wrong, enrolled }) =>
          `${wrong} élèves présents dans une classe de ${enrolled}.`,
        duplicate: ({ value, a, b }) =>
          `${value} est deux fois dans le registre, en ${a} et en ${b}. L’une des deux est une autre classe.`,
        sum: ({ present, absent, sum, enrolled }) =>
          `${present} présents et ${frCount(absent, 'absent', 'absents')} font ${sum}, mais la classe compte ${enrolled} inscrits.`,
        letterO: FR.letterO,
      },
      league: {
        blank: ({ at, right }) =>
          `${at} est vide. Les matchs joués, moins les victoires et les nuls, donnent ${right}.`,
        minus: ({ value }) =>
          `Une équipe ne peut pas perdre -${value} ${value === 1 ? 'match' : 'matchs'}.`,
        word: FR.word,
        over: ({ wrong, played, right }) =>
          `${wrong} victoires en ${played} matchs. C’est sans doute ${right} avec un 1 de trop devant.`,
        duplicate: ({ value }) =>
          `${value} est deux fois dans le classement\u00a0: l’une des deux lignes est une autre équipe.`,
        points: ({ won, drawn, right, wrong }) =>
          `${frCount(won, 'victoire', 'victoires')} à 3 points et ${frCount(drawn, 'nul', 'nuls')} à 1 font ${right} points, pas ${wrong}.`,
        sum: ({ won, drawn, lost, sum, played }) =>
          `${frCount(won, 'gagné', 'gagnés')}, ${frCount(drawn, 'nul', 'nuls')} et ${frCount(lost, 'perdu', 'perdus')} font ${sum} matchs, mais l’équipe en a joué ${played}.`,
      },
    },

    tips: {
      countEmpty: 'compte les cellules vides',
      countNegative: 'compte les nombres négatifs',
      isNumber: 'vérifie que c’est bien un nombre',
      countValue: 'compte combien de fois une valeur apparaît',
      countSpelling: 'compte combien de fois une orthographe apparaît',
      biggest: 'montre la plus grande valeur',
      arrivesFirst: 'repère une arrivée avant le départ',
      lowAboveHigh: 'repère un minimum au-dessus du maximum',
      moreThanEnrolled: 'repère plus de présents que d’inscrits',
      moreThanPlayed: 'repère plus de victoires que de matchs',
      totalAgain: 'recalcule le total',
      pointsAgain: 'recalcule les points',
      matchEnrolled: 'devrait donner le nombre d’inscrits',
      matchPlayed: 'devrait donner le nombre de matchs joués',
      sortDates: 'Trie la colonne par date\u00a0: l’année bizarre se retrouve à une extrémité.',
      onlyDates:
        'Avec la validation des données, n’accepte que de vraies dates dans la colonne.',
      onlyTimes:
        'Avec la validation des données, n’accepte que des heures de 00:00 à 23:59 dans la colonne.',
    },
    gives: (value) => `Ici, elle donne ${value}.`,
  },

  ar: {
    invite: 'اكتشف أخطاء اليوم الثلاثة',
    soFar: (found) => `وجدت ${found} من 3 حتى الآن`,
    doneClean: 'حافظت على نظافة شباكك اليوم',
    done: (found) => `وجدت ${found} من 3 اليوم`,
    play: 'العب',
    resume: 'تابع',
    view: 'عرض',

    intro: 'اعثر على الأخطاء الثلاثة قبل أن تخطئ 3 مرات.',
    sheet: (n) => `الورقة ${n}`,
    levels: { easy: 'سهل', medium: 'متوسط', hard: 'صعب' },
    practice: 'تمرين',
    close: 'إغلاق',
    found: (n) => `وجدت: ${n}`,
    missed: (n) => `أخطأت: ${n}`,
    prompt: 'اضغط على خلية تبدو خاطئة، ثم علّمها.',
    flagIt: 'علّمها',
    flag: (at) => `علّم ${ltr(at)}`,
    empty: 'فارغة',
    caught: (at) => `أحسنت: ${ltr(at)}`,
    already: (at) => `${ltr(at)}: وجدتها من قبل`,
    fine: (at) => `${ltr(at)} سليمة`,
    firstMiss: 'هذه محاولتك الخاطئة الأولى. تنتهي اللعبة عند الثالثة.',
    secondMiss: 'هذه محاولتك الخاطئة الثانية. تنتهي اللعبة عند الثالثة.',
    checked: 'سبق أن تحقّقت من هذه الخلية.',
    endClean: 'حافظت على نظافة شباكك!',
    endAll: (missed) => `وجدت الأخطاء الثلاثة، مع ${arMisses(missed)}`,
    endOver: (found) => `انتهت اللعبة: وجدت ${found} من 3`,
    whatsApp: 'المشاركة على واتساب',
    copy: 'نسخ النتيجة',
    copied: 'تم النسخ',
    copyByHand: 'حُدّد النص، انسخه الآن',
    shareClean: 'حافظت على نظافة شباكي!',
    shareScore: (found, missed) => `وجدت ${found} من 3، مع ${arMisses(missed)}`,
    tomorrow: 'الجميع يحصل على الورقة نفسها اليوم. تصدر ورقة جديدة عند منتصف الليل.',
    another: 'جدول آخر',
    today: 'ورقة اليوم',
    row: (n) => `الصف ${n}`,
    both: (a, b) => `${ltr(a)} و${ltr(b)}`,
    wasFound: 'وجدته',
    wasMissed: 'فاتك',
    practiceTitle: 'جداول للتمرين',
    practiceNote: 'جدول جديد في كل مرة، ولا يغيّر سجلّك.',
    recordTitle: 'سجلّك',
    recordNote: 'إن فاتك يوم فلن تخسر شيئًا.',
    record: { played: 'أوراق لعبتها', clean: 'شباك نظيفة', found: 'أخطاء اكتشفتها' },
    foot: 'أسهل الأوراق يوم الاثنين وأصعبها يوم الأحد. الأسماء والأرقام في الجداول من الخيال.',

    onTheLeft: 'على يسار الخلية',
    state: {
      hit: 'خطأ وجدته',
      near: 'جزء من خطأ وجدته',
      lost: 'خطأ فاتك',
      nearLost: 'جزء من خطأ فاتك',
      miss: 'لا خطأ هنا',
    },

    tables: {
      momo: {
        name: 'تحويلات الهاتف، كينيا',
        note: `${ltr('Town')} هي المدينة. التواريخ: يوم/شهر/سنة.`,
      },
      market: {
        name: 'يوم السوق، كوماسي (سيدي)',
        note: `الإجمالي = الوزن × السعر، أي ${ltr('Kg × Price')}.`,
      },
      rides: {
        name: 'رحلات بودا، كمبالا (شلن)',
        note: `${ltr('Left')} وقت الانطلاق و${ltr('Arrived')} وقت الوصول، في اليوم نفسه.`,
      },
      weather: {
        name: 'سجل الطقس، أديس أبابا',
        note: `صف لكل يوم. ${ltr('High')} العظمى و${ltr('Low')} الصغرى.`,
      },
      register: {
        name: 'سجل المدرسة، داكار',
        note: `المسجّلون (${ltr('Enrolled')}) = الحاضرون + الغائبون.`,
      },
      league: {
        name: 'دوري الخماسيات، لاغوس',
        note: `${ltr('P')} لعب، ${ltr('W')} فوز، ${ltr('D')} تعادل، ${ltr('L')} خسارة. الفوز 3 نقاط والتعادل 1.`,
      },
    },

    why: {
      momo: {
        blank: ({ at }) => `${ltr(at)} فارغة. لا تخمّن: اسأل من سجّل التحويل.`,
        minus: ({ value }) => `لا يمكن إرسال مبلغ سالب: ${ltr(`-${value}`)}.`,
        scale: ({ wrong, right }) =>
          `المبلغ ${ltr(`KSh ${wrong}`)}، بينما التحويلات الأخرى أقل من 5000. الأرجح أنه ${right} مع صفرين زائدين.`,
        spelling: ({ wrong, right }) =>
          `«${ltr(wrong)}» هي ${ltr(right)} مع تبديل حرفين. سيعدّها الملخّص مدينة أخرى.`,
        duplicate: ({ value, a, b }) =>
          `${ltr(value)} مكرّر في ${ltr(a)} و${ltr(b)}. لكل تحويل مرجعه الخاص.`,
        year: () => 'التواريخ الأخرى في 2026، وهذا يقول 62، أي 26 مع تبديل الرقمين.',
        date: ({ month }) =>
          `شهر ${MONTHS.ar[month]} 30 يومًا، فلا وجود لهذا التاريخ. خُزّن كنص، ولهذا يظهر على اليسار.`,
        letterO: AR.letterO,
      },
      market: {
        blank: ({ at, right }) =>
          `${ltr(at)} فارغة. قسمة ${ltr('Total')} على ${ltr('Price')} تعطي ${right}، لكن تحقّق قبل أن تملأها.`,
        minus: ({ value }) => `لا يمكن بيع ${ltr(`-${value}`)} كغ.`,
        word: AR.word,
        unit: ({ wrong }) =>
          `«${ltr(wrong)}» يخلط الرقم بوحدته، فيقرؤه الجدول كنص. العنوان يذكر ${ltr('Kg')} أصلًا.`,
        duplicate: ({ a, b, value }) =>
          `الصفّان ${a} و${b} متطابقان، فيُحسب ${ltr(value)} مرتين.`,
        sum: ({ kg, price, right, wrong }) =>
          `${ltr(`${kg} × ${price} = ${right}`)} وليس ${wrong}. تبادل رقمان مكانيهما.`,
        letterO: AR.letterO,
      },
      rides: {
        blank: ({ at }) => `${ltr(at)} فارغة. من دونها لا يمكن حساب مدة الرحلة.`,
        minus: ({ value }) => `لا يمكن أن تكون الأجرة سالبة: ${ltr(`-${value}`)}.`,
        scale: ({ wrong, right }) =>
          `الأجرة ${ltr(`USh ${wrong}`)} لرحلة واحدة، بينما الأخرى أقل من 10000. الأرجح أنها ${right} مع صفرين زائدين.`,
        time: ({ wrong }) => `في الساعة 60 دقيقة، فلا وجود للوقت ${ltr(wrong)}.`,
        morning: ({ left, wrong, right }) =>
          `انطلقت الرحلة عند ${ltr(left)} ووصلت عند ${ltr(wrong)}، أي قبل انطلاقها بساعات. الأرجح أنها وصلت عند ${ltr(right)}.`,
        order: ({ minutes }) =>
          `تصل هذه الرحلة قبل انطلاقها بـ ${minutes} دقيقة. الوقتان مقلوبان.`,
        letterO: AR.letterO,
      },
      weather: {
        blank: ({ at }) =>
          `${ltr(at)} فارغة. الفراغ ليس صفرًا: ربما لم تمطر، أو لم يسجّل أحد القياس.`,
        minus: ({ value }) => `لا يمكن أن يكون المطر سالبًا: ${ltr(`-${value} mm`)}.`,
        scale: ({ wrong, right }) =>
          `${ltr(`${wrong} °C`)} حرارة فرن. الأرجح أنها ${right} مع صفر زائد.`,
        fahrenheit: ({ wrong, right }) =>
          `لم تسجّل أي محطة أرصاد ${ltr(`${wrong} °C`)} من قبل. الأرجح أنها بالفهرنهايت: ${ltr(`${wrong} °F ≈ ${right} °C`)}.`,
        swapped: ({ low, high }) =>
          `الصغرى (${low}) أعلى من العظمى (${high}). القيمتان مقلوبتان.`,
        duplicate: ({ value, right }) => `${ltr(value)} مكرّر، و${ltr(right)} مفقود.`,
        date: ({ month, right }) =>
          `شهر ${MONTHS.ar[month]} 30 يومًا، فالصحيح ${ltr(right)}.`,
        letterO: AR.letterO,
      },
      register: {
        blank: ({ at, right }) =>
          `${ltr(at)} فارغة. طرح ${ltr('Absent')} من ${ltr('Enrolled')} يعطي ${right}، لكن تحقّق من السجل.`,
        minus: ({ value }) => `لا يمكن أن يكون عدد الغائبين سالبًا: ${ltr(`-${value}`)}.`,
        word: AR.word,
        over: ({ wrong, enrolled }) => `${wrong} حاضرًا في فصل عدد تلاميذه ${enrolled}.`,
        duplicate: ({ value, a, b }) =>
          `الفصل ${ltr(value)} مسجّل مرتين، في ${ltr(a)} و${ltr(b)}. أحدهما فصل آخر.`,
        sum: ({ present, absent, sum, enrolled }) =>
          `الحاضرون ${present} والغائبون ${absent}، والمجموع ${sum}، لكن المسجّلين ${enrolled}.`,
        letterO: AR.letterO,
      },
      league: {
        blank: ({ at, right }) =>
          `${ltr(at)} فارغة. عدد المباريات ناقص الفوز والتعادل يعطي ${right}.`,
        minus: ({ value }) => `لا يمكن أن يكون عدد الخسارات سالبًا: ${ltr(`-${value}`)}.`,
        word: AR.word,
        over: ({ wrong, played, right }) =>
          `عدد مرات الفوز ${wrong} والمباريات ${played} فقط. الأرجح أنه ${right} مع 1 زائد في البداية.`,
        duplicate: ({ value }) =>
          `فريق ${ltr(value)} مكرّر في الجدول، فأحد الصفّين لفريق آخر.`,
        points: ({ won, drawn, right, wrong }) =>
          `النقاط ${ltr(`3 × ${won} + ${drawn} = ${right}`)}، وليست ${wrong}.`,
        sum: ({ won, drawn, lost, sum, played }) =>
          `الفوز ${won} والتعادل ${drawn} والخسارة ${lost}، والمجموع ${sum}، لكن المباريات ${played}.`,
      },
    },

    tips: {
      countEmpty: 'تعدّ الخلايا الفارغة',
      countNegative: 'تعدّ الأرقام الأقل من صفر',
      isNumber: 'تتحقّق من أن القيمة رقم فعلًا',
      countValue: 'تعدّ مرات ظهور القيمة',
      countSpelling: 'تعدّ مرات ظهور هذه الكتابة',
      biggest: 'تعرض أكبر قيمة',
      arrivesFirst: 'تكشف وصولًا قبل الانطلاق',
      lowAboveHigh: 'تكشف صغرى أعلى من العظمى',
      moreThanEnrolled: 'تكشف حضورًا أكثر من المسجّلين',
      moreThanPlayed: 'تكشف فوزًا أكثر من المباريات',
      totalAgain: 'تعيد حساب الإجمالي',
      pointsAgain: 'تعيد حساب النقاط',
      matchEnrolled: 'يجب أن تساوي عدد المسجّلين',
      matchPlayed: 'يجب أن تساوي عدد المباريات',
      sortDates: 'رتّب العمود حسب التاريخ، فتنتقل السنة الشاذة إلى أحد طرفيه.',
      onlyDates: 'اضبط العمود ليقبل التواريخ الحقيقية فقط، بأداة التحقق من صحة البيانات.',
      onlyTimes:
        'اضبط العمود ليقبل الأوقات من 00:00 إلى 23:59 فقط، بأداة التحقق من صحة البيانات.',
    },
    gives: (value) => `النتيجة هنا: ${ltr(value)}.`,
  },
}
