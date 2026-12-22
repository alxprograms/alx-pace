/**
 * What only Select XI says, in English, French and Arabic: the screen around
 * the game, what each SQL keyword does, and what each kind of query teaches
 * (src/lib/selectXiQueries.js makes them). translations.js serves it as
 * `t.selectXi`, and what it shares with Clean Sheet as `t.games`.
 *
 * `backticks` mark SQL, and column or table names, which stay English and left
 * to right in every language. The game keeps its name everywhere too.
 *
 * The players' names are women's and men's alike, and nothing says which. So no
 * French or Arabic sentence about a player may take a gender from the name.
 */
const players = (n) => (n === 1 ? '1 player' : `${n} players`)
const nth = (n) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`

const frCount = (n, one, many) => `${n} ${n < 2 ? one : many}`
const frPlayers = (n) => frCount(n, 'joueur', 'joueurs')

/** A left-to-right run in an Arabic sentence: cleanSheetStrings.js says why. */
const ltr = (text) => `\u2066${text}\u2069`
const arPlayers = (n) => (n === 1 ? 'لاعبًا واحدًا' : n === 2 ? 'لاعبَين اثنين' : `${n} لاعبين`)
const arRows = (k) => (k === 1 ? 'صف' : k === 2 ? 'صفّين' : `${k} صفوف`)
const arSubs = (n) => (n === 1 ? 'تبديل واحد' : 'تبديلين')
const arLetter = (letter) => `الحرف ${ltr(letter)}`
const arList = (list) => list.map(ltr).join('، ')

export const selectXiStrings = {
  en: {
    // The status card's row
    invite: '3 SQL queries',
    soFar: (called) => `${called} of 11 so far`,
    doneFull: 'A full XI!',
    done: (called) => `${called} of 11 today`,

    // The game
    intro: 'You’re the database. Call up the players each query returns.',
    team: (n) => `Team ${n}`,
    lines: { defenders: 'Defenders', midfielders: 'Midfielders', forwards: 'Forwards' },
    query: (i) => `Query ${i} of 3`,
    returns: (n) => `returns ${players(n)}`,
    hint: 'Tap an underlined word for help.',
    calledUp: (n) => `${n} of 11 in the team`,

    // The bar at the foot of the screen
    subsLeft: (n) => (n === 1 ? '1 sub left' : `${n} subs left`),
    pick: (n) => `Pick ${players(n)}`,
    more: (n) => `Pick ${n} more`,
    untick: (n) => `Untick ${n}`,
    call: (n) => (n === 1 ? 'Call up this player' : `Call up these ${n}`),
    notQuite: 'Not quite',
    rightOf: (right, picked) =>
      right === 0
        ? picked === 1 ? 'The query doesn’t return that one.' : 'The query returns none of those.'
        : `The query returns ${right} of those ${picked}.`,
    usedSub: 'That used a sub.',
    set: { defenders: 'Your defence is set!', midfielders: 'Your midfield is set!', forwards: 'Your attack is set!' },
    outOfSubs: 'You’re out of subs',
    next: { midfielders: 'Next: midfielders', forwards: 'Next: forwards' },
    seeTeam: 'See your team',

    // How a row was checked
    truth: { true: 'true', false: 'false', null: 'unknown' },
    place: (n, columns) => `${nth(n)} by ${columns.map((col) => `\`${col}\``).join(', then ')}`,
    pastLimit: (place) => `${place}, past the \`LIMIT\``,
    skipped: (place) => `${place}, skipped by \`OFFSET\``,
    inClubs: (club, country) => `\`${club}\` is in \`clubs\`: ${country}`,
    notInClubs: (club) => `\`${club}\` has no match in \`clubs\``,
    showChecks: 'Show how every row was checked',
    hideChecks: 'Hide the checks',
    // What a screen reader hears after a player's name
    state: { in: 'called up', out: 'not returned', missed: 'returned, but not called up' },

    // The result
    endClean: 'A full XI, and no subs used!',
    endFull: (subs) => `A full XI, with ${subs === 1 ? 'one sub' : 'two subs'} used`,
    endShort: (called) => `Full time: ${called} of 11 in the team`,
    shareClean: 'A full XI and no subs used!',
    shareFull: (subs) => `A full XI, ${subs === 1 ? '1 sub' : `${subs} subs`} used`,
    shareShort: (called) => `${called} of 11 in the team`,
    tomorrow: 'Everyone gets these same three queries today. The next ones come at midnight.',
    another: 'Another one',
    today: 'Today’s team',
    lookBack: 'What today’s queries did',
    lookBackPractice: 'What the queries did',
    ofPlaces: (n, places) => `${n} of ${places}`,
    seeQuery: 'See the query',
    yourTeam: (names) => `Your team: ${names}`,
    keeper: 'Keeper',

    practiceTitle: 'Practice matches',
    practiceNote: 'Fresh queries every time. They don’t change your record.',
    record: { played: 'Teams picked', full: 'Full XIs', called: 'Players called up' },
    foot: 'The daily queries are easiest on Monday and hardest on Sunday. The players, clubs and numbers are made up.',

    words: {
      SELECT: '`SELECT` says which columns to show. Here it’s the players’ names.',
      FROM: '`FROM` says which table to read.',
      WHERE: '`WHERE` keeps only the rows that pass the test after it.',
      '=': '`=` means equal to.',
      '<>': '`<>` means not equal to.',
      '>': '`>` means more than.',
      '>=': '`>=` means more than, or equal to.',
      '<': '`<` means less than.',
      '<=': '`<=` means less than, or equal to.',
      BETWEEN: '`BETWEEN` tests for a value from the first number to the second.',
      'NOT BETWEEN': '`NOT BETWEEN` tests for a value outside those two numbers.',
      IN: '`IN` tests for a value that is on the list in brackets.',
      'NOT IN': '`NOT IN` tests for a value that isn’t on the list in brackets.',
      LIKE: '`LIKE` compares text with a pattern. `%` is any letters or none, `_` is exactly one.',
      'IS NULL': '`IS NULL` is true when the value is missing.',
      'IS NOT NULL': '`IS NOT NULL` is true when there is a value.',
      AND: '`AND`: both sides have to be true.',
      OR: '`OR`: one side being true is enough.',
      NOT: '`NOT` turns true into false, and false into true.',
      'ORDER BY': '`ORDER BY` sorts the rows by a column, smallest first.',
      DESC: '`DESC` turns the sorting round: biggest first.',
      LIMIT: '`LIMIT` keeps only that many rows, from the top.',
      OFFSET: '`OFFSET` passes over that many rows first.',
      JOIN: '`JOIN` puts each row beside its match in another table.',
      'LEFT JOIN': '`LEFT JOIN` does the same as `JOIN`, but keeps the rows without a match too.',
      ON: '`ON` says which columns have to match.',
      'GROUP BY': '`GROUP BY` puts rows with the same value into one group.',
      HAVING: '`HAVING` keeps only the groups that pass the test after it.',
      'COUNT(*)': '`COUNT(*)` is the number of rows in a group.',
    },

    lessons: {
      orEqual: ({ op, value, name }) =>
        `\`${op}\` includes the number itself, so ${name}, with exactly ${value}, is in.`,
      strict: ({ op, value, name }) =>
        `\`${op}\` leaves out the number itself, so ${name}, with exactly ${value}, isn’t in.`,
      equals: ({ value }) => `\`=\` keeps the rows that match exactly. Text goes in single quotes: \`'${value}'\`.`,
      notEqual: ({ value }) =>
        `\`<>\` means “not equal to”, so every value except \`'${value}'\` is in. Many databases let you write \`!=\` too.`,
      between: ({ from, to }) => `\`BETWEEN\` includes both ends, so ${from} and ${to} count too.`,
      inList: ({ a, b }) => `\`IN\` is a short way to write “\`'${a}'\` or \`'${b}'\`”.`,
      startsWith: ({ letter }) =>
        `\`%\` stands for any letters, or none. Nothing comes before the ${letter} in \`'${letter}%'\`, so the name has to start with it.`,
      largest: ({ k }) => `\`DESC\` puts the biggest number first, and \`LIMIT ${k}\` keeps the first ${k} rows.`,
      smallest: ({ k }) => `Without \`DESC\`, the smallest number comes first. \`LIMIT ${k}\` then keeps the first ${k} rows.`,
      and: () => '`AND` needs both conditions to be true. One on its own isn’t enough.',
      or: () => '`OR` needs only one of the conditions to be true. Both is fine too.',
      isNull: ({ op }) =>
        op === 'IS NULL'
          ? '`NULL` means the value is missing. Only `IS NULL` finds it: `= NULL` never matches anything.'
          : '`NULL` means the value is missing. `IS NOT NULL` keeps the rows that do have one.',
      nullNotEqual: ({ name, col, value }) =>
        `${name}’s \`${col}\` is \`NULL\`, so it’s unknown. SQL can’t say that it’s different from \`'${value}'\`, and leaves ${name} out.`,
      nullCompare: ({ name, col }) =>
        `${name}’s \`${col}\` is \`NULL\`, so it’s unknown. It is never more or less than a number, so ${name} is left out.`,
      notIn: ({ name, col }) =>
        `${name}’s \`${col}\` is \`NULL\`, so it’s unknown. SQL can’t be sure that it isn’t on the list, and leaves ${name} out.`,
      pattern: ({ shape, letter }) =>
        ({
          ends: `Nothing comes after the ${letter} in \`'%${letter}'\`, so the name has to end with it.`,
          second: `\`_\` stands for exactly one letter, so \`'_${letter}%'\` needs the ${letter} in second place.`,
          has: `With \`%\` on both sides, the ${letter} can be anywhere in the name.`,
        })[shape],
      filterFirst: ({ k }) =>
        `\`WHERE\` works first, then \`ORDER BY\`, then \`LIMIT\`. So the first ${k} are taken only from the players who passed the \`WHERE\`.`,
      notBetween: ({ from, to }) =>
        `\`BETWEEN\` includes both ends, so \`NOT BETWEEN\` leaves both out: ${from} and ${to} aren’t in.`,
      andFirst: () => '`AND` is worked out before `OR`, just as × comes before +. Brackets would change the answer.',
      brackets: () => 'Brackets are worked out first. Without them `AND` would go before `OR`, and the answer would change.',
      notEither: () => '`NOT` turns the whole bracket round, so both conditions have to be false.',
      join: ({ name }) =>
        `\`JOIN\` keeps only the rows with a match in both tables. ${name}’s club isn’t in \`clubs\`, so ${name} is left out.`,
      noMatch: () =>
        '`LEFT JOIN` keeps every player, with `NULL` where `clubs` has no match. `IS NULL` then finds exactly those players.',
      thanPlayer: ({ name, col, value, op }) =>
        `The query in brackets runs first and gives ${name}’s \`${col}\`, ${value}. ${name} isn’t in: ${value} is never ${op === '>' ? 'more' : 'less'} than itself.`,
      inQuery: ({ list }) =>
        `The query in brackets runs first and gives a list of clubs: ${list.join(', ')}. Players at those clubs are in.`,
      having: ({ least, list }) =>
        `\`GROUP BY\` puts players from the same club together. \`HAVING\` keeps the clubs with ${least} or more: ${list.join(', ')}.`,
      offset: ({ offset, k }) =>
        `\`OFFSET ${offset}\` passes over the first ${offset === 1 ? 'row' : `${offset} rows`}. \`LIMIT ${k}\` then keeps the next ${k}.`,
      tieBreak: ({ a, b, first, second }) =>
        `${a} and ${b} have the same \`${first}\`, so \`${second}\` decides, and the smaller number goes first.`,
    },
  },

  fr: {
    invite: '3 requêtes SQL',
    soFar: (called) => `${called} sur 11, en cours`,
    doneFull: 'Au complet\u202f!',
    done: (called) => `${called} ${called > 1 ? 'joueurs' : 'joueur'} sur 11`,

    intro: 'Tu es la base de données. Sélectionne les joueurs que chaque requête renvoie.',
    team: (n) => `Équipe ${n}`,
    lines: { defenders: 'Défenseurs', midfielders: 'Milieux', forwards: 'Attaquants' },
    query: (i) => `Requête ${i} sur 3`,
    returns: (n) => `renvoie ${frPlayers(n)}`,
    hint: 'Touche un mot souligné pour savoir ce qu’il fait.',
    calledUp: (n) => `${n} sur 11 dans l’équipe`,

    subsLeft: (n) => frCount(n, 'changement', 'changements'),
    pick: (n) => `Choisis ${frPlayers(n)}`,
    more: (n) => `Encore ${frPlayers(n)}`,
    untick: (n) => `Décoche ${frPlayers(n)}`,
    call: (n) => (n === 1 ? 'Sélectionner ce joueur' : `Sélectionner ces ${n} joueurs`),
    notQuite: 'Pas tout à fait',
    rightOf: (right, picked) =>
      right === 0
        ? picked === 1 ? 'La requête ne renvoie pas ce joueur.' : 'La requête ne renvoie aucun de ces joueurs.'
        : `La requête ne renvoie que ${right} de ces ${picked} joueurs.`,
    usedSub: 'Ça te coûte un changement.',
    set: {
      defenders: 'Ta défense est prête\u202f!',
      midfielders: 'Ton milieu est prêt\u202f!',
      forwards: 'Ton attaque est prête\u202f!',
    },
    outOfSubs: 'Tu n’as plus de changement',
    next: { midfielders: 'Suite\u00a0: les milieux', forwards: 'Suite\u00a0: les attaquants' },
    seeTeam: 'Voir ton équipe',

    truth: { true: 'vrai', false: 'faux', null: 'inconnu' },
    place: (n, columns) => `${n === 1 ? '1re' : `${n}e`} place selon ${columns.map((col) => `\`${col}\``).join(', puis ')}`,
    pastLimit: (place) => `${place}, au-delà du \`LIMIT\``,
    skipped: (place) => `${place}, sautée par \`OFFSET\``,
    inClubs: (club, country) => `\`${club}\` est dans \`clubs\`\u00a0: ${country}`,
    notInClubs: (club) => `\`${club}\` n’a pas de correspondance dans \`clubs\``,
    showChecks: 'Voir le détail de chaque ligne',
    hideChecks: 'Masquer le détail',
    state: { in: 'dans l’équipe', out: 'pas dans le résultat', missed: 'dans le résultat, mais pas dans l’équipe' },

    endClean: 'Équipe au complet, sans aucun changement\u202f!',
    endFull: (subs) => `Équipe au complet, avec ${subs === 1 ? 'un changement' : 'deux changements'}`,
    endShort: (called) => `Fin du match\u00a0: ${called} sur 11 dans l’équipe`,
    shareClean: 'Équipe au complet, sans aucun changement\u202f!',
    shareFull: (subs) => `Équipe au complet, ${frCount(subs, 'changement', 'changements')}`,
    shareShort: (called) => `${called} sur 11 dans l’équipe`,
    tomorrow: 'Tout le monde a ces trois mêmes requêtes aujourd’hui. Les prochaines arrivent à minuit.',
    another: 'Un autre match',
    today: 'Équipe du jour',
    lookBack: 'Ce que faisaient les requêtes du jour',
    lookBackPractice: 'Ce que faisaient les requêtes',
    ofPlaces: (n, places) => `${n} sur ${places}`,
    seeQuery: 'Voir la requête',
    yourTeam: (names) => `Ton équipe\u00a0: ${names}`,
    keeper: 'Gardien',

    practiceTitle: 'Matchs d’entraînement',
    practiceNote: 'De nouvelles requêtes à chaque fois. Elles ne changent pas ton bilan.',
    record: { played: 'Équipes jouées', full: 'Équipes au complet', called: 'Joueurs sélectionnés' },
    foot: 'Les requêtes du jour sont les plus faciles le lundi et les plus difficiles le dimanche. Les joueurs, les clubs et les chiffres sont inventés.',

    words: {
      SELECT: '`SELECT` dit quelles colonnes montrer. Ici, le nom des joueurs.',
      FROM: '`FROM` dit quelle table lire.',
      WHERE: '`WHERE` ne garde que les lignes qui remplissent la condition qui suit.',
      '=': '`=` veut dire égal à.',
      '<>': '`<>` veut dire différent de.',
      '>': '`>` veut dire supérieur à.',
      '>=': '`>=` veut dire supérieur ou égal à.',
      '<': '`<` veut dire inférieur à.',
      '<=': '`<=` veut dire inférieur ou égal à.',
      BETWEEN: '`BETWEEN` accepte les valeurs qui vont du premier nombre au second.',
      'NOT BETWEEN': '`NOT BETWEEN` accepte les valeurs en dehors de ces deux nombres.',
      IN: '`IN` accepte les valeurs de la liste entre parenthèses.',
      'NOT IN': '`NOT IN` accepte les valeurs absentes de la liste entre parenthèses.',
      LIKE: '`LIKE` compare un texte à un modèle. `%` remplace n’importe quelles lettres, ou aucune, et `_` exactement une.',
      'IS NULL': '`IS NULL` est vrai quand la valeur manque.',
      'IS NOT NULL': '`IS NOT NULL` est vrai quand il y a une valeur.',
      AND: '`AND`\u00a0: les deux côtés doivent être vrais.',
      OR: '`OR`\u00a0: il suffit qu’un des deux côtés soit vrai.',
      NOT: '`NOT` change le vrai en faux, et le faux en vrai.',
      'ORDER BY': '`ORDER BY` trie les lignes selon une colonne, de la plus petite valeur à la plus grande.',
      DESC: '`DESC` inverse le tri\u00a0: la plus grande valeur d’abord.',
      LIMIT: '`LIMIT` ne garde que ce nombre de lignes, en partant du haut.',
      OFFSET: '`OFFSET` saute d’abord ce nombre de lignes.',
      JOIN: '`JOIN` met chaque ligne à côté de celle qui lui correspond dans une autre table.',
      'LEFT JOIN': '`LEFT JOIN` fait comme `JOIN`, mais garde aussi les lignes sans correspondance.',
      ON: '`ON` dit quelles colonnes doivent correspondre.',
      'GROUP BY': '`GROUP BY` réunit en un groupe les lignes qui ont la même valeur.',
      HAVING: '`HAVING` ne garde que les groupes qui remplissent la condition qui suit.',
      'COUNT(*)': '`COUNT(*)` est le nombre de lignes d’un groupe.',
    },

    lessons: {
      orEqual: ({ op, value, name }) =>
        `\`${op}\` inclut le nombre lui-même, donc ${name}, avec exactement ${value}, est dans le résultat.`,
      strict: ({ op, value, name }) =>
        `\`${op}\` exclut le nombre lui-même, donc ${name}, avec exactement ${value}, n’est pas dans le résultat.`,
      equals: ({ value }) =>
        `\`=\` garde les lignes qui correspondent exactement. Le texte se met entre apostrophes\u00a0: \`'${value}'\`.`,
      notEqual: ({ value }) =>
        `\`<>\` veut dire «\u00a0différent de\u00a0»\u00a0: tout est gardé, sauf \`'${value}'\`. Beaucoup de bases de données acceptent aussi \`!=\`.`,
      between: ({ from, to }) => `\`BETWEEN\` inclut les deux bornes, donc ${from} et ${to} comptent aussi.`,
      inList: ({ a, b }) => `\`IN\` est une façon courte d’écrire «\u00a0\`'${a}'\` ou \`'${b}'\`\u00a0».`,
      startsWith: ({ letter }) =>
        `\`%\` remplace n’importe quelles lettres, ou aucune. Rien ne précède le ${letter} dans \`'${letter}%'\`, donc le nom doit commencer par ${letter}.`,
      largest: ({ k }) =>
        `\`DESC\` met le plus grand nombre en premier, et \`LIMIT ${k}\` garde les ${k} premières lignes.`,
      smallest: ({ k }) =>
        `Sans \`DESC\`, le plus petit nombre vient en premier. \`LIMIT ${k}\` garde ensuite les ${k} premières lignes.`,
      and: () => '`AND` exige que les deux conditions soient vraies. Une seule ne suffit pas.',
      or: () => 'Avec `OR`, il suffit qu’une des conditions soit vraie. Les deux à la fois, ça marche aussi.',
      isNull: ({ op }) =>
        op === 'IS NULL'
          ? '`NULL` veut dire que la valeur manque. Seul `IS NULL` la trouve\u00a0: `= NULL` ne correspond jamais à rien.'
          : '`NULL` veut dire que la valeur manque. `IS NOT NULL` garde les lignes qui en ont une.',
      nullNotEqual: ({ name, col, value }) =>
        `Pour ${name}, \`${col}\` est \`NULL\`, donc inconnu. SQL ne peut pas dire que c’est différent de \`'${value}'\`, et laisse ${name} de côté.`,
      nullCompare: ({ name, col }) =>
        `Pour ${name}, \`${col}\` est \`NULL\`, donc inconnu. Ce n’est jamais ni plus ni moins qu’un nombre, et SQL laisse ${name} de côté.`,
      notIn: ({ name, col }) =>
        `Pour ${name}, \`${col}\` est \`NULL\`, donc inconnu. SQL ne peut pas être sûr que ce n’est pas dans la liste, et laisse ${name} de côté.`,
      pattern: ({ shape, letter }) =>
        ({
          ends: `Rien ne suit le ${letter} dans \`'%${letter}'\`, donc le nom doit finir par ${letter}.`,
          second: `\`_\` remplace exactement une lettre, donc \`'_${letter}%'\` veut un ${letter} en deuxième position.`,
          has: `Avec \`%\` des deux côtés, le ${letter} peut être n’importe où dans le nom.`,
        })[shape],
      filterFirst: ({ k }) =>
        `\`WHERE\` agit en premier, puis \`ORDER BY\`, puis \`LIMIT\`. Les ${k} premiers sont donc pris seulement parmi les joueurs que \`WHERE\` a gardés.`,
      notBetween: ({ from, to }) =>
        `\`BETWEEN\` inclut les deux bornes, donc \`NOT BETWEEN\` les exclut\u00a0: ni ${from} ni ${to} ne sont gardés.`,
      andFirst: () => '`AND` est calculé avant `OR`, comme × passe avant +. Des parenthèses changeraient la réponse.',
      brackets: () =>
        'Les parenthèses sont calculées en premier. Sans elles, `AND` passerait avant `OR`, et la réponse changerait.',
      notEither: () => '`NOT` inverse toute la parenthèse, donc les deux conditions doivent être fausses.',
      join: ({ name }) =>
        `\`JOIN\` ne garde que les lignes qui ont une correspondance dans les deux tables. Le club où joue ${name} manque dans \`clubs\`, donc SQL laisse ${name} de côté.`,
      noMatch: () =>
        '`LEFT JOIN` garde tous les joueurs, avec `NULL` là où `clubs` n’a pas de correspondance. `IS NULL` trouve alors exactement ces joueurs.',
      thanPlayer: ({ name, col, value, op }) =>
        `La requête entre parenthèses donne d’abord ${value}, la valeur de \`${col}\` pour ${name}. Or ${value} n’est pas ${op === '>' ? 'supérieur' : 'inférieur'} à ${value}, donc SQL laisse ${name} de côté.`,
      inQuery: ({ list }) =>
        `La requête entre parenthèses donne d’abord une liste de clubs\u00a0: ${list.join(', ')}. Les joueurs de ces clubs sont gardés.`,
      having: ({ least, list }) =>
        `\`GROUP BY\` regroupe les joueurs d’un même club. \`HAVING\` garde les clubs qui en ont ${least} ou plus\u00a0: ${list.join(', ')}.`,
      offset: ({ offset, k }) =>
        `\`OFFSET ${offset}\` saute ${offset === 1 ? 'la première ligne' : `les ${offset} premières lignes`}. \`LIMIT ${k}\` garde ensuite les ${k} suivantes.`,
      tieBreak: ({ a, b, first, second }) =>
        `${a} et ${b} ont le même \`${first}\`, donc c’est \`${second}\` qui décide, et le plus petit nombre passe devant.`,
    },
  },

  ar: {
    invite: `3 استعلامات ${ltr('SQL')}`,
    soFar: (called) => `${called} من 11 حتى الآن`,
    doneFull: 'فريق مكتمل!',
    done: (called) => `${called} من 11 اليوم`,

    intro: 'أنت قاعدة البيانات. استدعِ اللاعبين الذين يُرجعهم كل استعلام.',
    team: (n) => `الفريق ${n}`,
    lines: { defenders: 'المدافعون', midfielders: 'لاعبو الوسط', forwards: 'المهاجمون' },
    query: (i) => `الاستعلام ${i} من 3`,
    returns: (n) => `يُرجع ${arPlayers(n)}`,
    hint: 'اضغط على كلمة تحتها خط لتعرف ما تفعله.',
    calledUp: (n) => `${n} من 11 في الفريق`,

    subsLeft: (n) => (n === 1 ? 'بقي تبديل واحد' : n === 2 ? 'بقي تبديلان' : `بقيت ${n} تبديلات`),
    pick: (n) => `اختر ${arPlayers(n)}`,
    more: (n) => (n === 1 ? 'اختر لاعبًا آخر' : n === 2 ? 'اختر لاعبَين آخرَين' : `اختر ${n} لاعبين آخرين`),
    untick: (n) => `ألغِ اختيار ${n === 1 ? 'لاعب واحد' : n === 2 ? 'لاعبَين اثنين' : `${n} لاعبين`}`,
    call: (n) =>
      n === 1 ? 'استدعِ هذا اللاعب' : n === 2 ? 'استدعِ هذين اللاعبَين' : `استدعِ اللاعبين الـ${n}`,
    notQuite: 'ليس تمامًا',
    rightOf: (right, picked) =>
      right === 0
        ? picked === 1 ? 'الاستعلام لا يُرجع هذا اللاعب.' : 'الاستعلام لا يُرجع أيًّا من هؤلاء اللاعبين.'
        : `الاستعلام يُرجع ${right} فقط من أصل ${picked}.`,
    usedSub: 'كلّفك ذلك تبديلًا.',
    set: { defenders: 'خط دفاعك جاهز!', midfielders: 'خط وسطك جاهز!', forwards: 'خط هجومك جاهز!' },
    outOfSubs: 'نفدت تبديلاتك',
    next: { midfielders: 'التالي: لاعبو الوسط', forwards: 'التالي: المهاجمون' },
    seeTeam: 'شاهد فريقك',

    truth: { true: 'صحيح', false: 'خطأ', null: 'غير معروف' },
    place: (n, columns) =>
      `المركز ${['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع'][n - 1]} حسب ${columns.map((col) => `\`${col}\``).join('، ثم ')}`,
    pastLimit: (place) => `${place}، خارج حدّ \`LIMIT\``,
    skipped: (place) => `${place}، تخطّته \`OFFSET\``,
    inClubs: (club, country) => `\`${club}\` موجود في \`clubs\`: ${ltr(country)}`,
    notInClubs: (club) => `\`${club}\` بلا مطابق في \`clubs\``,
    showChecks: 'اعرض كيف فُحص كل صف',
    hideChecks: 'أخفِ الفحص',
    state: { in: 'في الفريق', out: 'خارج النتيجة', missed: 'ضمن النتيجة، لكن ليس في الفريق' },

    endClean: 'فريق مكتمل، وبلا أي تبديل!',
    endFull: (subs) => `فريق مكتمل، مع ${arSubs(subs)}`,
    endShort: (called) => `انتهت المباراة: ${called} من 11 في الفريق`,
    shareClean: 'فريق مكتمل، وبلا أي تبديل!',
    shareFull: (subs) => `فريق مكتمل، مع ${arSubs(subs)}`,
    shareShort: (called) => `${called} من 11 في الفريق`,
    tomorrow: 'الجميع يحصل على الاستعلامات الثلاثة نفسها اليوم. تصدر استعلامات جديدة عند منتصف الليل.',
    another: 'مباراة أخرى',
    today: 'فريق اليوم',
    lookBack: 'ماذا فعلت استعلامات اليوم',
    lookBackPractice: 'ماذا فعلت الاستعلامات',
    ofPlaces: (n, places) => `${n} من ${places}`,
    seeQuery: 'اعرض الاستعلام',
    yourTeam: (names) => `فريقك: ${names}`,
    keeper: 'الحارس',

    practiceTitle: 'مباريات للتمرين',
    practiceNote: 'استعلامات جديدة في كل مرة، ولا تغيّر سجلّك.',
    record: { played: 'فرق لعبتها', full: 'فرق مكتملة', called: 'لاعبون استدعيتهم' },
    foot: 'أسهل الاستعلامات يوم الاثنين وأصعبها يوم الأحد. اللاعبون والأندية والأرقام من الخيال.',

    words: {
      SELECT: '`SELECT` تحدّد الأعمدة التي تُعرض. هنا أسماء اللاعبين.',
      FROM: '`FROM` تحدّد الجدول الذي نقرأ منه.',
      WHERE: '`WHERE` تُبقي فقط الصفوف التي تحقّق الشرط المكتوب بعدها.',
      '=': '`=` تعني: يساوي.',
      '<>': '`<>` تعني: لا يساوي.',
      '>': '`>` تعني: أكبر من.',
      '>=': '`>=` تعني: أكبر من أو يساوي.',
      '<': '`<` تعني: أصغر من.',
      '<=': '`<=` تعني: أصغر من أو يساوي.',
      BETWEEN: '`BETWEEN` تقبل القيم من الرقم الأول إلى الثاني.',
      'NOT BETWEEN': '`NOT BETWEEN` تقبل القيم خارج هذين الرقمين.',
      IN: '`IN` تقبل القيم الموجودة في القائمة التي بين القوسين.',
      'NOT IN': '`NOT IN` تقبل القيم غير الموجودة في القائمة التي بين القوسين.',
      LIKE: '`LIKE` تقارن النص بنمط. `%` تعني أي حروف، أو لا شيء، و`_` تعني حرفًا واحدًا بالضبط.',
      'IS NULL': '`IS NULL` صحيحة عندما تكون القيمة مفقودة.',
      'IS NOT NULL': '`IS NOT NULL` صحيحة عندما توجد قيمة.',
      AND: '`AND`: يجب أن يكون الطرفان صحيحين.',
      OR: '`OR`: يكفي أن يكون أحد الطرفين صحيحًا.',
      NOT: '`NOT` تحوّل الصحيح إلى خطأ، والخطأ إلى صحيح.',
      'ORDER BY': '`ORDER BY` ترتّب الصفوف حسب عمود، من الأصغر إلى الأكبر.',
      DESC: '`DESC` تعكس الترتيب: الأكبر أولًا.',
      LIMIT: '`LIMIT` تُبقي هذا العدد من الصفوف فقط، من الأعلى.',
      OFFSET: '`OFFSET` تتخطّى أولًا هذا العدد من الصفوف.',
      JOIN: '`JOIN` تضع كل صف بجانب ما يطابقه في جدول آخر.',
      'LEFT JOIN': '`LEFT JOIN` مثل `JOIN`، لكنها تُبقي أيضًا الصفوف التي لا مطابق لها.',
      ON: '`ON` تحدّد الأعمدة التي يجب أن تتطابق.',
      'GROUP BY': '`GROUP BY` تجمع الصفوف ذات القيمة نفسها في مجموعة واحدة.',
      HAVING: '`HAVING` تُبقي فقط المجموعات التي تحقّق الشرط المكتوب بعدها.',
      'COUNT(*)': '`COUNT(*)` هي عدد الصفوف في المجموعة.',
    },

    lessons: {
      orEqual: ({ op, value, name }) =>
        `\`${op}\` تشمل الرقم نفسه، لذلك ${ltr(name)}، بقيمة ${value} بالضبط، ضمن النتيجة.`,
      strict: ({ op, value, name }) =>
        `\`${op}\` لا تشمل الرقم نفسه، لذلك ${ltr(name)}، بقيمة ${value} بالضبط، خارج النتيجة.`,
      equals: ({ value }) =>
        `\`=\` تُبقي الصفوف المطابقة تمامًا. يُكتب النص بين علامتَي اقتباس مفردتين: \`'${value}'\`.`,
      notEqual: ({ value }) =>
        `\`<>\` تعني «لا يساوي»، فكل قيمة غير \`'${value}'\` ضمن النتيجة. كثير من قواعد البيانات تقبل \`!=\` أيضًا.`,
      between: ({ from, to }) => `\`BETWEEN\` تشمل الطرفين، أي أن ${from} و${to} ضمن النتيجة أيضًا.`,
      inList: ({ a, b }) => `\`IN\` طريقة مختصرة لكتابة «\`'${a}'\` أو \`'${b}'\`».`,
      startsWith: ({ letter }) =>
        `\`%\` تعني أي حروف، أو لا شيء. لا شيء يسبق ${arLetter(letter)} في \`'${letter}%'\`، فيجب أن يبدأ الاسم به.`,
      largest: ({ k }) => `\`DESC\` تضع أكبر رقم أولًا، و\`LIMIT ${k}\` تُبقي أول ${arRows(k)}.`,
      smallest: ({ k }) => `من دون \`DESC\` يأتي أصغر رقم أولًا. ثم تُبقي \`LIMIT ${k}\` أول ${arRows(k)}.`,
      and: () => '`AND` تتطلّب أن يكون الشرطان صحيحين معًا. شرط واحد لا يكفي.',
      or: () => '`OR` يكفيها أن يكون أحد الشرطين صحيحًا. ولا بأس إن كان كلاهما صحيحًا.',
      isNull: ({ op }) =>
        op === 'IS NULL'
          ? '`NULL` تعني أن القيمة مفقودة. لا يجدها إلا `IS NULL`، أما `= NULL` فلا تطابق شيئًا أبدًا.'
          : '`NULL` تعني أن القيمة مفقودة. `IS NOT NULL` تُبقي الصفوف التي فيها قيمة.',
      nullNotEqual: ({ name, col, value }) =>
        `قيمة \`${col}\` لدى ${ltr(name)} هي \`NULL\`، أي غير معروفة. لا تستطيع ${ltr('SQL')} أن تقول إنها تختلف عن \`'${value}'\`، فتترك ${ltr(name)} خارج النتيجة.`,
      nullCompare: ({ name, col }) =>
        `قيمة \`${col}\` لدى ${ltr(name)} هي \`NULL\`، أي غير معروفة. ليست أكبر ولا أصغر من أي رقم، لذلك ${ltr(name)} خارج النتيجة.`,
      notIn: ({ name, col }) =>
        `قيمة \`${col}\` لدى ${ltr(name)} هي \`NULL\`، أي غير معروفة. لا تستطيع ${ltr('SQL')} أن تتأكد أنها ليست في القائمة، فتترك ${ltr(name)} خارج النتيجة.`,
      pattern: ({ shape, letter }) =>
        ({
          ends: `لا شيء يأتي بعد ${arLetter(letter)} في \`'%${letter}'\`، فيجب أن ينتهي الاسم به.`,
          second: `\`_\` تعني حرفًا واحدًا بالضبط، لذلك تتطلّب \`'_${letter}%'\` ${arLetter(letter)} في الموضع الثاني.`,
          has: `مع \`%\` على الجانبين، يمكن أن يكون ${arLetter(letter)} في أي مكان من الاسم.`,
        })[shape],
      filterFirst: ({ k }) =>
        `تعمل \`WHERE\` أولًا، ثم \`ORDER BY\`، ثم \`LIMIT\`. لذلك يُؤخذ أول ${k === 2 ? 'لاعبَين' : `${k} لاعبين`} من الذين أبقتهم \`WHERE\` فقط.`,
      notBetween: ({ from, to }) =>
        `\`BETWEEN\` تشمل الطرفين، لذلك تستبعدهما \`NOT BETWEEN\`: ${from} و${to} خارج النتيجة.`,
      andFirst: () => 'تُحسب `AND` قبل `OR`، كما يأتي الضرب قبل الجمع. لو وُضعت أقواس لتغيّر الجواب.',
      brackets: () => 'يُحسب ما بين القوسين أولًا. من دونهما تُحسب `AND` قبل `OR`، فيتغيّر الجواب.',
      notEither: () => '`NOT` تعكس كل ما بين القوسين، فيجب أن يكون الشرطان خطأ معًا.',
      join: ({ name }) =>
        `\`JOIN\` تُبقي فقط الصفوف التي لها مطابق في الجدولين. نادي ${ltr(name)} ليس في \`clubs\`، لذلك ${ltr(name)} خارج النتيجة.`,
      noMatch: () =>
        '`LEFT JOIN` تُبقي كل اللاعبين، وتضع `NULL` حيث لا مطابق في `clubs`. ثم تجد `IS NULL` هؤلاء اللاعبين بالضبط.',
      thanPlayer: ({ name, col, value, op }) =>
        `يعمل الاستعلام الذي بين القوسين أولًا ويعطي ${value}، وهي قيمة \`${col}\` لدى ${ltr(name)}. لا رقم ${op === '>' ? 'أكبر' : 'أصغر'} من نفسه، لذلك ${ltr(name)} خارج النتيجة.`,
      inQuery: ({ list }) =>
        `يعمل الاستعلام الذي بين القوسين أولًا ويعطي قائمة أندية: ${arList(list)}. لاعبو هذه الأندية ضمن النتيجة.`,
      having: ({ least, list }) =>
        `\`GROUP BY\` تجمع لاعبي كل نادٍ معًا. ثم تُبقي \`HAVING\` الأندية التي فيها ${least === 2 ? 'لاعبان' : `${least} لاعبين`} أو أكثر: ${arList(list)}.`,
      offset: ({ offset, k }) =>
        `\`OFFSET ${offset}\` تتخطّى أول ${arRows(offset)}. ثم تُبقي \`LIMIT ${k}\` ${k === 2 ? 'الصفّين التاليين' : `الصفوف الـ${k} التالية`}.`,
      tieBreak: ({ a, b, first, second }) =>
        `لدى ${ltr(a)} و${ltr(b)} قيمة \`${first}\` نفسها، فتحسم \`${second}\` الترتيب، والرقم الأصغر أولًا.`,
    },
  },
}
