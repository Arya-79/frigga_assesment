// Fills the database with a demo account. Re-running it resets only that account.
import { connectDb, disconnectDb } from '../src/config/db.js';
import { Application } from '../src/models/Application.js';
import { User } from '../src/models/User.js';

const DEMO = { name: 'Demo Student', email: 'demo@example.com', password: 'demo12345' };
const DAY = 24 * 60 * 60 * 1000;

const daysFromNow = (days, hour = 0) => {
  const date = new Date(Date.now() + days * DAY);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
};
const path = (...statuses) => ({
  status: statuses.at(-1),
  history: statuses.map((status, i) => ({ status, at: daysFromNow((i - statuses.length) * 3) })),
});

const samples = [
  { company: 'Northwind Labs', role: 'SDE Intern', source: 'campus', ctcLpa: 12, deadline: daysFromNow(2), ...path('saved') },
  { company: 'Bluepeak Systems', role: 'Backend Engineer', source: 'online', ctcLpa: 14.5, deadline: daysFromNow(5), ...path('saved') },
  { company: 'Kestrel Pay', role: 'Software Engineer', source: 'referral', ctcLpa: 18, ...path('saved', 'applied') },
  {
    company: 'Cedar Analytics', role: 'Data Engineer', source: 'campus', ctcLpa: 10, ...path('saved', 'applied', 'assessment'),
    rounds: [{ title: 'Online assessment', scheduledAt: daysFromNow(1, 5) }],
  },
  {
    company: 'Orbit Retail', role: 'Full Stack Developer', source: 'campus', ctcLpa: 9, ...path('saved', 'applied', 'assessment', 'interview'),
    notes: 'Revise indexing and React rendering before the technical round.',
    rounds: [
      { title: 'Online assessment', scheduledAt: daysFromNow(-6, 5), result: 'cleared', notes: '2 DSA questions, 20 MCQs' },
      { title: 'Technical interview', scheduledAt: daysFromNow(3, 9) },
    ],
  },
  { company: 'Lumen Health', role: 'Graduate Trainee', source: 'campus', ctcLpa: 8, ...path('saved', 'applied', 'interview', 'offer') },
  { company: 'Granite Bank', role: 'Technology Analyst', source: 'online', ctcLpa: 11, ...path('saved', 'applied', 'rejected') },
];

try {
  await connectDb();
  const old = await User.findOne({ email: DEMO.email });
  if (old) {
    await Application.deleteMany({ owner: old._id });
    await old.deleteOne();
  }
  const user = await User.create({
    name: DEMO.name,
    email: DEMO.email,
    passwordHash: await User.hashPassword(DEMO.password),
  });
  await Application.insertMany(samples.map((s) => ({ ...s, owner: user._id })));
  console.log(`Added ${samples.length} applications. Log in with ${DEMO.email} / ${DEMO.password}`);
} catch (err) {
  console.error(`Seeding failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
