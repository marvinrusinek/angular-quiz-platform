// Two sort dimensions for the QuizSelection list, and which of them is PRIMARY.
//  - DifficultyDirection: grouping by difficulty (↑ arrows)
//      'asc'  = beginner → advanced
//      'desc' = advanced → beginner
//  - AlphaDirection: alphabetical order by quiz title
//      'az' = A → Z
//      'za' = Z → A
//  - SortPrimary: the sort the user chose last.
//      'alpha'      = ONE alphabetical list across every difficulty (no grouping)
//      'difficulty' = grouped by difficulty, alphabetical WITHIN each group
export type DifficultyDirection = 'asc' | 'desc';
export type AlphaDirection = 'az' | 'za';
export type SortPrimary = 'difficulty' | 'alpha';
