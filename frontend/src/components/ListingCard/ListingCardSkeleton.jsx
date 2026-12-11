import React from 'react';
import '../../styles/ListingCard.scss';

const ListingCardSkeleton = () => {
    return (
        <div className="listing-card listing-card-skeleton" aria-hidden="true">
            <div className="skeleton-image shimmer-block" />
            <div className="skeleton-row">
                <div className="skeleton-line title shimmer-block" />
                <div className="skeleton-line rating shimmer-block" />
            </div>
            <div className="skeleton-line location shimmer-block" />
            <div className="skeleton-line meta shimmer-block" />
            <div className="skeleton-line price shimmer-block" />
        </div>
    );
};

export default ListingCardSkeleton;
