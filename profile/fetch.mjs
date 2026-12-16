// Reads the public contribution calendar and saves it to profile/data/github.json.
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url);
const { username } = JSON.parse(readFileSync(new URL('config.json', here)));
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN: keeping the saved numbers.'); process.exit(0); }
const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
  totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': username },
  body: JSON.stringify({ query, variables: { login: username } }),
});
const json = await res.json();
const cal = json.data?.user?.contributionsCollection?.contributionCalendar;
if (!res.ok || !cal) { console.error('GitHub API error', res.status, JSON.stringify(json.errors ?? json)); process.exit(1); }
const L = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const days = cal.weeks.flatMap(w => w.contributionDays)
  .map(d => ({ date: d.date, count: d.contributionCount, level: L[d.contributionLevel] }));
writeFileSync(new URL('data/github.json', here), JSON.stringify({ total: cal.totalContributions, days }));
console.log(`Saved ${days.length} days, ${cal.totalContributions} contributions.`);
