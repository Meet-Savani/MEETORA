const Coupon = require('../models/Coupon.model');

/**
 * Parses a stored Date or YYYY-MM-DD string into local start-of-day or end-of-day.
 * Avoids timezone shift issues on UTC midnight ISO strings.
 */
const parseCouponDay = (dateVal, endOfDay = false) => {
    if (!dateVal) return null;
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return null;
    const iso = d.toISOString().slice(0, 10);
    const [year, month, day] = iso.split('-').map(Number);
    return endOfDay
        ? new Date(year, month - 1, day, 23, 59, 59, 999)
        : new Date(year, month - 1, day, 0, 0, 0, 0);
};

/**
 * Permanently deletes any coupons whose endDate has fully passed,
 * and deactivates (without deleting) coupons whose usageLimit is reached
 * before their endDate expires.
 */
const cleanupExpiredCoupons = async () => {
    const now = new Date();
    const allCoupons = await Coupon.find({}).select('_id endDate usageLimit usageCount isActive').lean();

    const expiredIds = [];
    const limitReachedIds = [];

    for (const c of allCoupons) {
        const endDay = parseCouponDay(c.endDate, true);
        if (endDay && endDay < now) {
            expiredIds.push(c._id);
            continue;
        }

        const isLimitFilled =
            c.usageLimit !== null &&
            c.usageLimit !== undefined &&
            Number(c.usageCount || 0) >= Number(c.usageLimit);

        if (isLimitFilled && c.isActive) {
            limitReachedIds.push(c._id);
        }
    }

    if (expiredIds.length > 0) {
        await Coupon.deleteMany({ _id: { $in: expiredIds } });
    }

    if (limitReachedIds.length > 0) {
        await Coupon.updateMany(
            { _id: { $in: limitReachedIds } },
            { $set: { isActive: false } }
        );
    }

    return {
        deletedCount: expiredIds.length,
        deactivatedCount: limitReachedIds.length,
    };
};

module.exports = {
    parseCouponDay,
    cleanupExpiredCoupons,
};
