#!/bin/bash
# 3 runs per form factor against the LIVE production root; JSON saved per run
URL=https://marvinrusinek.github.io/angular-quiz-platform/
for ff in mobile desktop; do
  for i in 1 2 3; do
    if [ "$ff" = "desktop" ]; then P="--preset=desktop"; else P=""; fi
    npx -y lighthouse@12.6.1 "$URL" $P --only-categories=performance --output=json --output-path="lh-root-$ff-$i.json" --quiet --chrome-flags="--headless=new --no-sandbox" > "lh-root-$ff-$i.log" 2>&1
    echo "done $ff $i: $(ls -la lh-root-$ff-$i.json 2>/dev/null | awk '{print $5}')"
  done
done
echo ALLDONE
