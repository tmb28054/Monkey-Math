/**
 * The Monkey Knows Math privacy policy, shown in the app (Settings, Privacy).
 * docs/privacy-policy.md must contain the same text: a test checks this.
 * Change both together, and update EFFECTIVE_DATE.
 */

export const EFFECTIVE_DATE = '2026-12-06';
export const CONTACT_EMAIL = 'topaz@topazhome.net';

export interface PolicySection {
  heading: string;
  paragraphs: string[];
}

export const PRIVACY_TITLE = 'Monkey Knows Math Privacy Policy';

export const PRIVACY_SECTIONS: PolicySection[] = [
  {
    heading: 'Summary',
    paragraphs: [
      'Monkey Knows Math does not collect, send, or share any information. Everything the app saves stays on the tablet it is installed on. The app has no ads, no analytics, no accounts, and no in-app purchases, and it does not connect to the internet.',
    ],
  },
  {
    heading: 'What the app saves on the tablet',
    paragraphs: [
      'To let each child pick up where they left off, the app saves the following in its own storage on the tablet: the nickname typed for each profile, the monkey picture chosen for it, which levels are finished and how many answers were right on each level, and the sound and read-aloud settings.',
      'This information never leaves the tablet. We (the developer) cannot see it, and no one else receives it.',
    ],
  },
  {
    heading: 'What the app does not do',
    paragraphs: [
      'The app does not ask for or store real names, ages, birthdays, photos, voice recordings, location, contacts, or device identifiers. It does not use the camera or microphone. It does not request permission to use the internet, and it contains no links to websites, no social features, and no way to chat with anyone.',
    ],
  },
  {
    heading: 'Reading aloud',
    paragraphs: [
      "The app reads questions and messages aloud using the tablet's built-in text-to-speech voice. The words are handed to that voice on the tablet. The text-to-speech service is part of the tablet's operating system, so its handling of that text is covered by the device maker's privacy policy, not this one.",
    ],
  },
  {
    heading: 'Children',
    paragraphs: [
      "Monkey Knows Math is made for children. Because the app collects no personal information from anyone, it does not need a parent's consent to collect data under the Children's Online Privacy Protection Act (COPPA) or similar laws. We encourage parents to help children choose a nickname rather than a full name.",
    ],
  },
  {
    heading: 'Deleting information',
    paragraphs: [
      'To delete one profile and all of its progress, press and hold that monkey on the first screen and choose Remove. To delete everything the app has saved, uninstall Monkey Knows Math or clear its data in the tablet settings.',
    ],
  },
  {
    heading: 'Changes to this policy',
    paragraphs: [
      'If this policy changes, the new version will be included in an app update and posted where this policy is published, with a new effective date.',
    ],
  },
  {
    heading: 'Contact',
    paragraphs: [`Monkey Knows Math is made by Topaz Bott. Questions about this policy: ${CONTACT_EMAIL}`],
  },
];

/** The policy as Markdown, for docs/privacy-policy.md. */
export function privacyMarkdown(): string {
  const body = PRIVACY_SECTIONS.map(
    (s) => `## ${s.heading}\n\n${s.paragraphs.join('\n\n')}`,
  ).join('\n\n');
  return `# ${PRIVACY_TITLE}\n\nEffective date: ${EFFECTIVE_DATE}\n\n${body}\n`;
}
