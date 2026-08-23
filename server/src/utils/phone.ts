import Teacher from '../models/Teacher';
import User from '../models/User';

// Rwandan mobile format: +250 7XX XXX XXX (9 digits after +250)
export const generateUniquePhone = async (): Promise<string> => {
  for (let i = 0; i < 50; i++) {
    const rest = String(Math.floor(10000000 + Math.random() * 90000000));
    const digits = `7${rest}`.slice(0, 9).padEnd(9, '0');
    const phone = `+250 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
    // eslint-disable-next-line no-await-in-loop
    const [takenByTeacher, takenByUser] = await Promise.all([
      Teacher.exists({ phone }),
      User.exists({ phone }),
    ]);
    if (!takenByTeacher && !takenByUser) return phone;
  }
  const fallback = `7${Date.now()}`.slice(-9);
  return `+250 ${fallback.slice(0, 3)} ${fallback.slice(3, 6)} ${fallback.slice(6)}`;
};
