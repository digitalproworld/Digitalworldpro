#!/usr/bin/env bash
# Run only for a specifically approved bilingual article and cover in a clean checkout.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[[ "$(git branch --show-current)" == main && -z "$(git status --porcelain)" ]] || { echo "Need a clean main checkout"; exit 1; }
case "$(git remote get-url --push origin)" in
  https://github.com/digitalproworld/Digitalworldpro.git|git@github.com:digitalproworld/Digitalworldpro.git) ;;
  *) echo "Unexpected remote"; exit 1;;
esac
inbox=$(realpath "$1")
[[ "$inbox" != "$PWD" && "$inbox" != "$PWD/"* ]]
digest=$(cd "$inbox" && sha256sum article.json cover.png | sha256sum | cut -d' ' -f1)
if [[ "$digest" != "${2:-}" ]]; then echo "Review both languages and cover. Package digest: $digest"; exit 2; fi
base=$(git rev-parse HEAD)
[[ "$(git ls-remote origin refs/heads/main | cut -f1)" == "$base" ]]
node _editorial/test.cjs
node _editorial/build.cjs "$inbox"
[[ "$digest" == "$(cd "$inbox" && sha256sum article.json cover.png | sha256sum | cut -d' ' -f1)" ]]
git add -- _editorial/articles.json blog es/blog sitemap.xml
git diff --cached --check
git commit -m "Publish approved bilingual guide $digest"
git push origin HEAD:refs/heads/main
