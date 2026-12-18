-- Optional demo data: 3 past months of reviews for the 20 employees, so timelines and the AI have history.
-- Run after schema.sql.
insert into public.reviews
  (employee_id, employee_name, manager_id, manager_name, month, output_quality, attendance, teamwork, comment, ai_assisted)
select
  'e' || lpad(n::text, 2, '0'),
  (array['Aarav Mehta','Diya Sharma','Kabir Singh','Ananya Iyer','Rohan Das','Ishita Roy','Vikram Rao','Meera Pillai','Arjun Kapoor','Sneha Joshi',
         'Rahul Verma','Neha Gupta','Karan Malhotra','Pooja Bansal','Siddharth Jain','Tanvi Desai','Aditya Menon','Riya Chatterjee','Manish Tiwari','Sara Khan'])[n],
  'm01',
  'Priya Nair',
  (date_trunc('month', now()) - (m || ' month')::interval)::date,
  least(5, greatest(1, 3 + ((n * 7 + m * 3) % 3))),
  least(5, greatest(1, 3 + ((n * 5 + m * 2) % 3))),
  least(5, greatest(1, 3 + ((n * 3 + m * 5) % 3))),
  'Seed review. Solid month overall; keep up the steady delivery and keep communicating early when blockers appear.',
  false
from generate_series(1, 20) as n, generate_series(1, 3) as m
on conflict (employee_id, month) do nothing;
