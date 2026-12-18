// Hardcoded users (the brief allows this). Employee ids match supabase/seed.sql.
const NAMES = [
  'Aarav Mehta', 'Diya Sharma', 'Kabir Singh', 'Ananya Iyer', 'Rohan Das',
  'Ishita Roy', 'Vikram Rao', 'Meera Pillai', 'Arjun Kapoor', 'Sneha Joshi',
  'Rahul Verma', 'Neha Gupta', 'Karan Malhotra', 'Pooja Bansal', 'Siddharth Jain',
  'Tanvi Desai', 'Aditya Menon', 'Riya Chatterjee', 'Manish Tiwari', 'Sara Khan',
]

export const MANAGER = {
  id: 'm01',
  name: 'Priya Nair',
  role: 'manager',
  username: 'manager',
  password: 'manager123',
}

export const EMPLOYEES = NAMES.map((name, i) => ({
  id: `e${String(i + 1).padStart(2, '0')}`,
  name,
  role: 'employee',
  username: name.split(' ')[0].toLowerCase(),
  password: 'crystal123',
}))

export const USERS = [MANAGER, ...EMPLOYEES]

export const DIMENSIONS = [
  { key: 'output_quality', label: 'Output Quality' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'teamwork', label: 'Teamwork' },
]
