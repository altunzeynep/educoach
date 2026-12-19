const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');

function collectJS(directory) {
    return fs.readdirSync(directory, { withFileTypes: true })
        .flatMap(entry => {
            const file = path.join(directory, entry.name);
            if (entry.isDirectory()) return collectJS(file);
            return entry.name.endsWith('.js') ? [file] : [];
        });
}

test('Core application files exist', () => {
    for (const file of [
        'index.html',
        'app.js',
        'storage.js',
        'www/index.html',
        'www/app.js',
        'www/storage.js'
    ]) {
        assert.ok(fs.existsSync(path.join(root, file)), file);
    }
});

test('All application JavaScript files have valid syntax', () => {
    const files = [
        'app.js',
        'storage.js',
        'www/app.js',
        'www/storage.js'
    ].map(file => path.join(root, file));

    files.push(...collectJS(path.join(root, 'js')));
    files.push(...collectJS(path.join(root, 'www/js')));

    for (const file of files) {
        execFileSync(process.execPath, ['--check', file]);
    }
});

test('Source modules match mobile application modules', () => {
    const source = path.join(root, 'js');

    for (const file of collectJS(source)) {
        const relative = path.relative(source, file);
        const mobile = path.join(root, 'www/js', relative);

        assert.ok(fs.existsSync(mobile), relative);

        const normalize = value =>
            value.replace(/\r\n/g, '\n');

        assert.equal(
            normalize(fs.readFileSync(file, 'utf8')),
            normalize(fs.readFileSync(mobile, 'utf8')),
            relative
        );
    }
});

test('Local JavaScript references exist in mobile HTML', () => {
    const directory = path.join(root, 'www');
    const html = fs.readFileSync(
        path.join(directory, 'index.html'), 'utf8'
    );

    const scripts = [
        ...html.matchAll(
            /<script\b[^>]*\bsrc=["']([^"']+)["']/gi
        )
    ];

    assert.ok(scripts.length > 0);

    for (const [, source] of scripts) {
        if (/^(https?:|\/\/|data:)/i.test(source)) continue;

        const local = source.split(/[?#]/)[0]
            .replace(/^\/+/, '');

        assert.ok(
            fs.existsSync(path.join(directory, local)),
            source
        );
    }
});

test('Required Capacitor dependencies are declared', () => {
    const pkg = JSON.parse(
        fs.readFileSync(path.join(root, 'package.json'), 'utf8')
    );

    for (const dependency of [
        '@capacitor/core',
        '@capacitor/android',
        '@capacitor/cli'
    ]) {
        if (dependency === '@capacitor/cli') {
            assert.ok(pkg.devDependencies?.[dependency], dependency);
        } else {
            assert.ok(pkg.dependencies[dependency], dependency);
        }
    }
});

test('Android manifest exists', () => {
    assert.ok(fs.existsSync(path.join(
        root,
        'android/app/src/main/AndroidManifest.xml'
    )));
});

test('Application entry card images exist', () => {
    const code = fs.readFileSync(
        path.join(root, 'www/js/edu-app-home.js'), 'utf8'
    );

    const images = [...code.matchAll(/"(gate-[^"]+\.png)"/g)];

    assert.ok(images.length > 0);

    for (const [, image] of images) {
        assert.ok(
            fs.existsSync(path.join(root, 'www/assets/images', image)),
            image
        );
    }
});

