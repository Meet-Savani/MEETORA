import { configureStore, combineReducers } from "@reduxjs/toolkit";
import {
    persistStore,
    persistReducer,
    createTransform,
    FLUSH,
    REHYDRATE,
    PAUSE,
    PERSIST,
    PURGE,
    REGISTER,
} from "redux-persist";
import storage from "redux-persist/lib/storage";
import state from "./state";
import currencyReducer from './currencySlice';
import { isTokenExpired, clearAuthCookie } from '../utils/authSession';

// Strip transient UI, feed cache, and bulky user list arrays from persistent storage
const userTransform = createTransform(
    (inboundState) => {
        if (!inboundState) return inboundState;
        const rest = { ...inboundState };
        delete rest.toast;
        delete rest.listings;
        delete rest.allListings;
        delete rest.listingsLoaded;
        delete rest.listingsLastFetched;
        if (rest.user && typeof rest.user === 'object') {
            const leanUser = { ...rest.user };
            delete leanUser.propertyList;
            delete leanUser.tripList;
            delete leanUser.reservationList;
            rest.user = leanUser;
        }
        return rest;
    },
    (outboundState) => {
        if (!outboundState) return outboundState;
        const expired = Boolean(outboundState.token && isTokenExpired(outboundState.token));
        if (expired) {
            clearAuthCookie();
        }
        return {
            ...outboundState,
            user: expired ? null : outboundState.user,
            token: expired ? null : outboundState.token,
            toast: null,
            listings: [],
            allListings: [],
            listingsLoaded: false,
            listingsLastFetched: 0,
        };
    },
    { whitelist: ['user'] }
);

const persistConfig = {
    key: "root",
    version: 1,
    storage,
    whitelist: ["user", "currency"],
    transforms: [userTransform],
};

const rootReducer = combineReducers({
  user: state,
  currency: currencyReducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
    reducer: persistedReducer,
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: {
                ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
            },
        }),
});

export let persistor = persistStore(store);
