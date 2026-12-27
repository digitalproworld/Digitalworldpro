# Digital World Pro guide publishing

The two hubs and all static output ship in the same commit as the approved content. Existing GitHub Pages publishing from main continues unchanged. No scheduled run should push, merge or post drafts. Keep private metrics, research and unapproved input outside the repository. The main site setup must be merged before using these instructions.

## Prepare and review

Use Node 24 with sharp 0.35.6 installed outside this checkout and exposed using NODE_PATH. Run node _editorial/test.cjs. For private scoring pipe JSON containing results and ratings into node _editorial/score.cjs. Each result needs a distinct URL (url), evidence string and booleans intent, local, depth, established. Count strong exact intent matches, local specificity, substantive examples and verifiable established competitor signals respectively. Weight their share of the first ten organic results at 35/25/25/15. Fewer than five verified results means insufficient evidence. Scores are internal estimates only.

Prepare article.json and cover.png in a separate private directory. Use a generated 1600 × 840 or larger image with centered subject. Score each language editorially with reasons. Keep analytics and scoring notes private. Ratings are point values, bounded by the maxima in score.cjs. Only mark each edition approved after the user approves that exact version including the cover. The approval flags are checks, not authentication. GitHub write access controls release.

Article JSON shape (replace all example content, repeat sections as needed, and complete both language objects)

```json
{
  "id":"unique-article-id", "topic":"web-design", "date":"2026-12-27",
  "en":{
    "approved":false, "slug":"english-slug", "title":"...", "description":"...", "intro":"...", "alt":"...",
    "sections":[{"heading":"...", "paragraphs":["..."]},{"heading":"...", "paragraphs":["..."]}],
    "sources":[{"label":"...", "url":"https://example.org/"}],
    "ratings":{"keyword":0,"intent":0,"originality":0,"metadata":0,"headings":0,"internal":0,"sources":0,"image":0,"local":0,"schema":0,"clarity":0}
  },
  "es":{}
}
```

Use plain text and a localized slug in each edition. Use web-design, local-seo or ai-chatbots. Titles up to 90 characters, descriptions up to 180. Use the actual release date. Run node _editorial/build.cjs /absolute/path/to/package in a temporary checkout to preview approved content. Run without a path to rebuild existing pages. Do not edit generated pages directly.

## Release only on explicit publication approval

In a fresh clean main checkout run bash _editorial/publish.sh /absolute/path/to/package to show the digest. Compare with the reviewed package. Repeat with that digest as second argument to automatically test, build, add the public outputs, commit and push without force. If using the ChatGPT GitHub connector instead, build in scratch from current main, create binary WebP blobs and text entries in one tree based on the original main commit, compare the resulting commit against that base and update main only if unchanged and expressly authorized. If protected, use a pull request and wait for required reviews. Verify both live URLs and sitemap before reporting publication. Never mix other site changes into a release. Revert the specific release commit if a rollback is authorized.

GitHub Actions validates pull requests. It never publishes on a timer. Translation and original cover generation belong to the private scheduled draft task. If a tool fails, hold the affected package privately.
