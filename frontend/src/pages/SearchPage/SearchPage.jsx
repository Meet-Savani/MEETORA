import React, { useEffect, useState } from 'react'
import '../../styles/List.scss'
import ListingCard from '../../components/ListingCard/ListingCard';
import ListingCardSkeleton from '../../components/ListingCard/ListingCardSkeleton';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setListings } from '../../redux/state';
import { BACKEND_BASE_URL } from '../../config/constants';

const SearchPage = () => {
    const [loading, setLoading] = useState(true);
    const { search } = useParams();
    const dispatch = useDispatch();
    const listings = useSelector((state) => state.user.listings || []);

    useEffect(() => {
        let active = true;
        const getSearchListings = async () => {
            setLoading(true);
            try {
                const response = await fetch(`${BACKEND_BASE_URL}/properties/search/${encodeURIComponent(search)}`, {
                    method: 'GET'
                });
                const data = await response.json();
                if (active) {
                    dispatch(setListings(data));
                }
            } catch (error) {
                console.log('Search list fetch failed!', error);
            } finally {
                if (active) setLoading(false);
            }
        };

        getSearchListings();
        return () => { active = false; };
    }, [search, dispatch]);

    return (
        <div className="list-page">
            <h1 className="title-list">{search === 'all' ? 'All Properties' : `Results for "${decodeURIComponent(search)}"`}</h1>
            <div className="list property-grid">
                {loading ? (
                    Array.from({ length: 6 }).map((_, idx) => (
                        <ListingCardSkeleton key={idx} />
                    ))
                ) : listings?.length > 0 ? listings.map(({ _id, creator, listingPhotoPaths, city, province, country, category, type, price, title, isFeatured, bookingType, avgRating, reviewCount, booking = false }, index) => (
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
                )) : (
                    <p className="no-trips">No properties found for this search.</p>
                )}
            </div>
        </div>
    );
};

export default SearchPage;
