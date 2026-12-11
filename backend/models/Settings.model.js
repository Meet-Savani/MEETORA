const mongoose = require('mongoose');

const FeeHistoryEntrySchema = new mongoose.Schema({
    platformFeePercent: { type: Number, required: true },
    hostFeePercent: { type: Number, required: true },
    guestFeePercent: { type: Number, required: true },
    effectiveFrom: { type: Date, required: true, default: Date.now },
}, { _id: true });

const SettingsSchema = new mongoose.Schema({
    platformFeePercent: { type: Number, default: 5 }, // Platform default fee
    hostFeePercent: { type: Number, default: 3 }, // Host default fee
    guestFeePercent: { type: Number, default: 0 }, // Guest default fee
    feeHistory: { type: [FeeHistoryEntrySchema], default: [] },
}, { timestamps: true });

module.exports = mongoose.model('Settings', SettingsSchema);
