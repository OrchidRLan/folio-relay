# Folio Relay

**A small open-source publishing framework for teams that reuse one brief across visual formats.** When a fact changes after review, the whole edition needs another look. Folio Relay compiles the same data into a cover, a vertical story, a caption and a visual description. Private source notes stay inside the review workspace.

[Download the offline editor](https://github.com/OrchidRLan/folio-relay/raw/refs/heads/main/dist/folio-relay.zip) · [Example brief](examples/walk.json) · [MIT license](LICENSE)

![River Echoes, a fictional sound walk, in the edition editor](examples/preview.png)

## Make an edition

1. Open `index.html` or unzip and open `folio-relay.html`. The sample is an imaginary listening walk.
2. Change the count in the claim. The check fails until the wording matches the supporting excerpt. Verify the full source yourself. Literal matching cannot establish truth or handle a negated sentence.
3. Inspect the 4:5 and 9:16 artwork, the caption, and the description. Check all three review boxes, then choose **Approve edition**.
4. Save individual files, or save the brief and private review to release all outputs with Node.js 22+. Keep these two JSON files private. The release folder must be new.

```sh
node cli.js check examples/walk.json
node cli.js release brief.json review.json public-edition
```

The release compares a fresh render with the saved decisions, normalized brief, renderer version and all reviewed artifacts. A changed reference can invalidate a release even if the poster stayed the same. Review files record decisions for trusted collaborators. They do not authenticate a reviewer. No accounts, remote publishing or automated approval service are included.

## Use the framework

| Stage | Contract | How it fails |
| --- | --- | --- |
| Normalize | Known string fields, consistent spaces, bounded length | Unknown input is rejected |
| Check | Rules receive the normalized brief and return a list of findings | Open findings prevent approval |
| Render | Each function receives only the public fields and returns text | Empty files block release |
| Review | A human checks the source, formats and description | Changing the source resets decisions |
| Release | Recompute and compare the exact outputs | Stale reviews and existing folders stop the CLI |

The [core module](pipeline.js) runs in a browser and in Node. Add trusted renderers or rules in your own application. Bump the edition version when changing policy.

```js
const {studio} = require('./pipeline')
const workshop = studio({
  version: 'gallery-1',
  rules: [brief => brief.detail.includes('Pier') ? [] : ['Confirm location']],
  formats: {'wall-label.txt': brief => [brief.title, brief.deck].join('\n')}
})
const proof = workshop.draft(require('./examples/walk.json'))
console.log(proof.issues, proof.artifacts['wall-label.txt'])
```

In your editor, pass the reviewed input and explicit `source`, `layout` and `access` decisions to `workshop.approve`, then pass the returned review and current input to `workshop.release(input, review)`. The bundled browser editor and CLI use the default studio. Use the same extensions at review and release. The private fields are excluded by name, so a reviewer must still check public copy for accidental disclosure. Type fit is estimated. Inspect final SVGs with the fonts used for delivery.

## Reproduce

The studio runs from a local file in a modern browser. Development checks use Node.js 22+ and Python 3.9+. Playwright is optional and used only for browser tests.

```sh
node --test
python3 tools/build.py --check
npm install --no-save --ignore-scripts --no-audit --no-fund playwright@1.62.1
npx playwright install --only-shell chromium
node tools/check-browser.cjs
unzip dist/folio-relay.zip -d .local
node tools/check-browser.cjs .local/folio-relay.html
```

After editing the source, run `python3 tools/build.py` to rebuild the single-file edition. For cross-engine checks, install the Playwright Chromium, WebKit and Firefox browsers and set `ALL_ENGINES=1` when running the browser test. It blocks HTTP(S) requests, exercises file import and download, and checks widths from 320 to 1280 pixels.

## 中文速用

一份简报生成封面、竖版海报、发布文案和图像描述。核对资料和所有版式后才能通过编辑器导出。修改简报会使旧复核失效。只有内容文件适合对外交付，简报与复核记录都含资料原文。可用 `studio` 接入自己的检查规则和输出格式。
