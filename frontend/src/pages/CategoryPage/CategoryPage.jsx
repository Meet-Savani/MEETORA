import React, { useEffect, useMemo } from 'react'
import '../../styles/List.scss'
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import ListingCard from '../../components/ListingCard/ListingCard';
import ListingCardSkeleton from '../../components/ListingCard/ListingCardSkeleton';
import { ArrowBackIos } from '@mui/icons-material';
import { store } from '../../redux/store';
import { fetchAllListings } from '../../utils/listingsCache';

const CategoryPage = () => {
    const { category } = useParams();
    const dispatch = useDispatch();
    const allListings = useSelector((state) => state.user.allListings || []);
    const listingsLoaded = useSelector((state) => state.user.listingsLoaded);
    const navigate = useNavigate();

    useEffect(() => {
        fetchAllListings(dispatch, store.getState);
    }, [dispatch, category]);

    const categoryListings = useMemo(() => {
        if (!Array.isArray(allListings)) return [];
        if (!category || category === 'All') return allListings;
        return allListings.filter((item) => item.category === category);
    }, [allListings, category]);

    const isInitialLoading = !listingsLoaded && allListings.length === 0;

    return (
        <div className="list-page">
            <button className="back-btn" onClick={() => navigate(-1)}>
                <ArrowBackIos sx={{ fontSize: '16px' }} />
                Back
            </button>
            <h1 className="title-list">{category} listings</h1>
            {isInitialLoading ? (
                <div className="list property-grid">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <ListingCardSkeleton key={idx} />
                    ))}
                </div>
            ) : categoryListings.length > 0 ? (
                <div className="list property-grid">
                    {categoryListings.map((listing, index) => (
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
                            booking={listing.booking || false}
                            prioritizeImage={index < 3}
                        />
                    ))}
                </div>
            ) : (
                <div className="empty-message">
                    <h2>No listings found</h2>
                    <p>We couldn't find any "{category}" listings. Explore other categories above.</p>
                    <div className="sparkle" />
                </div>
            )}
        </div>
    );
};

export default CategoryPage;
