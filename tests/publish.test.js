// Run from the repository root:  node --test
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const P = require('../publish.js');

const REPO = { owner: 'me', repo: 'mcq', branch: 'main' };
const AUTHOR = { name: 'site', email: 'site@example.com' };
const MANIFEST = { categories: [
  { name: 'IT', icon: '💻', banks: [{ file: 'questions.json' }] },
  { name: 'Banking', icon: '🏦', banks: [{ file: 'banking.json' }] },
] };

// ---------- file names and banks.json ----------
test('new banks go under banks/ with a name made from the quiz type and bank name', () => {
  assert.equal(P.newPath(MANIFEST, 'IT', 'Set 2'), 'banks/it-set-2.json');
  assert.equal(P.newPath(MANIFEST, 'Banking', '  RBI & SEBI — Part 3 '), 'banks/banking-rbi-sebi-part-3.json');
  assert.equal(P.newPath(MANIFEST, 'IT', 'Café Ünïcode'), 'banks/it-cafe-unicode.json');
  assert.equal(P.newPath(MANIFEST, '', 'हिंदी'), 'banks/bank.json');
  assert.equal(P.newPath(MANIFEST, 'Banking', 'Banking Set 2'), 'banks/banking-set-2.json', 'no repeated quiz type');
  assert.equal(P.newPath(MANIFEST, 'IT', 'ITIL basics'), 'banks/it-itil-basics.json');
});

test('a file name already used by a bank gets a number', () => {
  const m = P.addBank(P.addBank(MANIFEST, 'IT', { file: 'banks/it-set-2.json' }), 'IT', { file: 'banks/it-set-2-2.json' });
  assert.equal(P.newPath(m, 'IT', 'Set 2'), 'banks/it-set-2-3.json');
});

test('addBank appends to its quiz type, or creates the type, without changing the input', () => {
  const m = P.addBank(MANIFEST, 'IT', { name: 'Set 2', file: 'banks/it-set-2.json' });
  assert.deepEqual(m.categories[0].banks, [{ file: 'questions.json' }, { name: 'Set 2', file: 'banks/it-set-2.json' }]);
  assert.equal(MANIFEST.categories[0].banks.length, 1);
  const n = P.addBank(MANIFEST, 'SSC', { file: 'banks/ssc-a.json' });
  assert.deepEqual(n.categories[2], { name: 'SSC', icon: '📚', banks: [{ file: 'banks/ssc-a.json' }] });
});

// ---------- commits through the GitHub API ----------
// In-memory repository behind the git data and contents endpoints the page uses.
function fakeRepo(validToken, files, opts = {}) {
  const blobs = {}, trees = {}, commits = {};
  const sha = (x) => crypto.createHash('sha1').update(JSON.stringify(x)).digest('hex');
  const putBlob = (content) => { const s = sha(['blob', content]); blobs[s] = content; return s; };
  const putTree = (map) => { const s = sha(['tree', map]); trees[s] = map; return s; };
  const putCommit = (c) => { const s = sha(['commit', c]); commits[s] = c; return s; };
  const fileMap = (f) => Object.fromEntries(Object.entries(f).map(([p, c]) => [p, putBlob(c)]));
  const refs = { main: putCommit({ tree: putTree(fileMap(files)), parents: [], message: 'init' }) };
  const log = [];
  const API = 'https://api.github.com/repos/me/mcq';
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  async function fetch(url, o = {}) {
    const method = o.method || 'GET';
    const path = url.slice(API.length);
    log.push(method + ' ' + path);
    if ((o.headers || {}).Authorization !== 'Bearer ' + validToken) return reply(401, { message: 'Bad credentials' });
    const body = o.body ? JSON.parse(o.body) : null;
    let m;
    if (method === 'GET' && (m = path.match(/^\/git\/ref\/heads\/(\w+)$/))) return refs[m[1]] ? reply(200, { object: { sha: refs[m[1]] } }) : reply(404, {});
    if (method === 'GET' && (m = path.match(/^\/git\/commits\/(\w+)$/))) return reply(200, { sha: m[1], tree: { sha: commits[m[1]].tree } });
    if (method === 'GET' && (m = path.match(/^\/contents\/([^?]+)\?ref=(\w+)$/))) {
      const b = trees[commits[m[2]].tree][m[1]];
      return b ? reply(200, { content: Buffer.from(blobs[b], 'utf8').toString('base64').replace(/(.{60})/g, '$1\n'), encoding: 'base64' }) : reply(404, { message: 'Not Found' });
    }
    if (opts.readOnly && method !== 'GET') return reply(403, { message: 'Resource not accessible by personal access token' });
    if (method === 'POST' && path === '/git/blobs') { assert.equal(body.encoding, 'utf-8'); return reply(201, { sha: putBlob(body.content) }); }
    if (method === 'POST' && path === '/git/trees') {
      const map = Object.assign({}, trees[body.base_tree]);
      for (const e of body.tree) map[e.path] = e.sha;
      return reply(201, { sha: putTree(map) });
    }
    if (method === 'POST' && path === '/git/commits') return reply(201, { sha: putCommit({ tree: body.tree, parents: body.parents, message: body.message, author: body.author }) });
    if (method === 'PATCH' && (m = path.match(/^\/git\/refs\/heads\/(\w+)$/))) {
      if (opts.beforeUpdate) { const f = opts.beforeUpdate; opts.beforeUpdate = null; await f(); }
      if (!body.force && !commits[body.sha].parents.includes(refs[m[1]])) return reply(422, { message: 'Update is not a fast forward' });
      refs[m[1]] = body.sha;
      return reply(200, { object: { sha: body.sha } });
    }
    return reply(404, { message: 'Not Found' });
  }

  const head = () => commits[refs.main];
  const file = (p) => { const b = trees[head().tree][p]; return b == null ? undefined : blobs[b]; };
  // Another commit landing on main, as if made on GitHub or from another device.
  const commitElsewhere = (changes) => {
    const map = Object.assign({}, trees[head().tree], fileMap(changes));
    refs.main = putCommit({ tree: putTree(map), parents: [refs.main], message: 'elsewhere' });
  };
  return { fetch, log, head, file, commitElsewhere, commits };
}

const start = () => ({ 'index.html': '<html>', 'questions.json': '{"questions":[]}', 'banking.json': '{}', 'banks.json': JSON.stringify(MANIFEST, null, 2) + '\n' });
const QUESTIONS = '{"title":"IT Set 2","questions":[{"question":"Q?","options":["a","b"],"answer":"A"}]}';

test('publish adds the questions file and the bank to banks.json in one commit on the branch', async () => {
  const gh = fakeRepo('tok', start());
  const before = gh.head();
  const r = await P.client('tok', REPO, AUTHOR, gh.fetch).publish({ catName: 'IT', bankName: 'Set 2', text: QUESTIONS });

  assert.equal(r.path, 'banks/it-set-2.json');
  assert.equal(gh.file('banks/it-set-2.json'), QUESTIONS);
  const m = JSON.parse(gh.file('banks.json'));
  assert.deepEqual(m.categories[0].banks, [{ file: 'questions.json' }, { name: 'Set 2', file: 'banks/it-set-2.json' }]);
  assert.deepEqual(r.manifest, m);
  assert.equal(m.categories[0].icon, '💻', 'non-ASCII text in banks.json survives the round trip');
  assert.equal(gh.file('index.html'), '<html>', 'other files untouched');
  assert.equal(gh.head().parents.length, 1);
  assert.equal(gh.commits[gh.head().parents[0]], before);
  assert.equal(gh.head().message, 'Add question bank: IT · Set 2');
  assert.deepEqual(gh.head().author, AUTHOR);
});

test('publish reads banks.json from the latest commit, so a bank added elsewhere is kept', async () => {
  const gh = fakeRepo('tok', start());
  gh.commitElsewhere({ 'banks.json': JSON.stringify(P.addBank(MANIFEST, 'IT', { name: 'Set 2', file: 'banks/it-set-2.json' })) });
  const r = await P.client('tok', REPO, AUTHOR, gh.fetch).publish({ catName: 'IT', bankName: 'Set 2', text: QUESTIONS });
  assert.equal(r.path, 'banks/it-set-2-2.json');
  assert.deepEqual(JSON.parse(gh.file('banks.json')).categories[0].banks.map((b) => b.file), ['questions.json', 'banks/it-set-2.json', 'banks/it-set-2-2.json']);
});

test('when the branch moves during publish, it starts again on top and keeps both changes', async () => {
  let gh;
  gh = fakeRepo('tok', start(), { beforeUpdate: () => gh.commitElsewhere({ 'banks.json': JSON.stringify(P.addBank(MANIFEST, 'Banking', { file: 'banks/banking-x.json' })), 'banks/banking-x.json': '{}' }) });
  const r = await P.client('tok', REPO, AUTHOR, gh.fetch).publish({ catName: 'IT', bankName: 'Set 2', text: QUESTIONS });
  const m = JSON.parse(gh.file('banks.json'));
  assert.deepEqual(m.categories[0].banks.map((b) => b.file), ['questions.json', 'banks/it-set-2.json']);
  assert.deepEqual(m.categories[1].banks.map((b) => b.file), ['banking.json', 'banks/banking-x.json']);
  assert.equal(gh.file('banks/banking-x.json'), '{}');
  assert.equal(r.path, 'banks/it-set-2.json');
  assert.equal(gh.log.filter((l) => l.startsWith('PATCH')).length, 2);
});

test('publish failures carry a code the page can act on', async () => {
  await assert.rejects(P.client('bad', REPO, AUTHOR, fakeRepo('tok', start()).fetch).publish({ catName: 'IT', bankName: 'x', text: '{}' }), { code: 'auth' });
  await assert.rejects(P.client('tok', REPO, AUTHOR, fakeRepo('tok', start(), { readOnly: true }).fetch).publish({ catName: 'IT', bankName: 'x', text: '{}' }), { code: 'forbidden' });
  const noManifest = start(); delete noManifest['banks.json'];
  await assert.rejects(P.client('tok', REPO, AUTHOR, fakeRepo('tok', noManifest).fetch).publish({ catName: 'IT', bankName: 'x', text: '{}' }), { code: 'nomanifest' });
  const badManifest = Object.assign(start(), { 'banks.json': '{oops' });
  await assert.rejects(P.client('tok', REPO, AUTHOR, fakeRepo('tok', badManifest).fetch).publish({ catName: 'IT', bankName: 'x', text: '{}' }), { code: 'badmanifest' });
  await assert.rejects(P.client('tok', { owner: 'me', repo: 'mcq', branch: 'gone' }, AUTHOR, fakeRepo('tok', start()).fetch).publish({ catName: 'IT', bankName: 'x', text: '{}' }), { code: 'missing' });
  const offline = async () => { throw new TypeError('Failed to fetch'); };
  await assert.rejects(P.client('tok', REPO, AUTHOR, offline).publish({ catName: 'IT', bankName: 'x', text: '{}' }), { code: 'offline' });
});
