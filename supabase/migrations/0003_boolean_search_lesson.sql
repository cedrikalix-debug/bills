-- Adds the second real lesson: "Boolean string from a client brief"

insert into public.lessons (id, title, description, category, kind, est_minutes, time_saved_label)
values (
  'boolean-search',
  'Boolean string from a client brief',
  'Turn a plain-English brief into a precise Boolean search string that catches every real match, not just the obvious ones.',
  'Sourcing',
  'prompt',
  10,
  'saves ~15 min/search'
);
