#!/bin/bash
for i in 1 2 3 4; do
  for which in after before; do
    if [ "$which" = "before" ]; then PORT=4301; else PORT=4300; fi
    npx -y lighthouse@12.6.1 "http://localhost:$PORT/angular-quiz-platform/" --preset=desktop --only-categories=performance --output=json --output-path="alt-$which-$i.json" --quiet --chrome-flags="--headless=new --no-sandbox" > "alt-$which-$i.log" 2>&1
    echo "done $which $i"
  done
done
echo ALLDONE
