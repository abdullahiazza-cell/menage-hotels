// Horouf : contenu des leçons. Tout ce qui s'apprend est dans ce fichier, relu d'un bloc.
// Transcription pensée pour un francophone : a, i, ou ; voyelles longues â, î, oû ; ch = ش, j = ج, kh = خ, gh = غ,
// th = ث, dh = ذ ; un point sous la lettre pour les sons lourds (ṣ ḍ ṭ ẓ) et pour ḥ ; ʿ = ع ; ʾ = hamza.
window.HOROUF = (() => {
  // Lettres, dans l'ordre où elles sont apprises (c'est aussi l'ordre des carreaux de la rosace, du centre vers le bord).
  // n : nom, s : son, a : comment le dire, v : comment la reconnaître.
  const LETTERS = {
    'ب': { n: 'bâʾ', s: 'b', a: 'Le « b » de bébé.', v: 'Une coupe avec un point dessous.' },
    'ا': { n: 'alif', s: '', a: 'Après une fatha, il allonge le « a » : بَا se lit « bâ ».', v: 'Un simple trait vertical.' },
    'ل': { n: 'lâm', s: 'l', a: 'Le « l » de lune.', v: 'Un grand crochet qui descend sous la ligne.' },
    'م': { n: 'mîm', s: 'm', a: 'Le « m » de maman.', v: 'Une petite boucle fermée.' },
    'ت': { n: 'tâʾ', s: 't', a: 'Le « t » de table.', v: 'La même coupe que ب, avec deux points dessus.' },
    'ث': { n: 'thâʾ', s: 'th', a: 'Le « th » anglais de think, la langue entre les dents.', v: 'La même coupe, avec trois points dessus.' },
    'ن': { n: 'noûn', s: 'n', a: 'Le « n » de nuit.', v: 'Un bol plus profond, avec un point dessus.' },
    'ي': { n: 'yâʾ', s: 'y', a: 'Le « y » de yaourt. Après un « i », il l’allonge.', v: 'Deux points dessous.' },
    'و': { n: 'wâw', s: 'w', a: 'Le « w » de oui. Après un « ou », il l’allonge.', v: 'Une petite boucle avec une queue.' },
    'ر': { n: 'râʾ', s: 'r', a: 'Un « r » roulé, du bout de la langue.', v: 'Une virgule qui descend sous la ligne.' },
    'ز': { n: 'zây', s: 'z', a: 'Le « z » de zèbre.', v: 'La même virgule que ر, avec un point.' },
    'د': { n: 'dâl', s: 'd', a: 'Le « d » de dos.', v: 'Un petit angle posé sur la ligne.' },
    'ذ': { n: 'dhâl', s: 'dh', a: 'Le « th » anglais de this, la langue entre les dents.', v: 'Le même angle que د, avec un point.' },
    'ه': { n: 'hâʾ', s: 'h', a: 'Un « h » léger, soufflé, comme en anglais dans house.', v: 'Sa forme change beaucoup selon sa place : regarde bien les quatre.' },
    'ك': { n: 'kâf', s: 'k', a: 'Le « k » de kilo.', v: 'Un grand angle avec un petit signe à l’intérieur.' },
    'ف': { n: 'fâʾ', s: 'f', a: 'Le « f » de fleur.', v: 'Une boucle avec un point dessus.' },
    'ق': { n: 'qâf', s: 'q', a: 'Un « k » dit tout au fond de la gorge, comme dans Qurʾân.', v: 'Une boucle avec deux points dessus.' },
    'ج': { n: 'jîm', s: 'j', a: 'Le « j » de jour.', v: 'Un crochet avec un point dans le ventre.' },
    'ح': { n: 'ḥâʾ', s: 'ḥ', a: 'Un « h » soufflé du fond de la gorge, comme dans ḥammâm et ḥalâl.', v: 'Le même crochet que ج, sans point.' },
    'خ': { n: 'khâʾ', s: 'kh', a: 'Le son raclé de khobz, comme la jota espagnole.', v: 'Le même crochet, avec un point dessus.' },
    'ع': { n: 'ʿayn', s: 'ʿ', a: 'La gorge se serre, comme au début de ʿAbdullah et de ʿAïd.', v: 'Un petit bec ouvert vers la droite.' },
    'غ': { n: 'ghayn', s: 'gh', a: 'Un « r » grasseyé, comme le ɣ de aɣrum (le pain) en chleuh.', v: 'Le même bec que ع, avec un point.' },
    'س': { n: 'sîn', s: 's', a: 'Le « s » de soleil.', v: 'Trois petites dents.' },
    'ش': { n: 'chîn', s: 'ch', a: 'Le « ch » de chat.', v: 'Les mêmes dents que س, avec trois points.' },
    'ص': { n: 'ṣâd', s: 'ṣ', a: 'Un « s » lourd, bouche arrondie : la voyelle d’à côté devient grave.', v: 'Une boucle allongée suivie d’une dent.' },
    'ض': { n: 'ḍâd', s: 'ḍ', a: 'Un « d » lourd, comme dans ramaḍân. En chleuh, c’est le ḍ de aḍar (le pied).', v: 'La même boucle que ص, avec un point.' },
    'ط': { n: 'ṭâʾ', s: 'ṭ', a: 'Un « t » lourd, bouche arrondie.', v: 'Une boucle avec un mât.' },
    'ظ': { n: 'ẓâʾ', s: 'ẓ', a: 'Un « dh » lourd.', v: 'La même boucle que ط, avec un point.' },
  };
  // Lettres qui ne s'attachent jamais à la lettre suivante.
  const NC = 'ادذرزو';
  // Sosies : lettres qu'on confond avec celle-ci (par la forme d'abord, par le son ensuite).
  const SOSIES = {
    'ب': 'تثني', 'ا': 'لدر', 'ل': 'كان', 'م': 'هفق', 'ت': 'بثنط', 'ث': 'تبنذ', 'ن': 'بتيث', 'ي': 'بتنث',
    'و': 'رزف', 'ر': 'زدو', 'ز': 'رذن', 'د': 'ذرض', 'ذ': 'دزظث', 'ه': 'حمخ', 'ك': 'قلب', 'ف': 'قغو', 'ق': 'فكو',
    'ج': 'حخع', 'ح': 'جخهع', 'خ': 'جحغ', 'ع': 'غحج', 'غ': 'عخف', 'س': 'شصث', 'ش': 'سصث', 'ص': 'ضسط', 'ض': 'صدظ',
    'ط': 'ظتص', 'ظ': 'طذض',
  };
  // Signes et particularités, présentés chacun une fois sur une carte.
  const SIGNS = {
    '@fatha': { t: 'La fatha', big: 'بَ', x: 'Un petit trait au-dessus de la lettre : on ajoute le son « a ». بَ se lit « ba ».' },
    '@kasra': { t: 'La kasra', big: 'بِ', x: 'Le même petit trait, mais sous la lettre : son « i ». بِ se lit « bi ».' },
    '@lamalif': { t: 'Lâm et alif', big: 'لَا', x: 'Quand ل est suivi de ا, les deux se croisent en une seule forme. Elle se lit « lâ ».' },
    '@sukun': { t: 'Le soukoun', big: 'نْ', x: 'Un petit rond au-dessus : la lettre n’a aucune voyelle. مِنْ se lit « min ».' },
    '@damma': { t: 'La damma', big: 'بُ', x: 'Une petite boucle au-dessus : son « ou ». بُ se lit « bou ».' },
    '@longues': { t: 'Les voyelles longues', big: 'بِي بُو', x: 'ي après un « i » l’allonge : بِي se lit « bî ». و après un « ou » l’allonge : بُو se lit « boû ». Après un « a », ils donnent « ay » et « aw », comme dans بَيْت « bayt ».' },
    '@nonliantes': { t: 'Six lettres qui ne s’attachent pas', big: 'ا د ذ ر ز و', x: 'Ces six lettres se lient à la lettre d’avant, jamais à celle d’après. Après elles, la lettre suivante repart comme en début de mot.' },
    '@tamarbuta': { t: 'Le tâʾ de fin de mot', big: 'ـة', x: 'À la fin d’un mot, ة se lit « a ». مَدِينَة se lit « madîna ».' },
    '@alifmaqsura': { t: 'Le alif couché', big: 'ـى', x: 'À la fin d’un mot, ى ressemble à un ي sans points et se lit « â ». عَلَى se lit « ʿalâ ».' },
    '@hamza': { t: 'La hamza', big: 'ء أ إ', x: 'Une petite coupure de la voix juste avant la voyelle. Elle s’écrit seule ou posée sur un alif : أَ se lit « a », إِ se lit « i ».' },
    '@chadda': { t: 'La chadda', big: 'بّ', x: 'Un petit « w » au-dessus : la lettre est doublée. رَبّ se lit « rabb ».' },
  };
  const W = (ar, tr, fr) => ({ ar, tr, fr });
  // Les 12 leçons. intro : lettres et signes dans l'ordre où ils arrivent. Chaque mot n'emploie que ce qui a déjà été vu.
  const LESSONS = [
    { intro: ['ب', '@fatha', 'ا'], words: [W('بَاب', 'bâb', 'porte'), W('بَابَا', 'bâbâ', 'papa')] },
    { intro: ['ل', 'م', '@kasra', '@lamalif'], words: [W('مَا', 'mâ', 'ce que'), W('لَا', 'lâ', 'non'), W('مَال', 'mâl', 'biens, argent')] },
    { intro: ['ت', 'ث', 'ن', '@sukun'], words: [W('مِنْ', 'min', 'de, depuis'), W('بِنْت', 'bint', 'fille'), W('ثَابِت', 'thâbit', 'ferme, stable')] },
    { intro: ['ي', 'و', '@damma', '@longues'], words: [W('يَوْم', 'yawm', 'jour'), W('بَيْت', 'bayt', 'maison'), W('تُوت', 'toût', 'mûre')] },
    { intro: ['ر', 'ز', 'د', 'ذ', '@nonliantes'], words: [W('نُور', 'noûr', 'lumière'), W('دِين', 'dîn', 'religion'), W('زَيْت', 'zayt', 'huile'), W('لَذِيذ', 'ladhîdh', 'délicieux')] },
    { intro: ['ه', 'ك', '@tamarbuta'], words: [W('هُوَ', 'houwa', 'lui'), W('كِتَاب', 'kitâb', 'livre'), W('مَدِينَة', 'madîna', 'ville')] },
    { intro: ['ف', 'ق'], words: [W('فِي', 'fî', 'dans'), W('قَالَ', 'qâla', 'il a dit'), W('قَلْب', 'qalb', 'cœur')] },
    { intro: ['ج', 'ح', 'خ'], words: [W('حَلَال', 'ḥalâl', 'licite'), W('خُبْز', 'khoubz', 'pain'), W('جَبَل', 'jabal', 'montagne')] },
    { intro: ['ع', 'غ', '@alifmaqsura'], words: [W('عَبْد', 'ʿabd', 'serviteur'), W('عَلَى', 'ʿalâ', 'sur'), W('مَغْرِب', 'maghrib', 'couchant, Maghreb')],
      trophy: { ar: 'عَبْدُ الله', tr: 'ʿAbdou-llâh', fr: 'Serviteur de Dieu : le prénom Abdullah.', t: 'Tu sais lire ce prénom' } },
    { intro: ['س', 'ش', 'ص', 'ض'], words: [W('بِسْمِ', 'bismi', 'au nom de'), W('سَلَام', 'salâm', 'paix'), W('شَمْس', 'chams', 'soleil'), W('صَبْر', 'ṣabr', 'patience'), W('رَمَضَان', 'ramaḍân', 'Ramadan')] },
    { intro: ['ط', 'ظ', '@hamza'], words: [W('صِرَاط', 'ṣirâṭ', 'chemin'), W('ظُلْم', 'ẓoulm', 'injustice'), W('أَنَا', 'anâ', 'moi'), W('إِلَى', 'ilâ', 'vers'), W('مَاء', 'mâʾ', 'eau')] },
    { intro: ['@chadda'], words: [W('رَبّ', 'rabb', 'Seigneur'), W('إِنَّ', 'inna', 'certes')],
      trophy: { ar: 'بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيمِ', tr: 'bismi-llâhi r-raḥmâni r-raḥîm', fr: 'Au nom de Dieu, le Tout Miséricordieux, le Très Miséricordieux.', t: 'Tu lis la Basmala',
        notes: ['Le ا de l’article ال ne se prononce pas quand on enchaîne : bismi-llâh.', 'Devant une lettre qui porte une chadda, ici ر, le ل de l’article se tait : ar-raḥmân.', 'Le petit alif suspendu au-dessus du م allonge le « a » : raḥmân.'] } },
  ];
  // Ce qu'il faut avoir vu pour lire un caractère donné.
  const NEEDS = { 'َ': '@fatha', 'ِ': '@kasra', 'ُ': '@damma', 'ْ': '@sukun', 'ّ': '@chadda', 'ة': '@tamarbuta', 'ى': '@alifmaqsura', 'ء': '@hamza', 'أ': '@hamza', 'إ': '@hamza' };
  // Couronne de la rosace : un segment par signe.
  const CROWN = ['@fatha', '@kasra', '@sukun', '@damma', '@longues', '@tamarbuta', '@hamza', '@chadda'];
  return { LETTERS, NC, SOSIES, SIGNS, LESSONS, NEEDS, CROWN, ORDER: Object.keys(LETTERS) };
})();
