/*
 * Checks the built vis-2 widget set against io-package.json, the way vis-2 loads it: the remote entry named in
 * `common.visWidgets` exists, its federation manifest exposes every component listed there, it shares react and
 * react/jsx-runtime (vis-2 on React 19 refuses a set that does not, see `visWidgetSetCompatibility.ts` of vis-2),
 * and every file the manifest refers to was copied.
 *
 * Needs `npm run build` first. CI runs it as `test:integration` after the build of ioBroker/testing-action-adapter.
 */
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const ioPackage = JSON.parse(readFileSync(path.join(ROOT, 'io-package.json'), 'utf8'));

for (const [key, set] of Object.entries(ioPackage.common.visWidgets)) {
    describe(`vis-2 widget set ${key}`, () => {
        const entry = path.join(ROOT, 'widgets', set.url);
        const folder = path.dirname(entry);
        let manifest;

        before(() => {
            assert.ok(existsSync(entry), `widgets/${set.url} is missing - run "npm run build" first`);
            manifest = JSON.parse(readFileSync(path.join(folder, 'mf-manifest.json'), 'utf8'));
        });

        it('has the federation name and the remote entry of io-package.json', () => {
            assert.equal(manifest.name, set.name);
            assert.equal(manifest.metaData.remoteEntry.name, path.basename(set.url));
        });

        it('exposes every component of io-package.json', () => {
            const exposed = manifest.exposes.map(e => e.name);
            const expected = set.i18n === 'component' ? [...set.components, 'translations'] : set.components;
            const missing = expected.filter(name => !exposed.includes(name));
            assert.deepEqual(missing, [], `not exposed in src-widgets/vite.config.ts: ${missing.join(', ')}`);
        });

        it('shares react and react/jsx-runtime with vis-2', () => {
            const shared = manifest.shared.map(s => s.name);
            assert.ok(shared.includes('react'), 'react is not shared');
            assert.ok(shared.includes('react/jsx-runtime'), 'react/jsx-runtime is not shared');
        });

        it('contains every file the manifest refers to', () => {
            const files = new Set();
            for (const item of [...manifest.exposes, ...manifest.shared]) {
                for (const type of ['js', 'css']) {
                    for (const file of [...(item.assets?.[type]?.sync || []), ...(item.assets?.[type]?.async || [])]) {
                        files.add(file);
                    }
                }
            }
            assert.ok(files.size > 0, 'the manifest lists no files');
            const missing = [...files].filter(file => !existsSync(path.join(folder, file)));
            assert.deepEqual(missing, [], `missing in widgets/${path.dirname(set.url)}: ${missing.join(', ')}`);
        });
    });
}
