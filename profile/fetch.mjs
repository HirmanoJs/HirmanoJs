// Reads the public contribution calendar and saves it to profile/data/github.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url);
const { username } = JSON.parse(readFileSync(new URL('config.json', here)));
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN: keeping the saved numbers.'); process.exit(0); }
const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
  totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': username },
  body: JSON.stringify({ query, variables: { login: username } }),
});
const json = await res.json();
const cal = json.data?.user?.contributionsCollection?.contributionCalendar;
if (!res.ok || !cal) { console.error('GitHub API error', res.status, JSON.stringify(json.errors ?? json)); process.exit(1); }
// While private contributions are hidden on the profile, the API only returns public ones.
// So each day keeps the higher of the saved count and the new one.
const file = new URL('data/github.json', here);
const saved = new Map(existsSync(file) ? JSON.parse(readFileSync(file)).days.map(d => [d.date, d.count]) : []);
const level = n => (n >= 17 ? 4 : n >= 12 ? 3 : n >= 6 ? 2 : n ? 1 : 0);
const days = cal.weeks.flatMap(w => w.contributionDays).map(d => {
  const count = Math.max(d.contributionCount, saved.get(d.date) ?? 0);
  return { date: d.date, count, level: level(count) };
});
const total = days.reduce((sum, d) => sum + d.count, 0);
writeFileSync(file, JSON.stringify({ total, days }));
console.log(`Saved ${days.length} days, ${total} contributions (API total: ${cal.totalContributions}).`);
