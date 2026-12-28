import mongoose, { Schema, Document } from 'mongoose';

export interface IAttendanceQrSetting extends Document {
  key: string;
  token: string;
  tokenExpiresAt: Date;
  schoolLat?: number;
  schoolLng?: number;
  radiusMeters: number;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceQrSettingSchema = new Schema<IAttendanceQrSetting>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    token: { type: String, required: true },
    tokenExpiresAt: { type: Date, required: true },
    schoolLat: Number,
    schoolLng: Number,
    radiusMeters: { type: Number, default: 150 },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model<IAttendanceQrSetting>('AttendanceQrSetting', attendanceQrSettingSchema);
