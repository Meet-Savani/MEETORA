import React, { useEffect, useMemo, useState } from 'react';
import '../../styles/List.scss';
import ListingCard from '../../components/ListingCard/ListingCard';
import ListingCardSkeleton from '../../components/ListingCard/ListingCardSkeleton';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { categories } from '../../data';
import { store } from '../../redux/store';
import { fetchAllListings } from '../../utils/listingsCache';

const ExplorePage = () => {
    const [searchParams] = useSearchParams();
    const initialCategory = searchParams.get('category') || 'All';
    const [selectedCategory, setSelectedCategory] = useState(initialCategory);
    const [sortBy, setSortBy] = useState('newest');
    const dispatch = useDispatch();
    const allListings = useSelector((state) => state.user.allListings || []);
    const listingsLoaded = useSelector((state) => state.user.listingsLoaded);

    useEffect(() => {
        const paramCat = searchParams.get('category');
        if (paramCat) {
            setSelectedCategory(paramCat);
        }
    }, [searchParams]);

    useEffect(() => {
        fetchAllListings(dispatch, store.getState);
    }, [dispatch]);

    const sortedListings = useMemo(() => {
        const filtered = selectedCategory === 'All'
            ? allListings
            : allListings.filter((item) => item.category === selectedCategory);

        const uniqueListings = Array.from(
            new Map(filtered.map((item) => [item._id?.toString() || item._id, item])).values()
        );

        return [...uniqueListings].sort((a, b) => {
            if (sortBy === 'price-low') return a.price - b.price;
            if (sortBy === 'price-high') return b.price - a.price;
            if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            return 0;
        });
    }, [allListings, selectedCategory, sortBy]);

    const categoryList = useMemo(
        () => Array.from(new Set(categories.map((c) => c.label))),
        []
    );

    const isInitialLoading = !listingsLoaded && allListings.length === 0;

    return (
        <div className="list-page explore-page">
            <h1 className="title-list">Explore Properties</h1>
            <p className="explore-subtitle">Discover vacation rentals across all categories</p>

            <div className="explore-filters">
                <div className="category-filter desktop-only">
                    {categoryList.map((cat) => (
                        <button
                            key={cat}
                            className={selectedCategory === cat ? 'filter-chip active' : 'filter-chip'}
                            onClick={() => setSelectedCategory(cat)}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
                <div className="mobile-category-select-wrapper mobile-only">
                    <select
                        className="mobile-category-select"
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                    >
                        {categoryList.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat === 'All' ? 'All Categories' : cat}
                            </option>
                        ))}
                    </select>
                </div>
                <select className="sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                    <option value="newest">Sort: Newest</option>
                    <option value="price-low">Sort: Price Low to High</option>
                    <option value="price-high">Sort: Price High to Low</option>
                </select>
            </div>

            <div className="list property-grid">
                {isInitialLoading ? (
                    Array.from({ length: 9 }).map((_, idx) => (
                        <ListingCardSkeleton key={idx} />
                    ))
                ) : sortedListings.length > 0 ? (
                    sortedListings.map(({ _id, creator, listingPhotoPaths, city, province, country, category, type, price, title, isFeatured, bookingType, avgRating, reviewCount, booking = false }, index) => (
                        <ListingCard
                            key={_id}
                            listingId={_id}
                            creator={creator}
                            listingPhotoPaths={listingPhotoPaths}
                            city={city}
                            province={province}
                            country={country}
                            category={category}
                            type={type}
                            price={price}
                            title={title}
                            isFeatured={isFeatured}
                            bookingType={bookingType}
                            avgRating={avgRating}
                            reviewCount={reviewCount}
                            booking={booking}
                            prioritizeImage={index < 3}
                        />
                    ))
                ) : (
                    <p className="no-trips">No properties found. Try a different category.</p>
                )}
            </div>
        </div>
    );
};

export default ExplorePage;
