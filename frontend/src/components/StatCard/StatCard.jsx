import React from 'react';
import { TrendingUp, TrendingDown } from '@mui/icons-material';
import '../../styles/StatCard.scss';

const StatCard = ({ title, value, growth, period = 'vs last week', prefix = '', suffix = '' }) => {
    const rawGrowth = Number(growth);
    const hasGrowth = growth !== undefined && growth !== null && !Number.isNaN(rawGrowth);
    const clampedGrowth = hasGrowth
        ? Math.min(100, Math.max(-100, Math.round(rawGrowth * 10) / 10))
        : 0;
    const isPositive = clampedGrowth >= 0;

    const isCurrency = prefix === '$';
    const formattedValue = isCurrency
        ? Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : (typeof value === 'number' ? value.toLocaleString() : value);

    return (
        <div className="stat-card-pro">
            <div className="stat-card-header">
                <h3>{title}</h3>
                {hasGrowth && (
                    <span className={`stat-growth ${isPositive ? 'up' : 'down'}`}>
                        {isPositive ? <TrendingUp /> : <TrendingDown />}
                        {Math.abs(clampedGrowth)}%
                    </span>
                )}
            </div>
            <div className="stat-card-value">
                {prefix}{formattedValue}{suffix}
            </div>
            {hasGrowth && <p className="stat-card-period">{period}</p>}
        </div>
    );
};

export default StatCard;
