export const years = [
  {
    id: 'year-2022',
    year: '2022',
    era: 'Origin',
    title: 'The archive begins as a diary',
    summary:
      'Before dashboards or templates, the project began with a simple need: preserve ordinary days before they disappeared.',
    image: '/images_webp/day-summary-diary-log.webp',
    imageAlt: 'A detailed daily diary entry inside the LifeLoggerz system',
  },
  {
    id: 'year-2023',
    year: '2023',
    era: 'Structure',
    title: 'Daily life becomes data',
    summary:
      'On January 1, the diary expanded into a Google Sheets system that made recurring parts of life sortable and searchable.',
    image: '/images_webp/rawdatapost/2023-raw-data-sheet.webp',
    imageAlt: 'The 2023 LifeLoggerz Raw Data spreadsheet',
  },
  {
    id: 'year-2024',
    year: '2024',
    era: 'Analysis',
    title: 'The first graphs change the question',
    summary:
      'The system grew beyond recording. New tabs, summaries, and graphs made it possible to compare patterns across months and habits.',
    image: '/images_webp/rawdatapost/2024-started-graphing-data.webp',
    imageAlt: 'Early LifeLoggerz graphs and dashboards from 2024',
  },
  {
    id: 'year-2025',
    year: '2025',
    era: 'Public build',
    title: 'LifeLoggerz becomes a website',
    summary:
      'A refined tracking system became a public project through Astro, essays, templates, visual identity, and the Daily Snapshot.',
    image: '/images_webp/rawdatapost/2025-raw-data-sheet.webp',
    imageAlt: 'The refined 2025 LifeLoggerz Raw Data spreadsheet',
  },
  {
    id: 'year-2026',
    year: '2026',
    era: 'Expansion',
    title: 'The archive becomes easier to explore',
    summary:
      'The focus shifts from merely presenting the system to making its data, tools, and history inviting on every screen.',
    image: '/images_webp/daily_snapshot.webp',
    imageAlt: 'A LifeLoggerz Daily Snapshot showing one day as a readable summary',
  },
];

export const items2025 = [
  {
    id: 'jan',
    label: 'JAN',
    title: 'Refining the Raw Data system',
    tag: 'System refinement',
    description:
      'The year began with the tracking system already established and ready for a more deliberate round of cleanup and consolidation.',
    bullets: [
      'Refined the structure used to capture recurring details of daily life.',
      'Reduced friction so the archive could remain practical over the long term.',
    ],
  },
  {
    id: 'feb',
    label: 'FEB',
    title: 'One system instead of scattered sheets',
    tag: 'Consolidation',
    description:
      'Categories, references, and summaries were brought closer together so the archive behaved more like one connected system.',
    bullets: [
      'Continued simplifying layouts and repeated inputs.',
      'Strengthened the connection between daily logs and summary views.',
    ],
  },
  {
    id: 'mar',
    label: 'MAR',
    title: 'A sustainable daily workflow',
    tag: 'Long-term use',
    description:
      'The emphasis moved from inventing new fields toward making the established routine dependable enough to keep using every day.',
    bullets: [
      'Pruned entries that created more friction than insight.',
      'Kept the core archive consistent while leaving room for richer outputs.',
    ],
  },
  {
    id: 'apr',
    label: 'APR',
    title: 'Finding what should be automated',
    tag: 'Friction audit',
    description:
      'Repeated manual steps revealed which parts of LifeLoggerz could benefit most from formulas, scripts, and reusable processing.',
    bullets: [
      'Identified repetitive work that interrupted the logging flow.',
      'Separated useful complexity from complexity that only looked impressive.',
    ],
  },
  {
    id: 'may',
    label: 'MAY',
    title: 'The bridge from Sheets to code',
    tag: 'Automation begins',
    description:
      'Experience with Apps Script and Python began changing how the system could process and present information.',
    bullets: [
      'Experimented with automating repetitive transformations.',
      'Started treating outputs as reusable tools rather than one-off sheets.',
    ],
  },
  {
    id: 'jun',
    label: 'JUN',
    title: 'Scripts become part of the toolkit',
    tag: 'Reusable workflows',
    description:
      'Automation work elsewhere sharpened the skills needed to make LifeLoggerz faster, more repeatable, and easier to maintain.',
    bullets: [
      'Moved from isolated scripts toward reusable patterns.',
      'Learned how to separate raw inputs from polished outputs.',
    ],
  },
  {
    id: 'jul',
    label: 'JUL',
    title: 'Processing becomes more deliberate',
    tag: 'Systems thinking',
    description:
      'The project increasingly followed a clear pipeline: capture first, process second, and present only what helps a visitor understand.',
    bullets: [
      'Clarified the role of the Raw Data sheet as the source of truth.',
      'Began thinking more carefully about public-safe presentation.',
    ],
  },
  {
    id: 'aug',
    label: 'AUG',
    title: 'Preparing the project for a public form',
    tag: 'From private to public',
    description:
      'The system had become mature enough that the next challenge was no longer collecting data—it was explaining the idea clearly to others.',
    bullets: [
      'Identified the outputs most worth sharing publicly.',
      'Separated the reusable method from private personal records.',
    ],
  },
  {
    id: 'sep',
    label: 'SEP',
    title: 'The website begins',
    tag: 'Astro build',
    description:
      'LifeLoggerz started taking shape as a standalone website rather than a collection of spreadsheets and explanations.',
    bullets: [
      'Experimented with Astro layouts, components, and page structure.',
      'Began translating the system into a visual identity.',
    ],
  },
  {
    id: 'oct',
    label: 'OCT',
    title: 'The public archive takes form',
    tag: 'Web design sprint',
    description:
      'The build expanded into dedicated pages for the system, statistics, templates, books, albums, art, and the story behind the project.',
    bullets: [
      'Built the core navigation and page architecture.',
      'Developed the animated visual language that made the site feel alive.',
    ],
  },
  {
    id: 'nov',
    label: 'NOV',
    title: 'The Daily Snapshot is published',
    tag: 'Readable output',
    description:
      'One of the strongest LifeLoggerz outputs received its own explanation: a single day condensed into a readable page of data and context.',
    bullets: [
      'Showed how raw entries become a human-readable summary.',
      'Connected diary writing, images, numbers, and comparisons in one view.',
    ],
  },
  {
    id: 'dec',
    label: 'DEC',
    title: 'The first public version is consolidated',
    tag: 'Public archive',
    description:
      'The year closed with LifeLoggerz established as a real public project: part archive, part toolkit, and part argument for recording life deliberately.',
    bullets: [
      'Polished the initial site and documented the central systems.',
      'Created a foundation that later redesigns could build upon rather than replace.',
    ],
  },
];
