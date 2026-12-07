import { userData } from 'lib/data';

// Markdown source for the trust pages (/about, /contact, /privacy). The HTML
// pages render it through the MDX pipeline; agents get it verbatim.

export type StaticPage = {
  slug: 'about' | 'contact' | 'privacy';
  title: string;
  description: string;
  body: string;
};

const about: StaticPage = {
  slug: 'about',
  title: 'about',
  description:
    'Who Akhilesh Rangani (avi) is: software engineer and musician in San Francisco, founding engineer at Charming.',
  body: `i'm akhilesh rangani, but everyone calls me avi. i'm a software engineer and musician based in san francisco.

## what i do

i'm a founding engineer at [charming](https://usecharming.com), where we build personal software you use with your agents. before that i was at [tambo ai](https://tambo.co), working on generative ui: react components that an ai agent can pick and render instead of replying with a wall of text. most of my work sits where developer tools meet ai agents. i like building the plumbing that lets agents do real work: pipelines that turn a github issue into a merged pull request, cli tools that let one coding agent read what another one found, and sandboxes that keep them from breaking things.

i also did research at the [gw digital humanities institute](https://gwdhi.org/) and built [teach anything](https://www.teachanything.ai/), open-source ai chatbots for education used by professors at universities in 15 countries. i have an ms in computer science from george washington university.

## what's on this site

- [writing](/blog): posts about building things, hackathons, agents, and developer tools.
- [music](/music): songs i write and produce, with links to every streaming service.
- [resume](/resume): my work history as a pdf.
- [guestbook](/guestbook): leave a note if you stopped by.

## elsewhere

you can find my code on [github](${userData.github}), my posts on [twitter](${userData.twitter}), and my work history on [linkedin](${userData.linkedin}). if you want to talk, the [contact page](/contact) has every way to reach me.`,
};

const contact: StaticPage = {
  slug: 'contact',
  title: 'contact',
  description:
    'How to reach Akhilesh Rangani (avi): email, a booking link, and social profiles.',
  body: `the best way to reach me is email. i read everything that lands there, and i usually reply within a couple of days.

## email

[${userData.email}](mailto:${userData.email})

good reasons to write: a role or project you think i'd be a fit for, a question about something i wrote, a bug in one of my open-source tools, a collaboration on music, or just saying hi. if it's about a specific post or repo, include the link so i have the context.

## book a call

if you'd rather talk live, [pick a time on my calendar](/calendar). thirty minutes is usually plenty.

## elsewhere

- github: [akhileshrangani4](${userData.github}). issues and pull requests on my repos are the fastest way to report a bug in my code.
- twitter: [@akhileshrangani](${userData.twitter})
- linkedin: [akhileshrangani](${userData.linkedin})

## what i can't help with

i don't do unpaid spec work, and i can't answer support questions for products i don't work on. for anything about charming, go through charming's own support channels so it reaches the whole team.`,
};

const privacy: StaticPage = {
  slug: 'privacy',
  title: 'privacy',
  description:
    'What avi.mn collects, why, and how to get it deleted. Short version: very little.',
  body: `last updated: december 7, 2026.

this is a personal site. i don't sell data, run ads, or use cross-site trackers. here is everything it does collect.

## analytics

the site uses [vercel web analytics](https://vercel.com/docs/analytics/privacy-policy) to count page views and [vercel speed insights](https://vercel.com/docs/speed-insights) to measure how fast pages load. neither sets cookies. they record things like the page you opened, the referring site, your country, and your browser and device type, in aggregate. i use it to see which posts people read.

each blog post also keeps a view count in a database. it stores the post slug and a number, nothing about you.

## guestbook and comments

to sign the [guestbook](/guestbook) or comment on a post, you sign in with github. the site then stores your github display name, your email address, what you wrote, and when you wrote it. your name and message are shown publicly. your email is not shown; it's kept so i can tie entries to an account and remove spam. signing in sets a session cookie so the site remembers you are signed in. if you never sign in, no cookie is set.

## local storage

if you switch between light and dark mode, your choice is saved in your browser's local storage. it never leaves your device.

## embeds and hosting

music pages embed players from spotify and youtube. those load from their own servers and follow their own privacy policies. the site is hosted on vercel, which processes standard request logs (ip address, user agent) to serve and protect it.

## deleting your data

email me at [${userData.email}](mailto:${userData.email}) with the github account you used and i'll delete your guestbook entries and comments. questions about anything on this page go to the same address.`,
};

export const staticPages: Record<StaticPage['slug'], StaticPage> = {
  about,
  contact,
  privacy,
};
