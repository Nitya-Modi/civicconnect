import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';
import Complaint from './models/Complaint.js';
import { scoreComplaint, dueDateFor } from './services/priority.js';
import { runEscalation } from './services/escalation.js';

const DAY = 24 * 3600 * 1000;

const samples = [
  ['water', 3, 'No water supply since two days', 'Taps in our lane are dry since Monday morning, tanker also not arrived.', 'Lane 4, Shiv Colony'],
  ['water', 3, 'Pipeline leaking near temple', 'Main pipeline is leaking near the temple gate and water is going waste on the road.', 'Hanuman Mandir road'],
  ['road', 5, 'Deep pothole on market road', 'A large pothole near the vegetable market is causing two wheeler accidents.', 'Sabzi Mandi Chauraha'],
  ['road', 2, 'Road caved in after sewer work', 'Road has sunk near the corner after sewer digging, not refilled.', 'Station Road, near post office'],
  ['sanitation', 5, 'Garbage not picked for a week', 'Door to door garbage vehicle has not come for seven days, heap is growing.', 'Gandhi Nagar, Block B'],
  ['sanitation', 1, 'Overflowing drain on main street', 'Open drain is overflowing and water is entering shops.', 'Main Bazaar'],
  ['streetlight', 7, 'Streetlights not working in park lane', 'Four streetlights in a row are off since last week, women avoid the lane at night.', 'Park Lane, Sector 7'],
  ['electricity', 4, 'Transformer making sparking sound', 'Transformer near the school is sparking at night and it is unsafe for children.', 'Near Govt. Primary School'],
  ['electricity', 4, 'Hanging live wire over footpath', 'An electric wire is hanging very low over the footpath after the storm.', 'Ambedkar Chowk'],
  ['other', 6, 'Stray cattle blocking the road', 'Cattle sitting in the middle of the road every evening causing jams.', 'Bypass road'],
  ['water', 8, 'Dirty water coming from tap', 'Brown smelly water is coming from household taps since three days.', 'Rampura, Gali 9'],
  ['road', 9, 'Broken footpath tiles', 'Footpath tiles are broken, elderly people are tripping.', 'Collectorate Road'],
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany({}), Complaint.deleteMany({})]);

  const admin = await User.create({ name: 'Commissioner Office', email: 'admin@civic.test', password: 'admin123', role: 'admin' });
  const citizens = await User.create([
    { name: 'Nitya Modi', email: 'nitya@civic.test', password: 'citizen123' },
    { name: 'Rohit Sharma', email: 'rohit@civic.test', password: 'citizen123' },
    { name: 'Kavita Yadav', email: 'kavita@civic.test', password: 'citizen123' },
  ]);

  const officers = [];
  for (const [dept, ward] of [['water', 3], ['road', 5], ['sanitation', 5], ['streetlight', 7], ['electricity', 4]]) {
    officers.push({ name: `${dept[0].toUpperCase()}${dept.slice(1)} officer, ward ${ward}`, email: `${dept}${ward}@civic.test`, password: 'officer123', role: 'officer', department: dept, rank: 'ward', ward });
  }
  for (const dept of ['water', 'road', 'sanitation', 'streetlight', 'electricity', 'other']) {
    officers.push({ name: `${dept[0].toUpperCase()}${dept.slice(1)} department head`, email: `head.${dept}@civic.test`, password: 'officer123', role: 'officer', department: dept, rank: 'head' });
  }
  await User.create(officers);

  const now = new Date();
  const docs = samples.map(([category, ward, title, description, address], i) => {
    const age = [0.3, 1.5, 4, 2, 6, 0.8, 3, 1, 5.5, 2.5, 0.5, 7][i];
    const createdAt = new Date(now - age * DAY);
    const owner = citizens[i % citizens.length];
    const extra = i % 4 === 0 ? [citizens[(i + 1) % 3], citizens[(i + 2) % 3]] : [];
    const c = new Complaint({
      title, description, category, ward, address,
      createdBy: owner._id,
      createdAt,
      dueAt: dueDateFor(category, createdAt),
      reporters: [{ user: owner._id, at: createdAt }, ...extra.map((u) => ({ user: u._id, at: createdAt }))],
      timeline: [{ action: 'filed', by: owner._id, byName: owner.name, at: createdAt }],
    });
    c.priority = scoreComplaint(c, now);
    return c;
  });

  docs[2].status = 'in_progress';
  docs[2].timeline.push({ action: 'started', byName: 'Road officer, ward 5', note: 'Repair crew assigned', at: new Date(now - 2 * DAY) });
  docs[11].status = 'resolved';
  docs[11].resolvedAt = new Date(now - 2 * DAY);
  docs[11].priority = 0;
  docs[11].timeline.push({ action: 'resolved', byName: 'Road officer, ward 5', note: 'Tiles replaced', at: docs[11].resolvedAt });

  await Complaint.insertMany(docs);
  const n = await runEscalation(now);
  console.log(`seeded ${docs.length} complaints, ${n} escalated by SLA`);
  console.log('logins: admin@civic.test / admin123 | nitya@civic.test / citizen123 | water3@civic.test / officer123 | head.water@civic.test / officer123');
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
