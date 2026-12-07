// Content shared by the HTML pages and their Markdown twins (served to agents
// that send `Accept: text/markdown`). Keep it here so the two can't drift.

export type Segment = string | { text: string; href: string };

export const hero = {
  name: "hey, i'm avi.",
  // Shown small and muted beside the greeting: the real name behind "avi".
  realName: 'akhilesh rangani',
  description:
    'software engineer and musician in san francisco. i build developer tools, AI systems, and things that ship. i also write and produce music.',
};

// One-line summary of who this site belongs to. Used by the Person JSON-LD,
// llms.txt, and the about page.
export const personDescription =
  'Akhilesh Rangani, who goes by avi, is a software engineer and musician in San Francisco. Founding engineer at Charming (previously Tambo AI), building personal software you use with your agents. Writes about developer tools, AI agents, and hackathons.';

export const location = {
  locality: 'San Francisco',
  region: 'CA',
  country: 'US',
};

export const workItems: { key: string; segments: Segment[] }[] = [
  {
    key: 'charming',
    segments: [
      'founding engineer at ',
      { text: 'charming', href: 'https://usecharming.com' },
      ' (previously ',
      { text: 'tambo ai', href: 'https://tambo.co' },
      '). personal software you use with your agents.',
    ],
  },
  {
    key: 'gwu',
    segments: [
      'research at ',
      { text: 'gw digital humanities institute', href: 'https://gwdhi.org/' },
      '. built ',
      { text: 'teach anything', href: 'https://www.teachanything.ai/' },
      ' with ',
      { text: 'prof. alexa alice joubin', href: 'https://ajoubin.org' },
      '.',
    ],
  },
  {
    key: 'education',
    segments: [
      'ms computer science, ',
      { text: 'george washington university', href: 'https://www.gwu.edu/' },
      '.',
    ],
  },
];

export const projects = [
  {
    title: 'the agent factory',
    description:
      'github-native agent pipeline at charming. a github issue becomes a merged pr with no human at the keyboard. 448 of 2,624 merged prs fully agent-authored.',
    url: 'https://charm.ing/avi/the-agent-factory-slides',
  },
  {
    title: 'agent-peek',
    description:
      'shared context feed for coding agents. cli, mcp server, and library so one agent writes down what it found, or hands off, and the next one reads it instead of re-exploring the repo.',
    url: 'https://github.com/akhileshrangani4/agent-peek',
  },
  {
    title: 'teach anything',
    description:
      'open-source ai chatbots for education. used by 250+ professors across 33 universities in 15 countries. featured in the new york times.',
    url: 'https://www.teachanything.ai/',
  },
  {
    title: 'reality git',
    description:
      'iphone ar app that remembers where an object was and shows what moved. lidar depth, gaussian splats, and chatgpt sign-in on device.',
    url: 'https://github.com/akhileshrangani4/reality-git',
  },
  {
    title: 'the standup app',
    description:
      'ai-powered team dashboard. ask questions in plain english, get interactive components from linear and github.',
    url: 'https://github.com/tambo-labs/thestandupapp',
  },
  {
    title: 'gitwit sandbox',
    description:
      'open-source cloud ide with ai copilot, live preview, and real-time collaboration.',
    url: 'https://gitwit.dev',
  },
];

export function segmentsToMarkdown(segments: Segment[]): string {
  return segments
    .map(s => (typeof s === 'string' ? s : `[${s.text}](${s.href})`))
    .join('');
}

// Site-wide footer links. The trust pages need a crawlable link from every
// page, not just the sitemap.
export const footerLinks = [
  { name: 'about', path: '/about' },
  { name: 'contact', path: '/contact' },
  { name: 'privacy', path: '/privacy' },
];
