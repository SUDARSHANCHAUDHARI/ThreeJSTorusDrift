// Known-answer check for two things in index.html that are easy to get wrong by copying a sibling repo.
//
//  1. Every blob URL is revoked on **both** paths. The HDR is decoded from base64 into a Blob, and the
//     success path revoked it while the failure path did not, so a bad decode held the blob for the life
//     of the page. A loader's onError is the only place that can see a decode failure -- the fetch's own
//     .catch cannot -- so the revoke has to be there too.
//
//  2. `toneMapped: false` on the text rows is effective HERE, and must not be "cleaned up".
//     r170 applies a material's own tone mapping only when the render target is null:
//
//         if ( material.toneMapped ) {
//             if ( currentRenderTarget === null || currentRenderTarget.isXRRenderTarget === true ) {
//                 toneMapping = renderer.toneMapping;
//
//     This page calls renderer.render straight to the canvas, so that branch IS taken and the flag keeps
//     the white text out of ACES. The sibling ThreeJSPrismSplit draws through an EffectComposer, where
//     the same flag can do nothing, and its dead flags were deleted on 2026-12-04. Do not copy that
//     change here. If a composer is ever added to this page, this check fails and says so, rather than
//     leaving the text quietly tone mapped.
//
// Usage, from the repository root: node checks/loader-check.mjs [--control] [--control-compose]
// --control drops the revoke from the failure path and must fail.
// --control-compose pretends a composer was added and must fail.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const three = readFileSync(new URL('./vendor/three.module.js', import.meta.url), 'utf8');
const control = process.argv.includes('--control');
const controlCompose = process.argv.includes('--control-compose');

// Strip comments: the comments added with these fixes quote the code they replaced.
let code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
if (control) {
  code = code.replace(/\}, undefined, \(err\) => \{\s*URL\.revokeObjectURL\(url\);\s*console\.error\('Torus Drift: the studio HDR[^\n]*\n\s*\}\);/, "}, undefined, (err) => console.error('Torus Drift: the studio HDR did not decode.', err));");
}
if (controlCompose) {
  code = code.replace('renderer.render(scene, cam);', 'composer.render();');
}

/* ---------- 1: both paths revoke ---------- */
const created = [...code.matchAll(/URL\.createObjectURL/g)].length;
assert.equal(created, 1, `expected one blob URL in the page, found ${created}; this check only reasons about the HDR's`);
// The loader's success callback and its onError must each revoke.
const loader = code.slice(code.indexOf('new RGBELoader().load(url,'), code.indexOf('.catch((err)'));
const revokes = [...loader.matchAll(/URL\.revokeObjectURL\(url\)/g)].length;
assert.equal(revokes, 2, `the blob URL is revoked ${revokes} time(s) in the loader; it needs one on the success path and one in onError, or a failed decode holds the blob for the life of the page`);
assert.ok(/\}, undefined, \(err\) => \{/.test(loader), 'the onError handler is no longer a block, so it cannot both revoke and report');
console.log('blob ok: the HDR blob URL is revoked on the success path and in onError');

/* ---------- 2: toneMapped: false is effective on this page ---------- */
assert.ok(
  /if \( material\.toneMapped \) \{\s*if \( currentRenderTarget === null \|\| currentRenderTarget\.isXRRenderTarget === true \) \{\s*toneMapping = renderer\.toneMapping;/.test(three),
  'r170 no longer gates material tone mapping on the render target; re-derive whether toneMapped works here',
);
const direct = [...code.matchAll(/renderer\.render\(scene, cam\)/g)].length;
assert.equal(direct, 1, `the page draws to the canvas ${direct} time(s) with renderer.render; if it now composes into a render target, every toneMapped: false here is dead -- see ThreeJSPrismSplit's checks/tonemap-check.mjs`);
assert.ok(!/new EffectComposer\(/.test(code), 'an EffectComposer was added: material tone mapping no longer applies, so the text rows are now tone mapped despite their flag');
const flags = [...code.matchAll(/toneMapped: false/g)].length;
assert.ok(flags >= 1, 'the text rows no longer set toneMapped: false, so the white text is now pushed through ACES');
assert.ok(/renderer\.toneMapping = THREE\.ACESFilmicToneMapping/.test(code), 'the renderer no longer tone maps, so toneMapped: false has nothing to opt out of');
console.log(`tone mapping ok: the page draws straight to the canvas, so the ${flags} toneMapped: false flag(s) do take effect`);

/* ---------- 3: the text rows' cut-out edges are antialiased ----------
   A bare alphaTest is a hard per-pixel keep-or-discard, so a mipmapped glyph edge stair-steps and crawls
   as the row scrolls. alphaToCoverage resolves it across MSAA samples instead. It only does anything on a
   multisampled buffer, which is the same condition as check 2: `antialias: true` AND a direct draw to the
   canvas. An EffectComposer would render into a plain target and silently take both away.
   --control-aa drops the flag and must fail. */
const controlAA = process.argv.includes('--control-aa');
const rowsCode = controlAA ? code.replace('alphaToCoverage: true, ', '') : code;

assert.ok(/this\.alphaToCoverage = false/.test(three), 'r170 Material no longer has alphaToCoverage; re-derive how to antialias these edges');
assert.ok(/SAMPLE_ALPHA_TO_COVERAGE/.test(three), 'r170 no longer enables SAMPLE_ALPHA_TO_COVERAGE, so the flag cannot do anything');
assert.ok(
  /diffuseColor\.a = smoothstep\( alphaTest, alphaTest \+ fwidth\( diffuseColor\.a \), diffuseColor\.a \);/.test(three),
  "r170's alphatest_fragment no longer smooths alpha under ALPHA_TO_COVERAGE; the edges would go back to hard stair-steps",
);
assert.ok(/antialias: true/.test(rowsCode), 'the renderer is no longer built with antialias: true, so there are no MSAA samples for alphaToCoverage to resolve across');
const rowMat = rowsCode.match(/new THREE\.MeshBasicMaterial\(\{ alphaTest: 0\.5,([^}]*)\}\)/);
assert.ok(rowMat, 'the text row material is not in the form this check reads');
assert.ok(/alphaToCoverage: true/.test(rowMat[1]), 'the text rows no longer set alphaToCoverage, so their cut-out edges stair-step and crawl as they scroll');
// The rows must stay opaque, or the transmission pass stops seeing them and the glass goes black.
assert.ok(!/transparent: true/.test(rowMat[1]), 'the text rows are transparent now; the transmission pass only sees opaque objects, so the rings would show nothing');
console.log('text edges ok: alphaTest 0.5 with alphaToCoverage, on a multisampled canvas, and still opaque');
console.log('torusdrift loader-check: all passed');
