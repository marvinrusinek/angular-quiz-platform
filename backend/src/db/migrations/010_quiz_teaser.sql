-- Short, inviting teaser for the Quiz Selection tiles, separate from `summary`.
--
-- `summary` stays exactly as it is (the detailed, educational description used on
-- the Introduction page). `teaser` is shown ONLY on the Quiz Selection tile (and in
-- that tile's accessible name). It is NULLABLE with no default: a quiz without a
-- teaser (NULL, empty or whitespace only) simply falls back to its summary in the
-- client, so every runtime that has not been updated yet keeps working.
--
-- BACKWARD COMPATIBLE: a nullable column is invisible to anything that does not
-- select it (Node before this change, Spring entities validate only mapped columns).
-- `ADD COLUMN IF NOT EXISTS` makes the statement safe to re-run.
--
-- Data: a targeted backfill of the 20 current topic quizzes, written only where the
-- teaser is still NULL/blank, so it never overwrites a teaser someone set later and
-- never touches `summary`, questions, options or any other column. Quizzes not
-- listed (and a bank re-import, which does not write this column) are left alone.
--
-- ROLLOUT ORDER: database (this migration) -> backends (Node, then Spring) -> frontend.
-- This file is NOT applied to any shared/production database as part of this change.
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS teaser TEXT;

UPDATE quizzes SET teaser = 'Put your TypeScript skills to the test and write safer code.' WHERE quiz_id = 'typescript' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Ready to build your first Angular application?' WHERE quiz_id = 'create-first-app' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Shape what appears on screen: how fluent are you in Angular templates?' WHERE quiz_id = 'templates' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Find out how confidently you can wire up your Angular services.' WHERE quiz_id = 'dependency-injection' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Keep every branch of your component tree tidy and connected.' WHERE quiz_id = 'component-tree' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Navigate your way through Angular''s routing challenges.' WHERE quiz_id = 'router' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Check your eye for polished, accessible Material interfaces.' WHERE quiz_id = 'material' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Craft forms that guide users smoothly and catch mistakes early.' WHERE quiz_id = 'forms' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Master the Angular CLI and streamline your development workflow.' WHERE quiz_id = 'angular-cli' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Do you know exactly when and why Angular updates the screen?' WHERE quiz_id = 'change-detection' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Connect your Angular app to the outside world, the right way.' WHERE quiz_id = 'http' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'How confident are you in testing your Angular applications?' WHERE quiz_id = 'testing' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Give your Angular apps a speed boost and see what you know.' WHERE quiz_id = 'performance' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Challenge yourself to think reactively with RxJS.' WHERE quiz_id = 'rxjs' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Think in signals: how far can your reactive skills go?' WHERE quiz_id = 'signals' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Design Angular apps that stay clean as they grow.' WHERE quiz_id = 'component-architecture' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Take your dependency injection knowledge to the next level.' WHERE quiz_id = 'dependency-injection-advanced' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Show you can make your templates smart and dynamic.' WHERE quiz_id = 'directives' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Present data exactly the way your users need to see it.' WHERE quiz_id = 'pipes' AND (teaser IS NULL OR btrim(teaser) = '');
UPDATE quizzes SET teaser = 'Apply time-tested patterns to write Angular code that lasts.' WHERE quiz_id = 'design-patterns' AND (teaser IS NULL OR btrim(teaser) = '');
