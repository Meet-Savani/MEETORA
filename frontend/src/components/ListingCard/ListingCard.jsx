import React, { useState, useEffect, useMemo, memo } from 'react'
import '../../styles/ListingCard.scss'
import { ArrowBackIos, ArrowForwardIos, Favorite, Star } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setWishList } from '../../redux/state';
import useCurrency from '../../hooks/useCurrency';
import { apiPatch } from '../../utils/api';
import { BACKEND_BASE_URL } from '../../config/constants';
import { resolveImageUrl } from '../../utils/image';
import { formatDateDDMMYYYY } from '../../utils/dateFormat';
import { subscribeSync } from '../../utils/syncEvents';

const ListingCard = ({
    listingId, creator, listingPhotoPaths, city, province, country, category, type, price, title, isFeatured, startDate, endDate, totalPrice, booking,
    avgRating: propAvgRating, reviewCount: propReviewCount, prioritizeImage = false
}) => {

    // Slider for Image 
    const [currentIndex, setCurrentIndex] = useState(0);
    const [failedUrls, setFailedUrls] = useState({});
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { formatPrice } = useCurrency();

    const resolvedPhotos = useMemo(() => {
        if (!Array.isArray(listingPhotoPaths)) return [];
        return listingPhotoPaths
            .map((photo) => resolveImageUrl(photo, null, { width: 720 }))
            .filter(Boolean);
    }, [listingPhotoPaths]);

    useEffect(() => {
        setCurrentIndex(0);
    }, [listingId]);

    const hasPreloadedRating = propAvgRating !== undefined && propAvgRating !== null;
    const [ratingData, setRatingData] = useState(
        hasPreloadedRating && Number(propReviewCount) > 0
            ? { avgRating: Number(propAvgRating), reviewCount: Number(propReviewCount) }
            : null
    );

    useEffect(() => {
        if (hasPreloadedRating) {
            setRatingData(
                Number(propReviewCount) > 0
                    ? { avgRating: Number(propAvgRating), reviewCount: Number(propReviewCount) }
                    : null
            );
            return;
        }

        let isMounted = true;
        const fetchRating = async () => {
            try {
                const response = await fetch(`${BACKEND_BASE_URL}/properties/${listingId}/rating`);
                if (response.ok && isMounted) {
                    const data = await response.json();
                    if (data && typeof data.avgRating === 'number') {
                        setRatingData(data);
                    }
                }
            } catch (err) {
                console.error("Error fetching rating summary:", err);
            }
        };

        if (listingId) {
            fetchRating();
        }

        const unsubscribe = subscribeSync((event) => {
            if (event?.type === 'REVIEW_UPDATED') {
                const targetId = event.payload?.listingId;
                if (!targetId || String(targetId) === String(listingId)) {
                    fetchRating();
                }
            }
        });

        return () => {
            isMounted = false;
            unsubscribe();
        };
    }, [listingId, hasPreloadedRating, propAvgRating, propReviewCount]);

    const goToPrevSlide = () => {
        if (currentIndex === 0) return;
        setCurrentIndex(currentIndex - 1);
    };

    const goToNextSlide = () => {
        if (currentIndex >= resolvedPhotos.length - 1) return;
        setCurrentIndex(currentIndex + 1);
    };

    const handleCardClick = () => {
        navigate(`/properties/${listingId}`);
    };

    // Add to wishlist 
    const user = useSelector((state) => state.user.user);
    const wishList = user?.wishList || [];

    const isLiked = wishList.find((item) => item?._id === listingId);
    
    const creatorId = creator?._id || creator;
    const isCreator = user?._id && creatorId && user._id.toString() === creatorId.toString();
    
    const patchWishList = async () => {
        if(!user?._id) return;

        try {
            const response = await apiPatch(`/users/${user?._id}/${listingId}`, {});

            if (!response.ok) {
                console.error("Failed to update wishlist:", response.status);
                return;
            }
            
            const data = await response.json();
            dispatch(setWishList(data.wishList));
        } catch(error) {
            console.error("Error updating wishlist:", error);
        }
    }

    return (
        <div className='listing-card' onClick={handleCardClick}>
            <div className="slider-container">
                <div className="slider" style={{ transform: `translateX(-${currentIndex * 100}%)`}}>
                    {resolvedPhotos.length > 0 ? resolvedPhotos.map((photoUrl, index) => {
                        const isNearby = Math.abs(index - currentIndex) <= 1;
                        const isActiveSlide = index === currentIndex;
                        const hasFailed = Boolean(failedUrls[photoUrl]);
                        return (
                            <div className="slide slide-shimmer" key={`${photoUrl}-${index}`}>
                                {isNearby ? (
                                    <img 
                                        key={hasFailed ? `fallback-${index}` : photoUrl}
                                        src={hasFailed ? "/assets/default.jpg" : photoUrl}
                                        alt={title || `photo ${index + 1}`}
                                        loading={isActiveSlide ? "eager" : "lazy"}
                                        decoding="async"
                                        fetchPriority={isActiveSlide && prioritizeImage ? "high" : "auto"}
                                        onError={() => {
                                            if (!hasFailed) {
                                                setFailedUrls((prev) => ({ ...prev, [photoUrl]: true }));
                                            }
                                        }}
                                    />
                                ) : (
                                    <div className="slide-placeholder" />
                                )}
                            </div>
                        );
                    }) : (
                        <div className="slide">
                            <img 
                                src="/assets/default.jpg" 
                                alt={title || "Property"} 
                                loading="eager"
                                decoding="async"
                            />
                        </div>
                    )}
                </div>

                {resolvedPhotos.length > 1 && (
                    <>
                        <div className={`prev-button ${currentIndex === 0 ? 'disabled' : ''}`} onClick={(e) => {
                                e.stopPropagation();
                                goToPrevSlide(e)
                            }}>
                            <ArrowBackIos sx={{ fontSize: "14px", transform: "translateX(2px)" }} />
                        </div>
                        <div className={`next-button ${currentIndex === resolvedPhotos.length - 1 ? 'disabled' : ''}`} onClick={(e) => {
                                e.stopPropagation();
                                goToNextSlide(e)
                            }}>
                            <ArrowForwardIos sx={{ fontSize: "14px" }} />
                        </div>
                        <div className="slider-dots">
                            {resolvedPhotos.map((_, index) => (
                                <span 
                                    key={index} 
                                    className={`dot ${index === currentIndex ? 'active' : ''}`}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>

            <div className="card-badges">
                {isFeatured && <span className="badge badge-featured">Featured</span>}
            </div>

            <div className="card-header">
                <div className="property-info">
                    {title && <h3 className="property-title">{title}</h3>}
                    <p className="property-location">{[city, province, country].filter(Boolean).join(', ')}</p>
                </div>
                {ratingData && Number(ratingData.reviewCount) > 0 && Number(ratingData.avgRating) > 0 ? (
                    <div className="card-rating">
                        <Star sx={{ color: "#f59e0b", fontSize: 16 }} />
                        <span>{(Math.round(Number(ratingData.avgRating) * 10) / 10).toFixed(1)}</span>
                    </div>
                ) : (
                    <div className="card-rating card-rating-none">
                        <span className="no-review-badge">New</span>
                    </div>
                )}
            </div>
            <p className="property-meta">{category} · {type}</p>
            
            {!booking ? (
                <>
                    <p><span>{formatPrice(price)}</span> per night</p>
                </>
            ) : (
                <>
                    <p>{formatDateDDMMYYYY(startDate)} - {formatDateDDMMYYYY(endDate)}</p>
                    <p><span>{formatPrice(totalPrice)}</span> total</p>
                </>
            )}


            {user && !isCreator && (
                <button 
                    className="favorite" 
                    onClick={(e) => {
                        e.stopPropagation();
                        patchWishList();
                    }} 
                    disabled={!user}>
                    {isLiked ? (
                        <Favorite sx={{color: "red" }} />
                    ) : (
                        <Favorite sx={{ color: "white" }} />
                    )}
                </button>
            )}
            
        </div>
    )
}

export default memo(ListingCard)
