#!/bin/bash
URL=https://marvinrusinek.github.io/angular-quiz-platform/
for ff in mobile desktop; do for i in 1 2 3; do
  if [ "$ff" = "desktop" ]; then P="--preset=desktop"; else P=""; fi
  npx -y lighthouse@12.6.1 "$URL" $P --only-categories=performance --output=json --output-path="lh-nofonts-$ff-$i.json" --quiet --blocked-url-patterns="*DjbUpOnTheScoreboard.ttf" --blocked-url-patterns="*LucidaUnicodeCalligraphy.ttf" --chrome-flags="--headless=new --no-sandbox" > "lh-nofonts-$ff-$i.log" 2>&1
  echo "done $ff $i"
done; done
echo ALLDONE
