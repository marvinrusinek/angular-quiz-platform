#!/bin/bash
# identical conditions: same static server, same throttling; BEFORE = deployed build (cb1bb86b), AFTER = this working tree's production build
for which in before after; do
  if [ "$which" = "before" ]; then PORT=4301; else PORT=4300; fi
  for ff in mobile desktop; do
    for i in 1 2 3; do
      if [ "$ff" = "desktop" ]; then P="--preset=desktop"; else P=""; fi
      npx -y lighthouse@12.6.1 "http://localhost:$PORT/angular-quiz-platform/" $P --only-categories=performance --output=json --output-path="loc-$which-$ff-$i.json" --quiet --chrome-flags="--headless=new --no-sandbox" > "loc-$which-$ff-$i.log" 2>&1
      echo "done $which $ff $i"
    done
  done
done
echo ALLDONE
