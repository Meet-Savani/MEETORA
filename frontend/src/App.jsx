import React, { useEffect, useRef, lazy, Suspense } from 'react'
import './App.css'
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom' 
import MainLayout from './layouts/MainLayout'
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute'
import { apiFetch, apiPost } from './utils/api'
import ScrollToTop from './components/ScrollToTop'
import Toast from './components/Toast/Toast'
import Loader from './components/Loader/Loader'
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary'
import { useDispatch, useSelector } from 'react-redux'
import { fetchRates, loadCurrencyFromStorage } from './redux/currencySlice'
import { setLogin, setLogout, setUpdateUser, setToast } from './redux/state'
import { store } from './redux/store'
import { subscribeSync } from './utils/syncEvents'
import { BACKEND_BASE_URL } from './config/constants'
import { getAuthCookie, setAuthCookie, clearAuthCookie, isCookieSessionExpiredOrCleared, isTokenExpired } from './utils/authSession'

// Eagerly import primary browsing pages to eliminate Suspense loader waterfalls on refresh/navigation
import HomePage from './pages/HomePage/HomePage';
import CategoryPage from './pages/CategoryPage/CategoryPage';
import ExplorePage from './pages/ExplorePage/ExplorePage';
import SearchPage from './pages/SearchPage/SearchPage';

// Code-split secondary route pages to optimize load time and reduce initial bundle size
const RegisterPage = lazy(() => import('./pages/RegisterPage/RegisterPage'));
const LoginPage = lazy(() => import('./pages/LoginPage/LoginPage'));
const CreateListing = lazy(() => import('./pages/CreateListing/CreateListing'));
const EditListing = lazy(() => import('./pages/EditListing/EditListing'));
const ListingDetails = lazy(() => import('./pages/ListingDetails/ListingDetails'));
const TripList = lazy(() => import('./pages/TripList/TripList'));
const WishList = lazy(() => import('./pages/WishList/WishList'));
const PropertyList = lazy(() => import('./pages/PropertyList/PropertyList'));
const ReservationList = lazy(() => import('./pages/ReservationList/ReservationList'));
const BecomeHost = lazy(() => import('./pages/BecomeHost/BecomeHost'));
const ProfilePage = lazy(() => import('./pages/ProfilePage/ProfilePage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage/CheckoutPage'));
const HostDashboard = lazy(() => import('./pages/HostDashboard/HostDashboard'));
const ChatPage = lazy(() => import('./pages/ChatPage/ChatPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage/NotificationsPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard/AdminDashboard'));
const NotFound = lazy(() => import('./pages/NotFound/NotFound'));

// Handler to restore intended route when redirected by static host 404.html fallback
const SpaRedirectHandler = () => {
  const navigate = useNavigate();
  useEffect(() => {
    try {
      const redirectPath = sessionStorage.getItem('spa_redirect_path');
      if (redirectPath) {
        sessionStorage.removeItem('spa_redirect_path');
        navigate(redirectPath, { replace: true });
      }
    } catch {
      // Ignore storage errors
    }
  }, [navigate]);
  return null;
};

// Synchronizes logged-in user's role & host status in real time across panels/tabs
const UserRealtimeSync = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((state) => state.user?.user);
  const userId = user?._id;
  const userRole = user?.role;
  const hostRequestStatus = user?.hostRequestStatus;
  const prevStatusRef = useRef({ role: userRole, hostRequestStatus });
  const locationRef = useRef(location.pathname);

  useEffect(() => {
    locationRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    prevStatusRef.current = { role: userRole, hostRequestStatus };
  }, [userId, userRole, hostRequestStatus]);

  useEffect(() => {
    if (!userId) return;

    const applyFreshUser = (freshUser) => {
      if (!freshUser?._id) return;
      const prev = prevStatusRef.current;
      const roleChanged = freshUser.role !== prev.role;
      const hostStatusChanged = freshUser.hostRequestStatus !== prev.hostRequestStatus;

      if (roleChanged || hostStatusChanged || freshUser.isVerified !== user?.isVerified) {
        dispatch(setUpdateUser({
          role: freshUser.role,
          hostRequestStatus: freshUser.hostRequestStatus,
          isVerified: freshUser.isVerified,
        }));
      }

      if (prev.role !== 'host' && freshUser.role === 'host') {
        const becameHostFromPending = prev.hostRequestStatus === 'pending' || locationRef.current === '/become-host';
        dispatch(setToast({
          message: 'Your host request was approved! Redirecting to Host a Property...',
          type: 'success',
        }));
        if (becameHostFromPending && locationRef.current !== '/create-listing') {
          navigate('/create-listing', { replace: true });
        }
      } else if (prev.hostRequestStatus === 'pending' && freshUser.hostRequestStatus === 'rejected') {
        dispatch(setToast({
          message: 'Your host application was declined. You can update and resubmit.',
          type: 'error',
        }));
      }
    };

    const syncUserStatus = async () => {
      try {
        const res = await apiFetch(`/users/${userId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.user) {
          applyFreshUser(data.user);
        }
      } catch {
        // Ignore transient sync errors
      }
    };

    // Instant sync when admin approves/rejects in another tab or panel
    const unsubscribe = subscribeSync((event) => {
      if (!event?.type) return;
      if (
        (event.type === 'HOST_STATUS_UPDATED' || event.type === 'USER_ROLE_UPDATED') &&
        (!event.payload?.userId || event.payload.userId === userId)
      ) {
        if (event.payload?.user) {
          applyFreshUser(event.payload.user);
        } else {
          syncUserStatus();
        }
      }
    });

    const handleFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        syncUserStatus();
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    // Fast polling only while user has a pending host request so approval reflects immediately across browsers
    let pendingInterval = null;
    if (hostRequestStatus === 'pending' && userRole !== 'host') {
      syncUserStatus();
      pendingInterval = setInterval(() => {
        if (typeof document === 'undefined' || !document.hidden) {
          syncUserStatus();
        }
      }, 2500);
    }

    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
      if (pendingInterval) clearInterval(pendingInterval);
    };
  }, [userId, userRole, hostRequestStatus, user?.isVerified, dispatch, navigate]);

  return null;
};

function App() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user?.user);
  const userId = user?._id;

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('theme') || 'light';
      document.body.setAttribute('data-theme', savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
      document.documentElement.style.backgroundColor = savedTheme === 'dark' ? '#0c130f' : '#ffffff';
      document.documentElement.style.colorScheme = savedTheme === 'dark' ? 'dark' : 'light';
    } catch {
      // Ignore storage errors
    }

    // Keep persistent 7-day cookie & Redux session synchronized across page refreshes
    const persistedUserState = store.getState()?.user;
    const currentUser = persistedUserState?.user;
    const currentToken = persistedUserState?.token;
    const cookieToken = getAuthCookie();

    if (currentUser && currentToken) {
      if (isTokenExpired(currentToken)) {
        dispatch(setLogout());
      } else if (isCookieSessionExpiredOrCleared(currentToken)) {
        // Check if backend HttpOnly 7-day cookie is still valid before logging out
        fetch(`${BACKEND_BASE_URL}/auth/me`, {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        })
          .then(async (res) => {
            if (res.ok) {
              const data = await res.json();
              if (data?.user) {
                const activeToken = data.token || currentToken;
                setAuthCookie(activeToken);
                dispatch(setLogin({ user: data.user, token: activeToken }));
              }
            } else if (res.status === 401) {
              dispatch(setLogout());
            }
          })
          .catch(() => {});
      } else {
        if (!cookieToken) {
          setAuthCookie(currentToken);
        }
        // Silently validate token against backend so expired (>7d) sessions auto log out
        fetch(`${BACKEND_BASE_URL}/auth/me`, {
          method: 'GET',
          credentials: 'include',
          headers: { Authorization: `Bearer ${currentToken}`, Accept: 'application/json' },
        })
          .then(async (res) => {
            if (res.ok) {
              const data = await res.json();
              if (data?.user) {
                dispatch(setUpdateUser(data.user));
              }
            } else if (res.status === 401) {
              dispatch(setLogout());
              dispatch(setToast({ message: 'Session expired. Please log in again.', type: 'error' }));
            }
          })
          .catch(() => {});
      }
    } else if (cookieToken) {
      if (isTokenExpired(cookieToken)) {
        clearAuthCookie();
      } else {
        fetch(`${BACKEND_BASE_URL}/auth/me`, {
          method: 'GET',
          credentials: 'include',
          headers: { Authorization: `Bearer ${cookieToken}`, Accept: 'application/json' },
        })
          .then((res) => (res.ok ? res.json() : res.status === 401 ? 'EXPIRED' : null))
          .then((data) => {
            if (data === 'EXPIRED') {
              clearAuthCookie();
            } else if (data?.user) {
              dispatch(setLogin({ user: data.user, token: data.token || cookieToken }));
            }
          })
          .catch(() => {});
      }
    }

    dispatch(loadCurrencyFromStorage());
    const currencyState = store.getState()?.currency;
    const rates = currencyState?.rates;
    const lastFetched = currencyState?.lastFetched || 0;
    const hasRates = rates && Object.keys(rates).length > 0;
    const isStale = Date.now() - lastFetched > 60 * 60 * 1000;
    if (!hasRates || isStale) {
      dispatch(fetchRates('USD'));
    }
  }, [dispatch]);

  useEffect(() => {
    if (!userId) return;

    const sendHeartbeat = async () => {
      // Don't send heartbeat if tab is in the background
      if (typeof document !== 'undefined' && document.hidden) return;
      const currentToken = store.getState()?.user?.token;
      if (!currentToken || isTokenExpired(currentToken)) {
        dispatch(setLogout());
        return;
      }
      try {
        const res = await apiPost(`/users/${userId}/heartbeat`, {});
        if (res.ok) {
          const data = await res.json();
          const currentUser = store.getState()?.user?.user;
          if (data?.user && (data.user.role !== currentUser?.role || data.user.hostRequestStatus !== currentUser?.hostRequestStatus)) {
            dispatch(setUpdateUser(data.user));
          }
        }
      } catch (err) {
        console.error("Heartbeat error:", err);
      }
    };

    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 60000); // 60s interval for better efficiency

    return () => clearInterval(interval);
  }, [userId, dispatch]);

  return (
    <div>
      <BrowserRouter>
        <SpaRedirectHandler />
        <UserRealtimeSync />
        <ScrollToTop />
        <Toast />
        <ErrorBoundary>
          <Suspense fallback={<Loader />}>
            <Routes>
              {/* Layout with Navbar & Footer */}
              <Route element={ <MainLayout /> } >
                <Route path='/' element={ <HomePage /> } />
                <Route path='/profile' element={ <ProtectedRoute><ProfilePage /></ProtectedRoute> } />
                <Route path='/create-listing' element={ <ProtectedRoute roles={['host', 'admin']}><CreateListing /></ProtectedRoute> } />
                <Route path='/properties/:listingId/edit' element={ <ProtectedRoute roles={['host', 'admin']}><EditListing /></ProtectedRoute> } />
                <Route path='/properties/:listingId' element={ <ListingDetails /> } />
                <Route path='/properties' element={ <ExplorePage /> } />
                <Route path='/explore' element={ <ExplorePage /> } />
                <Route path='/become-host' element={ <BecomeHost /> } />
                <Route path='/properties/category/:category' element={ <CategoryPage /> } />
                <Route path='/properties/search/:search' element={ <SearchPage /> } />
                <Route path='/admin/dashboard' element={ <ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute> } />
                <Route path='/admin/:tab' element={ <ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute> } />
                <Route path='/admin' element={ <ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute> } />
                <Route path='/:userId/trips' element={ <ProtectedRoute><TripList /></ProtectedRoute> } />
                <Route path='/:userId/wishList' element={ <ProtectedRoute><WishList /></ProtectedRoute> } />
                <Route path='/:userId/properties' element={ <ProtectedRoute roles={['host', 'admin']}><PropertyList /></ProtectedRoute> } />
                <Route path='/:userId/reservations' element={ <ProtectedRoute roles={['host', 'admin']}><ReservationList /></ProtectedRoute> } />
                <Route path='/checkout' element={ <ProtectedRoute><CheckoutPage /></ProtectedRoute> } />
                <Route path='/host/dashboard' element={ <ProtectedRoute roles={['host', 'admin']}><HostDashboard /></ProtectedRoute> } />
                <Route path="/chat/:contactId?" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
                <Route path='/notifications' element={ <ProtectedRoute><NotificationsPage /></ProtectedRoute> } />
              </Route>
              {/* No Navbar/Footer on login & register */}
              <Route path='/register' element={ <RegisterPage /> } />
              <Route path='/login' element={ <LoginPage /> } />

              {/* Catch-all Not Found Route */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
    </div>
  )
}

export default App
