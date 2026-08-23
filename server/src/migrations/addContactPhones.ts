import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User';

dotenv.config();

// Each role gets its own block so numbers never collide:
// ADMIN -> ...000001, ...000011, ... ; DOS -> ...000002, ...000012 ; etc.
const ROLE_BASES: Record<string, number> = { ADMIN: 1, DOS: 2, DOD: 3, BURSAR: 4 };

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  console.log('Connected to MongoDB');

  let updated = 0;
  for (const [role, base] of Object.entries(ROLE_BASES)) {
    const users = await User.find({
      role,
      $or: [{ phone: { $exists: false } }, { phone: null }, { phone: '' }],
    });
    for (let i = 0; i < users.length; i++) {
      const phone = `+250788${String(base + i * 10).padStart(6, '0')}`;
      users[i].phone = phone;
      await users[i].save();
      console.log(`${role}: ${users[i].email} -> ${phone}`);
      updated++;
    }
  }

  console.log(`Done. ${updated} contact(s) updated.`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
