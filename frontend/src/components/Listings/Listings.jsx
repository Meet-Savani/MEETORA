import React, { useEffect, useMemo, useState } from 'react'
import { categories } from '../../data'
import '../../styles/Listings.scss'
import ListingCard from '../ListingCard/ListingCard'
import ListingCardSkeleton from '../ListingCard/ListingCardSkeleton'
import '../../styles/EmptyMessage.scss'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { store } from '../../redux/store'
import { fetchAllListings } from '../../utils/listingsCache'

const Listings = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [selectedCategory, setSelectedCategory] = useState("All");
    const allListings = useSelector((state) => state.user.allListings || []);
    const listingsLoaded = useSelector((state) => state.user.listingsLoaded);
    const [limit, setLimit] = useState(() => {
        if (typeof window === 'undefined') return 9;
        const width = window.innerWidth;
        if (width <= 480) return 4;
        if (width <= 1024) return 6;
        return 9;
    });

    useEffect(() => {
        const updateLimit = () => {
            const width = window.innerWidth;
            if (width <= 480) {
                setLimit(4);
            } else if (width <= 1024) {
                setLimit(6);
            } else {
                setLimit(9);
            }
        };

        window.addEventListener('resize', updateLimit);
        return () => window.removeEventListener('resize', updateLimit);
    }, []);

    useEffect(() => {
        fetchAllListings(dispatch, store.getState);
    }, [dispatch]);

    const filteredListings = useMemo(() => {
        if (!Array.isArray(allListings)) return [];
        if (selectedCategory === "All") return allListings;
        return allListings.filter((item) => item.category === selectedCategory);
    }, [allListings, selectedCategory]);

    return (
        <div>
            <div className='category-list'>
                {categories?.map((category, index) => (
                    <div
                        className={`category ${category.label === selectedCategory ? "selected" : ""}`}
                        key={category.label || index}
                        onClick={() => setSelectedCategory(category.label)}
                    >
                        <div className='category_icon'>{category.icon}</div>
                        <p>{category.label}</p>
                    </div>
                ))}
            </div>
            {!listingsLoaded && allListings.length === 0 ? (
                <div className='listings'>
                    {Array.from({ length: limit }).map((_, idx) => (
                        <ListingCardSkeleton key={idx} />
                    ))}
                </div>
            ) : filteredListings.length > 0 ? (
                <>
                    <div className='listings'>
                        {filteredListings.slice(0, limit).map((listing, index) => (
                            <ListingCard
                                key={listing._id}
                                listingId={listing._id}
                                creator={listing.creator}
                                listingPhotoPaths={listing.listingPhotoPaths}
                                city={listing.city}
                                province={listing.province}
                                country={listing.country}
                                category={listing.category}
                                type={listing.type}
                                price={listing.price}
                                title={listing.title}
                                isFeatured={listing.isFeatured}
                                bookingType={listing.bookingType}
                                avgRating={listing.avgRating}
                                reviewCount={listing.reviewCount}
                                prioritizeImage={index < 3}
                            />
                        ))}
                    </div>
                    {filteredListings.length > limit && (
                        <div className="view-all-container">
                            <button
                                className="view-all-btn"
                                onClick={() => navigate(
                                    selectedCategory !== "All"
                                        ? `/explore?category=${encodeURIComponent(selectedCategory)}`
                                        : '/explore'
                                )}
                            >
                                View All
                            </button>
                        </div>
                    )}
                </>
            ) : (
                <div className="listings-empty">
                    <div className="empty-message">
                        <h2>{selectedCategory} doesn't exist</h2>
                        <p>We couldn't find any listings for this category. Explore other categories above.</p>
                        <div className="sparkle" />
                    </div>
                </div>
            )}
        </div>
    );
};

export default Listings;
