import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from './models/User.js';
import { Renewal } from './models/Renewal.js';
import { toUtcDateOnly } from './utils/renewalDate.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const DEMO_USER = {
  name: 'Demo User',
  email: 'demo@renewaltracker.local',
  password: 'DemoPass123!',
};

function offsetDate(days) {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return toUtcDateOnly(new Date(todayUtc + days * MS_PER_DAY));
}

function buildSampleRenewals(userId) {
  return [
    {
      user: userId,
      name: 'frigga-demo.cloud',
      type: 'domain',
      vendor: 'Cloudflare',
      owner: 'Dikshant',
      cost: 1200,
      billingCycle: 'yearly',
      expiryDate: offsetDate(-5),
      notes: 'Primary marketing domain. Needs urgent renewal.',
    },
    {
      user: userId,
      name: 'Staging SSL Certificate',
      type: 'ssl',
      vendor: 'DigiCert',
      owner: 'Ops Team',
      cost: 3500,
      billingCycle: 'yearly',
      expiryDate: offsetDate(-1),
      notes: 'Wildcard cert for staging environment.',
    },
    {
      user: userId,
      name: 'MongoDB Atlas M10',
      type: 'cloud',
      vendor: 'MongoDB',
      owner: 'Backend Team',
      cost: 4800,
      billingCycle: 'monthly',
      expiryDate: offsetDate(0),
      notes: 'Production database cluster.',
    },
    {
      user: userId,
      name: 'API Gateway (v2+)',
      type: 'cloud',
      vendor: 'AWS',
      owner: 'Infra Team',
      cost: 6200,
      billingCycle: 'monthly',
      expiryDate: offsetDate(7),
      notes: 'Includes CloudWatch logs.',
    },
    {
      user: userId,
      name: 'Figma Organization',
      type: 'software',
      vendor: 'Figma',
      owner: 'Design Lead',
      cost: 1500,
      billingCycle: 'monthly',
      expiryDate: offsetDate(14),
      notes: '3 editor seats.',
    },
    {
      user: userId,
      name: 'Production Wildcard SSL',
      type: 'ssl',
      vendor: 'Sectigo',
      owner: 'Ops Team',
      cost: 4999,
      billingCycle: 'yearly',
      expiryDate: offsetDate(30),
      notes: 'Re-issue CSR before renewal.',
    },
    {
      user: userId,
      name: 'Status Page Domain',
      type: 'domain',
      vendor: 'Namecheap',
      owner: 'SRE Team',
      cost: 950,
      billingCycle: 'yearly',
      expiryDate: offsetDate(31),
      notes: 'DNS managed via Cloudflare.',
    },
    {
      user: userId,
      name: 'GitHub Team Plan',
      type: 'software',
      vendor: 'GitHub',
      owner: 'Engineering Manager',
      cost: 2800,
      billingCycle: 'monthly',
      expiryDate: offsetDate(48),
      notes: '8 active seats.',
    },
    {
      user: userId,
      name: 'Object Storage Backups',
      type: 'cloud',
      vendor: 'Backblaze',
      owner: 'Backend Team',
      cost: 750.5,
      billingCycle: 'monthly',
      expiryDate: offsetDate(65),
      notes: 'Nightly database snapshots.',
    },
    {
      user: userId,
      name: 'CI/CD Code Signing Cert',
      type: 'ssl',
      vendor: 'GlobalSign',
      owner: 'Release Team',
      cost: 12000,
      billingCycle: 'yearly',
      expiryDate: offsetDate(120),
      notes: 'Used by release pipeline.',
    },
    {
      user: userId,
      name: 'Legacy Desktop License',
      type: 'software',
      vendor: 'JetBrains',
      owner: 'Admin',
      cost: 8500,
      billingCycle: 'one-time',
      expiryDate: offsetDate(180),
      notes: 'One-time perpetual fallback license.',
    },
    {
      user: userId,
      name: 'Compliance Audit Tooling',
      type: 'other',
      vendor: 'Internal Vendor',
      owner: 'Security Lead',
      cost: 15000,
      billingCycle: 'yearly',
      expiryDate: offsetDate(240),
      notes: 'Annual review scheduled in Q3.',
    },
  ];
}

async function seed() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error('Configuration error: MONGODB_URI is required to run the seed script.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  let user = await User.findOne({ email: DEMO_USER.email });
  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
    user = await User.create({
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      passwordHash,
    });
    console.log(`Created demo user: ${DEMO_USER.email}`);
  } else {
    console.log(`Using existing demo user: ${DEMO_USER.email}`);
  }

  const deleted = await Renewal.deleteMany({ user: user._id });
  const sampleRenewals = buildSampleRenewals(user._id);
  await Renewal.insertMany(sampleRenewals);

  console.log(
    `Replaced ${deleted.deletedCount} old record(s) with ${sampleRenewals.length} sample renewals.`
  );
  console.log(`Demo login -> Email: ${DEMO_USER.email} | Password: ${DEMO_USER.password}`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
