import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Parent from '../src/models/Parent';

dotenv.config();

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  console.log('Connected to MongoDB');

  const parents = await Parent.find({ $or: [{ phone: { $exists: false } }, { phone: null }, { phone: '' }, { phone: '-' }] });

  if (parents.length === 0) {
    console.log('All parents already have phone numbers. Nothing to do.');
    await mongoose.disconnect();
    return;
  }

  console.log(`Found ${parents.length} parents without phone numbers. Assigning unique Rwandan numbers...`);

  for (let i = 0; i < parents.length; i++) {
    const phone = `+250788${String(100000 + i).slice(-6)}`;
    await Parent.findByIdAndUpdate(parents[i]._id, { phone });
    console.log(`  Parent ${parents[i]._id} -> ${phone}`);
  }

  console.log(`Done. Updated ${parents.length} parents with unique Rwandan phone numbers.`);

  await mongoose.disconnect();
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
