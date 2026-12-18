import {
  ChecklistItem,
  CitySalaryBenchmark,
  CompanyInfo,
  CvTip,
  JobListing,
  MarketReport,
} from '../types';

export const JOB_CATEGORIES: {
  id: 'IT' | 'Maaliyadda' | "Hay'adaha" | 'Saadka';
  label: string;
  countLabel: string;
  iconKey: 'code' | 'bank' | 'ngo' | 'logistics';
  tone: 'navy' | 'amber';
}[] = [
  {
    id: 'IT',
    label: 'Farsamada IT',
    countLabel: '42 shaqo',
    iconKey: 'code',
    tone: 'navy',
  },
  {
    id: 'Maaliyadda',
    label: 'Maaliyadda',
    countLabel: '28 shaqo',
    iconKey: 'bank',
    tone: 'amber',
  },
  {
    id: "Hay'adaha",
    label: "Hay'adaha (NGO)",
    countLabel: '54 shaqo',
    iconKey: 'ngo',
    tone: 'navy',
  },
  {
    id: 'Saadka',
    label: 'Saadka',
    countLabel: '36 shaqo',
    iconKey: 'logistics',
    tone: 'amber',
  },
];

export const JOBS_DATA: JobListing[] = [
  {
    id: 'job-fullstack-dahabshiil',
    title: 'Full-Stack Software Engineer',
    companyId: 'dahabshiil-digital',
    companyName: 'Dahabshiil Digital',
    monogram: 'D',
    monogramVariant: 'solid',
    category: 'IT',
    city: 'Hargeysa',
    employmentType: 'Waqti Buuxa',
    tagLabel: 'Cusub',
    salary: '$1,600 - $2,200 / bishii',
    deadline: '30 Dis 2026',
    summary:
      'Dahabshiil Digital waxay raadinaysaa Full-Stack Software Engineer khibrad leh oo ku soo biira kooxda horumarinta adeegyada maaliyadda dhijitaalka ah ee Hargeysa. Waxaad ka shaqayn doontaa nidaamyo casri ah oo u adeega kumanaan macaamiil ah maalin kasta.',
    responsibilities: [
      'Dhisidda iyo dayactirka API-yada iyo adeegyada backend-ka iyadoo la adeegsanayo Node.js ama Go.',
      'Horumarinta bogagga webka ee degdegga ah (React / TypeScript) iyadoo la raacayo nidaamka naqshadda.',
      'Xaqiijinta amniga xogta, tijaabinta koodhka (automated testing), iyo la shaqaynta kooxda naqshadeynta.',
    ],
    requirements: [
      'Ugu yaraan 3 sano oo khibrad ah dhanka Full-Stack Software Engineering.',
      'Aqoon qoto dheer oo ku saabsan PostgreSQL, REST APIs, iyo Git.',
      'Xirfad wada-shaqeyn wanaagsan oo Af-Soomaali iyo Ingiriisi ah.',
    ],
    imageUrl: '/src/assets/images/job_software_hargeisa_1797574614315.jpg',
    imageAlt: 'Injineer software Soomaaliyeed oo ku shaqaynaysa kombiyuutar xafiis casri ah oo ku yaalla Hargeysa',
    searchKeywords: 'full-stack software engineer dahabshiil digital hargeysa react node typescript',
  },
  {
    id: 'job-accountant-salaam',
    title: 'Madaxa Xisaabaadka (Senior Accountant)',
    companyId: 'salaam-bank',
    companyName: 'Salaam Somali Bank',
    monogram: 'S',
    monogramVariant: 'soft',
    category: 'Maaliyadda',
    city: 'Muqdisho',
    employmentType: 'Waqti Buuxa',
    salary: '$1,200 - $1,550 / bishii',
    deadline: '28 Dis 2026',
    summary:
      'Salaam Somali Bank waxay u baahan tahay Madaxa Xisaabaadka oo maamula warbixinada maaliyadeed ee billeedka ah, hubinta xeerarka bangiyada, iyo la-talinta kooxaha maalgashiga ee xarunta Muqdisho.',
    responsibilities: [
      'Diyaarinta iyo hubinta warbixinada maaliyadeed ee bisha iyo sanadka (IFRS & maaliyadda Islaamiga ah).',
      'La socodka xisaabaadka macaamiisha waaweyn iyo hubinta dheellitirka khasnadda.',
      'Hagidda xisaabiyeyaasha da’da yar iyo diyaarinta xogta hanti-dhawrka gudaha.',
    ],
    requirements: [
      'Shahaadada Jaamacadda ee Xisaabaadka ama Maaliyadda (ACCA / CPA waa faa’iido dheeraad ah).',
      'Ugu yaraan 4 sano oo khibrad bangi ama hay’ad maaliyadeed ah.',
      'Xirfad sare oo Excel, ERP, iyo falanqeynta miisaaniyadda ah.',
    ],
    imageUrl: '/src/assets/images/job_finance_mogadishu_1797574614904.jpg',
    imageAlt: 'Madax xisaabaad Soomaaliyeed oo eegaya warbixinaha maaliyadda xafiis bangi oo ku yaalla Muqdisho',
    searchKeywords: 'madaxa xisaabaadka senior accountant salaam somali bank muqdisho maaliyadda',
  },
  {
    id: 'job-security-hormuud',
    title: 'Khibrad-yaqaan Amniga Shabakadda',
    companyId: 'hormuud-telecom',
    companyName: 'Hormuud Telecom',
    monogram: 'H',
    monogramVariant: 'solid',
    category: 'IT',
    city: 'Muqdisho',
    employmentType: 'Waqti Buuxa',
    tagLabel: 'Degdeg',
    salary: '$1,800 - $2,400 / bishii',
    deadline: '04 Jan 2027',
    summary:
      'Hormuud Telecom waxay raadinaysaa Khibrad-yaqaan Amniga Shabakadda (Network Security Specialist) oo ilaaliya kaabayaasha isgaarsiinta, daruuraha, iyo xarumaha xogta ee Muqdisho.',
    responsibilities: [
      'Kormeerka 24/7 ee digniinaha amniga shabakadda iyo ka-hortagga weerarrada internet-ka.',
      'Habaynta darbiyada dabka (Firewalls), VPN-yada, iyo tijaabinta nuglaanshaha nidaamyada.',
      'Diyaarinta qorshayaasha ka-jawaabista xaaladaha degdegga ah ee dhanka teknoolojiyadda.',
    ],
    requirements: [
      'Shahaadooyin caalami ah sida CISSP, CEH, ama CompTIA Security+.',
      '3+ sano oo khibrad ah ilaalinta shabakadaha waaweyn ee isgaarsiinta.',
      'Faham qoto dheer oo ku saabsan Linux, TCP/IP, iyo nidaamyada SIEM.',
    ],
    imageUrl: '/src/assets/images/job_network_telecom_1797574617090.jpg',
    imageAlt: 'Khabiir amniga shabakadda oo baaraysa qalabka fiber optic-ga iyo shaashadaha kormeerka ee Muqdisho',
    searchKeywords: 'khibrad-yaqaan amniga shabakadda cybersecurity network hormuud telecom muqdisho',
  },
  {
    id: 'job-coordinator-himilo',
    title: 'Iskuduwaha Mashaariicda (Project Coordinator)',
    companyId: 'himilo-relief',
    companyName: "Hay'adda Himilo Relief",
    monogram: 'HR',
    monogramVariant: 'soft',
    category: "Hay'adaha",
    city: 'Garoowe',
    employmentType: 'Qandaraas',
    salary: '$1,350 - $1,700 / bishii',
    deadline: '24 Dis 2026',
    summary:
      "Hay'adda Himilo Relief waxay doonaysaa Iskuduwaha Mashaariicda oo hoggaamiya barnaamijyada biyaha, waxbarashada, iyo gargaarka bulshada ee gobollada Puntland iyadoo xaruntu tahay Garoowe.",
    responsibilities: [
      'Iskudubaridka hawlaha kooxaha goobta, maamulka miisaaniyadda mashruuca, iyo jadwalka fulinta.',
      'Diyaarinta warbixinada horumarka ee deeq-bixiyeyaasha iyo la-hawlgalayaasha maxalliga ah.',
      'Hubinta tayada iyo saamaynta mashaariicda iyadoo la adeegsanayo habka M&E.',
    ],
    requirements: [
      'Shahaadada Maamulka Mashaariicda, Horumarinta Bulshada, ama cilmi la mid ah.',
      'Ugu yaraan 3 sano oo khibrad NGO caalami ah ama maxalli ah.',
      'Awood qoraal warbixineed oo heer sare ah (Af-Soomaali iyo Ingiriisi).',
    ],
    imageUrl: '/src/assets/images/job_ngo_garowe_1797574616379.jpg',
    imageAlt: 'Koox iskuduwaha mashaariicda oo ka wada tashanaya qorshayaasha horumarinta bulshada ee Garoowe',
    searchKeywords: "iskuduwaha mashaariicda project coordinator himilo relief ngo garoowe hay'adaha",
  },
  {
    id: 'job-uiux-telesom',
    title: 'Naqshadeeye UI/UX (Product Designer)',
    companyId: 'telesom-hub',
    companyName: 'Telesom Innovation Hub',
    monogram: 'T',
    monogramVariant: 'solid',
    category: 'Remote',
    city: 'Remote',
    employmentType: 'Remote',
    tagLabel: 'Remote',
    salary: '$1,100 - $1,500 / bishii',
    deadline: '02 Jan 2027',
    summary:
      'Telesom Innovation Hub waxay ku martiqaadaysaa Naqshadeeye UI/UX hal-abuur leh oo meel fog (Remote) kala shaqeeya kooxda soo saarista app-yada mobaylka iyo adeegyada ganacsiga.',
    responsibilities: [
      'Samaynta cilmi-baarista isticmaaleyaasha, qaab-dhismeedka bogagga (wireframes), iyo prototypes-ka Figma.',
      'Dhisidda iyo ilaalinta nidaam naqshadeed (Design System) oo la jaanqaada barnaamijyada shirkadda.',
      'La-shaqaynta injineerada frontend si loo hubiyo in naqshaddu u shaqayso si fudud oo degdeg ah.',
    ],
    requirements: [
      'Portfolio muujinaya mashaariic dhab ah oo Web iyo Mobile UI/UX ah.',
      'Aqoon sare oo Figma, accessibility, iyo tijaabinta adeegsadaha ah.',
      'Awood isgaarsiineed oo madax-bannaan maadaama shaqadu tahay mid fog (Remote).',
    ],
    imageUrl: '/src/assets/images/job_uiux_remote_1797574617516.jpg',
    imageAlt: 'Naqshadeeye UI/UX oo ka shaqaynaysa meel fog iyadoo diyaarinaysa naqshadda app-ka mobaylka',
    searchKeywords: 'naqshadeeye ui ux product designer telesom innovation hub remote shaqo fog figma',
  },
  {
    id: 'job-logistics-banaadir',
    title: 'Maamulaha Saadka & Dekedda',
    companyId: 'banaadir-freight',
    companyName: 'Banaadir Freight & Logistics',
    monogram: 'BF',
    monogramVariant: 'soft',
    category: 'Saadka',
    city: 'Kismaayo',
    employmentType: 'Waqti Buuxa',
    salary: '$950 - $1,300 / bishii',
    deadline: '29 Dis 2026',
    summary:
      'Banaadir Freight & Logistics waxay raadinaysaa Maamulaha Saadka & Dekedda ee magaalada Kismaayo si uu u maareeyo soo-dejinta kontaynarada, kastamka, iyo gaarsiinta bakhaarrada.',
    responsibilities: [
      'Qorsheynta iyo la-socodka dhaqdhaqaaqa maraakiibta, dhoofinta, iyo dejinta badeecadaha.',
      'Xiriirka joogtada ah ee hay’adaha kastamka, wakiillada maraakiibta, iyo shirkadaha gaadiidka.',
      'Yaraynta dib-u-dhaca iyo kharashka kaydinta badeecadaha dekedda.',
    ],
    requirements: [
      'Khibrad 2 ilaa 4 sano ah dhanka saadka, dekedaha, ama maamulka silsiladda sahayda.',
      'Aqoon buuxda oo ku saabsan dukumentiyada dhoofinta iyo soo-dejinta (Bill of Lading, Customs).',
      'Xirfad hoggaamineed iyo xallinta degdegga ah ee caqabadaha goobta shaqada.',
    ],
    imageUrl: '/src/assets/images/job_logistics_kismaayo_1797574617942.jpg',
    imageAlt: 'Maamulaha saadka iyo dekedda oo kormeeraya rarka iyo kontaynarada dekedda Kismaayo',
    searchKeywords: 'maamulaha saadka dekedda logistics lead banaadir freight kismaayo',
  },
];

export const COMPANIES_DATA: CompanyInfo[] = [
  {
    id: 'dahabshiil-digital',
    name: 'Dahabshiil Digital',
    monogram: 'D',
    monogramVariant: 'solid',
    sector: 'Farsamada & Maaliyadda',
    city: 'Hargeysa',
    description:
      'Xarunta hal-abuurka dhijitaalka ah ee bixisa adeegyada lacag-dirista iyo bangiyada mobaylka.',
    openCount: 12,
    featuredJobId: 'job-fullstack-dahabshiil',
  },
  {
    id: 'hormuud-telecom',
    name: 'Hormuud Telecom',
    monogram: 'H',
    monogramVariant: 'soft',
    sector: 'Isgaarsiinta',
    city: 'Muqdisho',
    description:
      'Shirkadda isgaarsiinta iyo adeegyada internet-ka ee ugu ballaaran koonfurta iyo bartamaha Soomaaliya.',
    openCount: 9,
    featuredJobId: 'job-security-hormuud',
  },
  {
    id: 'salaam-bank',
    name: 'Salaam Somali Bank',
    monogram: 'S',
    monogramVariant: 'solid',
    sector: 'Bangiyada',
    city: 'Muqdisho',
    description:
      'Bixiyaha adeegyada maaliyadda Islaamiga ah, maalgashiga ganacsiga, iyo xisaabaadka casriga ah.',
    openCount: 7,
    featuredJobId: 'job-accountant-salaam',
  },
  {
    id: 'himilo-relief',
    name: "Hay'adda Himilo Relief",
    monogram: 'HR',
    monogramVariant: 'soft',
    sector: "Hay'adaha (NGO)",
    city: 'Garoowe',
    description:
      "Hay'ad ka shaqeysa mashaariicda waxbarashada, biyaha, iyo horumarinta bulshada ee gobollada.",
    openCount: 14,
    featuredJobId: 'job-coordinator-himilo',
  },
  {
    id: 'telesom-hub',
    name: 'Telesom Innovation Hub',
    monogram: 'T',
    monogramVariant: 'solid',
    sector: 'Tiknoolajiyadda',
    city: 'Remote',
    description:
      'Koox injineero iyo naqshadeeyeyaal ah oo dhisa barnaamijyada casriga ah ee ganacsiga.',
    openCount: 5,
    featuredJobId: 'job-uiux-telesom',
  },
  {
    id: 'banaadir-freight',
    name: 'Banaadir Freight & Logistics',
    monogram: 'BF',
    monogramVariant: 'soft',
    sector: 'Saadka & Dekedda',
    city: 'Kismaayo',
    description:
      'Shirkad ku takhasustay daabulka badeecadaha, maamulka dekedaha, iyo ganacsiga caalamiga ah.',
    openCount: 6,
    featuredJobId: 'job-logistics-banaadir',
  },
];

export const CV_TIPS_DATA: CvTip[] = [
  {
    id: 'tip-1',
    number: '01',
    title: 'Ku koob CV-gaaga 1 ilaa 2 bog',
    description:
      'Shaqo-bixiyeyaashu waxay eegaan CV-ga muddo ka yar 30 ilbiriqsi. Horay u soo dhig xirfadahaaga ugu muhiimsan iyo guulihii aad gaartay halkii aad qori lahayd faahfaahin dheer.',
  },
  {
    id: 'tip-2',
    number: '02',
    title: 'Adeegso tirooyin caddeynaya natiijadaada',
    description:
      'Halkii aad ka qori lahayd "Waxaan maamulay iibka", qor: "Waxaan kordhiyay iibka 35% muddo 6 bilood ah." Tirooyinku waxay muujiyaan saameyntaada dhabta ah.',
  },
  {
    id: 'tip-3',
    number: '03',
    title: "U diyaargaroow su'aalaha wareysiga",
    description:
      'Kahor wareysiga, baar shirkadda, faham adeegyadeeda, una diyaari 2 ilaa 3 tusaale oo muujinaya sida aad u xallisay caqabado shaqo.',
  },
];

export const CV_CHECKLIST_ITEMS: ChecklistItem[] = [
  { id: 'check-contact', label: 'Magaca, telefoonka iyo iimaylka way saxan yihiin' },
  { id: 'check-pdf', label: 'Faylka waxaa loo kaydiyay qaab PDF ah' },
  { id: 'check-metrics', label: 'Khibradda shaqo waxay leedahay tirooyin natiijo ah' },
  { id: 'check-spelling', label: 'Qaladaadka higgaadda waa laga nadiifiyay' },
  { id: 'check-refs', label: 'Waxaa ku jira tixraac (References) la hubo' },
];

export const DEFAULT_CHECKLIST_IDS = ['check-contact', 'check-pdf'];

export const MARKET_REPORTS_DATA: MarketReport[] = [
  {
    id: 'report-tech-2026',
    title: 'Kobaca Shaqooyinka Tiknoolajiyadda & Fintech ee Muqdisho iyo Hargeysa',
    category: 'Tiknoolajiyadda',
    publishedDate: '14 Dis 2026',
    readTime: '4 daqiiqo',
    cityFocus: 'Muqdisho · Hargeysa',
    summary:
      'Baahida loo qabo injineerada software-ka iyo khubarada amniga shabakadaha ayaa kordhay 18% sanadkan iyadoo shirkadaha isgaarsiinta iyo bangiyadu ay ballaarinayaan adeegyada dhijitaalka ah.',
    highlights: [
      'Mushaharka Full-Stack Engineer wuxuu u dhexeeyaa $1,600 ilaa $2,400 bishii.',
      'Shirkadaha Fintech waxay mudnaan siinayaan React, TypeScript, Node.js, iyo amniga API-yada.',
      '64% boosaska cusub ee IT waxay u baahan yihiin ugu yaraan 2 sano oo khibrad mashruuc dhab ah.',
    ],
    bodyParagraphs: [
      'Sanadkii 2026, suuqa tiknoolajiyadda ee Soomaaliya wuxuu galay weji cusub oo diiradda lagu saarayo adeegyada maaliyadda mobaylka, nidaamyada ganacsiga (ERP), iyo ilaalinta xogta shabakadaha.',
      'Xarumaha waaweyn ee Muqdisho iyo Hargeysa waxay kordhiyeen shaqaaleynta dhalinyarada leh xirfadaha dhisidda barnaamijyada webka iyo tijaabinta amniga internet-ka, iyadoo xirfadlayaasha leh shahaadooyinka caalamiga ah ay helaan fursado degdeg ah.',
    ],
  },
  {
    id: 'report-ngo-2026',
    title: "Warbixinta Shaqaaleynta Hay'adaha (NGO) & Mashaariicda Gobollada",
    category: "Hay'adaha",
    publishedDate: '11 Dis 2026',
    readTime: '3 daqiiqo',
    cityFocus: 'Garoowe · Kismaayo',
    summary:
      "Hay'adaha maxalliga ah iyo kuwa caalamiga ah ayaa furay boosas badan oo dhanka iskudubaridka mashaariicda, biyaha, iyo qiimeynta tayada (M&E) ee gobollada dalka.",
    highlights: [
      'Boosaska Project Coordinator iyo M&E waxay hoggaaminayaan tirada codsiyada ee Garoowe iyo Kismaayo.',
      'Qoraalka warbixinada oo Af-Soomaali iyo Ingiriisi ah waa shuruudda koowaad ee xulashada.',
      'Qandaraasyada mashaariicda waxay badanaa socdaan 12 ilaa 24 bilood iyadoo dib loo cusbooneysiin karo.',
    ],
    bodyParagraphs: [
      "Mashaariicda horumarinta bulshada, waxbarashada, iyo adeegyada biyaha ee gobollada Puntland iyo Jubbaland ayaa abuuray baahi joogto ah oo loo qabo xirfadlayaal yaqaan maamulka miisaaniyadda iyo kormeerka goobta.",
      "Shaqo-doonayaasha ku dara CV-gooda natiijooyinka mashaariicda ay hore u fuliyeen iyo tixraacyo la hubo waxay leeyihiin fursad saddex jibaar ka badan inay gaaraan marxaladda wareysiga.",
    ],
  },
  {
    id: 'report-finance-logistics',
    title: 'Mushaharka Qaybaha Maaliyadda, Bangiyada & Saadka Dekedaha',
    category: 'Dhaqaalaha',
    publishedDate: '07 Dis 2026',
    readTime: '5 daqiiqo',
    cityFocus: 'Muqdisho · Kismaayo',
    summary:
      'Falanqeyn ku saabsan heerarka mushaharka ee xisaabiyeyaasha sare (Senior Accountants), maamulayaasha dekedaha, iyo xirfadlayaasha ganacsiga caalamiga ah.',
    highlights: [
      'Xisaabiyeyaasha leh shahaadooyinka ACCA/CPA waxay helaan mushahar 25% ka sarreeya celceliska guud.',
      'Dekedaha Kismaayo iyo Muqdisho waxaa ku kordhay baahida maamulayaasha saadka iyo kastamka.',
      'Shirkadaha ganacsigu waxay raadinayaan xirfadlayaal yaqaan nidaamyada ERP iyo xisaabaadka casriga ah.',
    ],
    bodyParagraphs: [
      'Ballaarinta ganacsiga dibadda iyo maalgashiga bangiyada Islaamiga ah ayaa kordhiyay tartanka loo galo xisaabiyeyaasha khibradda leh iyo maamulayaasha silsiladda sahayda.',
      'Warbixintan waxay muujinaysaa in shirkaduhu ay hadda qiimeeyaan kartida falanqeynta maaliyadeed iyo yaraynta dib-u-dhaca dekedaha marka la go’aaminayo mushaharka iyo dallacaadaha.',
    ],
  },
  {
    id: 'report-remote-work',
    title: 'Fursadaha Shaqo Fog (Remote) ee Xirfadlayaasha Soomaaliyeed',
    category: 'Shaqo Fog',
    publishedDate: '03 Dis 2026',
    readTime: '3 daqiiqo',
    cityFocus: 'Remote (Fog)',
    summary:
      'Sida naqshadeeyeyaasha UI/UX, horumarinta webka, iyo taageerada macaamiisha ay uga shaqayn karaan meel fog iyagoo la shaqaynaya shirkado gudaha iyo dibadda ah.',
    highlights: [
      'Shaqooyinka Remote-ka ahi waxay kordheen 22% rubucii ugu dambeeyay ee 2026.',
      'Naqshadeynta UI/UX (Figma) iyo Full-Stack React waxay ka mid yihiin xirfadaha loogu dalabka badan yahay.',
      'Isku-kalsoonaanta isgaarsiinta qoraalka ah iyo diyaarinta Portfolio cad waa furaha guusha.',
    ],
    bodyParagraphs: [
      'Kordhinta internet-ka xawaaraha sare leh ee magaalooyinka Soomaaliya ayaa u suurtagelisay xirfadlayaasha inay si toos ah ula shaqeeyaan kooxo ku kala sugan Hargeysa, Muqdisho, Nairobi, iyo Yurub.',
      'Shirkaduhu waxay tijaabiyaan xirfadaha dhabta ah iyagoo eegaya shaqooyinkii hore (Portfolio) iyo awoodda uu qofku ugu shaqayn karo jadwal madax-bannaan.',
    ],
  },
];

export const CITY_SALARY_BENCHMARKS: CitySalaryBenchmark[] = [
  {
    city: 'Muqdisho',
    topSector: 'Isgaarsiinta & Bangiyada',
    avgSalary: '$1,450 / bishii',
    growthLabel: '+16%',
    openRoles: 142,
  },
  {
    city: 'Hargeysa',
    topSector: 'Fintech & Software',
    avgSalary: '$1,520 / bishii',
    growthLabel: '+19%',
    openRoles: 86,
  },
  {
    city: 'Garoowe',
    topSector: "Hay'adaha (NGO) & Mashaariicda",
    avgSalary: '$1,380 / bishii',
    growthLabel: '+12%',
    openRoles: 48,
  },
  {
    city: 'Kismaayo',
    topSector: 'Saadka & Dekedaha',
    avgSalary: '$1,120 / bishii',
    growthLabel: '+14%',
    openRoles: 34,
  },
  {
    city: 'Remote',
    topSector: 'UI/UX & Horumarinta Webka',
    avgSalary: '$1,350 / bishii',
    growthLabel: '+22%',
    openRoles: 30,
  },
];
