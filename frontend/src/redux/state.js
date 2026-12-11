import { createSlice } from '@reduxjs/toolkit'
import { REHYDRATE } from 'redux-persist'
import { setAuthCookie, clearAuthCookie } from '../utils/authSession'

const initialState = {
    user: null,
    token: null,
    toast: null,
    listings: [],
    allListings: [],
    listingsLoaded: false,
    listingsLastFetched: 0,
}

const extractListingsArray = (payload) => {
    if (payload && Array.isArray(payload.listings)) {
        return payload.listings;
    }
    if (Array.isArray(payload)) {
        return payload;
    }
    return [];
};

export const userSlice = createSlice({
    name: "user",
    initialState,
    reducers: {
        setLogin: (state, action) => {
            if (!state) return;
            state.user = action.payload.user;
            state.token = action.payload.token;
            state.toast = null; // Always clear any toast on login
            if (action.payload.token) {
                setAuthCookie(action.payload.token);
            }
        },
        setLogout: (state) => {
            if (!state) return;
            state.user = null;
            state.token = null;
            state.toast = null; // Always clear any toast on logout
            clearAuthCookie();
        },
        setUpdateUser: (state, action) => {
            if (!state) return;
            state.user = { ...state.user, ...action.payload };
        },
        setListings: (state, action) => {
            // API returns { listings: [...], message: "..." }
            // Store only the array of listings for component consumption
            state.listings = extractListingsArray(action.payload);
        },
        setAllListings: (state, action) => {
            const list = extractListingsArray(action.payload);
            state.allListings = list;
            state.listings = list;
            state.listingsLoaded = true;
            state.listingsLastFetched = Date.now();
        },
        updateListingInCache: (state, action) => {
            const updated = action.payload;
            if (!updated?._id) return;
            const idStr = updated._id.toString();
            if (Array.isArray(state.allListings) && state.allListings.length > 0) {
                state.allListings = state.allListings.map((item) =>
                    item?._id?.toString() === idStr ? { ...item, ...updated } : item
                );
            }
            if (Array.isArray(state.listings) && state.listings.length > 0) {
                state.listings = state.listings.map((item) =>
                    item?._id?.toString() === idStr ? { ...item, ...updated } : item
                );
            }
        },
        invalidateAllListings: (state) => {
            state.listingsLastFetched = 0;
        },
        setTripList: (state, action) => {
            if (!state) return;
            if (state.user) state.user.tripList = action.payload;
        },
        setWishList: (state, action) => {
            if (!state) return;
            if (state.user) state.user.wishList = action.payload;
        },
        setPropertyList: (state, action) => {
            if (!state) return;
            if (state.user) state.user.propertyList = action.payload;
        },
        setReservationList: (state, action) => {
            if (!state) return;
            if (state.user) state.user.reservationList = action.payload;
        },
        setToast: (state, action) => {
            if (!state) return;
            state.toast = action.payload;
        }
    },
    extraReducers: (builder) => {
        builder.addCase(REHYDRATE, (state) => {
            if (state) {
                // Guarantee transient feed/toast state is never stale upon rehydration
                state.toast = null;
                state.listings = [];
                state.allListings = [];
                state.listingsLoaded = false;
                state.listingsLastFetched = 0;
            }
        });
    }
})

export const {
    setLogin,
    setLogout,
    setUpdateUser,
    setListings,
    setAllListings,
    updateListingInCache,
    invalidateAllListings,
    setTripList,
    setWishList,
    setPropertyList,
    setReservationList,
    setToast,
} = userSlice.actions;
export default userSlice.reducer;
