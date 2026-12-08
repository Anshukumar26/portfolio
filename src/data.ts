export const PROFILE = {
  firstName: 'Anshu',
  lastName: 'Kumar',
  fullName: 'Anshu Kumar',
  role: 'UI/UX Designer',
  roleLines: ['UI/UX', 'DESIGNER.'],
  location: 'Ranchi, Jharkhand',
  email: 'kanshukumar0203@gmail.com',
  emailLines: ['kanshukumar0203', '@gmail.com'],
  links: {
    github: 'https://github.com/Anshukumar26',
    linkedin: 'https://www.linkedin.com/in/anshu-kumar-5337bb286',
    behance: 'https://www.behance.net/anshuk3',
    resume: './resume.pdf',
  },
  tagline: "Hi, I'm Anshu Kumar —",
  description:
    'I design clear, systemic interfaces for EdTech platforms — turning research and wireframes into polished, developer-ready prototypes across 150+ screens.',
};

export const HERO = {
  greeting: PROFILE.tagline,
  titleLines: PROFILE.roleLines,
  description: PROFILE.description,
  ctaPrimary: 'See my work ↘',
  ctaSecondary: 'Download résumé',
};

export const ABOUT = {
  label: 'About me',
  manifesto:
    "I believe good design is **invisible** — it disappears into the task at hand. Over the past year I've shaped **120+ screens** and a **250-component** design system for an EdTech platform, chasing **clarity** over decoration and **systems** over one-off screens. Every flow starts with research, and ends in something a developer can actually ship.",
  stats: [
    { label: 'CGPA', value: 7.45, decimals: 2, suffix: '' },
    { label: 'Screens Designed', value: 120, decimals: 0, suffix: '+' },
    { label: 'Components Built', value: 250, decimals: 0, suffix: '+' },
  ],
};

export type Project = {
  index: string;
  category: string;
  name: string;
  description: string;
  chips: string[];
  link: string;
  linkLabel: string;
  visual: 'gauge' | 'heatmap' | 'chat';
};

export const WORK: Project[] = [
  {
    index: '01',
    category: 'EdTech Platform',
    name: 'Academy One',
    description: '120+ production-ready screens spanning LMS, assessments, dashboards and admin workflows.',
    chips: ['Figma', 'UX Research', 'Design Systems', 'Prototyping'],
    link: 'https://www.figma.com/proto/77gpKuIXJ7P1LwCsvRQ992/Untitled?node-id=94-2&scaling=scale-down-width',
    linkLabel: 'View Prototype ↗',
    visual: 'gauge',
  },
  {
    index: '02',
    category: 'Flutter · Firebase',
    name: 'ShopCart',
    description: 'Cross-platform shopping app with auth, cart and wishlist, synced in real time on Firebase.',
    chips: ['Flutter', 'Firebase', 'Dart', 'Material Design'],
    link: 'https://github.com/Anshukumar26/shopping_app',
    linkLabel: 'View on GitHub ↗',
    visual: 'heatmap',
  },
  {
    index: '03',
    category: 'UX Case Study',
    name: 'PhonePe Redesign',
    description: 'Heuristic audit of 15+ payment flows, cutting navigation complexity by roughly 25%.',
    chips: ['UX Research', 'Figma', 'Heuristics', 'Accessibility'],
    link: 'https://www.behance.net/anshuk3',
    linkLabel: 'View Case Study ↗',
    visual: 'chat',
  },
];

export type JourneyItem = {
  year: string;
  title: string;
  org: string;
};

export const JOURNEY: JourneyItem[] = [
  { year: '2026', title: 'UI/UX Design Intern', org: 'One Aim IT Solutions' },
  { year: '2025', title: 'PhonePe UX Case Study', org: 'Independent Research' },
  { year: '2023', title: 'B.Tech, Computer Science', org: 'University of Engineering & Management, Jaipur' },
];

export const JOURNEY_YEARS = { start: 2023, end: 2027 };

export const SKILLS: string[] = [
  'Figma',
  'UI Design',
  'UX Research',
  'Wireframing',
  'Prototyping',
  'Design Systems',
  'Auto Layout',
  'Design Tokens',
  'Interaction Design',
  'Accessibility',
  'Information Architecture',
  'Responsive Design',
  'Flutter',
  'Firebase',
  'FigJam',
  'Developer Handoff',
];

export const AWARDS_COUNTERS = [
  { value: 120, suffix: '+', label: 'Screens Shipped' },
  { value: 250, suffix: '+', label: 'Components Built' },
  { value: 35, suffix: '+', label: 'User Flows Mapped' },
  { value: 40, suffix: '%', label: 'Faster Handoff' },
];

export type CertCard = {
  title: string;
  issuer: string;
  kind: string;
  year: string;
};

export const CERTIFICATIONS: CertCard[] = [
  { title: 'UI/UX Design Internship', issuer: 'One Aim IT Solutions', kind: 'Certificate', year: '2026' },
  { title: 'Academy One — EdTech Platform', issuer: 'Product Design Credit', kind: 'Project', year: '2026' },
  { title: 'ShopCart', issuer: 'Flutter + Firebase', kind: 'Project', year: '2025' },
  { title: 'PhonePe UX Case Study', issuer: 'UX Research', kind: 'Case Study', year: '2025' },
  { title: 'Academy One Design System', issuer: '250+ Components', kind: 'Credential', year: '2026' },
  { title: 'B.Tech, CSE', issuer: 'University of Engineering & Management', kind: 'Education', year: '2023–27' },
];

export const CONTACT = {
  heading: ["LET'S", 'TALK'],
  email: PROFILE.email,
  emailLines: PROFILE.emailLines,
  links: [
    { label: 'GitHub', href: PROFILE.links.github },
    { label: 'LinkedIn', href: PROFILE.links.linkedin },
    { label: 'Résumé', href: PROFILE.links.resume },
  ],
  footerName: PROFILE.fullName,
};

export const SCENE_LABELS = [
  { id: 'hero', label: 'Hello' },
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'journey', label: 'Journey' },
  { id: 'skills', label: 'Toolkit' },
  { id: 'awards', label: 'Awards' },
  { id: 'contact', label: 'Contact' },
];
