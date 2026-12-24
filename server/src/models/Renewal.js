import mongoose from 'mongoose';

export const RENEWAL_TYPES = ['domain', 'ssl', 'cloud', 'software', 'other'];
export const BILLING_CYCLES = ['monthly', 'yearly', 'one-time'];

const renewalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    type: {
      type: String,
      required: true,
      enum: RENEWAL_TYPES,
    },
    vendor: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    owner: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    cost: {
      type: Number,
      min: 0,
      default: 0,
    },
    billingCycle: {
      type: String,
      required: true,
      enum: BILLING_CYCLES,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export const Renewal = mongoose.model('Renewal', renewalSchema);
