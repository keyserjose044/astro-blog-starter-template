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

const stats = { href: '/stats/', label: 'Explore my stats' };
const day = { href: '/stats/?date=random#daily', label: 'Visit a random day' };
const templates = { href: '/templates/', label: 'Browse templates' };
const sheets = { href: '/blog/rawdatapost2025/', label: 'See the raw data sheets' };
const guitar = { href: '/stats/?metric=guitar&view=monthly&range=year&chart=timeline#graphs', label: 'See my guitar graph' };
const story = { href: '/about/lifeloggerz/', label: 'How it started' };

function entry(id: string, question: string, answer: string, link?: FaqLink, popular = false): FaqQuestion {
  return { id, question, answer, link, popular, mobile: { answer } };
}

export const faqGroups: FaqGroup[] = [
  {
    id: 'getting-started', topic: 'Start here', icon: '🚀', label: 'Getting started',
    title: 'Getting Started', description: 'A few things you can try tonight.',
    questions: [
      entry('what-should-i-track-first', 'How can I start tracking my own life?',
        'Tonight, write down how long you slept, how much time you spent working or studying, and one thing you’d like to make more time for. After a week, look back. Which number surprised you?', templates, true),
      entry('how-long-does-logging-take', 'How long does logging take each day?',
        'The basic entries take me about five minutes. The diary is the part that varies. Sometimes I have a lot to say about a perfectly ordinary Tuesday.', { href: '/blog/daily-snapshot/', label: 'See a daily snapshot' }, true),
      entry('what-if-i-miss-days', 'What if I miss a few days?',
        'Start again today. If a calendar entry or a message helps you remember yesterday, use it. I’d leave a gap before inventing a precise number just to fill a cell.'),
      entry('who-is-lifeloggerz-for', 'Who is LifeLoggerz for?',
        'You might be here to borrow a spreadsheet, or you might just be curious about what a stranger did on a random Thursday three years ago. You can do either.', day),
      entry('do-i-need-to-track-as-much', 'Do I need to track as much as you do?',
        'No. I’ve had years to add columns. If you want to know how often you pick up your guitar, a date and a few minutes of practice time are plenty.', guitar),
    ],
  },
  {
    id: 'what-i-track', topic: 'My logs', icon: '📊', label: 'Daily records',
    title: 'What I Track & How', description: 'What goes into a day and how I look back at it.',
    questions: [
      entry('every-day', 'Have you really tracked every day since 2022?',
        'I’ve kept a daily log since 2022. Some parts of it have gaps, and I’ve added new things along the way. My piano record, for instance, starts on November 14, 2026, the day I began learning.', day, true),
      entry('what-kinds-of-things', 'What kinds of things do you track?',
        'Sleep, work, running, guitar, piano, dance and languages are a few. I also keep track of what I read, listen to and look at. An artwork can bring a day back to me faster than a row of numbers.', stats),
      entry('typical-day', 'What does a typical day of logging look like?',
        'I enter things like sleep and practice time in Google Sheets and write about the day in Obsidian. My daily snapshot brings those scattered details together so I can revisit one date at a time.', { href: '/blog/daily-snapshot/', label: 'See the snapshot' }),
      entry('remember-everything', 'How do you remember everything?',
        'I don’t. I use timestamps in my diary. A short note about where I was or what I was doing gives me a starting point when I look back.'),
      entry('habit-tracker-difference', 'How is this different from a habit tracker?',
        'A check mark tells me I played guitar. The log tells me how long I played, and the diary might tell me I was getting ready to perform. Years later, that last detail is the part I want to remember.', guitar),
      entry('do-you-review-the-data', 'Do you actually review all this data?',
        'I usually have a question in mind. How much time have I put into guitar? What else was going on when I stopped running regularly? I can spot the change on a graph and then read about those days.', stats),
      entry('stopped-tracking', 'What have you stopped tracking?',
        'I used to take a photo every day. I kept it up for about a year, from April 2025 to April 2026. On ordinary days I’d forget to take a picture, even though those are exactly the days I’d love to see again.'),
    ],
  },
  {
    id: 'tools-templates', topic: 'Tools', icon: '🛠️', label: 'Behind the scenes',
    title: 'Tools, Templates & Automation', description: 'From a spreadsheet entry to a public graph.',
    questions: [
      entry('manual-or-automatic', 'How much of this is automated?',
        'I still enter things like guitar practice time myself. Once I’ve entered a number, formulas and scripts can add it to my totals and update the graphs. I don’t have to type it again for the website.', sheets, true),
      entry('need-coding-experience', 'Can I use the templates without coding or automation?',
        'Yes. Start with manual entries in Google Sheets. You can leave the scripts alone while you figure out which parts you actually use.', templates),
      entry('why-google-sheets', 'Why Google Sheets instead of Excel or Notion?',
        'I like having one row per day. I can add a column when I pick up a new hobby and use Apps Script to move selected information into other parts of LifeLoggerz.', sheets),
      entry('modify-templates', 'Can I change the templates for my own use?',
        'Yes. Make your own copy and try replacing one of my activities with yours. Check the totals after you change a column, especially if other sheets refer to it.', templates),
      entry('site-updates', 'How often does the website update?',
        'The daily stats pull from a filtered version of my log. Collections like albums and art refresh when the site rebuilds, so the newest dates can differ.', stats),
    ],
  },
  {
    id: 'privacy-data', topic: 'Privacy', icon: '🔒', label: 'The public archive',
    title: 'Privacy, Accuracy & Backups', description: 'What you can see and what stays private.',
    questions: [
      entry('share-real-personal-data', 'Is this your real data? What stays private?',
        'Yes. You can see how much I slept or how much I wrote in my diary. The public snapshot leaves out the diary text, private notes, names and location details.', day),
      entry('why-public', 'Why make so much of your life public?',
        'When I show someone LifeLoggerz, they can get to know me in a few clicks. And if you’re thinking about keeping your own log, you can see what several years of entries actually look like before you start.', story),
      entry('accuracy', 'How accurate are the numbers?',
        'These are personal records. A practice session I timed and one I estimated afterward can look equally precise on a graph. I put more weight on a pattern over several months than on a difference of a few minutes.'),
      entry('protect-and-back-up', 'How do you back up your logs?',
        'My spreadsheets make a copy every day. If I accidentally overwrite something and only notice weeks later, I can look for a copy from before the mistake.'),
    ],
  },
  {
    id: 'philosophy-purpose', topic: 'Why I log', icon: '🌱', label: 'Looking back',
    title: 'Philosophy & Personal Experience', description: 'What I’ve learned from keeping a record.',
    questions: [
      entry('is-tracking-excessive', 'Isn’t this level of tracking excessive?',
        'Probably, by most people’s standards. I enjoy building LifeLoggerz as much as I enjoy looking back through it. The question I come back to is whether I still have time for the things I’m writing down.', story, true),
      entry('surprising-discovery', 'What’s surprised you most about tracking?',
        'How quickly short guitar sessions add up. By November 2026 I’d logged about 735 hours. I can picture half an hour after a long day at the lab. I have a much harder time picturing 735 hours.', guitar, true),
      entry('changed-behavior', 'Has tracking changed how you spend your time?',
        'It’s made me count the time I spend building this website, too. I love working on it, but an evening spent adjusting a page is also an evening I could have spent practicing guitar.'),
      entry('why-track-so-many-things', 'Why track so many different things?',
        'Because they compete for the same hours. If I only looked at running mileage, I’d miss the months when I was spending more time dancing or learning music.', stats),
      entry('what-can-tracking-reveal', 'What can a log tell you that memory can’t?',
        'I remember big milestones. What I tend to forget is the stretch of ordinary days in between. I can pick a date and see what I was reading, how much I slept and whether I practiced that day.', day),
      entry('more-tools-coming', 'What else would you like to build?',
        'I’d love to make it easier to look back through the songs I’ve learned on guitar, find the tutorials I used and pick up a piece I haven’t played in months.'),
      entry('ultimate-goal', 'What would you like to have years from now?',
        'I’d like to pick an ordinary day from my twenties and remember what I was working on, what I cared about and how I spent my time. I’d also love for someone else to be able to do that because they borrowed a spreadsheet from me.', { href: '/about/me/', label: 'Meet José' }),
    ],
  },
];
