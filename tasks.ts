/*!
 * Build of the vis-2 (React) widget set. Executed with `tsx` (see the scripts in package.json) and type checked
 * by the tsconfig.json of the root with `npm run check`.
 *
 * Careful with the `widgets/` folder: unlike a pure vis-2 widget set it is NOT generated here. It also holds the
 * vis-1 widget set (`widgets/metro.html` and `widgets/metro/**`), which is maintained by hand and still shipped
 * for vis. Only the sub folder of the React build is deleted and rebuilt.
 *
 * `tsx tasks.ts`              everything: sync the vis-1 version, clean, npm install, tsc + vite, copy
 * `tsx tasks.ts --build`      only tsc + vite
 * `tsx tasks.ts --copy-files` only the copy into widgets/
 * `tsx tasks.ts --version`    only the version of the vis-1 set
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { buildReact, copyFiles, deleteFoldersRecursive, npmInstall } from '@iobroker/build-tools';

/** Where the built React widget set ends up. Must match `common.visWidgets.*.url` in io-package.json. */
const TARGET = 'widgets/vis-2-widgets-metro';

/** Folder of the React project, relative to this file */
const SRC = 'src-widgets/';

function copyAllFiles(): void {
    // index.html is only used by the development server.
    // The exclusion needs the same base folder as the include pattern, because the part before the first "*" is removed
    copyFiles([`${SRC}build/**/*`, `!${SRC}build/index.html`], `${TARGET}/`);
}

/** tsc checks the types first, then vite builds the bundle */
function compile(): Promise<void> {
    return buildReact(`${__dirname}/${SRC}`, { rootDir: __dirname, vite: true, tsc: true });
}

/**
 * Keeps the version in the vis-1 widget set in sync with package.json.
 *
 * Only `widgets/metro.html` carries the version of this adapter - in the header comment and in
 * `vis.binds.metro`. `widgets/metro/js/metro.js` is a vendored copy of the Metro UI jQuery plugins and the
 * `version:` fields in it (`metro.inputControl` 1.0.0, `metro.metroSlider` 1.0.2, ...) belong to that library,
 * so it must NOT be rewritten here.
 */
function syncLegacyVersion(): void {
    const { version } = JSON.parse(readFileSync(`${__dirname}/package.json`, 'utf8')) as { version: string };

    const file = 'widgets/metro.html';
    const content = readFileSync(`${__dirname}/${file}`, 'utf8');
    const updated = content.replace(/version: "\d+\.\d+\.\d+"/g, `version: "${version}"`);
    if (content !== updated) {
        writeFileSync(`${__dirname}/${file}`, updated);
        console.log(`${file} updated`);
    }
}

/**
 * Reports a failed stage and ends the process with a non-zero exit code
 *
 * @param e the error that was thrown
 */
function fail(e: unknown): never {
    console.error(`Error by build: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
}

if (process.argv.includes('--copy-files')) {
    copyAllFiles();
} else if (process.argv.includes('--build')) {
    compile().catch(fail);
} else if (process.argv.includes('--version')) {
    syncLegacyVersion();
} else {
    syncLegacyVersion();
    deleteFoldersRecursive(`${__dirname}/${SRC}build`);
    deleteFoldersRecursive(`${__dirname}/${TARGET}`);
    npmInstall(`${__dirname}/${SRC}`)
        .then(() => compile())
        .then(() => copyAllFiles())
        .catch(fail);
}
