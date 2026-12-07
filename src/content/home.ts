// Texts of the home page (French + Arabic), section by section, in the order of the design.
// Each "title" is two lines: [first line, second line].
// "collection" = slug of the collection whose products are shown in the carousel
// (Admin → Collections). A carousel is hidden while its collection has no product.
// Links in texts can be written [text](/address).

type Link = { label: string; href: string };
type Rail = { collection: string; title: [string, string]; text: string; link: Link };

export type HomeContent = {
  meta: { title: string; description: string };
  hero: { title: [string, string]; intro: string; cta: string; advice: string; visualLabels: [string, string, string] };
  showcase: { eyebrow: string; title: [string, string]; text: string; points: string[]; cta: string };
  selection: { title: [string, string]; text: string; link: Link; note: string; all: string };
  editorial: { title: [string, string]; cta: string };
  homeCare: Rail;
  atelier: {
    collection: string;
    title: [string, string];
    text: string;
    eyebrow: string;
    storyTitle: [string, string];
    storyLink: Link;
    link: Link;
  };
  devices: Rail[];
  engagements: { title: [string, string]; items: { title: string; text: string; href: string }[] };
  delivery: { title: [string, string]; text: string; link: Link; mapLabel: string; facts: [string, string][] };
  faq: { eyebrow: string; title: string; items: { q: string; a: string }[]; cta: string };
  brandsFallback: string[];
};

const fr: HomeContent = {
  meta: {
    title: "Parapharmacie en ligne Maroc | Santé & matériel médical",
    description:
      "Parapharmacie en ligne au Maroc : produits de santé, matériel médical, orthopédie et confort. Commandez en ligne et faites-vous livrer chez vous.",
  },
  hero: {
    title: ["Parapharmacie en ligne", "au Maroc."],
    intro:
      "Matériel médical, orthopédie et confort au quotidien : tensiomètres, stéthoscopes, fauteuils roulants, matelas anti-escarres, ceintures lombaires et sabots médicaux, livrés partout au Maroc.",
    cta: "Découvrir la boutique",
    advice: "Demander conseil",
    visualLabels: ["Tensiomètre manuel Spengler", "Thermomètre sans contact Spengler", "Stéthoscope"],
  },
  showcase: {
    eyebrow: "Parapharmacie en ligne au Maroc",
    title: ["Votre santé.", "Dans le détail."],
    text: "Pharmacie Para est votre parapharmacie en ligne au Maroc, basée à Marrakech. Tensiomètres, thermomètres, stéthoscopes, orthopédie et matériel médical : tout pour prendre soin de vous à la maison, équiper un cabinet ou une clinique, avec des marques reconnues à prix compétitifs.",
    points: [
      "Conseils avant l'achat, par téléphone ou WhatsApp",
      "Livraison partout au Maroc, paiement à la livraison",
      "Pour les particuliers, les médecins et les cliniques",
    ],
    cta: "Découvrir Pharmacie Para",
  },
  selection: {
    title: ["Des marques reconnues.", "Une sélection à explorer."],
    text: "Beurer, Omron, Spengler, Littmann, Kawe, Contec et Optimium : des références choisies pour les particuliers, les professionnels de santé et les établissements de soins.",
    link: { label: "Toutes les marques", href: "/marques" },
    note: "Livraison partout au Maroc en 2 à 5 jours ouvrés. Paiement à la livraison, retour sous 14 jours.",
    all: "Toute la boutique ↗",
  },
  editorial: { title: ["Le soin", "au quotidien."], cta: "Explorer la boutique" },
  homeCare: {
    collection: "matelas-anti-escarre",
    title: ["Matériel médical.", "Pour la maison et les soins."],
    text: "Lits électriques ou mécaniques, matelas gaufriers, à air ou à eau, coussins, talonnières et coudières : l'essentiel pour équiper une chambre après une hospitalisation et prévenir les escarres.",
    link: { label: "Voir les lits et matelas anti-escarres", href: "/matelas-anti-escarre" },
  },
  atelier: {
    collection: "chaise-roulante",
    title: ["Orthopédie et mobilité.", "Le confort au quotidien."],
    text: "Ceintures lombaires, genouillères, chevillères, fauteuils roulants pliables, légers ou électriques, chaussures pour pieds diabétiques et sabots médicaux : retrouvez votre autonomie.",
    eyebrow: "MAINTIEN ET SOUTIEN",
    storyTitle: ["Le bon support.", "À la bonne taille."],
    storyLink: { label: "Voir les ceintures lombaires ↗", href: "/ceinture-lombaire" },
    link: { label: "Voir les fauteuils roulants ↗", href: "/chaise-roulante" },
  },
  devices: [
    {
      collection: "appareil-tension",
      title: ["Les tensiomètres.", "À la maison ou au cabinet."],
      text: "Au bras comme l'Omron M3 Comfort, au poignet plus compact, ou manuels Spengler pour les professionnels. Vérifiez que la taille du brassard correspond à votre tour de bras.",
      link: { label: "Voir les tensiomètres", href: "/appareil-tension" },
    },
    {
      collection: "stethoscope",
      title: ["Les stéthoscopes.", "Littmann, Spengler et Pinard."],
      text: "Littmann Classic III et Master Cardiology, modèles Spengler, stéthoscope de Pinard, et otoscopes Kawe et Spengler. Pavillon simple ou double, selon votre pratique.",
      link: { label: "Voir les stéthoscopes", href: "/stethoscope" },
    },
    {
      collection: "pesage",
      title: ["Pesage et bien-être.", "De la naissance à l'âge adulte."],
      text: "Pèse-personnes en verre, impédancemètres et pèse-bébés électroniques, complétés par les chauffe-matelas, coussins chauffants et amplificateurs auditifs Beurer.",
      link: { label: "Voir le pesage", href: "/pesage" },
    },
  ],
  engagements: {
    title: ["Pourquoi choisir", "Pharmacie Para ?"],
    items: [
      { title: "Un large choix.", text: "Appareils de mesure, instruments médicaux, mobilité, orthopédie et confort, pour les particuliers comme pour les professionnels.", href: "/catalogue" },
      { title: "Des fiches détaillées.", text: "Description, caractéristiques, prix et disponibilité pour comparer deux modèles avant d'acheter.", href: "/catalogue" },
      { title: "Un conseil à votre écoute.", text: "Une question sur une taille ou un modèle ? Notre équipe répond par téléphone, WhatsApp ou e-mail.", href: "/contact" },
    ],
  },
  delivery: {
    title: ["Votre commande.", "Livrée partout au Maroc."],
    text: "Basés à Marrakech, nous livrons dans toutes les villes du Maroc en 2 à 5 jours ouvrés. Choisissez vos produits, laissez votre nom et votre téléphone : nous vous appelons pour confirmer, et vous payez à la livraison. Retour sous 14 jours pour les produits non ouverts.",
    link: { label: "Nous contacter", href: "/contact" },
    mapLabel: "Carte du Maroc : livraison depuis Marrakech vers toutes les villes",
    facts: [
      ["2 à 5 jours", "Délai de livraison"],
      ["À la livraison", "Paiement en espèces"],
      ["14 jours", "Pour changer d'avis"],
    ],
  },
  faq: {
    eyebrow: "QUESTIONS FRÉQUENTES",
    title: "À savoir avant de commander.",
    items: [
      { q: "Quels produits proposez-vous ?", a: "Du matériel médical, des appareils de mesure, des instruments, des produits orthopédiques, des aides à la mobilité et des articles de confort. Toutes les catégories sont accessibles depuis la [boutique](/catalogue)." },
      { q: "Livrez-vous partout au Maroc ?", a: "Oui, notamment à Casablanca, Rabat, Tanger, Agadir et Marrakech. Comptez généralement 2 à 5 jours ouvrés ; les frais dépendent du transporteur et de votre ville." },
      { q: "Vendez-vous aux professionnels de santé ?", a: "Oui. Médecins, infirmiers, étudiants en santé, cabinets, cliniques et hôpitaux commandent chez nous, comme les particuliers." },
      { q: "Comment choisir la bonne taille ?", a: "Mesurez la zone concernée (tour de taille, de genou ou de cheville) et comparez avec le guide de la fiche produit. En cas de doute, contactez-nous avant de commander." },
      { q: "Avez-vous des solutions anti-escarres ?", a: "Oui : matelas gaufriers, à air alternating ou à eau, coussins anti-escarres, talonnières et coudières, ainsi que des lits médicaux réglables." },
      { q: "Puis-je retourner un produit ?", a: "Oui. Les produits non ouverts et en parfait état peuvent être retournés sous 14 jours." },
      { q: "Comment contacter le service client ?", a: "Par téléphone ou WhatsApp au {phone}, par e-mail à {email} ou via la page [Contact](/contact)." },
    ],
    cta: "Demander conseil",
  },
  // Shown in the brand band until brands are added in the admin
  brandsFallback: ["Beurer", "Omron", "Spengler", "Littmann", "Kawe", "Contec", "Optimium"],
};

const ar: HomeContent = {
  meta: {
    title: "صيدلية شبه طبية على الإنترنت بالمغرب | الصحة والمعدات الطبية",
    description:
      "صيدلية شبه طبية على الإنترنت بالمغرب: منتجات صحية، معدات طبية، أجهزة تقويم العظام ومستلزمات الراحة. اطلب عبر الإنترنت وتوصل بطلبك إلى باب منزلك.",
  },
  hero: {
    title: ["صيدلية شبه طبية", "على الإنترنت بالمغرب."],
    intro:
      "معدات طبية، تقويم العظام وراحة يومية: أجهزة قياس الضغط، السماعات الطبية، الكراسي المتحركة، المراتب المضادة لقرح الفراش، أحزمة الظهر والأحذية الطبية، مع التوصيل إلى جميع أنحاء المغرب.",
    cta: "اكتشف المتجر",
    advice: "اطلب نصيحة",
    visualLabels: ["جهاز ضغط يدوي Spengler", "ميزان حرارة دون لمس Spengler", "سماعة طبية"],
  },
  showcase: {
    eyebrow: "صيدلية شبه طبية عبر الإنترنت في المغرب",
    title: ["صحتك.", "بكل تفاصيلها."],
    text: "Pharmacie Para صيدليتك شبه الطبية عبر الإنترنت في المغرب، مقرها في مراكش. أجهزة قياس الضغط، وموازين الحرارة، والسماعات الطبية، ومعدات تقويم العظام، والمعدات الطبية: كل ما تحتاجه للعناية بصحتك في المنزل أو لتجهيز عيادة أو مصحة، من علامات معروفة وبأسعار تنافسية.",
    points: [
      "نصائح قبل الشراء عبر الهاتف أو واتساب",
      "التوصيل إلى جميع أنحاء المغرب والدفع عند الاستلام",
      "للأفراد والأطباء والمصحات",
    ],
    cta: "اكتشف Pharmacie Para",
  },
  selection: {
    title: ["علامات معروفة.", "تشكيلة للاكتشاف."],
    text: "Beurer وOmron وSpengler وLittmann وKawe وContec وOptimium: منتجات مختارة للأفراد ولمهنيي الصحة ولمؤسسات العلاج.",
    link: { label: "جميع العلامات", href: "/marques" },
    note: "التوصيل إلى جميع أنحاء المغرب خلال 2 إلى 5 أيام عمل. الدفع عند الاستلام، والإرجاع خلال 14 يومًا.",
    all: "كل المتجر ↗",
  },
  editorial: { title: ["العناية", "كل يوم."], cta: "تصفح المتجر" },
  homeCare: {
    collection: "matelas-anti-escarre",
    title: ["معدات طبية.", "للمنزل والعلاج."],
    text: "أسرّة كهربائية أو ميكانيكية، مراتب بخلايا أو بالهواء أو بالماء، وسائد وواقيات الكعب والمرفق: كل ما يلزم لتجهيز غرفة بعد الاستشفاء والوقاية من قرح الفراش.",
    link: { label: "عرض الأسرّة والمراتب المضادة لقرح الفراش", href: "/matelas-anti-escarre" },
  },
  atelier: {
    collection: "chaise-roulante",
    title: ["تقويم العظام والتنقل.", "الراحة كل يوم."],
    text: "أحزمة أسفل الظهر، دعامات الركبة والكاحل، كراسي متحركة قابلة للطي أو خفيفة أو كهربائية، أحذية القدم السكرية والأحذية الطبية: استعد استقلاليتك.",
    eyebrow: "التثبيت والدعم",
    storyTitle: ["الدعم المناسب.", "بالمقاس المناسب."],
    storyLink: { label: "عرض أحزمة أسفل الظهر ↗", href: "/ceinture-lombaire" },
    link: { label: "عرض الكراسي المتحركة ↗", href: "/chaise-roulante" },
  },
  devices: [
    {
      collection: "appareil-tension",
      title: ["أجهزة قياس الضغط.", "في المنزل أو في العيادة."],
      text: "على الذراع مثل Omron M3 Comfort، أو على المعصم وهو أصغر حجمًا، أو يدوية من Spengler للمهنيين. تأكد من أن مقاس الكُم يناسب محيط ذراعك.",
      link: { label: "عرض أجهزة قياس الضغط", href: "/appareil-tension" },
    },
    {
      collection: "stethoscope",
      title: ["السماعات الطبية.", "Littmann وSpengler وPinard."],
      text: "Littmann Classic III وMaster Cardiology، نماذج Spengler، سماعة Pinard، ومناظير الأذن من Kawe وSpengler. رأس أحادي أو مزدوج حسب ممارستك.",
      link: { label: "عرض السماعات الطبية", href: "/stethoscope" },
    },
    {
      collection: "pesage",
      title: ["الوزن والعافية.", "من الولادة إلى سن الرشد."],
      text: "موازين زجاجية، موازين بقياس مكونات الجسم وموازين إلكترونية للرضع، إلى جانب أغطية التدفئة والوسائد الحرارية ومضخمات السمع من Beurer.",
      link: { label: "عرض الموازين", href: "/pesage" },
    },
  ],
  engagements: {
    title: ["لماذا تختار", "Pharmacie Para؟"],
    items: [
      { title: "اختيار واسع.", text: "أجهزة القياس، الأدوات الطبية، التنقل، تقويم العظام والراحة، للأفراد والمهنيين.", href: "/catalogue" },
      { title: "صفحات منتجات مفصلة.", text: "الوصف، الخصائص، السعر والتوفر لمقارنة نموذجين قبل الشراء.", href: "/catalogue" },
      { title: "نصيحة في خدمتك.", text: "سؤال عن مقاس أو نموذج؟ يجيبك فريقنا عبر الهاتف أو واتساب أو البريد الإلكتروني.", href: "/contact" },
    ],
  },
  delivery: {
    title: ["طلبك.", "يصلك في جميع أنحاء المغرب."],
    text: "انطلاقًا من مراكش، نوصل إلى جميع مدن المغرب خلال 2 إلى 5 أيام عمل. اختر منتجاتك، واترك اسمك ورقم هاتفك: سنتصل بك للتأكيد، والدفع عند الاستلام. الإرجاع خلال 14 يومًا للمنتجات غير المفتوحة.",
    link: { label: "اتصل بنا", href: "/contact" },
    mapLabel: "خريطة المغرب: التوصيل من مراكش إلى جميع المدن",
    facts: [
      ["2 إلى 5 أيام", "مدة التوصيل"],
      ["عند الاستلام", "الدفع نقدًا"],
      ["14 يومًا", "لتغيير رأيك"],
    ],
  },
  faq: {
    eyebrow: "أسئلة شائعة",
    title: "معلومات قبل الطلب.",
    items: [
      { q: "ما هي المنتجات التي تقترحونها؟", a: "معدات طبية، أجهزة قياس، أدوات، منتجات تقويم العظام، وسائل مساعدة على التنقل ومستلزمات الراحة. جميع الأصناف متاحة من [المتجر](/catalogue)." },
      { q: "هل توصلون إلى جميع أنحاء المغرب؟", a: "نعم، خاصة إلى الدار البيضاء والرباط وطنجة وأكادير ومراكش. احتسب عادة من 2 إلى 5 أيام عمل؛ وتتوقف الرسوم على الناقل ومدينتك." },
      { q: "هل تبيعون لمهنيي الصحة؟", a: "نعم. الأطباء والممرضون وطلبة الصحة والعيادات والمصحات والمستشفيات يطلبون منا، مثل الأفراد." },
      { q: "كيف أختار المقاس المناسب؟", a: "قِس المنطقة المعنية (محيط الخصر أو الركبة أو الكاحل) وقارنه بدليل المقاسات في صفحة المنتج. وعند الشك، اتصل بنا قبل الطلب." },
      { q: "هل لديكم حلول مضادة لقرح الفراش؟", a: "نعم: مراتب بخلايا، بالهواء المتناوب أو بالماء، وسائد مضادة لقرح الفراش، واقيات الكعب والمرفق، بالإضافة إلى أسرّة طبية قابلة للضبط." },
      { q: "هل يمكنني إرجاع منتج؟", a: "نعم. يمكن إرجاع المنتجات غير المفتوحة والسليمة تمامًا خلال 14 يومًا." },
      { q: "كيف أتصل بخدمة الزبناء؟", a: "عبر الهاتف أو واتساب على {phone}، أو عبر البريد الإلكتروني {email}، أو من صفحة [اتصل بنا](/contact)." },
    ],
    cta: "اطلب نصيحة",
  },
  brandsFallback: ["Beurer", "Omron", "Spengler", "Littmann", "Kawe", "Contec", "Optimium"],
};

export const homeContent = { fr, ar };
