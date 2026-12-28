CREATE TABLE public_months (
  period TEXT PRIMARY KEY,
  days TEXT NOT NULL CHECK(json_valid(days))
);
CREATE TABLE public_state (
  id INTEGER PRIMARY KEY CHECK(id=1),
  metadata TEXT NOT NULL CHECK(json_valid(metadata)),
  diary_words INTEGER NOT NULL CHECK(diary_words>=0),
  checked INTEGER NOT NULL
);
