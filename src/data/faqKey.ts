const aliases: Record<string, string> = {
  'avoid-obsessive-tracking': 'is-tracking-excessive',
  'systems-and-creativity': 'changed-behavior',
  'use-without-automation': 'need-coding-experience',
  'public-parts-of-data': 'share-real-personal-data',
  'contact-collaboration': 'contact',
  'how-to-contact': 'contact',
  'suggest-or-collaborate': 'contact',
};

export function faqKey(hash: string) {
  const key = hash.replace(/^#(faq-)?/, '');
  return Object.hasOwn(aliases, key) ? aliases[key] : key;
}
