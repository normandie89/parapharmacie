// Texts of the home page (French + Arabic).
// Links use [text](/address): a site address (collection, product, page) or a full URL.
// Category images come from the collections (Admin → Collections → image).

const fr = {
  meta: {
    title: "Parapharmacie en ligne Maroc | Santé & matériel médical",
    description:
      "Parapharmacie en ligne au Maroc : produits de santé, matériel médical, orthopédie et confort. Commandez en ligne et faites-vous livrer chez vous.",
  },
  hero: {
    title: "Parapharmacie en ligne au Maroc",
    subtitle: "Matériel médical, orthopédie et confort au quotidien",
    text: "Tensiomètres, stéthoscopes, fauteuils roulants, lits et matelas anti-escarres, ceintures lombaires ou sabots médicaux : Pharmacie Para réunit dans une seule boutique les produits utiles à votre santé, à celle de vos proches ou à votre activité professionnelle. Commandez en ligne et recevez votre colis partout au Maroc.",
    cta: "Découvrir la boutique",
    bullets: ["Livraison partout au Maroc", "Retour sous 14 jours", "Conseil par téléphone et WhatsApp"],
  },
  categories: { title: "Nos catégories" },
  selection: { title: "Notre sélection", cta: "Voir toute la boutique" },
  homeCare: {
    title: "Matériel médical pour la maison et les soins",
    body: `Notre rayon de matériel médical rassemble les équipements utiles à domicile, après une hospitalisation ou dans un cadre professionnel. Pour équiper une chambre, vous pouvez choisir un [lit électrique 3 positions](/lit-electrique-3-positions-2), un [lit électrique 3 articulations](/lit-electrique-3-articulations) ou un lit mécanique 2 articulations.

Pour prévenir les escarres chez une personne alitée ou en fauteuil, nous proposons des matelas gaufriers, à air alternating ou à eau, des coussins circulaires et carrés, ainsi que des talonnières et des coudières qui protègent les zones d'appui fragiles.

Le choix entre un lit mécanique et un lit électrique dépend surtout de la fréquence des réglages : la télécommande d'un lit électrique permet au patient de changer de position seul, tandis qu'un lit mécanique, réglé à la manivelle, convient lorsqu'un aidant est présent. Vérifiez aussi les dimensions de la pièce et la présence de barrières latérales.

Avant un retour à domicile, faites le point sur les gestes du quotidien : se coucher et se relever, rester assis longtemps, se déplacer dans le logement. L'équipe médicale qui suit le patient reste la mieux placée pour indiquer le matériel nécessaire, et notre [service client](/contact) vous aide à comparer les modèles.`,
    cta: "Voir les lits et matelas anti-escarres",
    href: "/matelas-anti-escarre",
  },
  orthopedics: {
    title: "Orthopédie, mobilité et confort au quotidien",
    body: `Les produits orthopédiques maintiennent une articulation, soulagent le dos ou aident à retrouver de l'autonomie. Pour le dos, comparez la [ceinture lombaire renforcée](/ceinture-lombaire-renforcee), le redresse-dos transpirable ou le coussin support lombaire. Pour les articulations, nous proposons des genouillères et des chevillères stabilisatrices ou ligamentaires.

La taille compte autant que le modèle : mesurez votre tour de taille, de genou ou de cheville et comparez avec le guide indiqué sur la fiche produit. Trop serré, un support gêne la circulation ; trop large, il ne maintient pas.

Pour se déplacer, le choix va du fauteuil roulant pliable classique au modèle léger en aluminium, jusqu'au fauteuil hémiplégique inclinable et aux fauteuils électriques. Notre guide [fauteuil roulant manuel ou électrique](/blog/fauteuil-roulant-manuel-ou-electrique) vous aide à choisir selon l'usage. Les chaussures pour pieds diabétiques et le correcteur d'hallux valgus complètent la gamme. Pour les soignants qui restent debout de longues heures, les sabots médicaux lavables ou autoclavables allient confort et hygiène.`,
    cta: "Voir les fauteuils roulants",
    href: "/chaise-roulante",
    tiles: [
      { title: "Maintien du dos", href: "/ceinture-lombaire" },
      { title: "Genouillères et chevillères", href: "/attelle-de-zimmer" },
      { title: "Fauteuils roulants", href: "/chaise-roulante" },
      { title: "Chaussures et sabots", href: "/sabot-medical" },
    ],
  },
  devices: {
    title: "Appareils médicaux pour particuliers et professionnels",
    intro:
      "Suivez votre santé à la maison ou équipez un cabinet : chaque fiche produit présente les caractéristiques, le prix et la disponibilité de l'appareil pour comparer avant d'acheter. Pour un tensiomètre au bras, vérifiez que la taille du brassard correspond à votre tour de bras ; pour un stéthoscope, choisissez entre pavillon simple et double selon votre pratique.",
    cards: [
      {
        title: "Tensiomètres",
        body: "Pour la maison, un tensiomètre électronique au bras, comme l'[Omron M3 Comfort](/tensiometre-brassard-omron-m3-comfort), ou au poignet, plus compact. Pour les cabinets : tensiomètres manuels Spengler, modèle mural à cadran et holter tensionnel. À lire : [choisir son tensiomètre](/blog/comment-bien-choisir-son-tensiometre-bras-ou-poignet).",
        cta: "Voir les tensiomètres",
        href: "/appareil-tension",
      },
      {
        title: "Stéthoscopes et otoscopes",
        body: "Stéthoscopes Littmann Classic III et Master Cardiology, modèles Spengler et stéthoscope de Pinard en aluminium. Côté [otoscopes](/otoscope) : fibre optique Kawe et Spengler, et un otoscope vidéo. Étudiant ? Voir [quel stéthoscope choisir](/blog/quel-stethoscope-choisir-etudiant).",
        cta: "Voir les stéthoscopes",
        href: "/stethoscope",
      },
      {
        title: "Pesage et bien-être",
        body: "Pèse-personnes en verre, pèse-personne impédancemètre et pèse-bébé électronique pour suivre le poids de la naissance à l'âge adulte. Chauffe-matelas, coussins chauffants et amplificateurs auditifs Beurer complètent l'offre.",
        cta: "Voir le pesage",
        href: "/pesage",
      },
    ],
  },
  local: {
    title: "Votre parapharmacie à Marrakech, avec livraison partout au Maroc",
    body: `Basée à Marrakech, Pharmacie Para traite les commandes des particuliers comme des professionnels dans tout le Royaume. Que vous habitiez Casablanca, Rabat, Tanger, Agadir ou une autre ville, vous consultez les produits et commandez depuis votre téléphone ou votre ordinateur, sans chercher une référence de magasin en magasin.

Les délais de livraison sont généralement de 2 à 5 jours ouvrés, et les frais varient selon le transporteur et votre localisation. Indiquez une adresse complète et un numéro joignable : le transporteur peut vous appeler pour organiser la remise du colis. Pour un article volumineux, comme un lit médical ou un fauteuil roulant électrique, prévoyez un accès dégagé au logement.

Les professionnels qui équipent un cabinet ou une clinique peuvent regrouper plusieurs articles dans une même commande. Pour un besoin en quantité, contactez-nous avant de valider afin de vérifier la disponibilité de chaque référence et le délai de livraison.`,
    boxTitle: "Livraison et service client",
    delivery: ["Livraison dans toutes les villes du Maroc", "Délai habituel : 2 à 5 jours ouvrés", "Frais selon le transporteur et votre ville"],
    whatsappLabel: "(téléphone et WhatsApp)",
  },
  howTo: {
    title: "Comment commander ?",
    intro: "Commander sur Pharmacie Para se fait en quelques étapes, depuis un téléphone comme depuis un ordinateur. La recherche et le panier restent accessibles en haut de chaque page.",
    steps: [
      { title: "Choisir", text: "Parcourez les catégories ou utilisez la recherche pour trouver votre produit." },
      { title: "Ajouter au panier", text: "Vérifiez le prix, la taille et la disponibilité indiqués sur la fiche." },
      { title: "Valider", text: "Laissez votre nom, votre téléphone et votre adresse : nous vous appelons pour confirmer." },
      { title: "Recevoir", text: "Votre colis est livré à domicile, partout au Maroc. Vous payez à la livraison." },
    ],
    note: "Avant de valider votre commande, vérifiez les dimensions, les caractéristiques et la disponibilité indiquées sur la fiche produit. Une question ou besoin d'un conseil ? Écrivez-nous sur {whatsapp}, appelez-nous au même numéro ou envoyez un e-mail à {email}.",
    whatsappText: "WhatsApp au {phone}",
  },
  why: {
    title: "Pourquoi choisir Pharmacie Para ?",
    intro: "Nous sélectionnons des produits pour les particuliers, les professionnels de santé et les établissements de soins : cabinets médicaux, laboratoires, cliniques et hôpitaux.",
    points: [
      { strong: "Un large choix", text: " : appareils de mesure, instruments médicaux, mobilité, orthopédie et confort." },
      { strong: "Des fiches détaillées", text: " : description, caractéristiques, prix et disponibilité pour comparer deux modèles avant d'acheter." },
      { strong: "Une livraison partout au Maroc", text: ", généralement en 2 à 5 jours ouvrés." },
      { strong: "Retour sous 14 jours", text: " pour les produits non ouverts et en parfait état." },
      { strong: "Un service client joignable", text: " par téléphone, WhatsApp ou e-mail." },
    ],
    outro: "Si une information vous manque sur une fiche, posez votre question avant de commander. Pour en savoir plus sur notre activité, découvrez [qui nous sommes](/a-propos).",
  },
  brands: {
    title: "Nos marques de matériel médical",
    body: `Nous proposons des références de marques reconnues dans le matériel médical : Beurer, Omron, Spengler, Littmann et Kawe, mais aussi Contec et Optimium, selon les produits disponibles. Les professionnels de santé apprécient les stéthoscopes Littmann et les instruments Spengler ou Kawe ; pour un usage à la maison, les particuliers se tournent souvent vers les tensiomètres Omron et Beurer.

Pour choisir le bon modèle, comparez les dimensions, les caractéristiques techniques et les accessoires inclus, comme le brassard, les embouts ou les câbles. Les photos et les descriptions de chaque fiche vous aident à vérifier la compatibilité avec votre usage, à domicile ou en cabinet.`,
    // Shown when no brand has been created in the admin yet
    fallback: ["Beurer", "Omron", "Spengler", "Littmann", "Kawe", "Contec", "Optimium"],
  },
  faq: {
    title: "Questions fréquentes",
    items: [
      { q: "Quels produits proposez-vous ?", a: "Du matériel médical, des appareils de mesure, des instruments, des produits orthopédiques, des aides à la mobilité et des articles de confort. Toutes les catégories sont accessibles depuis la [boutique](/catalogue)." },
      { q: "Livrez-vous partout au Maroc ?", a: "Oui, notamment à Casablanca, Rabat, Tanger, Agadir et Marrakech. Comptez généralement 2 à 5 jours ouvrés ; les frais dépendent du transporteur et de votre ville." },
      { q: "Vendez-vous aux professionnels de santé ?", a: "Oui. Médecins, infirmiers, étudiants en santé, cabinets, cliniques et hôpitaux commandent chez nous, comme les particuliers." },
      { q: "Comment choisir la bonne taille ?", a: "Mesurez la zone concernée (tour de taille, de genou ou de cheville) et comparez avec le guide de la fiche produit. En cas de doute, contactez-nous avant de commander." },
      { q: "Comment vérifier la disponibilité ?", a: "La disponibilité est indiquée sur chaque fiche produit. Pour plusieurs articles ou un équipement volumineux, contactez-nous pour confirmer le délai." },
      { q: "Avez-vous des solutions anti-escarres ?", a: "Oui : matelas gaufriers, à air alternating ou à eau, coussins anti-escarres, talonnières et coudières, ainsi que des lits médicaux réglables." },
      { q: "Puis-je retourner un produit ?", a: "Oui. Les produits non ouverts et en parfait état peuvent être retournés sous 14 jours." },
      { q: "Comment contacter le service client ?", a: "Par téléphone ou WhatsApp au {phone}, par e-mail à {email} ou via la page [Contact](/contact)." },
    ],
  },
};

export type HomeContent = typeof fr;

const ar: HomeContent = {
  meta: {
    title: "صيدلية شبه طبية على الإنترنت بالمغرب | الصحة والمعدات الطبية",
    description:
      "صيدلية شبه طبية على الإنترنت بالمغرب: منتجات صحية، معدات طبية، أجهزة تقويم العظام ومستلزمات الراحة. اطلب عبر الإنترنت وتوصل بطلبك إلى باب منزلك.",
  },
  hero: {
    title: "صيدلية شبه طبية على الإنترنت بالمغرب",
    subtitle: "معدات طبية، تقويم العظام وراحة يومية",
    text: "أجهزة قياس الضغط، السماعات الطبية، الكراسي المتحركة، الأسرّة والمراتب المضادة لقرح الفراش، أحزمة أسفل الظهر أو الأحذية الطبية: تجمع Pharmacie Para في متجر واحد المنتجات المفيدة لصحتك وصحة أقاربك أو لنشاطك المهني. اطلب عبر الإنترنت وتوصل بطردك في جميع أنحاء المغرب.",
    cta: "اكتشف المتجر",
    bullets: ["التوصيل إلى جميع أنحاء المغرب", "الإرجاع خلال 14 يومًا", "النصيحة عبر الهاتف وواتساب"],
  },
  categories: { title: "أصنافنا" },
  selection: { title: "مختاراتنا", cta: "عرض كل المتجر" },
  homeCare: {
    title: "معدات طبية للمنزل والعلاج",
    body: `يضم قسم المعدات الطبية لدينا التجهيزات المفيدة في المنزل، بعد الاستشفاء أو في إطار مهني. لتجهيز غرفة، يمكنك اختيار [سرير كهربائي بثلاث وضعيات](/lit-electrique-3-positions-2) أو [سرير كهربائي بثلاث مفاصل](/lit-electrique-3-articulations) أو سرير ميكانيكي بمفصلين.

للوقاية من قرح الفراش لدى الشخص طريح الفراش أو المستعمل للكرسي المتحرك، نقترح مراتب بخلايا، بالهواء المتناوب أو بالماء، ووسائد دائرية ومربعة، بالإضافة إلى واقيات الكعب والمرفق التي تحمي مناطق الارتكاز الحساسة.

يتوقف الاختيار بين السرير الميكانيكي والسرير الكهربائي أساسًا على عدد مرات الضبط: يتيح جهاز التحكم في السرير الكهربائي للمريض تغيير وضعيته بمفرده، بينما يناسب السرير الميكانيكي، الذي يُضبط بالمقبض، وجود مرافق. تحقق أيضًا من أبعاد الغرفة ووجود الحواجز الجانبية.

قبل العودة إلى المنزل، راجع الحركات اليومية: الاستلقاء والنهوض، الجلوس لمدة طويلة، التنقل داخل المسكن. يبقى الفريق الطبي المتابع للمريض الأقدر على تحديد المعدات اللازمة، و[خدمة الزبناء](/contact) لدينا تساعدك على مقارنة النماذج.`,
    cta: "عرض الأسرّة والمراتب المضادة لقرح الفراش",
    href: "/matelas-anti-escarre",
  },
  orthopedics: {
    title: "تقويم العظام، التنقل والراحة اليومية",
    body: `تثبّت منتجات تقويم العظام المفصل، وتخفف آلام الظهر أو تساعد على استعادة الاستقلالية. بالنسبة للظهر، قارن بين [حزام أسفل الظهر المعزز](/ceinture-lombaire-renforcee) ومقوّم الظهر المسامي ووسادة دعم أسفل الظهر. وبالنسبة للمفاصل، نقترح دعامات الركبة والكاحل المثبتة أو الرباطية.

المقاس مهم بقدر أهمية النموذج: قِس محيط خصرك أو ركبتك أو كاحلك وقارنه بالدليل المذكور في صفحة المنتج. الدعامة الضيقة جدًا تعيق الدورة الدموية، والواسعة جدًا لا تثبّت.

للتنقل، يمتد الاختيار من الكرسي المتحرك الكلاسيكي القابل للطي إلى النموذج الخفيف من الألومنيوم، وصولًا إلى الكرسي المائل لمرضى الشلل النصفي والكراسي الكهربائية. يساعدك دليلنا [كرسي متحرك يدوي أم كهربائي](/blog/fauteuil-roulant-manuel-ou-electrique) على الاختيار حسب الاستعمال. وتكمل التشكيلةَ أحذيةُ القدم السكرية ومصحح إبهام القدم الأروح. أما لمهنيي الصحة الذين يقفون لساعات طويلة، فتجمع الأحذية الطبية القابلة للغسل أو التعقيم بين الراحة والنظافة.`,
    cta: "عرض الكراسي المتحركة",
    href: "/chaise-roulante",
    tiles: [
      { title: "دعم الظهر", href: "/ceinture-lombaire" },
      { title: "دعامات الركبة والكاحل", href: "/attelle-de-zimmer" },
      { title: "الكراسي المتحركة", href: "/chaise-roulante" },
      { title: "الأحذية الطبية", href: "/sabot-medical" },
    ],
  },
  devices: {
    title: "أجهزة طبية للأفراد والمهنيين",
    intro:
      "تابع صحتك في المنزل أو جهّز عيادتك: تعرض كل صفحة منتج خصائص الجهاز وسعره وتوفره للمقارنة قبل الشراء. بالنسبة لجهاز قياس الضغط على الذراع، تأكد من أن مقاس الكُم يناسب محيط ذراعك؛ وبالنسبة للسماعة الطبية، اختر بين الرأس الأحادي والمزدوج حسب ممارستك.",
    cards: [
      {
        title: "أجهزة قياس الضغط",
        body: "للمنزل، جهاز إلكتروني على الذراع مثل [Omron M3 Comfort](/tensiometre-brassard-omron-m3-comfort)، أو على المعصم وهو أصغر حجمًا. وللعيادات: أجهزة Spengler اليدوية، ونموذج حائطي بمؤشر وجهاز هولتر للضغط. للقراءة: [كيف تختار جهاز قياس الضغط](/blog/comment-bien-choisir-son-tensiometre-bras-ou-poignet).",
        cta: "عرض أجهزة قياس الضغط",
        href: "/appareil-tension",
      },
      {
        title: "السماعات الطبية ومناظير الأذن",
        body: "سماعات Littmann Classic III وMaster Cardiology، ونماذج Spengler وسماعة Pinard من الألومنيوم. أما [مناظير الأذن](/otoscope): بالألياف البصرية من Kawe وSpengler، ومنظار أذن بالفيديو. طالب؟ اطلع على [أي سماعة طبية تختار](/blog/quel-stethoscope-choisir-etudiant).",
        cta: "عرض السماعات الطبية",
        href: "/stethoscope",
      },
      {
        title: "الوزن والعافية",
        body: "موازين زجاجية، ميزان بقياس مكونات الجسم وميزان إلكتروني للرضع لمتابعة الوزن من الولادة إلى سن الرشد. وتكمل العرضَ أغطيةُ التدفئة للفراش والوسائد الحرارية ومضخمات السمع من Beurer.",
        cta: "عرض الموازين",
        href: "/pesage",
      },
    ],
  },
  local: {
    title: "صيدليتك شبه الطبية بمراكش، مع التوصيل إلى جميع أنحاء المغرب",
    body: `انطلاقًا من مراكش، تعالج Pharmacie Para طلبات الأفراد والمهنيين في جميع أنحاء المملكة. سواء كنت تقيم في الدار البيضاء أو الرباط أو طنجة أو أكادير أو أي مدينة أخرى، تتصفح المنتجات وتطلب من هاتفك أو حاسوبك، دون البحث عن المنتج من متجر لآخر.

تتراوح مدة التوصيل عادة بين 2 و5 أيام عمل، وتختلف الرسوم حسب شركة النقل وموقعك. أدخل عنوانًا كاملًا ورقمًا يمكن الاتصال به: قد يتصل بك الناقل لتنظيم تسليم الطرد. وبالنسبة للمنتجات كبيرة الحجم، مثل السرير الطبي أو الكرسي المتحرك الكهربائي، احرص على أن يكون الولوج إلى المسكن سهلًا.

يمكن للمهنيين الذين يجهزون عيادة أو مصحة جمع عدة منتجات في طلب واحد. وللطلبات بكميات كبيرة، اتصل بنا قبل التأكيد للتحقق من توفر كل منتج ومدة التوصيل.`,
    boxTitle: "التوصيل وخدمة الزبناء",
    delivery: ["التوصيل إلى جميع مدن المغرب", "المدة المعتادة: من 2 إلى 5 أيام عمل", "الرسوم حسب الناقل ومدينتك"],
    whatsappLabel: "(الهاتف وواتساب)",
  },
  howTo: {
    title: "كيف تطلب؟",
    intro: "الطلب من Pharmacie Para يتم في بضع خطوات، من الهاتف أو من الحاسوب. يبقى البحث وسلة التسوق في متناولك أعلى كل صفحة.",
    steps: [
      { title: "اختر", text: "تصفح الأصناف أو استعمل البحث للعثور على منتجك." },
      { title: "أضف إلى السلة", text: "تحقق من السعر والمقاس والتوفر المذكورة في صفحة المنتج." },
      { title: "أكّد", text: "اترك اسمك ورقم هاتفك وعنوانك: سنتصل بك للتأكيد." },
      { title: "استلم", text: "يُسلَّم طردك إلى المنزل في جميع أنحاء المغرب. الدفع عند الاستلام." },
    ],
    note: "قبل تأكيد طلبك، تحقق من الأبعاد والخصائص والتوفر المذكورة في صفحة المنتج. لديك سؤال أو تحتاج إلى نصيحة؟ راسلنا على {whatsapp}، أو اتصل بنا على نفس الرقم، أو أرسل بريدًا إلكترونيًا إلى {email}.",
    whatsappText: "واتساب {phone}",
  },
  why: {
    title: "لماذا تختار Pharmacie Para؟",
    intro: "نختار منتجات للأفراد ولمهنيي الصحة ولمؤسسات العلاج: العيادات الطبية والمختبرات والمصحات والمستشفيات.",
    points: [
      { strong: "اختيار واسع", text: ": أجهزة القياس، الأدوات الطبية، التنقل، تقويم العظام والراحة." },
      { strong: "صفحات منتجات مفصلة", text: ": الوصف، الخصائص، السعر والتوفر لمقارنة نموذجين قبل الشراء." },
      { strong: "التوصيل إلى جميع أنحاء المغرب", text: "، عادة خلال 2 إلى 5 أيام عمل." },
      { strong: "الإرجاع خلال 14 يومًا", text: " للمنتجات غير المفتوحة والسليمة تمامًا." },
      { strong: "خدمة زبناء متاحة", text: " عبر الهاتف وواتساب والبريد الإلكتروني." },
    ],
    outro: "إذا نقصتك معلومة في صفحة منتج، اطرح سؤالك قبل الطلب. ولمعرفة المزيد عن نشاطنا، اكتشف [من نحن](/a-propos).",
  },
  brands: {
    title: "علاماتنا للمعدات الطبية",
    body: `نقترح منتجات من علامات معروفة في مجال المعدات الطبية: Beurer وOmron وSpengler وLittmann وKawe، وكذلك Contec وOptimium، حسب المنتجات المتوفرة. يفضّل مهنيو الصحة سماعات Littmann وأدوات Spengler أو Kawe؛ أما للاستعمال المنزلي، فيتجه الأفراد غالبًا إلى أجهزة قياس الضغط Omron وBeurer.

لاختيار النموذج المناسب، قارن الأبعاد والخصائص التقنية والملحقات المرفقة، مثل الكُم أو الأطراف أو الكابلات. تساعدك صور وأوصاف كل صفحة على التحقق من ملاءمة المنتج لاستعمالك، في المنزل أو في العيادة.`,
    fallback: ["Beurer", "Omron", "Spengler", "Littmann", "Kawe", "Contec", "Optimium"],
  },
  faq: {
    title: "أسئلة شائعة",
    items: [
      { q: "ما هي المنتجات التي تقترحونها؟", a: "معدات طبية، أجهزة قياس، أدوات، منتجات تقويم العظام، وسائل مساعدة على التنقل ومستلزمات الراحة. جميع الأصناف متاحة من [المتجر](/catalogue)." },
      { q: "هل توصلون إلى جميع أنحاء المغرب؟", a: "نعم، خاصة إلى الدار البيضاء والرباط وطنجة وأكادير ومراكش. احتسب عادة من 2 إلى 5 أيام عمل؛ وتتوقف الرسوم على الناقل ومدينتك." },
      { q: "هل تبيعون لمهنيي الصحة؟", a: "نعم. الأطباء والممرضون وطلبة الصحة والعيادات والمصحات والمستشفيات يطلبون منا، مثل الأفراد." },
      { q: "كيف أختار المقاس المناسب؟", a: "قِس المنطقة المعنية (محيط الخصر أو الركبة أو الكاحل) وقارنه بدليل المقاسات في صفحة المنتج. وعند الشك، اتصل بنا قبل الطلب." },
      { q: "كيف أتحقق من توفر المنتج؟", a: "التوفر مذكور في كل صفحة منتج. وبالنسبة لعدة منتجات أو معدات كبيرة الحجم، اتصل بنا لتأكيد المدة." },
      { q: "هل لديكم حلول مضادة لقرح الفراش؟", a: "نعم: مراتب بخلايا، بالهواء المتناوب أو بالماء، وسائد مضادة لقرح الفراش، واقيات الكعب والمرفق، بالإضافة إلى أسرّة طبية قابلة للضبط." },
      { q: "هل يمكنني إرجاع منتج؟", a: "نعم. يمكن إرجاع المنتجات غير المفتوحة والسليمة تمامًا خلال 14 يومًا." },
      { q: "كيف أتصل بخدمة الزبناء؟", a: "عبر الهاتف أو واتساب على {phone}، أو عبر البريد الإلكتروني {email}، أو من صفحة [اتصل بنا](/contact)." },
    ],
  },
};

export const homeContent = { fr, ar };
