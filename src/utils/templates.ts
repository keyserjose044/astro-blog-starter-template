const rawBase = import.meta.env.BASE_URL || '/';
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

type Template = {
  mobileLabel: string;
  compactTitle?: string;
  compactDescription?: string;
  title: string;
  description?: string;
  href: string;
  filetype: 'Google Sheet' | 'Excel' | 'PDF' | 'Word' | 'ZIP' | 'Other' | 'App';
  updated?: string;
  imageSrc?: string;
  imageAlt?: string;
  imageOrientation?: 'portrait' | 'landscape';
  postUrl?: string;
  downloadKey?: string;
  countOffset?: number;
};

export const templates: Template[] = [
  {
    mobileLabel: 'Copy sheet',
    compactTitle: '2026 Raw Data Template',
    compactDescription: 'Log sleep, work and habits in one daily spreadsheet.',
    title: '2026 Raw Data Template (Google Sheets)',
    description: 'My 2026 life-tracking template: cleaner visuals, smarter formulas, and script-ready.',
    href: 'https://docs.google.com/spreadsheets/d/1bSoK1QHIGkvxMBjmG478fghTF-sZX2KH99Wd-KS7WVI/copy',
    filetype: 'Google Sheet',
    updated: 'Oct 2025',
    imageSrc: `${base}images/2026cleanrawdatatemplate.png`,
    imageAlt: '2026 Raw Data Template preview',
    imageOrientation: 'landscape',
    postUrl: `${base}blog/2026interactivegstemplate/`,
    downloadKey: 'template/2026-raw-data-template',
    // The current counter began at 6 after the key changed. Add 193 so the visible total resumes at 199.
    countOffset: 193,
  },
  {
    mobileLabel: 'Weekly to-do',
    compactTitle: 'Weekly To-Do List',
    compactDescription: 'Plan tasks for each day of the week.',
    title: 'Weekly To-Do List Template',
    description: 'Simple, customizable weekly list with weekday blocks.',
    href: `${base}templates/Original-To-Do-List-Template.docx`,
    filetype: 'Word',
    updated: 'Oct 2025',
    imageSrc: `${base}templates/covers/todo-cover.png`,
    imageAlt: 'Preview of the To-Do List Template',
    imageOrientation: 'portrait',
    postUrl: `${base}blog/original-to-do-list-template/`,
  },
  {
    mobileLabel: 'Research notes',
    compactTitle: 'Research Paper Notes',
    compactDescription: 'Keep a consistent set of notes for each paper.',
    title: 'Research Paper Fill-In Template',
    description: 'Structured template for organized paper notes.',
    href: `${base}templates/Research-Paper-Fill-In-Template.docx`,
    filetype: 'Word',
    updated: 'Oct 2025',
    imageSrc: `${base}templates/covers/research-template-cover.png`,
    imageAlt: 'Preview of the Research Paper Fill-In Template',
    imageOrientation: 'portrait',
    postUrl: `${base}blog/research-paper-fill-in-template/`,
  },
];
