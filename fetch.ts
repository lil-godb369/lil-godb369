import fs from 'node:fs';
import path from 'node:path';
import { CONFIG } from './config.ts';

const DATA_DIR = path.resolve('data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const token = process.env.GITHUB_TOKEN || '';
const headers: Record<string, string> = {
  'User-Agent': 'github-profile-readme-svg',
  Accept: 'application/vnd.github+json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

interface DayEntry {
  date: string;
  count: number;
  level: number;
}

function computeStreaks(days: DayEntry[]) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0;
  let longestStart = '';
  let longestEnd = '';
  let run = 0;
  let runStart = '';

  for (const d of sorted) {
    if (d.level > 0 || d.count > 0) {
      if (run === 0) runStart = d.date;
      run += 1;
      if (run > longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = d.date;
      }
    } else {
      run = 0;
    }
  }

  // Current streak: count backwards from last day (allow today to be 0 if yesterday was active)
  let current = 0;
  let idx = sorted.length - 1;
  if (idx >= 0 && sorted[idx].level === 0 && sorted[idx].count === 0) {
    idx -= 1;
  }
  while (idx >= 0 && (sorted[idx].level > 0 || sorted[idx].count > 0)) {
    current += 1;
    idx -= 1;
  }

  return { current, longest, longestStart, longestEnd };
}

function parseContributionsHtml(html: string): { total: number; days: DayEntry[] } {
  const totalMatch = html.match(/([0-9,]+)\s+contributions?\s+in the last year/i);
  const totalFromHeading = totalMatch ? Number(totalMatch[1].replace(/,/g, '')) : 0;

  // Map tooltip counts by element id (GitHub puts counts inside <tool-tip for="contribution-day-component-X-Y">)
  const countById = new Map<string, number>();
  const tipRegex = /<tool-tip[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = tipRegex.exec(html)) !== null) {
    const id = tm[1];
    const text = tm[2].replace(/<[^>]+>/g, '').trim();
    const numMatch = text.match(/([0-9,]+)\s+contribution/i);
    if (numMatch) countById.set(id, Number(numMatch[1].replace(/,/g, '')));
    else if (/no contributions/i.test(text)) countById.set(id, 0);
  }

  const days: DayEntry[] = [];
  const tdRegex = /<td[^>]*class="[^"]*ContributionCalendar-day[^"]*"[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = tdRegex.exec(html)) !== null) {
    const tag = m[0];
    const dateM = tag.match(/data-date="(\d{4}-\d{2}-\d{2})"/);
    const levelM = tag.match(/data-level="(\d)"/);
    const idM = tag.match(/id="([^"]+)"/);
    if (!dateM || !levelM) continue;
    const date = dateM[1];
    const level = Number(levelM[1]);
    const id = idM ? idM[1] : '';
    const count = countById.has(id) ? countById.get(id)! : level;
    days.push({ date, count, level });
  }

  const sumDays = days.reduce((s, d) => s + d.count, 0);
  return {
    total: totalFromHeading || sumDays,
    days: days.sort((a, b) => a.date.localeCompare(b.date)),
  };
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
  return (await res.json()) as T;
}

async function main() {
  const username = CONFIG.username;
  console.log(`Fetching GitHub data for @${username}...`);

  const user = await fetchJson<Record<string, any>>(`https://api.github.com/users/${username}`);
  const rawRepos = await fetchJson<Array<Record<string, any>>>(
    `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`,
  );

  const languagesBytes: Record<string, number> = {};
  const repos = [];
  let totalStars = 0;
  let totalIssues = 0;
  let totalForks = 0;

  for (const r of rawRepos) {
    totalStars += r.stargazers_count || 0;
    totalIssues += r.open_issues_count || 0;
    totalForks += r.forks_count || 0;
    let langMap: Record<string, number> = {};
    try {
      langMap = await fetchJson<Record<string, number>>(r.languages_url);
      for (const [k, v] of Object.entries(langMap)) {
        languagesBytes[k] = (languagesBytes[k] || 0) + v;
      }
    } catch {
      // skip language breakdown on rate limit
    }
    repos.push({
      name: r.name,
      description: r.description || '',
      language: r.language || null,
      languages: langMap,
      stars: r.stargazers_count || 0,
      forks: r.forks_count || 0,
      issues: r.open_issues_count || 0,
      topics: r.topics || [],
      url: r.html_url,
      homepage: r.homepage || '',
      fork: Boolean(r.fork),
      created_at: r.created_at,
      pushed_at: r.pushed_at,
    });
  }

  // Contributions calendar (public HTML endpoint works without token)
  let contributions = {
    total: 0,
    days: [] as DayEntry[],
    currentStreak: 0,
    longestStreak: 0,
    longestStart: '',
    longestEnd: '',
  };

  try {
    const cRes = await fetch(`https://github.com/users/${username}/contributions`, {
      headers: { 'User-Agent': 'github-profile-readme-svg' },
    });
    if (cRes.ok) {
      const html = await cRes.text();
      fs.writeFileSync(path.join(DATA_DIR, 'contributions.html'), html);
      const parsed = parseContributionsHtml(html);
      const streaks = computeStreaks(parsed.days);
      contributions = {
        total: parsed.total,
        days: parsed.days,
        currentStreak: streaks.current,
        longestStreak: streaks.longest,
        longestStart: streaks.longestStart,
        longestEnd: streaks.longestEnd,
      };
    }
  } catch (err) {
    console.warn('Could not fetch contributions calendar:', (err as Error).message);
  }

  // Optional GraphQL query when GITHUB_TOKEN is provided (e.g. inside GitHub Actions)
  let totalCommits = contributions.total;
  let totalPRs = 0;
  let exactIssues = totalIssues;
  if (token) {
    try {
      const query = `query($login: String!) {
        user(login: $login) {
          contributionsCollection {
            totalCommitContributions
            totalPullRequestContributions
            totalIssueContributions
            restrictedContributionsCount
          }
          pullRequests { totalCount }
          issues { totalCount }
        }
      }`;
      const gRes = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { login: username } }),
      });
      if (gRes.ok) {
        const gJson = (await gRes.json()) as any;
        const cc = gJson?.data?.user?.contributionsCollection;
        if (cc) {
          totalCommits = (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0);
          totalPRs = gJson?.data?.user?.pullRequests?.totalCount ?? cc.totalPullRequestContributions ?? 0;
          exactIssues = gJson?.data?.user?.issues?.totalCount ?? cc.totalIssueContributions ?? totalIssues;
        }
      }
    } catch {
      // fallback to public stats
    }
  }

  // Download avatar image for pixel-mosaic generation
  if (user.avatar_url) {
    try {
      const aRes = await fetch(`${user.avatar_url}&s=256`, {
        headers: { 'User-Agent': 'github-profile-readme-svg' },
      });
      if (aRes.ok) {
        const buf = Buffer.from(await aRes.arrayBuffer());
        fs.writeFileSync(path.join(DATA_DIR, 'avatar.jpg'), buf);
      }
    } catch {
      console.warn('Could not download avatar image.');
    }
  }

  const profileData = {
    fetchedAt: new Date().toISOString(),
    user: {
      login: user.login,
      name: user.name || user.login,
      avatar_url: user.avatar_url,
      bio: user.bio || '',
      location: user.location || CONFIG.location,
      public_repos: user.public_repos ?? repos.length,
      followers: user.followers || 0,
      following: user.following || 0,
      created_at: user.created_at,
    },
    stats: {
      commits: totalCommits,
      prs: totalPRs,
      issues: exactIssues,
      stars: totalStars,
      forks: totalForks,
      repos: user.public_repos ?? repos.length,
    },
    languagesBytes,
    contributions,
    repos,
  };

  fs.writeFileSync(path.join(DATA_DIR, 'profile.json'), JSON.stringify(profileData, null, 2));
  console.log(
    `Saved data/profile.json — ${repos.length} repos, ${contributions.total} contributions, current streak ${contributions.currentStreak}d, longest streak ${contributions.longestStreak}d.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
