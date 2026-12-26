/* Where each page belongs: the menu item and tab lit for it, and the start of its breadcrumbs. */

const TOOLS_RE =
  /^\/(tools|calc|graph|numbers|data|shapes|geometry|measure|ratios|money|typing|percent|leap|balance|fractions|integers|chance|tiles|setup|steps|sprint|words|timer|puzzles|lab|piano|metronome|scouts|calendar)(\/|$)/;

/** each section's own page: its address and name */
export const SECTION_HOME = {
  courses: ['#/courses', 'Courses'],
  unlimited: ['#/unlimited', 'Practice'],
  cpm: ['#/cpm', 'CPM books'],
  tutor: ['#/tutor', 'Tutor'],
  tools: ['#/tools', 'Tools'],
  progress: ['#/progress', 'Progress'],
  family: ['#/family', 'Family and class'],
  profile: ['#/profile', 'Profile'],
  settings: ['#/settings', 'Settings'],
  help: ['#/help', 'Help'],
  feedback: ['#/feedback', 'Send feedback'],
  sitemap: ['#/sitemap', 'All pages'],
} as const satisfies Record<string, readonly [string, string]>;

export type Section = keyof typeof SECTION_HOME | 'home';

/** the section a page is in, or null for pages outside them (search, a challenge link) */
export function sectionOf(path: string): Section | null {
  if (path === '/' || path === '' || path === '/daily') return 'home';
  if (/^\/(cpm|cpm-practice|prep)(\/|$)/.test(path) || /^\/worksheet\/lesson\//.test(path)) return 'cpm';
  if (
    /^\/(courses|course|unit|skill|practice|test|challenge|mastery|quiz|boss|speed|placement|worksheet)(\/|$)/.test(
      path,
    )
  )
    return 'courses';
  if (/^\/(unlimited|warmup|weekly|summer|ready)(\/|$)/.test(path)) return 'unlimited';
  if (/^\/tutor(\/|$)/.test(path)) return 'tutor';
  if (TOOLS_RE.test(path)) return 'tools';
  if (/^\/(progress|notes|report|review|mastered|trophies|map|league|certificate)(\/|$)/.test(path)) return 'progress';
  if (/^\/family(\/|$)/.test(path)) return 'family';
  if (/^\/(profile|move)(\/|$)/.test(path)) return 'profile';
  if (/^\/(settings|new)(\/|$)/.test(path)) return 'settings';
  if (/^\/help(\/|$)/.test(path)) return 'help';
  if (/^\/feedback\/?$/.test(path)) return 'help';
  if (/^\/sitemap\/?$/.test(path)) return 'sitemap';
  return null;
}

/** the address and name of the section's own page (none for Home and pages outside a section) */
export const sectionHome = (path: string): readonly [string, string] | null => {
  const s = sectionOf(path);
  return s && s !== 'home' ? SECTION_HOME[s] : null;
};
