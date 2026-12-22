type FaqLink = {
  href: string;
  label: string;
};

type FaqQuestion = {
  id: string;
  question: string;
  answer: string;
  link?: FaqLink;
  popular?: boolean;
  mobile: { question?: string; answer: string; link?: FaqLink };
};

type FaqGroup = {
  id: string;
  icon: string;
  topic: string;
  label: string;
  title: string;
  description: string;
  questions: FaqQuestion[];
};

export const faqGroups: FaqGroup[] = [
  {
    id: 'getting-started',
    topic: 'Start here',
    icon: '🚀',
    label: 'Begin simply',
    title: 'Getting Started',
    description: 'Start small, build consistency, and shape a system that fits your life.',
    questions: [
      {
        id: 'who-is-lifeloggerz-for',
        mobile: {
          question: 'What is LifeLoggerz and who’s it for?',
          answer: 'LifeLoggerz grew out of the diary I started in 2022. If you’ve ever wondered where your time goes, you can explore my days or use my templates to log your own.',
          link: { href: '/about/lifeloggerz/', label: 'How it started' },
        },
        question: 'Who is LifeLoggerz for?',
        answer:
          'LifeLoggerz is for anyone who wants to understand how they spend their time and make more intentional decisions from it. That includes students, researchers, builders, creatives, and curious people who want a clearer record of their days.',
        popular: true,
      },
      {
        id: 'what-should-i-track-first',
        mobile: {
          question: 'What should I track first?',
          answer: 'Start with a question like “How much sleep do I get on workdays?” Log your sleep for a week. Then add work or study time and one habit you care about.',
        },
        question: 'What should I track first if I’m just starting out?',
        answer:
          'Begin with three things that genuinely matter to you: usually sleep, work or study time, and one habit you want to strengthen. A small system you maintain is far more useful than an ambitious system you abandon.',
        link: { href: '/templates', label: 'Browse the starter templates' },
        popular: true,
      },
      {
        id: 'how-long-does-logging-take',
        mobile: {
          question: 'How long does it take each day?',
          answer: 'About five minutes for the basics. I spend extra time writing in my diary, and I automate the repetitive parts.',
          link: { href: '/blog/daily-snapshot/', label: 'See a daily snapshot' },
        },
        question: 'How long does logging take each day?',
        answer:
          'The basic logs take about five minutes. Longer reflection is optional. I automate repetitive steps whenever possible so that the system records life without constantly interrupting it.',
      },
      {
        id: 'what-if-i-miss-days',
        mobile: {
          question: 'What if I miss a day?',
          answer: 'Pick up again today. I use my calendar or messages to fill in details I can verify and leave gaps when I’m unsure.',
        },
        question: 'What happens if I miss days or fall behind?',
        answer:
          'I simplify instead of quitting. I may reconstruct a few basic details from calendars, messages, or memory, but I do not chase perfect completeness. The goal is a useful long-term record, not an unbroken performance streak.',
      },
      {
        id: 'do-i-need-to-track-as-much',
        mobile: {
          question: 'Do I need to track as much as you?',
          answer: 'No. My log grew over several years. To track guitar practice, for example, you only need the date and how many minutes you played.',
        },
        question: 'Do I need to track as much as you do?',
        answer:
          'No. My system reflects my own curiosity and has expanded over several years. Your version should only include information that helps you remember, decide, create, or understand something important.',
      },
    ],
  },
  {
    id: 'what-i-track',
    topic: 'Tracking',
    icon: '📊',
    label: 'See the record',
    title: 'What I Track & Why',
    description: 'A mix of numbers, notes, milestones, media, habits, and ordinary daily life.',
    questions: [
      {
        id: 'what-kinds-of-things',
        mobile: {
          question: 'What do you track?',
          answer: 'I log sleep, work, study, exercise and hobbies. My diary adds the people, places and small moments I want to remember. I also keep lists of books, albums and art.',
        },
        question: 'What kinds of things do you track?',
        answer:
          'I track sleep, work sessions, habits, reading, hobbies, movement, social time, places, projects, and short reflections. Some records are quantitative, while others preserve context that a number could never capture.',
        link: { href: '/stats', label: 'Explore the statistics' },
      },
      {
        id: 'do-you-review-the-data',
        mobile: {
          question: 'How often do you review your logs?',
          answer: 'I compare months and years to see what changed. I look up individual days when I want to remember what was happening then.',
          link: { href: '/stats/?date=random#daily', label: 'Visit a random day' },
        },
        question: 'Do you actually review all this data?',
        answer:
          'I review broad trends monthly and yearly rather than rereading every entry. The detailed archive becomes valuable when I want to answer a specific question about the past, compare periods, or recover a memory that would otherwise be lost.',
      },
      {
        id: 'why-track-so-many-things',
        mobile: {
          answer: 'It lets me ask questions across different parts of my life. When work gets busy, for instance, what happens to my sleep or guitar practice?',
          link: { href: '/stats/', label: 'Compare activities' },
        },
        question: 'Why do you track so many things?',
        answer:
          'Small decisions accumulate into seasons of life. Tracking makes those patterns visible: where time went, what improved, what disappeared, what returned, and which habits or circumstances moved together.',
      },
      {
        id: 'habit-tracker-difference',
        mobile: {
          question: 'How is this different from a habit tracker?',
          answer: 'A checkmark tells me I practiced guitar. My log also tells me how long I played, what else I did that day and how my practice changed over time.',
          link: { href: '/stats/?metric=guitar&view=monthly&range=year&chart=timeline#graphs', label: 'See my guitar graph' },
        },
        question: 'How is LifeLoggerz different from a normal habit tracker?',
        answer:
          'A habit tracker usually asks whether you completed a behavior. LifeLoggerz is broader: it combines habits with time, experiences, media, projects, reflections, and archives so that individual entries become part of a searchable life record.',
        popular: true,
      },
      {
        id: 'what-can-tracking-reveal',
        mobile: {
          question: 'What does a log catch that memory misses?',
          answer: 'I might remember a favorite book but forget when I listened to it. A dated entry puts it back alongside the other things I was doing that week.',
          link: { href: '/books/', label: 'Browse my books' },
        },
        question: 'What can tracking reveal that memory cannot?',
        answer:
          'Memory preserves highlights but compresses repetition, timing, and gradual change. A record can show when something began, how long it lasted, what else was happening, and whether the story I remember matches the evidence.',
      },
    ],
  },
  {
    id: 'tools-templates',
    topic: 'Templates',
    icon: '🛠️',
    label: 'Build your version',
    title: 'Tools, Templates & Systems',
    description: 'Use the simple pieces first. Automation and customization can come later.',
    questions: [
      {
        id: 'need-coding-experience',
        mobile: {
          question: 'Do I need to know how to code?',
          answer: 'No. You can use the basic Google Sheets templates by filling in the cells. Scripts are optional.',
          link: { href: '/templates/', label: 'Get a template' },
        },
        question: 'Do I need coding or Google Sheets experience?',
        answer:
          'No. The core templates can be used without coding. Scripts and automation are optional layers for people who want to reduce manual work or connect several logs together.',
      },
      {
        id: 'use-without-automation',
        mobile: {
          question: 'Can I log everything by hand?',
          answer: 'Yes. Try one row per day in a spreadsheet. Once you know which steps you repeat, you can decide if automation would save you time.',
          link: { href: '/blog/rawdatapost2025/', label: 'See the raw data sheets' },
        },
        question: 'Can I use the system without automation?',
        answer:
          'Absolutely. A clear manual log is better than a complicated automated system you do not understand. Automation should remove friction after the underlying habit already works.',
      },
      {
        id: 'modify-templates',
        mobile: {
          question: 'Can I change the templates?',
          answer: 'Yes. Edit the categories, colors, formulas and schedule to suit you. If you share a close adaptation publicly, I’d appreciate a credit to LifeLoggerz.',
        },
        question: 'Can I modify your templates for personal use?',
        answer:
          'Yes. Change the categories, wording, colors, formulas, and frequency until the system fits your life. If you share a close adaptation publicly, a small credit to LifeLoggerz is appreciated.',
        link: { href: '/templates', label: 'Open the templates' },
      },
      {
        id: 'why-google-sheets',
        mobile: {
          question: 'Why Google Sheets over Excel or Notion?',
          answer: 'I can update the same log on my phone and computer. Sheets also lets me automate routine work with Apps Script.',
        },
        question: 'Why do you use Google Sheets instead of Excel or Notion?',
        answer:
          'Google Sheets is flexible, cloud-backed, easy to access from different devices, and compatible with Apps Script. It gives me enough structure for analysis without forcing every kind of record into the same interface.',
      },
      {
        id: 'more-tools-coming',
        mobile: {
          question: 'Are more templates coming?',
          answer: 'Yes. I’m turning more of my own logs into templates and guides. Tell me what you’d like to track.',
        },
        question: 'Will you release more templates and tools?',
        answer:
          'Yes. I am gradually turning more parts of the system into public-safe templates, explanations, and demonstrations. Useful suggestions help determine what gets developed next.',
        link: {
          href: 'mailto:lifeloggerz.official@gmail.com',
          label: 'Suggest what I should build next',
        },
      },
    ],
  },
  {
    id: 'privacy-data',
    topic: 'Privacy',
    icon: '🔒',
    label: 'Protect the archive',
    title: 'Privacy, Data & Backups',
    description: 'The structure can be public even when the underlying life remains private.',
    questions: [
      {
        id: 'share-real-personal-data',
        mobile: {
          question: 'Is the data on this site real?',
          answer: 'Yes. The daily numbers and graphs come from my own logs. For example, I share how many words I wrote in my diary while keeping the entries private.',
          link: { href: '/stats/', label: 'Explore my stats' },
        },
        question: 'Do you share your real personal data?',
        answer:
          'I share selected statistics, public-safe examples, system architecture, and lessons learned. Private diary entries, sensitive records, and identifying details are not published simply because they exist in the archive.',
      },
      {
        id: 'protect-and-back-up',
        mobile: {
          question: 'How do you back up your logs?',
          answer: 'I keep important records in cloud storage and save offline copies. I also export files that would be hard to recreate.',
        },
        question: 'How do you protect and back up your logs?',
        answer:
          'Important records are kept in cloud storage and copied offline, with periodic exports of files that would be difficult to recreate. If something matters enough to preserve, it should not depend on one account, device, or format.',
      },
      {
        id: 'public-parts-of-data',
        mobile: {
          question: 'What can visitors see?',
          answer: 'You can browse selected daily entries, totals, trends and collections. I keep sensitive records and identifying details out of the public examples.',
          link: { href: '/stats/?date=random#daily', label: 'See a public entry' },
        },
        question: 'What parts of the data are shown publicly?',
        answer:
          'The public site emphasizes totals, trends, systems, collections, and carefully selected examples. The goal is to demonstrate what personal data can become without turning the website into an unrestricted window into my private life.',
      },
    ],
  },
  {
    id: 'philosophy-purpose',
    topic: 'Purpose',
    icon: '🌱',
    label: 'Understand the purpose',
    title: 'Philosophy & Purpose',
    description: 'Tracking is a tool for attention and memory—not the point of life itself.',
    questions: [
      {
        id: 'is-tracking-excessive',
        mobile: {
          question: 'Isn’t all this tracking a lot of work?',
          answer: 'Sometimes. If recording something takes more effort than the insight is worth, I simplify it, automate it or stop tracking it.',
          link: { href: '/about/lifeloggerz/#what-i-dont-track', label: 'What I leave out' },
        },
        question: 'Isn’t this level of tracking excessive?',
        answer:
          'It could be excessive for someone else. My rule is that tracking must create more clarity than friction. When a log stops being useful or starts feeling burdensome, I simplify, automate, or remove it.',
        popular: true,
      },
      {
        id: 'avoid-obsessive-tracking',
        mobile: {
          question: 'How do you avoid getting obsessive?',
          answer: 'I leave gaps and label estimates. I can miss a day and still learn something from the rest of the month.',
        },
        question: 'How do you avoid becoming obsessive about tracking?',
        answer:
          'I treat the record as an aid, not a judge. Missing data is allowed, imperfect estimates are labeled honestly, and no metric is permitted to replace common sense or the experience it was meant to describe.',
      },
      {
        id: 'systems-and-creativity',
        mobile: {
          question: 'Does a routine help you create?',
          answer: 'It helps me pick up where I left off. A few notes can bring back an unfinished idea and the reason I was excited about it.',
        },
        question: 'Do systems limit creativity or increase it?',
        answer:
          'For me, they increase it. A dependable structure clears mental clutter, preserves unfinished ideas, and makes it easier to return to meaningful work instead of repeatedly rebuilding context.',
      },
      {
        id: 'ultimate-goal',
        mobile: {
          question: 'Why keep a record of your life?',
          answer: 'I want to remember ordinary days, understand how I spend my time and help others build a record of their own.',
          link: { href: '/about/me/', label: 'Meet José' },
        },
        question: 'What are you ultimately working toward?',
        answer:
          'A clearer, more intentional, and better-remembered life. The spreadsheets, scripts, graphs, and archives are only tools for noticing what matters and acting on it.',
        link: { href: '/about', label: 'Read the full LifeLoggerz story' },
      },
    ],
  },
  {
    id: 'contact-collaboration',
    topic: 'Contact',
    icon: '📬',
    label: 'Continue the conversation',
    title: 'Contact & Collaboration',
    description: 'Questions, thoughtful criticism, adaptations, and ambitious ideas are welcome.',
    questions: [
      {
        id: 'how-to-contact',
        mobile: {
          answer: 'Email me with a question or tell me how you’re using LifeLoggerz. If something on the site is unclear, a link to the page helps.',
          link: { href: 'mailto:lifeloggerz.official@gmail.com', label: 'lifeloggerz.official@gmail.com' },
        },
        question: 'How can I contact you?',
        answer:
          'You can email me at lifeloggerz.official@gmail.com. Tell me what you are building, which part of LifeLoggerz interested you, or where the site could be clearer.',
        link: {
          href: 'mailto:lifeloggerz.official@gmail.com',
          label: 'Email LifeLoggerz',
        },
      },
      {
        id: 'suggest-or-collaborate',
        mobile: {
          question: 'Can I suggest an idea or collaborate?',
          answer: 'Yes. Tell me what you’re trying to do, what you’ve tried so far and how you’d like to work together.',
        },
        question: 'Can I suggest a template, feature, or collaboration?',
        answer:
          'Yes. Some of the best directions come from people who try the ideas, notice a missing step, or imagine a use I had not considered. Specific suggestions are especially helpful.',
        link: {
          href: 'mailto:lifeloggerz.official@gmail.com',
          label: 'Start a conversation',
        },
      },
    ],
  },
];

