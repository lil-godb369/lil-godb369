export interface ThemePalette {
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textDim: string;
  accent: string;
  /** 5 levels from empty (0) to full (4), matching the video palette */
  squares: [string, string, string, string, string];
  streakOutline: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
}

export interface GitLogEntry {
  hash: string;
  branch?: string;
  type: 'build' | 'learn' | 'ship' | 'sec' | 'init';
  message: string;
}

export interface StackItem {
  label: string;
  short: string;
  color: string;
}

export interface SocialLink {
  label: string;
  handle: string;
  url: string;
}

export interface ProjectOverride {
  name: string;
  description?: string;
  tags?: string[];
  language?: string;
  url?: string;
}

export const CONFIG = {
  username: 'lil-godb369',
  /** Big pixel-matrix name shown on the hero banner (A-Z, 0-9, space, -, _) */
  displayName: 'LIL GODB',
  subtitle: 'Developer building Security, AI & Full-Stack web solutions',
  location: 'Viet Nam',

  /** Avatar file used for the pixel/mosaic portrait (downloaded automatically by fetch.ts) */
  avatarPath: 'data/avatar.jpg',
  avatarGridSize: 22,

  /**
   * Light / Dark palettes matching the video (warm cream + crimson-orange / deep obsidian + glowing red-orange).
   * Change `squares` and `accent` to retheme all SVG cards at once.
   */
  themes: {
    light: {
      bg: '#FFFFFF',
      card: '#FDF5EC',
      cardAlt: '#F8ECE0',
      border: '#EADBC0',
      borderStrong: '#DFC5A0',
      text: '#1E0E0C',
      textMuted: '#7A5E5A',
      textDim: '#A38882',
      accent: '#E7491A',
      squares: ['#F5E1DD', '#F7C6B9', '#E08A6D', '#E7491A', '#BA281B'],
      streakOutline: '#1E0E0C',
      chipBg: '#F7E9DB',
      chipBorder: '#E5CFAF',
      chipText: '#5C3D38',
    } satisfies ThemePalette,
    dark: {
      bg: '#0D1117',
      card: '#140A08',
      cardAlt: '#1C0E0B',
      border: '#2E1A1C',
      borderStrong: '#4A2624',
      text: '#F5E6DC',
      textMuted: '#A98F8B',
      textDim: '#6F5552',
      accent: '#FF5A3E',
      squares: ['#24100F', '#5A2212', '#9A1E16', '#E1141A', '#FF5A3E'],
      streakOutline: '#FFD7C4',
      chipBg: '#1F100E',
      chipBorder: '#3C201E',
      chipText: '#E2BEB4',
    } satisfies ThemePalette,
  },

  /** Personal timeline rendered in `$ git log --graph` */
  gitLog: [
    {
      hash: '9c4e21a',
      branch: 'HEAD -> main',
      type: 'build',
      message: 'Mini_SOC: AI-assisted security monitoring & honeypot',
    },
    {
      hash: '7f1b08d',
      type: 'sec',
      message: 'face-guard: YuNet + SFace auto-lock with anti-spoofing',
    },
    {
      hash: '5a8d42c',
      type: 'ship',
      message: 'SEO-TOOL: Core Web Vitals & concurrent link auditor',
    },
    {
      hash: '3e6f91b',
      type: 'learn',
      message: 'ProjectTracker, network infra (Cisco/Docker) & crypto',
    },
    {
      hash: '1a02c7f',
      type: 'init',
      message: 'joined GitHub (@lil-godb369)',
    },
  ] satisfies GitLogEntry[],

  /** Tech stack grid rendered in `$ ls stack/` (2 rows of 7) */
  stack: [
    { label: 'Python', short: 'PY', color: '#3776AB' },
    { label: 'TypeScript', short: 'TS', color: '#3178C6' },
    { label: 'JavaScript', short: 'JS', color: '#F7DF1E' },
    { label: 'Next.js', short: 'NX', color: '#E5E5E5' },
    { label: 'FastAPI', short: 'FA', color: '#009688' },
    { label: 'Docker', short: 'DK', color: '#2496ED' },
    { label: 'PostgreSQL', short: 'PG', color: '#4169E1' },
    { label: 'SQLite', short: 'SQ', color: '#003B57' },
    { label: 'HTML5', short: 'HT', color: '#E34F26' },
    { label: 'CSS3', short: 'CS', color: '#1572B6' },
    { label: 'Shell', short: 'SH', color: '#4EAA25' },
    { label: 'Linux', short: 'LX', color: '#FCC624' },
    { label: 'Cisco', short: 'CC', color: '#1BA0D7' },
    { label: 'Git', short: 'GT', color: '#F05032' },
  ] satisfies StackItem[],

  /** 4 featured repositories shown in `$ ls projects/` (auto-merged with live GitHub data) */
  featuredProjects: [
    {
      name: 'Mini_SOC',
      description: 'AI-assisted security monitoring platform for SMBs with ML anomaly detection, MITRE rules & honeypot.',
      tags: ['FastAPI', 'ML', 'Docker'],
    },
    {
      name: 'face-guard',
      description: 'Windows auto-lock via face recognition using YuNet + SFace, DPAPI encryption & Telegram control.',
      tags: ['YuNet', 'SFace', 'DPAPI'],
    },
    {
      name: 'SEO-TOOL',
      description: 'SEO & Core Web Vitals audit platform with concurrent broken-link scanner and on-page scoring.',
      tags: ['Next.js', 'TypeScript', 'CWV'],
    },
    {
      name: 'ProjectTracker',
      description: 'Desktop project manager with RBAC permissions, audit logging & Eisenhower/timeline dashboards.',
      tags: ['CustomTkinter', 'SQLite', 'RBAC'],
    },
  ] satisfies ProjectOverride[],

  /** Social links rendered above the footer bar */
  socials: [
    { label: 'GitHub', handle: '@lil-godb369', url: 'https://github.com/lil-godb369' },
    { label: 'Projects', handle: '9+ repos', url: 'https://github.com/lil-godb369?tab=repositories' },
    { label: 'Mini_SOC', handle: 'Featured', url: 'https://github.com/lil-godb369/Mini_SOC' },
    { label: 'face-guard', handle: 'Featured', url: 'https://github.com/lil-godb369/face-guard' },
  ] satisfies SocialLink[],

  /** Footer terminal bar */
  footerCommand: '$ git push origin main',
  footerStatus: 'Everything up-to-date',
} as const;
