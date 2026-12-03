// Adding a question bank to the site from the page: one commit to the repository with the questions file
// and the updated banks.json. Loaded as a plain script in the browser (window.MCQPublish) and by the tests.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MCQPublish = factory();
})(this, () => {
  'use strict';

  const API = 'https://api.github.com';
  const MANIFEST = 'banks.json';
  const DIR = 'banks/';
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

  function slug(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  }

  const filesIn = (manifest) => new Set((manifest.categories || []).flatMap((c) => (c.banks || []).map((b) => b && b.file)));

  // A new file name under banks/ that no bank uses yet: banks/it-set-2.json, then banks/it-set-2-2.json, ...
  function newPath(manifest, catName, bankName, taken = new Set()) {
    const c = slug(catName), b = slug(bankName);
    const base = DIR + ((b === c || b.startsWith(c + '-') ? b : [c, b].filter(Boolean).join('-')) || 'bank');
    const used = filesIn(manifest);
    for (let i = 1; ; i++) {
      const p = base + (i > 1 ? '-' + i : '') + '.json';
      if (!used.has(p) && !taken.has(p)) return p;
    }
  }

  // banks.json with the bank added at the end of its quiz type (a new quiz type is created if it is missing).
  function addBank(manifest, catName, bank, icon = '📚') {
    const m = JSON.parse(JSON.stringify(isObj(manifest) ? manifest : {}));
    if (!Array.isArray(m.categories)) m.categories = [];
    let c = m.categories.find((x) => isObj(x) && x.name === catName);
    if (!c) m.categories.push((c = { name: catName, icon, banks: [] }));
    if (!Array.isArray(c.banks)) c.banks = [];
    c.banks.push(bank);
    return m;
  }

  function fromBase64Utf8(b64) {
    const bin = atob(String(b64).replace(/\s/g, ''));
    return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
  }

  function publishError(message, code) { const e = new Error(message); e.code = code; return e; }

  // repo: {owner, repo, branch}. author: {name, email} written on the commit, or null for the token's own account.
  function client(token, repo, author, fetchImpl = (...args) => fetch(...args)) {
    const base = '/repos/' + repo.owner + '/' + repo.repo;
    const where = repo.owner + '/' + repo.repo;

    async function api(method, path, body) {
      const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
      if (body) headers['Content-Type'] = 'application/json';
      let res;
      try {
        res = await fetchImpl(API + base + path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
      } catch {
        throw publishError('Could not reach GitHub. Check the connection and try again.', 'offline');
      }
      if (res.ok) return res.json();
      if (res.status === 401) throw publishError('GitHub rejected the token (deleted or expired?). Paste a new one.', 'auth');
      if (res.status === 403) throw publishError('This token is not allowed to change ' + where + '. It needs "Contents: Read and write" on that repository, and the organization may need to approve it.', 'forbidden');
      if (res.status === 404) throw publishError('Not found on GitHub: ' + where + ' (' + path + '). The token may not have access to the repository.', 'missing');
      if (res.status === 409 || res.status === 422) throw publishError('GitHub refused the change (' + res.status + ').', 'conflict');
      throw publishError('GitHub error ' + res.status + '. Try again later.', 'http');
    }

    async function readManifest(commitSha) {
      let f;
      try {
        f = await api('GET', '/contents/' + MANIFEST + '?ref=' + commitSha);
      } catch (e) {
        if (e.code === 'missing') throw publishError(MANIFEST + ' is not in the ' + repo.branch + ' branch of ' + where + ' yet. Deploy the latest site files first.', 'nomanifest');
        throw e;
      }
      try { return JSON.parse(fromBase64Utf8(f.content)); } catch { throw publishError(MANIFEST + ' in the repository is not valid JSON. Fix it on GitHub first.', 'badmanifest'); }
    }

    // Commits the questions file plus the updated banks.json on top of the branch's latest commit.
    // If something else was committed in the meantime, it starts again on top of that, so nothing is overwritten.
    async function publish({ catName, bankName, text, icon }) {
      for (let attempt = 1; ; attempt++) {
        const head = (await api('GET', '/git/ref/heads/' + repo.branch)).object.sha;
        const tree = (await api('GET', '/git/commits/' + head)).tree.sha;
        const manifest = await readManifest(head);
        const path = newPath(manifest, catName, bankName);
        const next = addBank(manifest, catName, Object.assign(bankName ? { name: bankName } : {}, { file: path }), icon);
        const qBlob = await api('POST', '/git/blobs', { content: text, encoding: 'utf-8' });
        const mBlob = await api('POST', '/git/blobs', { content: JSON.stringify(next, null, 2) + '\n', encoding: 'utf-8' });
        const newTree = await api('POST', '/git/trees', { base_tree: tree, tree: [
          { path, mode: '100644', type: 'blob', sha: qBlob.sha },
          { path: MANIFEST, mode: '100644', type: 'blob', sha: mBlob.sha },
        ] });
        const commit = await api('POST', '/git/commits', Object.assign(
          { message: 'Add question bank: ' + catName + ' · ' + (bankName || path), tree: newTree.sha, parents: [head] },
          author ? { author, committer: author } : {}));
        try {
          await api('PATCH', '/git/refs/heads/' + repo.branch, { sha: commit.sha, force: false });
          return { path, manifest: next, commit: commit.sha };
        } catch (e) {
          if (e.code !== 'conflict' || attempt >= 3) throw e;
        }
      }
    }

    return { publish };
  }

  return { slug, newPath, addBank, client };
});
