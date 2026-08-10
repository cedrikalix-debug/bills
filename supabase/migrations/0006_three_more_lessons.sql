-- Adds the three remaining real lessons: job advert, outreach sequence, notes submission

insert into public.lessons (id, title, description, category, kind, est_minutes, time_saved_label)
values
  (
    'job-advert',
    'Job brief → compliant advert',
    'Turn a rough brief into a compliant, specific job advert that avoids discriminatory language and converts better.',
    'Writing',
    'workflow',
    10,
    'saves ~20 min/advert'
  ),
  (
    'outreach-sequence',
    '5-touch outreach sequence',
    'Build a 5-touch candidate outreach sequence where every message earns its place, instead of repeating "just following up".',
    'Outreach',
    'workflow',
    12,
    'saves ~25 min/campaign'
  ),
  (
    'notes-submission',
    'Notes → client submission',
    'Turn rough interview notes into an evidence-backed, client-ready submission mapped to their exact requirements.',
    'Writing',
    'training',
    10,
    'saves ~25 min/candidate'
  );
