# test-fixtures

`quiz-bank-sample.json` is a small, synthetic quiz bank (not real quiz content) used by `backend/test/quiz-repository.test.ts`.

It lives **outside** `backend/` on purpose: those tests exercise the quiz loader's `allowOutsideRoot` option, which only matters for a data file that sits outside the backend directory. Moving the file under `backend/` would make that test pass trivially without testing the containment rule.
