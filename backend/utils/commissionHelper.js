const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/**
 * Ensures settings has an initialized chronological feeHistory array.
 * Uses settings.createdAt (or epoch fallback) for the baseline entry so historical
 * bookings prior to any subsequent rate update still resolve to the prior rate.
 */
const ensureFeeHistorySeeded = (settings) => {
    if (!settings) return [];
    const existing = Array.isArray(settings.feeHistory) ? settings.feeHistory : [];
    if (existing.length > 0) {
        return [...existing].sort((a, b) => new Date(a.effectiveFrom) - new Date(b.effectiveFrom));
    }
    return [{
        platformFeePercent: Number(settings.platformFeePercent ?? 5),
        hostFeePercent: Number(settings.hostFeePercent ?? 3),
        guestFeePercent: Number(settings.guestFeePercent ?? 0),
        effectiveFrom: settings.createdAt ? new Date(settings.createdAt) : new Date(0),
    }];
};

/**
 * Resolves the commission fee percentages effective at `targetDate`.
 */
const getRatesForDate = (settings, targetDate) => {
    const fallback = {
        platformFeePercent: Number(settings?.platformFeePercent ?? 5),
        hostFeePercent: Number(settings?.hostFeePercent ?? 3),
        guestFeePercent: Number(settings?.guestFeePercent ?? 0),
    };

    const history = ensureFeeHistorySeeded(settings);
    if (history.length === 0) return fallback;

    const ts = targetDate ? new Date(targetDate).getTime() : Date.now();
    if (Number.isNaN(ts)) return fallback;

    let matched = history[0];
    for (const entry of history) {
        const effTs = new Date(entry.effectiveFrom).getTime();
        if (!Number.isNaN(effTs) && effTs <= ts) {
            matched = entry;
        } else {
            break;
        }
    }

    return {
        platformFeePercent: Number(matched.platformFeePercent ?? fallback.platformFeePercent),
        hostFeePercent: Number(matched.hostFeePercent ?? fallback.hostFeePercent),
        guestFeePercent: Number(matched.guestFeePercent ?? fallback.guestFeePercent),
    };
};

const resolveFeeComponent = (savedAmount, savedRate, fallbackRate, totalPrice) => {
    const hasSavedAmount = savedAmount !== undefined && savedAmount !== null;
    const numericSavedAmount = Number(savedAmount || 0);
    const hasExplicitZeroRate = savedRate !== undefined && savedRate !== null && Number(savedRate) === 0;

    if (hasSavedAmount && (numericSavedAmount > 0 || hasExplicitZeroRate)) {
        const effectiveRate = savedRate !== undefined && savedRate !== null ? Number(savedRate) : fallbackRate;
        return { rate: effectiveRate, amount: round2(numericSavedAmount) };
    }

    return {
        rate: fallbackRate,
        amount: round2(totalPrice * (fallbackRate / 100)),
    };
};

/**
 * Calculates booking fees without mutating existing booking documents:
 * preserves rates/amounts captured at booking creation, falling back to the
 * historical Settings rate effective at `booking.createdAt` (never today's rate).
 */
const computeBookingFees = (booking, settings) => {
    const totalPrice = Number(booking?.totalPrice || 0);
    const timeRates = getRatesForDate(settings, booking?.createdAt);

    const platform = resolveFeeComponent(
        booking?.platformFeeAmount,
        booking?.platformFeeRate,
        timeRates.platformFeePercent,
        totalPrice
    );
    const host = resolveFeeComponent(
        booking?.hostFeeAmount,
        booking?.hostFeeRate,
        timeRates.hostFeePercent,
        totalPrice
    );
    const guest = resolveFeeComponent(
        booking?.guestFeeAmount,
        booking?.guestFeeRate,
        timeRates.guestFeePercent,
        totalPrice
    );

    return {
        platformFeeRate: platform.rate,
        platformFeeAmount: platform.amount,
        hostFeeRate: host.rate,
        hostFeeAmount: host.amount,
        guestFeeRate: guest.rate,
        guestFeeAmount: guest.amount,
    };
};

module.exports = {
    ensureFeeHistorySeeded,
    getRatesForDate,
    computeBookingFees,
};
