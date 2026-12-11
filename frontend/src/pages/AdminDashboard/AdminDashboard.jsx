import React, { useEffect, useRef, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import Loader from '../../components/Loader/Loader';
import {
    Dashboard, People, HomeWork, ReceiptLong, CheckCircle,
    Cancel, Star, StarBorder, BarChart as ChartIcon, Receipt, Campaign, AddCircle, Delete, Edit,
    LocalOffer, Percent, RateReview, Flag, SupportAgent, ListAlt, Home, Menu, OpenInNew, Visibility,
    FilterList, KeyboardArrowDown, AssignmentInd, ChatBubbleOutline, NotificationsNone, AccountBalanceWallet, Search
} from '@mui/icons-material';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import { setToast } from '../../redux/state';
import '../../styles/AdminDashboard.scss';
import ConfirmationModal from '../../components/ConfirmationModal/ConfirmationModal';
import DataTable from '../../components/DataTable/DataTable';
import StatCard from '../../components/StatCard/StatCard';
import { apiFetch, apiPatch, apiPost, apiPut, apiDelete, openAuthenticatedPdf } from '../../utils/api';
import ThemeToggle from '../../components/ThemeToggle/ThemeToggle';
import { resolveImageUrl } from '../../utils/image';
import { normalizeAmenities } from '../../utils/amenities';
import { broadcastSync, subscribeSync } from '../../utils/syncEvents';
import { invalidateListingsClientCache } from '../../utils/listingsCache';
import { calculateBookingNights } from '../../utils/bookingHelper';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../../utils/dateFormat';

const DonutChart = ({ data = [], colors = [] }) => {
    const [hoveredIdx, setHoveredIdx] = useState(null);
    const total = data.reduce((sum, item) => sum + (Number(item.value) || 0), 0) || 0;

    let runningPercent = 0;
    const slices = data.map((item, idx) => {
        const value = Number(item.value) || 0;
        const percent = total > 0 ? (value / total) * 100 : 0;
        const offset = 100 - runningPercent;
        runningPercent += percent;
        return {
            ...item,
            value,
            percent,
            formattedPercent: percent.toFixed(1),
            strokeDasharray: `${percent} ${Math.max(0, 100 - percent)}`,
            strokeDashoffset: offset,
            color: colors[idx % colors.length] || '#22c55e'
        };
    });

    const activeItem = hoveredIdx !== null ? slices[hoveredIdx] : null;

    return (
        <div 
            className="donut-chart-container" 
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', width: '100%' }}
            onMouseLeave={() => setHoveredIdx(null)}
        >
            <div style={{ position: 'relative', width: '180px', height: '180px' }}>
                <svg 
                    width="180" 
                    height="180" 
                    viewBox="0 0 42 42" 
                    onMouseLeave={() => setHoveredIdx(null)}
                    style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%', overflow: 'visible' }}
                >
                    {/* Background track circle */}
                    <circle 
                        cx="21" 
                        cy="21" 
                        r="15.91549430918954" 
                        fill="none" 
                        stroke="var(--border-color, #f1f5f9)" 
                        strokeWidth="3.5" 
                    />

                    {/* Slices */}
                    {slices.map((slice, idx) => {
                        if (slice.percent <= 0) return null;
                        const isHovered = hoveredIdx === idx;

                        return (
                            <g key={idx}>
                                {/* Visual rendering stroke - pointerEvents none to eliminate jitter */}
                                <circle
                                    cx="21"
                                    cy="21"
                                    r="15.91549430918954"
                                    fill="none"
                                    stroke={slice.color}
                                    strokeWidth={isHovered ? "5.2" : "3.6"}
                                    strokeDasharray={slice.strokeDasharray}
                                    strokeDashoffset={slice.strokeDashoffset}
                                    style={{
                                        transition: 'stroke-width 0.15s ease, opacity 0.15s ease',
                                        opacity: hoveredIdx !== null && !isHovered ? 0.35 : 1,
                                        pointerEvents: 'none'
                                    }}
                                />
                                {/* Broad invisible hit-zone for effortless hover capture */}
                                <circle
                                    cx="21"
                                    cy="21"
                                    r="15.91549430918954"
                                    fill="none"
                                    stroke="transparent"
                                    strokeWidth="8"
                                    strokeDasharray={slice.strokeDasharray}
                                    strokeDashoffset={slice.strokeDashoffset}
                                    onMouseEnter={() => setHoveredIdx(idx)}
                                    onMouseLeave={() => setHoveredIdx(null)}
                                    style={{
                                        cursor: 'pointer',
                                        pointerEvents: 'stroke'
                                    }}
                                />
                            </g>
                        );
                    })}
                </svg>

                {/* Center Stats Display */}
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '12px', pointerEvents: 'none' }}>
                    {activeItem ? (
                        <>
                            <span style={{ fontSize: '19px', fontWeight: '800', color: activeItem.color, lineHeight: '1.2' }}>
                                {activeItem.formattedPercent}%
                            </span>
                            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-color)', marginTop: '2px' }}>
                                {activeItem.value.toLocaleString()}
                            </span>
                            <span 
                                title={activeItem.name}
                                style={{ 
                                    fontSize: '10px', 
                                    color: 'var(--secondary-text-color)', 
                                    fontWeight: '600', 
                                    textAlign: 'center', 
                                    marginTop: '2px', 
                                    maxWidth: '85%', 
                                    overflow: 'hidden', 
                                    textOverflow: 'ellipsis', 
                                    whiteSpace: 'nowrap' 
                                }}
                            >
                                {activeItem.name}
                            </span>
                        </>
                    ) : (
                        <>
                            <span style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-color)', textAlign: 'center', maxWidth: '90%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {total.toLocaleString()}
                            </span>
                            <span style={{ fontSize: '10px', color: 'var(--secondary-text-color)', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', textAlign: 'center', marginTop: '2px' }}>
                                Total
                            </span>
                        </>
                    )}
                </div>
            </div>

            {/* Interactive Legend */}
            <div className="chart-legend" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', maxHeight: '130px', overflowY: 'auto', paddingRight: '4px' }}>
                {slices.map((slice, idx) => {
                    const isHovered = hoveredIdx === idx;
                    return (
                        <div
                            key={idx}
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onMouseLeave={() => setHoveredIdx(null)}
                            style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '8px', 
                                fontSize: '11px', 
                                cursor: 'pointer', 
                                padding: '3px 6px',
                                borderRadius: '6px',
                                background: isHovered ? 'var(--input-bg, #f1f5f9)' : 'transparent',
                                opacity: hoveredIdx === null || isHovered ? 1 : 0.45, 
                                transition: 'all 0.15s ease', 
                                transform: isHovered ? 'scale(1.02)' : 'none' 
                            }}
                        >
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: slice.color, display: 'inline-block', flexShrink: 0 }}></span>
                            <span style={{ color: 'var(--text-color)', fontWeight: isHovered ? '700' : '500', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }} title={slice.name}>{slice.name}</span>
                            <span style={{ color: isHovered ? slice.color : 'var(--secondary-text-color)', marginLeft: 'auto', fontWeight: 'bold', flexShrink: 0 }}>
                                {slice.value} ({slice.formattedPercent}%)
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// Interactive Widget for Trip Booking Statuses
const TripBookingStatusesWidget = ({ bookings = [] }) => {
    const getBookingStatus = (booking) => {
        if (booking.status === "completed") return "Completed";
        if (booking.status === "pending") return "Pending";
        if (booking.status === "accepted") return "Approved";
        if (booking.status === "rejected") return "Rejected";
        if (booking.status === "cancelled") return "Cancelled";
        return booking.status;
    };

    const statusCounts = bookings.reduce((acc, b) => {
        const status = getBookingStatus(b);
        if (acc[status] !== undefined) {
            acc[status]++;
        }
        return acc;
    }, {
        Completed: 0,
        Pending: 0,
        Approved: 0,
        Rejected: 0,
        Cancelled: 0
    });

    const chartData = [
        { name: "Completed", value: statusCounts.Completed },
        { name: "Pending", value: statusCounts.Pending },
        { name: "Approved", value: statusCounts.Approved },
        { name: "Rejected", value: statusCounts.Rejected },
        { name: "Cancelled", value: statusCounts.Cancelled }
    ];

    const chartColors = ["#22c55e", "#eab308", "#3b82f6", "#f97316", "#ef4444"];

    return (
        <div className="trip-booking-statuses-widget" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', width: '100%' }}>
            <DonutChart data={chartData} colors={chartColors} />
        </div>
    );
};

// Custom Vertical Bar Chart Component
const BarChart = ({ data = [] }) => {
    const [hoveredIdx, setHoveredIdx] = useState(null);
    const maxVal = Math.max(...data.map(d => d.revenue), 100);
    const chartHeight = 160;
    const topOffset = 36;
    const bottomPadding = 30;
    const leftPad = 52;
    const spacing = 38;
    const barWidth = 22;
    const chartWidth = Math.max(520, leftPad + data.length * spacing + 16);

    const hoveredItem = hoveredIdx !== null ? data[hoveredIdx] : null;
    const hoveredTooltip = hoveredItem ? (() => {
        const x = leftPad + (hoveredIdx * spacing);
        const barHeight = maxVal > 0 ? Math.max(0, (hoveredItem.revenue / maxVal) * chartHeight) : 0;
        const y = topOffset + chartHeight - barHeight;
        const tooltipText = `${hoveredItem.month}${hoveredItem.year ? ` ${hoveredItem.year}` : ''}: $${Number(hoveredItem.revenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        const tooltipWidth = Math.max(94, tooltipText.length * 6.2);
        const tooltipX = Math.min(Math.max(4, x + barWidth / 2 - tooltipWidth / 2), chartWidth - tooltipWidth - 4);
        const tooltipY = Math.max(4, y - 30);
        return { tooltipText, tooltipWidth, tooltipX, tooltipY };
    })() : null;

    return (
        <div
            className="bar-chart-container"
            style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}
        >
            <svg 
                viewBox={`0 0 ${chartWidth} ${topOffset + chartHeight + bottomPadding}`} 
                preserveAspectRatio="xMidYMid meet"
                style={{ width: '100%', height: 'auto', maxHeight: '220px', display: 'block', margin: '0 auto' }}
            >
                <defs>
                    <linearGradient id="barGradientAdmin" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22c55e" />
                        <stop offset="100%" stopColor="#16a34a" />
                    </linearGradient>
                    <linearGradient id="barGradientHover" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#4ade80" />
                        <stop offset="100%" stopColor="#22c55e" />
                    </linearGradient>
                </defs>

                {/* Y-axis gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                    const y = topOffset + chartHeight - (chartHeight * ratio);
                    const val = Math.round(maxVal * ratio);
                    return (
                        <g key={idx}>
                            <line x1="45" y1={y} x2={chartWidth - 10} y2={y} stroke="var(--border-color, #e2e8f0)" strokeWidth="1" strokeDasharray="3 3" />
                            <text x="5" y={y + 4} style={{ fontSize: '10px', fill: 'var(--secondary-text-color)', fontWeight: '600' }}>
                                ${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val}
                            </text>
                        </g>
                    );
                })}

                {/* Bars */}
                {data.map((item, idx) => {
                    const x = leftPad + (idx * spacing);
                    const barHeight = maxVal > 0 ? Math.max(0, (item.revenue / maxVal) * chartHeight) : 0;
                    const y = topOffset + chartHeight - barHeight;
                    const isHovered = hoveredIdx === idx;

                    return (
                        <g
                            key={`${item.year || 'y'}-${item.month}-${idx}`}
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onMouseLeave={() => setHoveredIdx(null)}
                            style={{ cursor: 'pointer' }}
                        >
                            {/* Full-height transparent hit target so $0 months hover smoothly */}
                            <rect
                                x={x - 5}
                                y={topOffset}
                                width={barWidth + 10}
                                height={chartHeight}
                                fill="transparent"
                            />
                            <rect
                                x={x}
                                y={y}
                                width={barWidth}
                                height={barHeight}
                                rx="4"
                                fill={isHovered ? "url(#barGradientHover)" : "url(#barGradientAdmin)"}
                                style={{ transition: 'all 0.2s ease' }}
                            />
                            <text
                                x={x + barWidth / 2}
                                y={topOffset + chartHeight + 16}
                                textAnchor="middle"
                                style={{ fontSize: '10px', fill: isHovered ? 'var(--primary-color, #22c55e)' : 'var(--secondary-text-color)', fontWeight: 'bold' }}
                            >
                                {item.month}
                            </text>
                        </g>
                    );
                })}

                {/* Always render hover label on top of all bars */}
                {hoveredTooltip && (
                    <g style={{ pointerEvents: 'none' }}>
                        <rect
                            x={hoveredTooltip.tooltipX}
                            y={hoveredTooltip.tooltipY}
                            width={hoveredTooltip.tooltipWidth}
                            height={22}
                            rx={5}
                            fill="var(--text-color, #1e293b)"
                        />
                        <text
                            x={hoveredTooltip.tooltipX + hoveredTooltip.tooltipWidth / 2}
                            y={hoveredTooltip.tooltipY + 14.5}
                            textAnchor="middle"
                            fill="var(--bg-color, #fff)"
                            style={{ fontSize: '10px', fontWeight: 'bold' }}
                        >
                            {hoveredTooltip.tooltipText}
                        </text>
                    </g>
                )}
            </svg>
        </div>
    );
};

const AdminDashboard = () => {
    const user = useSelector((state) => state.user.user);
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Check if role is admin
    useEffect(() => {
        if (!user) {
            navigate('/login', { replace: true });
        } else if (user.role !== 'admin') {
            navigate('/', { replace: true });
        }
    }, [user, navigate]);

    const [loading, setLoading] = useState(true);
    const { tab } = useParams();
    const activeTab = (!tab || tab === "dashboard") ? "overview" : tab;

    // States for various lists
    const [stats, setStats] = useState({ totalUsers: 0, totalHosts: 0, totalProperties: 0, totalRevenue: 0, hostFeesCollected: 0, netIncome: 0, todayRevenue: 0, todayBookings: 0, pendingApprovals: 0 });
    const [growthStats, setGrowthStats] = useState({});
    const [categoryStats, setCategoryStats] = useState([]);
    const [userRoleStats, setUserRoleStats] = useState([]);
    const [bookingStatusStats, setBookingStatusStats] = useState([]);
    const [propertyStatusStats, setPropertyStatusStats] = useState([]);
    const [propertyTypeStats, setPropertyTypeStats] = useState([]);
    const [propertyCategoryStats, setPropertyCategoryStats] = useState([]);
    const [monthlyStats, setMonthlyStats] = useState([]);
    const [revenueYears, setRevenueYears] = useState([]);
    const [monthlyStatsByYear, setMonthlyStatsByYear] = useState({});
    const [yearlySummary, setYearlySummary] = useState({});
    const [selectedRevenueYear, setSelectedRevenueYear] = useState('');
    const [users, setUsers] = useState([]);
    const [properties, setProperties] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedProperty, setSelectedProperty] = useState(null);
    const [roleFilter, setRoleFilter] = useState('all');
    const [propertyStatusFilter, setPropertyStatusFilter] = useState('all');
    const [bookingStatusFilter, setBookingStatusFilter] = useState('all');



    // Coupons States
    const [coupons, setCoupons] = useState([]);
    const [couponCode, setCouponCode] = useState("");
    const [couponDiscountType, setCouponDiscountType] = useState("percentage");
    const [couponDiscountValue, setCouponDiscountValue] = useState(10);
    const [couponStartDate, setCouponStartDate] = useState("");
    const [couponEndDate, setCouponEndDate] = useState("");
    const [couponUsageLimit, setCouponUsageLimit] = useState("");
    const [editingCoupon, setEditingCoupon] = useState(null);

    // Commission settings
    const [platformFeePercent, setPlatformFeePercent] = useState(5);
    const [hostFeePercent, setHostFeePercent] = useState(3);
    const [guestFeePercent, setGuestFeePercent] = useState(0);
    const [feeHistory, setFeeHistory] = useState([]);

    // Reviews states
    const [reviews, setReviews] = useState([]);
    const [viewReview, setViewReview] = useState(null);

    // Reports states
    const [reports, setReports] = useState([]);

    // Delete Confirmation Modal State
    const [deleteModalState, setDeleteModalState] = useState({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: null
    });

    // Host Requests state
    const [hostRequests, setHostRequests] = useState([]);
    // Per-Host Earnings state
    const [hostEarnings, setHostEarnings] = useState([]);
    const [hostEarningsSearch, setHostEarningsSearch] = useState("");
    const [hostEarningsSort, setHostEarningsSort] = useState("net-desc");
    const [selectedHostIncome, setSelectedHostIncome] = useState(null);
    // Unread notifications count
    const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);

    // Mobile Responsive Sidebar State
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    // Desktop Responsive Sidebar State (open by default on laptop)
    const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);

    // Theme state
    const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

    useEffect(() => {
        document.body.setAttribute('data-theme', theme);
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.style.backgroundColor = theme === 'dark' ? '#0c130f' : '#ffffff';
        document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
        localStorage.setItem('theme', theme);
    }, [theme]);

    const isFetchingRef = useRef(false);

    const dataSort = (arr) => {
        return [...arr].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    };

    const fetchCoreAdminState = async () => {
        const [statsRes, usersRes, propRes, hostReqRes] = await Promise.all([
            apiFetch('/admin/stats').catch(() => null),
            apiFetch('/admin/users').catch(() => null),
            apiFetch('/admin/properties').catch(() => null),
            apiFetch('/admin/host-requests').catch(() => null),
        ]);

        if (statsRes && statsRes.ok) {
            const statsData = await statsRes.json();
            setStats(statsData.stats || {});
            setGrowthStats(statsData.growthStats || {});
            setCategoryStats(statsData.categoryStats || []);
            setUserRoleStats(statsData.userRoleStats || []);
            setBookingStatusStats(statsData.bookingStatusStats || []);
            setPropertyStatusStats(statsData.propertyStatusStats || []);
            setPropertyTypeStats(statsData.propertyTypeStats || []);
            setPropertyCategoryStats(statsData.propertyCategoryStats || []);
            setMonthlyStats(statsData.monthlyStats || []);
            const years = Array.isArray(statsData.revenueYears) ? statsData.revenueYears : [];
            setRevenueYears(years);
            setMonthlyStatsByYear(statsData.monthlyStatsByYear || {});
            setYearlySummary(statsData.yearlySummary || {});
            if (years.length > 0) {
                const nowYear = new Date().getFullYear();
                const autoYear = years.includes(nowYear) ? String(nowYear) : String(years[years.length - 1]);
                setSelectedRevenueYear((prev) => (prev && years.includes(Number(prev)) ? prev : autoYear));
            } else {
                setSelectedRevenueYear('');
            }
        }
        if (usersRes && usersRes.ok) {
            const usersData = await usersRes.json();
            setUsers(dataSort(usersData.users || []));
        }
        if (propRes && propRes.ok) {
            const propData = await propRes.json();
            setProperties(dataSort(propData.properties || []));
        }
        if (hostReqRes && hostReqRes.ok) {
            const hostReqData = await hostReqRes.json();
            setHostRequests(hostReqData.requests || []);
        }
    };

    const fetchAllData = async () => {
        if (isFetchingRef.current) return;
        isFetchingRef.current = true;

        try {
            const coreTasks = [
                apiFetch('/admin/stats').then(async (res) => {
                    if (!res?.ok) return;
                    const statsData = await res.json();
                    setStats(statsData.stats || {});
                    setGrowthStats(statsData.growthStats || {});
                    setCategoryStats(statsData.categoryStats || []);
                    setUserRoleStats(statsData.userRoleStats || []);
                    setBookingStatusStats(statsData.bookingStatusStats || []);
                    setPropertyStatusStats(statsData.propertyStatusStats || []);
                    setPropertyTypeStats(statsData.propertyTypeStats || []);
                    setPropertyCategoryStats(statsData.propertyCategoryStats || []);
                    setMonthlyStats(statsData.monthlyStats || []);
                    const years = Array.isArray(statsData.revenueYears) ? statsData.revenueYears : [];
                    setRevenueYears(years);
                    setMonthlyStatsByYear(statsData.monthlyStatsByYear || {});
                    setYearlySummary(statsData.yearlySummary || {});
                    if (years.length > 0) {
                        const nowYear = new Date().getFullYear();
                        const autoYear = years.includes(nowYear) ? String(nowYear) : String(years[years.length - 1]);
                        setSelectedRevenueYear((prev) => (prev && years.includes(Number(prev)) ? prev : autoYear));
                    } else {
                        setSelectedRevenueYear('');
                    }
                }).catch(() => {}),
                apiFetch('/admin/users').then(async (res) => {
                    if (!res?.ok) return;
                    const usersData = await res.json();
                    setUsers(dataSort(usersData.users || []));
                }).catch(() => {}),
                apiFetch('/admin/properties').then(async (res) => {
                    if (!res?.ok) return;
                    const propData = await res.json();
                    setProperties(dataSort(propData.properties || []));
                }).catch(() => {}),
                apiFetch('/admin/host-requests').then(async (res) => {
                    if (!res?.ok) return;
                    const hostReqData = await res.json();
                    setHostRequests(hostReqData.requests || []);
                }).catch(() => {}),
            ];

            const secondaryTasks = [
                apiFetch('/admin/bookings').then(async (res) => {
                    if (!res?.ok) return;
                    const bookData = await res.json();
                    setBookings(dataSort(bookData.bookings || []));
                }).catch(() => {}),
                apiFetch('/admin/coupons').then(async (res) => {
                    if (!res?.ok) return;
                    const couponsData = await res.json();
                    setCoupons(couponsData.coupons || []);
                }).catch(() => {}),
                apiFetch('/admin/settings').then(async (res) => {
                    if (!res?.ok) return;
                    const settingsData = await res.json();
                    const s = settingsData.settings || {};
                    setPlatformFeePercent(s.platformFeePercent ?? 5);
                    setHostFeePercent(s.hostFeePercent ?? 3);
                    setGuestFeePercent(s.guestFeePercent ?? 0);
                    setFeeHistory(Array.isArray(s.feeHistory) ? s.feeHistory : []);
                }).catch(() => {}),
                apiFetch('/admin/reviews').then(async (res) => {
                    if (!res?.ok) return;
                    const reviewsData = await res.json();
                    setReviews(reviewsData.reviews || []);
                }).catch(() => {}),
                apiFetch('/admin/reports').then(async (res) => {
                    if (!res?.ok) return;
                    const reportsData = await res.json();
                    setReports(reportsData.reports || []);
                }).catch(() => {}),
                apiFetch('/admin/host-earnings').then(async (res) => {
                    if (!res?.ok) return;
                    const earningsData = await res.json();
                    setHostEarnings(earningsData.hostEarnings || []);
                }).catch(() => {}),
                user?._id
                    ? apiFetch(`/notifications/${user._id}`).then(async (res) => {
                        if (!res?.ok) return;
                        const notifData = await res.json();
                        const fetchedNotifs = notifData.notifications || [];
                        setUnreadNotifsCount(fetchedNotifs.filter(n => !n.isRead).length);
                    }).catch(() => {})
                    : Promise.resolve(),
            ];

            // Unblock UI as soon as core data finishes instead of waiting on all 10 endpoints
            await Promise.all(coreTasks);
            setLoading(false);
            await Promise.all(secondaryTasks);
        } catch (err) {
            console.error("Error loading administrative data:", err);
        } finally {
            setLoading(false);
            isFetchingRef.current = false;
        }
    };

    useEffect(() => {
        if (user && user.role === 'admin') {
            fetchAllData();

            // Background sync every 10s when tab is visible; instant cross-tab updates via subscribeSync
            const pollInterval = setInterval(() => {
                if (document.visibilityState === 'visible') {
                    fetchAllData();
                }
            }, 10000);

            const handleFocus = () => {
                if (document.visibilityState === 'visible') {
                    fetchAllData();
                }
            };
            window.addEventListener('focus', handleFocus);
            document.addEventListener('visibilitychange', handleFocus);

            const unsubscribe = subscribeSync((event) => {
                if (!event?.isSameTab) {
                    fetchAllData();
                }
            });

            return () => {
                clearInterval(pollInterval);
                window.removeEventListener('focus', handleFocus);
                document.removeEventListener('visibilitychange', handleFocus);
                unsubscribe();
            };
        }
    }, [user]);

    // Action handlers
    const [roleModalState, setRoleModalState] = useState({
        isOpen: false,
        userId: null,
        userName: '',
        targetRole: '',
        currentRole: '',
    });

    const handleRoleChangeRequest = (userId, targetRole, userName, currentRole) => {
        if (!targetRole || targetRole === currentRole) return;
        setRoleModalState({
            isOpen: true,
            userId,
            userName: userName || 'User',
            targetRole,
            currentRole,
        });
    };

    const confirmRoleChange = async () => {
        const { userId, targetRole, userName } = roleModalState;
        setRoleModalState(prev => ({ ...prev, isOpen: false }));
        if (!userId || !targetRole) return;

        try {
            const res = await apiPatch(`/admin/users/${userId}/role`, { role: targetRole });
            const data = await res.json();
            if (res.ok) {
                const updatedUser = data.user;
                setUsers(prev => prev.map(u => (u._id === userId ? { ...u, ...(updatedUser || {}), role: targetRole, hostRequestStatus: targetRole === 'host' ? 'approved' : 'none' } : u)));
                if (targetRole === 'host') {
                    setHostRequests(prev => prev.filter(r => r._id !== userId));
                } else if (targetRole === 'user') {
                    setProperties(prev => prev.map(p => {
                        const creatorId = p.creator?._id?.toString() || p.creator?.toString();
                        return creatorId === userId ? { ...p, isApproved: 'suspended' } : p;
                    }));
                    invalidateListingsClientCache();
                    broadcastSync('PROPERTY_MODERATED', { creatorId: userId, isApproved: 'suspended' });
                }
                dispatch(setToast({ 
                    message: data.message || `Role for ${userName} changed to ${targetRole}.`, 
                    type: "success" 
                }));
                broadcastSync('USER_ROLE_UPDATED', { userId, role: targetRole, user: updatedUser });
                fetchCoreAdminState();
            } else {
                dispatch(setToast({ 
                    message: data.message || "Failed to update user role.", 
                    type: "error" 
                }));
            }
        } catch (err) {
            console.error("Error updating user role:", err);
            dispatch(setToast({ message: "An error occurred while updating user role.", type: "error" }));
        }
    };

    const toggleUserVerification = async (userId) => {
        try {
            const res = await apiPatch(`/admin/users/${userId}/verify`, {});
            if (res.ok) {
                const data = await res.json();
                const updatedUser = data.user;
                if (updatedUser) {
                    setUsers(prev => prev.map(u => (u._id === userId ? { ...u, ...updatedUser } : u)));
                    setHostRequests(prev => prev.filter(r => r._id !== userId));
                }
                dispatch(setToast({ message: "Role toggled successfully.", type: "success" }));
                broadcastSync('USER_ROLE_UPDATED', { userId, role: updatedUser?.role, user: updatedUser });
                fetchCoreAdminState();
            }
        } catch (err) {
            console.error(err);
        }
    };

    const approveListing = async (listingId, action) => {
        try {
            const res = await apiPatch(`/admin/properties/${listingId}/approve`, { action });
            if (res.ok) {
                setProperties(prev => prev.map(p => (p._id === listingId ? { ...p, isApproved: action } : p)));
                setSelectedProperty(prev => (prev && prev._id === listingId ? { ...prev, isApproved: action } : prev));
                invalidateListingsClientCache(dispatch);
                dispatch(setToast({ message: `Listing ${action} successfully.`, type: "success" }));
                broadcastSync('PROPERTY_MODERATED', { listingId, action });
                fetchCoreAdminState();
            }
        } catch (err) {
            console.error(err);
        }
    };

    const toggleFeatured = async (listingId) => {
        try {
            const res = await apiPatch(`/admin/properties/${listingId}/feature`, {});
            if (res.ok) {
                const data = await res.json();
                const nextFeatured = data?.listing?.isFeatured;
                setProperties(prev => prev.map(p => (p._id === listingId ? { ...p, isFeatured: nextFeatured !== undefined ? nextFeatured : !p.isFeatured } : p)));
                setSelectedProperty(prev => (prev && prev._id === listingId ? { ...prev, isFeatured: nextFeatured !== undefined ? nextFeatured : !prev.isFeatured } : prev));
                invalidateListingsClientCache(dispatch);
                dispatch(setToast({ message: "Featured status changed successfully.", type: "success" }));
                broadcastSync('PROPERTY_UPDATED', { listingId });
                fetchCoreAdminState();
            }
        } catch (err) {
            console.error(err);
        }
    };

    const [refundModal, setRefundModal] = useState({ isOpen: false, bookingId: null });

    const handleRefundClick = (bookingId) => {
        setRefundModal({ isOpen: true, bookingId });
    };

    const confirmRefund = async () => {
        const bookingId = refundModal.bookingId;
        try {
            const res = await apiPatch(`/admin/bookings/${bookingId}/refund`, {});
            if (res.ok) {
                setBookings(prev => prev.map(b => (b._id === bookingId ? { ...b, status: 'cancelled' } : b)));
                dispatch(setToast({ message: "Booking cancelled and refund processed.", type: "success" }));
                broadcastSync('BOOKING_UPDATED', { bookingId, status: 'cancelled' });
                fetchAllData();
            }
        } catch (err) {
            console.error(err);
        } finally {
            setRefundModal({ isOpen: false, bookingId: null });
        }
    };

    const cancelRefund = () => {
        setRefundModal({ isOpen: false, bookingId: null });
    };

    // original refundBooking function now replaced by UI handler
    // const refundBooking = async (bookingId) => { ... };




    // Coupon actions
    const handleCreateCoupon = async (e) => {
        e.preventDefault();
        if (couponUsageLimit !== "" && couponUsageLimit !== null && couponUsageLimit !== undefined) {
            const limitNum = Number(couponUsageLimit);
            if (isNaN(limitNum) || !Number.isInteger(limitNum) || limitNum <= 0) {
                dispatch(setToast({ message: "Coupon quantity must be a positive number (minimum 1).", type: "error" }));
                return;
            }
            if (limitNum > 100) {
                dispatch(setToast({ message: "Coupon quantity cannot exceed 100. (Max qty is 100)", type: "error" }));
                return;
            }
        }
        try {
            const body = {
                code: couponCode,
                discountType: couponDiscountType,
                discountValue: parseFloat(couponDiscountValue),
                startDate: couponStartDate,
                endDate: couponEndDate,
                usageLimit: (couponUsageLimit !== "" && couponUsageLimit !== null && couponUsageLimit !== undefined) ? parseInt(couponUsageLimit, 10) : null
            };
            const res = await apiPost('/admin/coupons', body);
            const data = await res.json();
            if (res.ok) {
                dispatch(setToast({ message: data.message || "Coupon created successfully.", type: "success" }));
                setCouponCode("");
                setCouponStartDate("");
                setCouponEndDate("");
                setCouponUsageLimit("");
                fetchAllData();
            } else {
                dispatch(setToast({ message: data.message || "Error creating coupon.", type: "error" }));
            }
        } catch (err) {
            console.error(err);
            dispatch(setToast({ message: "Network error occurred.", type: "error" }));
        }
    };

    const handleDeleteCoupon = (couponId) => {
        setDeleteModalState({
            isOpen: true,
            title: "Delete Coupon",
            message: "Are you sure you want to delete this coupon? This action cannot be undone.",
            onConfirm: async () => {
                try {
                    const res = await apiDelete(`/admin/coupons/${couponId}`);
                    if (res.ok) {
                        dispatch(setToast({ message: "Coupon deleted successfully.", type: "success" }));
                        fetchAllData();
                    } else {
                        dispatch(setToast({ message: "Error deleting coupon.", type: "error" }));
                    }
                } catch (err) {
                    console.error(err);
                } finally {
                    setDeleteModalState(prev => ({ ...prev, isOpen: false }));
                }
            }
        });
    };

    const handleOpenEditCoupon = (c) => {
        setEditingCoupon({
            _id: c._id,
            code: c.code || '',
            discountType: c.discountType || 'percentage',
            discountValue: c.discountValue !== undefined ? c.discountValue : 10,
            startDate: c.startDate ? new Date(c.startDate).toISOString().slice(0, 10) : '',
            endDate: c.endDate ? new Date(c.endDate).toISOString().slice(0, 10) : '',
            usageLimit: (c.usageLimit !== null && c.usageLimit !== undefined) ? c.usageLimit : '',
            usageCount: c.usageCount || 0,
            isActive: (c.usageLimit !== null && c.usageLimit !== undefined && (c.usageCount || 0) >= c.usageLimit) ? false : (c.isActive !== undefined ? c.isActive : true)
        });
    };

    const handleUpdateCoupon = async (e) => {
        e.preventDefault();
        if (!editingCoupon) return;
        if (editingCoupon.usageLimit !== "" && editingCoupon.usageLimit !== null && editingCoupon.usageLimit !== undefined) {
            const limitNum = Number(editingCoupon.usageLimit);
            if (isNaN(limitNum) || !Number.isInteger(limitNum) || limitNum <= 0) {
                dispatch(setToast({ message: "Coupon quantity must be a positive number (minimum 1).", type: "error" }));
                return;
            }
            if (limitNum > 100) {
                dispatch(setToast({ message: "Coupon quantity cannot exceed 100. (Max qty is 100)", type: "error" }));
                return;
            }
        }
        try {
            const parsedLimit = (editingCoupon.usageLimit !== "" && editingCoupon.usageLimit !== null && editingCoupon.usageLimit !== undefined) ? parseInt(editingCoupon.usageLimit, 10) : null;
            const isLimitFilled = parsedLimit !== null && (editingCoupon.usageCount || 0) >= parsedLimit;

            const body = {
                code: editingCoupon.code,
                discountType: editingCoupon.discountType,
                discountValue: parseFloat(editingCoupon.discountValue),
                startDate: editingCoupon.startDate,
                endDate: editingCoupon.endDate,
                usageLimit: parsedLimit,
                isActive: isLimitFilled ? false : Boolean(editingCoupon.isActive)
            };
            const res = await apiPut(`/admin/coupons/${editingCoupon._id}`, body);
            const data = await res.json();
            if (res.ok) {
                dispatch(setToast({ message: data.message || "Coupon updated successfully.", type: "success" }));
                setEditingCoupon(null);
                fetchAllData();
            } else {
                dispatch(setToast({ message: data.message || "Error updating coupon.", type: "error" }));
            }
        } catch (err) {
            console.error(err);
            dispatch(setToast({ message: "Network error occurred while updating coupon.", type: "error" }));
        }
    };

    // Settings actions
    const handleUpdateSettings = async (e) => {
        e.preventDefault();
        try {
            const res = await apiPut('/admin/settings', {
                platformFeePercent: parseFloat(platformFeePercent),
                hostFeePercent: parseFloat(hostFeePercent),
                guestFeePercent: parseFloat(guestFeePercent)
            });
            const data = await res.json();
            if (res.ok) {
                if (data?.settings) {
                    setFeeHistory(Array.isArray(data.settings.feeHistory) ? data.settings.feeHistory : []);
                }
                dispatch(setToast({ message: data?.message || "Settings updated successfully.", type: "success" }));
                fetchAllData();
            } else {
                dispatch(setToast({ message: "Error updating settings.", type: "error" }));
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Review actions (Reviews are read-only for admin/hosts; only guest author can edit/delete)

    // Report actions
    const handleResolveReport = async (reportId, status, listingId) => {
        try {
            const res = await apiPatch(`/admin/reports/${reportId}`, { status });
            if (res.ok) {
                setReports(prev => prev.map(r => (r._id === reportId ? { ...r, status } : r)));
                if (status === 'resolved' && listingId) {
                    // Suspend listing
                    await apiPatch(`/admin/properties/${listingId}/approve`, { action: 'suspended' });
                    setProperties(prev => prev.map(p => (p._id === listingId ? { ...p, isApproved: 'suspended' } : p)));
                    invalidateListingsClientCache(dispatch);
                    broadcastSync('PROPERTY_MODERATED', { listingId, action: 'suspended' });
                    dispatch(setToast({ message: "Report resolved and listing suspended.", type: "success" }));
                } else {
                    dispatch(setToast({ message: `Report ${status} successfully.`, type: "success" }));
                }
                fetchCoreAdminState();
            } else {
                dispatch(setToast({ message: "Error resolving report.", type: "error" }));
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Host Request actions
    const handleApproveHost = async (userId) => {
        try {
            const res = await apiPatch(`/admin/users/${userId}/approve-host`, {});
            if (res.ok) {
                const data = await res.json().catch(() => ({}));
                const updatedUser = data.user;
                setHostRequests(prev => prev.filter(r => r._id !== userId));
                setUsers(prev => prev.map(u => (u._id === userId ? { ...u, ...(updatedUser || {}), role: 'host', hostRequestStatus: 'approved' } : u)));
                setStats(prev => ({ ...prev, totalHosts: (prev.totalHosts || 0) + 1 }));
                dispatch(setToast({ message: "Host application approved successfully.", type: "success" }));
                broadcastSync('HOST_STATUS_UPDATED', { userId, status: 'approved', user: updatedUser });
                fetchCoreAdminState();
            } else {
                dispatch(setToast({ message: "Failed to approve host.", type: "error" }));
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleRejectHost = async (userId) => {
        try {
            const res = await apiPatch(`/admin/users/${userId}/reject-host`, {});
            if (res.ok) {
                const data = await res.json().catch(() => ({}));
                const updatedUser = data.user;
                setHostRequests(prev => prev.filter(r => r._id !== userId));
                setUsers(prev => prev.map(u => (u._id === userId ? { ...u, ...(updatedUser || {}), hostRequestStatus: 'rejected' } : u)));
                dispatch(setToast({ message: "Host application rejected.", type: "success" }));
                broadcastSync('HOST_STATUS_UPDATED', { userId, status: 'rejected', user: updatedUser });
                fetchCoreAdminState();
            } else {
                dispatch(setToast({ message: "Failed to reject host.", type: "error" }));
            }
        } catch (err) {
            console.error(err);
        }
    };

    const pendingPropertiesCount = properties.filter(p => (p.isApproved || 'pending') === 'pending').length;
    const approvedPropertiesCount = properties.filter(p => p.isApproved === 'approved').length;
    const pausedPropertiesCount = properties.filter(p => p.isApproved === 'paused').length;
    const rejectedPropertiesCount = properties.filter(p => p.isApproved === 'rejected').length;
    const suspendedPropertiesCount = properties.filter(p => p.isApproved === 'suspended').length;
    const filteredProperties = properties.filter(p => {
        if (propertyStatusFilter === 'all') return true;
        const status = p.isApproved || 'pending';
        return status === propertyStatusFilter;
    });

    const bookingNow = new Date();
    bookingNow.setHours(0, 0, 0, 0);

    const bookingCounts = {
        all: bookings.length,
        upcoming: bookings.filter(b => b.status === "accepted" && new Date(b.endDate) >= bookingNow).length,
        pending: bookings.filter(b => b.status === "pending").length,
        completed: bookings.filter(b => b.status === "completed" || (b.status === "accepted" && new Date(b.endDate) < bookingNow)).length,
        cancelled: bookings.filter(b => b.status === "cancelled" || b.status === "rejected").length,
    };

    const filteredBookings = bookings.filter(b => {
        const endDate = new Date(b.endDate);
        endDate.setHours(23, 59, 59, 999);
        const isPast = endDate < bookingNow;
        const isCompleted = b.status === "completed" || (b.status === "accepted" && isPast);
        const isCancelled = b.status === "cancelled" || b.status === "rejected";
        const isPending = b.status === "pending";
        const isUpcoming = b.status === "accepted" && !isPast;

        if (bookingStatusFilter === 'all') return true;
        if (bookingStatusFilter === 'upcoming') return isUpcoming;
        if (bookingStatusFilter === 'pending') return isPending;
        if (bookingStatusFilter === 'completed') return isCompleted;
        if (bookingStatusFilter === 'cancelled') return isCancelled;
        return true;
    });
    const pendingHostRequestsCount = hostRequests.length;
    const pendingReportsCount = reports.filter(r => r.status === 'pending').length;

    const formatHostAmount = (val, isDeduction = false) => {
        const num = Number(val || 0);
        if (num === 0) return '-';
        const formatted = `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        return isDeduction ? `-${formatted}` : formatted;
    };

    return loading ? <Loader /> : (
        <div className="admin-dashboard-page">
            {/* Sidebar backdrop overlay for mobile drawer */}
            {mobileSidebarOpen && (
                <div className="sidebar-backdrop" onClick={() => setMobileSidebarOpen(false)} />
            )}

            {/* Sidebar navigation */}
            <div className={`admin-sidebar ${mobileSidebarOpen ? 'open' : ''} ${!desktopSidebarOpen ? 'desktop-collapsed' : ''}`}>
                <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 className="sidebar-brand-title">Admin Panel</h2>
                    <div className="sidebar-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button 
                            className="desktop-toggle-btn"
                            onClick={() => setDesktopSidebarOpen(!desktopSidebarOpen)}
                            title={desktopSidebarOpen ? "Stick Sidebar to Left" : "Expand Sidebar"}
                            aria-label="Toggle Sidebar"
                        >
                            <Menu sx={{ fontSize: 22 }} />
                        </button>
                        <button className="mobile-close-sidebar" onClick={() => setMobileSidebarOpen(false)}>
                            &times;
                        </button>
                    </div>
                </div>
                <div className="sidebar-menu">
                    <button
                        className={activeTab === "overview" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/dashboard"); setMobileSidebarOpen(false); }}
                        title="Overview"
                    >
                        <Dashboard /> <span className="menu-text">Overview</span>
                    </button>
                    <button
                        className={activeTab === "analysis" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/analysis"); setMobileSidebarOpen(false); }}
                        title="Analysis"
                    >
                        <ChartIcon /> <span className="menu-text">Analysis</span>
                    </button>
                    <button
                        className={activeTab === "host-earnings" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/host-earnings"); setMobileSidebarOpen(false); }}
                        title="Host Earnings"
                    >
                        <AccountBalanceWallet /> <span className="menu-text">Host Earnings</span>
                    </button>
                    <button
                        className={activeTab === "users" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/users"); setMobileSidebarOpen(false); }}
                        title="User Moderation"
                    >
                        <People /> <span className="menu-text">User Moderation</span>
                    </button>
                    <button
                        className={activeTab === "host-requests" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/host-requests"); setMobileSidebarOpen(false); }}
                        title="Host Applications"
                    >
                        <AssignmentInd /> <span className="menu-text">Host Applications</span>
                        {pendingHostRequestsCount > 0 && (
                            <span className="sidebar-badge">{pendingHostRequestsCount}</span>
                        )}
                    </button>
                    <button
                        className={activeTab === "properties" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/properties"); setMobileSidebarOpen(false); }}
                        title="Property Approvals"
                    >
                        <HomeWork /> <span className="menu-text">Property Approvals</span>
                        {pendingPropertiesCount > 0 && (
                            <span className="sidebar-badge">{pendingPropertiesCount}</span>
                        )}
                    </button>
                    <button
                        className={activeTab === "bookings" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/bookings"); setMobileSidebarOpen(false); }}
                        title="Bookings & Refunds"
                    >
                        <ReceiptLong /> <span className="menu-text">Bookings & Refunds</span>
                    </button>
                    <button
                        className={activeTab === "coupons" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/coupons"); setMobileSidebarOpen(false); }}
                        title="Coupons"
                    >
                        <LocalOffer /> <span className="menu-text">Coupons</span>
                    </button>
                    <button
                        className={activeTab === "commission" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/commission"); setMobileSidebarOpen(false); }}
                        title="Commission Settings"
                    >
                        <Percent /> <span className="menu-text">Commission Settings</span>
                    </button>
                    <button
                        className={activeTab === "reviews" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/reviews"); setMobileSidebarOpen(false); }}
                        title="Reviews Moderation"
                    >
                        <RateReview /> <span className="menu-text">Reviews Moderation</span>
                    </button>
                    <button
                        className={activeTab === "reports" ? "menu-item active" : "menu-item"}
                        onClick={() => { navigate("/admin/reports"); setMobileSidebarOpen(false); }}
                        title="User Reports"
                    >
                        <Flag /> <span className="menu-text">User Reports</span>
                        {pendingReportsCount > 0 && (
                            <span className="sidebar-badge">{pendingReportsCount}</span>
                        )}
                    </button>
                    <button
                        className="menu-item"
                        onClick={() => { navigate("/chat"); setMobileSidebarOpen(false); }}
                        title="Messages"
                    >
                        <ChatBubbleOutline /> <span className="menu-text">Messages</span>
                    </button>
                    <button
                        className="menu-item"
                        onClick={() => { navigate("/notifications"); setMobileSidebarOpen(false); }}
                        title="Notifications"
                    >
                        <NotificationsNone /> <span className="menu-text">Notifications</span>
                        {unreadNotifsCount > 0 && (
                            <span className="sidebar-badge">{unreadNotifsCount}</span>
                        )}
                    </button>

                </div>

                <div className="sidebar-footer">
                    <button className="menu-item" onClick={() => navigate("/")} title="Back to Home" style={{ width: '100%', background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Home /> <span className="menu-text">Back to Home</span>
                    </button>
                    <div className="theme-toggle-wrapper" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 12px', marginBottom: '0px' }}>
                        <span className="menu-text" style={{ fontSize: '13px', fontWeight: '600', color: 'var(--secondary-text-color)' }}>Theme</span>
                        <ThemeToggle theme={theme} setTheme={setTheme} />
                    </div>
                </div>
            </div>

            {/* Dashboard Content Container */}
            <div className={`admin-content-pane ${!desktopSidebarOpen ? 'desktop-collapsed' : ''}`}>
                {/* Mobile Admin Header */}
                <div className="mobile-admin-header">
                    <button className="mobile-menu-btn" onClick={() => setMobileSidebarOpen(true)}>
                        <Menu />
                    </button>
                    <h3>Admin Panel</h3>
                </div>
                {/* 1. OVERVIEW VIEW */}
                {activeTab === "overview" && (
                    <div className="tab-view overview-tab">
                        <h1>Platform Overview</h1>

                        <div className="stat-cards-grid">
                            <StatCard title="Today's Revenue" value={stats.todayRevenue || 0} prefix="$" growth={growthStats.todayRevenue?.daily} period="vs yesterday" />
                            <StatCard title="Today's Bookings" value={stats.todayBookings || 0} growth={growthStats.todayBookings?.daily} period="vs yesterday" />
                            <StatCard title="Total Users" value={stats.totalUsers} growth={growthStats.users?.weekly} period="vs last week" />
                            <StatCard title="Total Hosts" value={stats.totalHosts} growth={growthStats.hosts?.weekly} period="vs last week" />
                            <StatCard title="Active Listings" value={stats.totalProperties} growth={growthStats.properties?.weekly} period="vs last week" />
                            <StatCard title="Pending Approvals" value={stats.pendingApprovals || 0} />
                            <StatCard title="Gross Revenue" value={stats.totalRevenue} prefix="$" growth={growthStats.revenue?.weekly} period="vs last week" />
                            <StatCard title="Net Income" value={stats.netIncome} prefix="$" growth={growthStats.netIncome?.weekly} period="vs last week" />
                        </div>

                        <div className="category-revenue-card">
                            <h3>Revenue by Property Category</h3>
                            <div className="category-list">
                                {[...categoryStats]
                                    .sort((a, b) => (b.value || 0) - (a.value || 0))
                                    .map(cat => {
                                        const percent = stats.totalRevenue > 0
                                            ? Math.min(100, Math.max(0, (cat.value / stats.totalRevenue) * 100))
                                            : 0;
                                        return (
                                            <div className="cat-item" key={cat.name}>
                                                <span className="cat-name">{cat.name}</span>
                                                <div className="progress-bar-bg">
                                                    <div className="progress-bar-fill" style={{ width: `${percent}%` }}></div>
                                                </div>
                                                <span className="cat-val">${Number(cat.value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. USER MODERATION VIEW */}
                {/* 2. USER MODERATION VIEW */}
                {activeTab === "users" && (
                    <div className="tab-view users-tab">
                        <h1>User Account Moderation</h1>


                        {/* Role Filter Tabs */}
                        <div className="role-filter-tabs desktop-only">
                            <button
                                className={roleFilter === "all" ? "filter-btn active" : "filter-btn"}
                                onClick={() => setRoleFilter("all")}
                            >
                                All
                            </button>
                            <button
                                className={roleFilter === "user" ? "filter-btn active" : "filter-btn"}
                                onClick={() => setRoleFilter("user")}
                            >
                                User
                            </button>
                            <button
                                className={roleFilter === "host" ? "filter-btn active" : "filter-btn"}
                                onClick={() => setRoleFilter("host")}
                            >
                                Host
                            </button>
                            <button
                                className={roleFilter === "admin" ? "filter-btn active" : "filter-btn"}
                                onClick={() => setRoleFilter("admin")}
                            >
                                Admin
                            </button>
                        </div>

                        {/* Mobile Role Filter Dropdown */}
                        <div className="mobile-status-filter-container mobile-only">
                            <div className="status-select-card">
                                <div className="select-label">
                                    <FilterList sx={{ fontSize: 18 }} />
                                    <span>Role</span>
                                </div>
                                <div className="select-input-wrapper">
                                    <select
                                        value={roleFilter}
                                        onChange={(e) => setRoleFilter(e.target.value)}
                                        className="status-dropdown-select"
                                    >
                                        <option value="all">All Roles ({users.length})</option>
                                        <option value="user">Regular Users</option>
                                        <option value="host">Hosts</option>
                                        <option value="admin">Admins</option>
                                    </select>
                                    <KeyboardArrowDown className="select-arrow-icon" />
                                </div>
                            </div>
                        </div>

                        <DataTable
                            columns={[
                                { 
                                    key: 'firstName', 
                                    label: 'Name', 
                                    sortable: true, 
                                    render: (u) => (
                                        <div className="user-name-cell">
                                            <strong>{u.firstName} {u.lastName}</strong>
                                            {u._id === user?._id && (
                                                <span className="current-user-tag">You</span>
                                            )}
                                        </div>
                                    ) 
                                },
                                { key: 'email', label: 'Email', sortable: true },
                                { 
                                    key: 'role', 
                                    label: 'Role', 
                                    sortable: true, 
                                    render: (u) => <span className={`status-badge-table ${u.role}`}>{u.role}</span> 
                                },
                                {
                                    key: 'actions',
                                    label: 'Role Actions',
                                    render: (u) => {
                                        if (u.role === 'admin') {
                                            return (
                                                <span className="self-role-tag" title="System Administrator (Configured in .env)">
                                                    Primary Administrator
                                                </span>
                                            );
                                        }

                                        const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email;

                                        return (
                                            <div className="table-actions user-role-actions">
                                                {u.role === 'host' ? (
                                                    <button 
                                                        className="role-action-btn demote-user-btn"
                                                        onClick={() => handleRoleChangeRequest(u._id, 'user', fullName, 'host')}
                                                        title="Convert role from Host to User"
                                                    >
                                                        Make User
                                                    </button>
                                                ) : (
                                                    <button 
                                                        className="role-action-btn make-host-btn"
                                                        onClick={() => handleRoleChangeRequest(u._id, 'host', fullName, 'user')}
                                                        title="Convert role from User to Host"
                                                    >
                                                        Make Host
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    }
                                },
                            ]}
                            data={users.filter((u) => roleFilter === 'all' || u.role === roleFilter)}
                            searchKeys={['firstName', 'lastName', 'email', 'role']}
                            pageSize={10}
                            emptyMessage="No users match your filter."
                        />
                    </div>
                )}

                {/* 3. PROPERTY APPROVALS VIEW */}
                {activeTab === "properties" && (
                    <div className="tab-view properties-tab">
                        <div className="tab-header-flex">
                            <div>
                                <h1>Property Listings Approval</h1>
                                <p className="tab-subtitle">Review, inspect, verify, and moderate property submissions from hosts.</p>
                            </div>
                            <div className="approval-stat-pills">
                                <span className="stat-pill total">Total: {properties.length}</span>
                                <span className={`stat-pill pending ${pendingPropertiesCount > 0 ? 'urgent' : ''}`}>
                                    Pending Review: {pendingPropertiesCount}
                                </span>
                                <span className="stat-pill approved">Approved: {approvedPropertiesCount}</span>
                            </div>
                        </div>

                        {/* Status Filter Tabs */}
                        <div className="role-filter-tabs property-filter-tabs desktop-only">
                            <button
                                className={propertyStatusFilter === 'all' ? 'filter-btn active' : 'filter-btn'}
                                onClick={() => setPropertyStatusFilter('all')}
                            >
                                All ({properties.length})
                            </button>
                            <button
                                className={propertyStatusFilter === 'pending' ? 'filter-btn active pending-tab-btn' : 'filter-btn pending-tab-btn'}
                                onClick={() => setPropertyStatusFilter('pending')}
                            >
                                Pending Review ({pendingPropertiesCount})
                            </button>
                            <button
                                className={propertyStatusFilter === 'approved' ? 'filter-btn active' : 'filter-btn'}
                                onClick={() => setPropertyStatusFilter('approved')}
                            >
                                Approved ({approvedPropertiesCount})
                            </button>
                            <button
                                className={propertyStatusFilter === 'paused' ? 'filter-btn active' : 'filter-btn'}
                                onClick={() => setPropertyStatusFilter('paused')}
                            >
                                Paused ({pausedPropertiesCount})
                            </button>
                            <button
                                className={propertyStatusFilter === 'rejected' ? 'filter-btn active' : 'filter-btn'}
                                onClick={() => setPropertyStatusFilter('rejected')}
                            >
                                Rejected ({rejectedPropertiesCount})
                            </button>
                            <button
                                className={propertyStatusFilter === 'suspended' ? 'filter-btn active' : 'filter-btn'}
                                onClick={() => setPropertyStatusFilter('suspended')}
                            >
                                Suspended ({suspendedPropertiesCount})
                            </button>
                        </div>

                        {/* Mobile Status Filter Dropdown */}
                        <div className="mobile-status-filter-container mobile-only">
                            <div className="status-select-card">
                                <div className="select-label">
                                    <FilterList sx={{ fontSize: 18 }} />
                                    <span>Status</span>
                                </div>
                                <div className="select-input-wrapper">
                                    <select
                                        value={propertyStatusFilter}
                                        onChange={(e) => setPropertyStatusFilter(e.target.value)}
                                        className="status-dropdown-select"
                                    >
                                        <option value="all">All Properties ({properties.length})</option>
                                        <option value="pending">Pending Review ({pendingPropertiesCount})</option>
                                        <option value="approved">Approved ({approvedPropertiesCount})</option>
                                        <option value="paused">Paused ({pausedPropertiesCount})</option>
                                        <option value="rejected">Rejected ({rejectedPropertiesCount})</option>
                                        <option value="suspended">Suspended ({suspendedPropertiesCount})</option>
                                    </select>
                                    <KeyboardArrowDown className="select-arrow-icon" />
                                </div>
                            </div>
                        </div>

                        <DataTable
                            columns={[
                                { 
                                    key: 'title', 
                                    label: 'Property', 
                                    sortable: true, 
                                    render: (p) => (
                                        <div 
                                            className="property-cell" 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/properties/${p._id}`);
                                            }}
                                            title="Click to view live property page"
                                        >
                                            <div className="property-thumb-container">
                                                <img 
                                                    src={resolveImageUrl(p.listingPhotoPaths?.[0], '/assets/default.jpg')} 
                                                    alt={p.title} 
                                                    className="property-table-thumb"
                                                    onError={(e) => { e.target.onerror = null; e.target.src = '/assets/default.jpg'; }}
                                                />
                                            </div>
                                            <div className="property-info-meta">
                                                <span className="property-title-text">
                                                    {p.title}
                                                </span>
                                                <div className="property-tags">
                                                    <span className="property-category-tag">{p.category}</span>
                                                    <span className="property-type-tag">{p.type}</span>
                                                    <span className="property-id-tag">#{p._id ? p._id.toString().slice(-6).toUpperCase() : ''}</span>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                },
                                { 
                                    key: 'city', 
                                    label: 'Location', 
                                    sortable: true, 
                                    render: (p) => (
                                        <div className="location-cell">
                                            <span className="location-main">{p.city || 'Unknown City'}</span>
                                            <span className="location-sub">
                                                {[p.province, p.country].filter(Boolean).join(', ') || 'N/A'}
                                            </span>
                                        </div>
                                    ) 
                                },
                                { 
                                    key: 'creator.firstName', 
                                    label: 'Owner / Host', 
                                    sortable: true, 
                                    render: (p) => {
                                        const hostName = [p.creator?.firstName, p.creator?.lastName].filter(Boolean).join(' ') || 'Property Host';
                                        const initial = (p.creator?.firstName?.[0] || 'H').toUpperCase();
                                        return (
                                            <div className="owner-cell">
                                                {p.creator?.profileImagePath ? (
                                                    <img 
                                                        src={resolveImageUrl(p.creator.profileImagePath, '/assets/default.jpg')} 
                                                        alt={hostName} 
                                                        className="owner-table-avatar"
                                                        onError={(e) => { e.target.onerror = null; e.target.src = '/assets/default.jpg'; }}
                                                    />
                                                ) : (
                                                    <div className="owner-avatar-fallback">
                                                        {initial}
                                                    </div>
                                                )}
                                                <div className="owner-text">
                                                    <div className="owner-name-row">
                                                        <span className="owner-name">{hostName}</span>
                                                        {p.creator?.isVerified && (
                                                            <span className="verified-host-tag" title="Verified Host">Verified</span>
                                                        )}
                                                    </div>
                                                    {p.creator?.email && (
                                                        <span className="owner-email">{p.creator.email}</span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    }
                                },
                                { 
                                    key: 'price', 
                                    label: 'Pricing', 
                                    sortable: true, 
                                    render: (p) => (
                                        <div className="pricing-cell">
                                            <span className="price-amount">${Number(p.price || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                            <span className="price-period">/ night</span>
                                        </div>
                                    ) 
                                },
                                { 
                                    key: 'isApproved', 
                                    label: 'Status', 
                                    sortable: true, 
                                    render: (p) => {
                                        const status = p.isApproved || 'pending';
                                        return (
                                            <span className={`status-badge-table ${status}`}>
                                                {status.toUpperCase()}
                                            </span>
                                        );
                                    }
                                },
                                { 
                                    key: 'isFeatured', 
                                    label: 'Featured', 
                                    sortable: true, 
                                    render: (p) => (
                                        <button 
                                            className="feature-toggle-icon" 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                toggleFeatured(p._id);
                                            }}
                                            title={p.isFeatured ? "Featured property (click to remove)" : "Click to mark as featured"}
                                        >
                                            {p.isFeatured ? <Star sx={{ color: "#f59e0b" }} /> : <StarBorder />}
                                        </button>
                                    ) 
                                },
                                { 
                                    key: 'actions', 
                                    label: 'Actions', 
                                    render: (p) => {
                                        const status = p.isApproved || 'pending';
                                        return (
                                            <div className="table-actions" onClick={(e) => e.stopPropagation()}>
                                                {status === "pending" && (
                                                    <>
                                                        <button 
                                                            className="approve-action-btn" 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                approveListing(p._id, "approved");
                                                            }}
                                                        >
                                                            Approve
                                                        </button>
                                                        <button 
                                                            className="reject-action-btn" 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                approveListing(p._id, "rejected");
                                                            }}
                                                        >
                                                            Reject
                                                        </button>
                                                    </>
                                                )}
                                                {status === "approved" && (
                                                    <>
                                                        <button 
                                                            className="pause-action-btn" 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                approveListing(p._id, "paused");
                                                            }}
                                                        >
                                                            Pause
                                                        </button>
                                                        <button 
                                                            className="suspend-action-btn" 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                approveListing(p._id, "suspended");
                                                            }}
                                                        >
                                                            Suspend
                                                        </button>
                                                    </>
                                                )}
                                                {status === "paused" && (
                                                    <button 
                                                        className="approve-action-btn" 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            approveListing(p._id, "approved");
                                                        }}
                                                    >
                                                        Start
                                                    </button>
                                                )}
                                                {status === "rejected" && (
                                                    <button 
                                                        className="approve-action-btn" 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            approveListing(p._id, "approved");
                                                        }}
                                                    >
                                                        Re-approve
                                                    </button>
                                                )}
                                                {status === "suspended" && (
                                                    <button 
                                                        className="approve-action-btn" 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            approveListing(p._id, "approved");
                                                        }}
                                                    >
                                                        Reactivate
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    }
                                }
                            ]}
                            data={filteredProperties}
                            searchKeys={['title', 'city', 'province', 'country', 'creator.firstName', 'creator.lastName', 'creator.email', 'category', 'type', 'isApproved']}
                            pageSize={10}
                            emptyMessage={propertyStatusFilter === 'all' ? "No property listings found." : `No listings with status "${propertyStatusFilter}".`}
                            onRowClick={(p) => navigate(`/properties/${p._id}`)}
                        />
                    </div>
                )}

                {/* 4. BOOKINGS VIEW */}
                {activeTab === "bookings" && (
                    <div className="tab-view bookings-tab">
                        <h1>Bookings & Dispute Refunds</h1>

                        {/* Status Filter Tabs */}
                        <div className="booking-filter-tabs desktop-only">
                            <button
                                className={bookingStatusFilter === "all" ? "filter-btn active" : "filter-btn"}
                                onClick={() => setBookingStatusFilter("all")}
                            >
                                All Bookings ({bookingCounts.all})
                            </button>
                            <button
                                className={bookingStatusFilter === "upcoming" ? "filter-btn active" : "filter-btn"}
                                onClick={() => setBookingStatusFilter("upcoming")}
                            >
                                Upcoming ({bookingCounts.upcoming})
                            </button>
                            <button
                                className={bookingStatusFilter === "pending" ? "filter-btn active pending-tab-btn" : "filter-btn pending-tab-btn"}
                                onClick={() => setBookingStatusFilter("pending")}
                            >
                                Pending ({bookingCounts.pending})
                            </button>
                            <button
                                className={bookingStatusFilter === "completed" ? "filter-btn active" : "filter-btn"}
                                onClick={() => setBookingStatusFilter("completed")}
                            >
                                Completed ({bookingCounts.completed})
                            </button>
                            <button
                                className={bookingStatusFilter === "cancelled" ? "filter-btn active" : "filter-btn"}
                                onClick={() => setBookingStatusFilter("cancelled")}
                            >
                                Cancelled / Rejected ({bookingCounts.cancelled})
                            </button>
                        </div>

                        {/* Mobile Status Filter Dropdown */}
                        <div className="mobile-status-filter-container mobile-only">
                            <div className="status-select-card">
                                <div className="select-label">
                                    <FilterList sx={{ fontSize: 18 }} />
                                    <span>Status</span>
                                </div>
                                <div className="select-input-wrapper">
                                    <select
                                        value={bookingStatusFilter}
                                        onChange={(e) => setBookingStatusFilter(e.target.value)}
                                        className="status-dropdown-select"
                                    >
                                        <option value="all">All Bookings ({bookingCounts.all})</option>
                                        <option value="upcoming">Upcoming ({bookingCounts.upcoming})</option>
                                        <option value="pending">Pending ({bookingCounts.pending})</option>
                                        <option value="completed">Completed ({bookingCounts.completed})</option>
                                        <option value="cancelled">Cancelled / Rejected ({bookingCounts.cancelled})</option>
                                    </select>
                                    <KeyboardArrowDown className="select-arrow-icon" />
                                </div>
                            </div>
                        </div>

                        <DataTable
                            columns={[
                                { 
                                    key: 'invoiceRef', 
                                    label: 'Booking Ref', 
                                    sortable: true, 
                                    render: (b) => <strong className="booking-ref-badge">{b.invoiceRef || (`INV-${b._id.toString().substr(-6).toUpperCase()}`)}</strong> 
                                },
                                { 
                                    key: 'listingId.title', 
                                    label: 'Property', 
                                    sortable: true, 
                                    render: (b) => {
                                        const nights = calculateBookingNights(b);
                                        const s = b.startDate ? new Date(b.startDate) : null;
                                        let e = b.endDate ? new Date(b.endDate) : null;
                                        if (s && e && !isNaN(s.getTime()) && !isNaN(e.getTime()) && e <= s) {
                                            e = new Date(s.getTime() + 86400000);
                                        }
                                        const startDateStr = formatDateDDMMYYYY(s);
                                        const endDateStr = formatDateDDMMYYYY(e);
                                        return (
                                            <div className="booking-property-cell">
                                                <strong className="booking-property-title">{b.listingId?.title || 'Property Stay'}</strong>
                                                <small className="booking-stay-dates">
                                                    {startDateStr} - {endDateStr} ({nights} {nights > 1 ? 'nights' : 'night'})
                                                </small>
                                            </div>
                                        );
                                    }
                                },
                                { 
                                    key: 'customerId.firstName', 
                                    label: 'Guest', 
                                    sortable: true, 
                                    render: (b) => <span className="booking-guest-name">{`${b.customerId?.firstName || ''} ${b.customerId?.lastName || ''}`.trim() || 'Guest'}</span> 
                                },
                                { 
                                    key: 'hostId.firstName', 
                                    label: 'Host', 
                                    sortable: true, 
                                    render: (b) => <span className="booking-host-name">{`${b.hostId?.firstName || ''} ${b.hostId?.lastName || ''}`.trim() || 'Host'}</span> 
                                },
                                { 
                                    key: 'totalPrice', 
                                    label: 'Total Paid', 
                                    sortable: true, 
                                    render: (b) => <span className="booking-total-price">${Number(b.totalPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> 
                                },
                                { 
                                    key: 'status', 
                                    label: 'Status', 
                                    sortable: true, 
                                    render: (b) => <span className={`status-badge-table ${b.status}`}>{b.status}</span> 
                                },
                                { 
                                    key: 'actions', 
                                    label: 'Actions', 
                                    render: (b) => (
                                        <div className="table-actions">
                                            <button
                                                className="table-action-btn invoice-btn"
                                                style={{ background: "var(--primary-color, #22c55e)", color: "white", padding: "6px 14px", border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "12px", fontWeight: "600", display: "inline-flex", alignItems: "center", gap: "5px", whiteSpace: "nowrap" }}
                                                onClick={() => openAuthenticatedPdf(`/bookings/${b._id}/invoice`).catch(err => {
                                                    console.error(err);
                                                    dispatch(setToast({ message: "Unable to open invoice. Payment may not be completed yet.", type: "error" }));
                                                })}
                                                title="View / Download Invoice"
                                            >
                                                <Receipt sx={{ fontSize: 14 }} /> Invoice
                                            </button>
                                        </div>
                                    )
                                }
                            ]}
                            data={filteredBookings}
                            searchKeys={['listingId.title', 'customerId.firstName', 'customerId.lastName', 'hostId.firstName', 'hostId.lastName', 'status']}
                            pageSize={10}
                            emptyMessage={bookingStatusFilter === 'all' ? "No bookings found." : `No bookings with status "${bookingStatusFilter}".`}
                        />
                    </div>
                )}

                {/* 6. COUPONS VIEW */}
                {activeTab === "coupons" && (
                    <div className="tab-view coupons-tab">
                        <h1>Coupon Codes & Discounts</h1>
                        
                        <div className="coupons-stack-vertical" style={{ display: 'flex', flexDirection: 'column', gap: '30px', marginBottom: '30px' }}>
                            <div className="card-inner create-coupon-card" style={{ padding: '24px', borderRadius: '16px', background: 'var(--card-bg, #fff)', border: '1px solid var(--border-color, #edf2f7)', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                                <h3>Create New Coupon</h3>
                                <form onSubmit={handleCreateCoupon} className="create-coupon-form" style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '16px' }}>
                                    <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: '600' }}>Coupon Code</label>
                                        <input
                                            type="text"
                                            required
                                            value={couponCode}
                                            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                            placeholder="e.g. WELCOME20"
                                            style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)' }}
                                        />
                                    </div>
                                    <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: '600' }}>Discount Type</label>
                                        <select
                                            value={couponDiscountType}
                                            onChange={(e) => setCouponDiscountType(e.target.value)}
                                            style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)' }}
                                        >
                                            <option value="percentage">Percentage (%)</option>
                                            <option value="flat">Flat Amount ($)</option>
                                        </select>
                                    </div>
                                    <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: '600' }}>Discount Value</label>
                                        <input
                                            type="number"
                                            required
                                            value={couponDiscountValue}
                                            onChange={(e) => setCouponDiscountValue(e.target.value)}
                                            placeholder="e.g. 10"
                                            style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)' }}
                                        />
                                    </div>
                                    <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: '600' }}>Start Date</label>
                                        <input
                                            type="date"
                                            required
                                            value={couponStartDate}
                                            onChange={(e) => setCouponStartDate(e.target.value)}
                                            style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)' }}
                                        />
                                    </div>
                                    <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: '600' }}>End Date</label>
                                        <input
                                            type="date"
                                            required
                                            value={couponEndDate}
                                            onChange={(e) => setCouponEndDate(e.target.value)}
                                            style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)' }}
                                        />
                                    </div>
                                    <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: '600' }}>Coupon Quantity (1 - 100)</label>
                                        <input
                                            type="number"
                                            min="1"
                                            max="100"
                                            value={couponUsageLimit}
                                            onChange={(e) => setCouponUsageLimit(e.target.value)}
                                            placeholder="1 - 100 (Max 100)"
                                            style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)' }}
                                        />
                                    </div>
                                    <div className="coupon-form-actions" style={{ display: 'flex', justifyContent: 'flex-end', width: '100%', marginTop: '4px' }}>
                                        <button type="submit" className="action-submit-btn coupon-submit-btn" style={{ padding: '12px 24px', background: 'var(--primary-color, #22c55e)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', transition: 'all 0.2s', alignSelf: 'flex-end' }}>
                                            Generate Coupon
                                        </button>
                                    </div>
                                </form>
                            </div>

                            <div style={{ background: 'var(--card-bg, #fff)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-color, #edf2f7)', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                                <h3>All Coupon Codes</h3>
                                <DataTable
                                    columns={[
                                        { key: 'code', label: 'Code', sortable: true, render: (c) => <strong>{c.code}</strong> },
                                        { key: 'discountValue', label: 'Discount', sortable: true, render: (c) => c.discountType === 'percentage' ? `${c.discountValue}%` : `$${c.discountValue}` },
                                        { key: 'usageCount', label: 'Qty / Used', sortable: true, render: (c) => `${c.usageCount} / ${c.usageLimit || '∞'}` },
                                        { key: 'startDate', label: 'Duration', sortable: true, render: (c) => `${formatDateDDMMYYYY(c.startDate)} - ${formatDateDDMMYYYY(c.endDate)}` },
                                        { key: 'isActive', label: 'Status', sortable: true, render: (c) => {
                                            const now = new Date();
                                            const parseLocalDay = (val, endOfDay) => {
                                                if (!val) return null;
                                                const iso = new Date(val).toISOString().slice(0, 10);
                                                const [y, m, d] = iso.split('-').map(Number);
                                                return endOfDay
                                                    ? new Date(y, m - 1, d, 23, 59, 59, 999)
                                                    : new Date(y, m - 1, d, 0, 0, 0, 0);
                                            };
                                            const startDay = parseLocalDay(c.startDate, false);
                                            const endDay = parseLocalDay(c.endDate, true);
                                            const isExpired = Boolean(endDay && endDay < now);
                                            const isNotStarted = Boolean(startDay && startDay > now);
                                            const isLimitFilled = c.usageLimit !== null && c.usageLimit !== undefined && (c.usageCount || 0) >= c.usageLimit;

                                            let label = 'Active';
                                            let badgeClass = 'active-coupon';
                                            if (isExpired) {
                                                label = 'Expired';
                                                badgeClass = 'inactive-coupon';
                                            } else if (isLimitFilled) {
                                                label = 'Limit Reached';
                                                badgeClass = 'inactive-coupon';
                                            } else if (!c.isActive) {
                                                label = 'Inactive';
                                                badgeClass = 'inactive-coupon';
                                            } else if (isNotStarted) {
                                                label = 'Scheduled';
                                                badgeClass = 'scheduled-coupon';
                                            }

                                            return (
                                                <span className={`status-badge-table ${badgeClass}`}>
                                                    {label}
                                                </span>
                                            );
                                        }},
                                        { key: 'actions', label: 'Actions', render: (c) => (
                                            <div className="table-actions" style={{ display: 'flex', justifyContent: 'flex-end', width: '100%', gap: '6px' }}>
                                                <button 
                                                    className="edit-coupon-btn" 
                                                    style={{ padding: '6px 12px', fontSize: '12px', background: 'var(--primary-color, #22c55e)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }} 
                                                    onClick={() => handleOpenEditCoupon(c)}
                                                    title="Edit coupon"
                                                >
                                                    <Edit sx={{ fontSize: 13 }} /> Edit
                                                </button>
                                                <button 
                                                    className="reject-action-btn" 
                                                    style={{ padding: '6px 12px', fontSize: '12px', background: '#fee2e2', color: '#ef4444', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }} 
                                                    onClick={() => handleDeleteCoupon(c._id)}
                                                    title="Delete coupon"
                                                >
                                                    <Delete sx={{ fontSize: 13 }} /> Delete
                                                </button>
                                            </div>
                                        )}
                                    ]}
                                    data={coupons}
                                    searchKeys={['code', 'discountType']}
                                    pageSize={5}
                                    emptyMessage="No coupon codes defined."
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* 7. COMMISSION VIEW */}
                {activeTab === "commission" && (
                    <div className="tab-view commission-tab">
                        <h1>Commission Fees Configuration</h1>
                        <p className="subtitle" style={{ color: 'var(--secondary-text-color)', marginBottom: '30px' }}>Adjust fee rates effective from now onward. Existing reservations keep the rates active when they were booked.</p>

                        <div className="card-inner" style={{ padding: '28px', borderRadius: '16px', background: 'var(--card-bg, #fff)', border: '1px solid var(--border-color, #edf2f7)', maxWidth: '600px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                            <h3>Platform Fee Structure</h3>
                            <form onSubmit={handleUpdateSettings} style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '20px' }}>
                                <div className="form-group" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <label style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-color)' }}>Platform Booking Fee</label>
                                        <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--secondary-text-color)' }}>Charged to the guest on checkout transactions.</p>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <input
                                            type="number"
                                            required
                                            min="0"
                                            max="100"
                                            step="0.1"
                                            value={platformFeePercent}
                                            onChange={(e) => setPlatformFeePercent(e.target.value)}
                                            style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)', width: '80px', textAlign: 'right', fontWeight: '600' }}
                                        />
                                        <span style={{ fontWeight: '600' }}>%</span>
                                    </div>
                                </div>

                                <div className="form-group" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <label style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-color)' }}>Host Service Payout Fee</label>
                                        <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--secondary-text-color)' }}>Deducted from the host's gross payout earnings.</p>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <input
                                            type="number"
                                            required
                                            min="0"
                                            max="100"
                                            step="0.1"
                                            value={hostFeePercent}
                                            onChange={(e) => setHostFeePercent(e.target.value)}
                                            style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)', width: '80px', textAlign: 'right', fontWeight: '600' }}
                                        />
                                        <span style={{ fontWeight: '600' }}>%</span>
                                    </div>
                                </div>

                                <div className="form-group" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <label style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-color)' }}>Guest Transaction Tax</label>
                                        <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--secondary-text-color)' }}>Additional VAT or sales tax applied during checkout.</p>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <input
                                            type="number"
                                            required
                                            min="0"
                                            max="100"
                                            step="0.1"
                                            value={guestFeePercent}
                                            onChange={(e) => setGuestFeePercent(e.target.value)}
                                            style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)', width: '80px', textAlign: 'right', fontWeight: '600' }}
                                        />
                                        <span style={{ fontWeight: '600' }}>%</span>
                                    </div>
                                </div>

                                <button type="submit" className="action-submit-btn" style={{ padding: '14px', background: 'var(--primary-color, #22c55e)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '14px', marginTop: '10px' }}>
                                    Save Changes
                                </button>
                            </form>

                            {feeHistory.length > 0 && (
                                <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--border-color, #edf2f7)' }}>
                                    <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 700, color: 'var(--text-color)' }}>
                                        Rate Schedule History
                                    </h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        {[...feeHistory]
                                            .sort((a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom))
                                            .map((entry, idx) => (
                                                <div
                                                    key={entry._id || idx}
                                                    style={{
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center',
                                                        flexWrap: 'wrap',
                                                        gap: '8px',
                                                        padding: '10px 12px',
                                                        borderRadius: '10px',
                                                        background: 'var(--input-bg, #f8fafc)',
                                                        border: '1px solid var(--border-color, #e2e8f0)',
                                                        fontSize: '12.5px',
                                                    }}
                                                >
                                                    <span style={{ fontWeight: 700, color: idx === 0 ? 'var(--primary-color, #22c55e)' : 'var(--secondary-text-color)' }}>
                                                        {idx === 0 ? 'Active from ' : 'Effective from '}
                                                        {formatDateTimeDDMMYYYY(entry.effectiveFrom)}
                                                    </span>
                                                    <span style={{ color: 'var(--text-color)', fontWeight: 600 }}>
                                                        Platform: {entry.platformFeePercent}% · Host: {entry.hostFeePercent}% · Guest: {entry.guestFeePercent}%
                                                    </span>
                                                </div>
                                            ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 8. REVIEWS VIEW */}
                {activeTab === "reviews" && (
                    <div className="tab-view reviews-tab">
                        <h1>Reviews Moderation</h1>
                        <p className="subtitle" style={{ color: 'var(--secondary-text-color)', marginBottom: '30px' }}>Moderate and delete listings reviews/ratings from comment sections.</p>

                        <DataTable
                            columns={[
                                { key: 'customerId.firstName', label: 'Reviewer', sortable: true, render: (r) => (
                                    <div>
                                        <strong>{r.customerId?.firstName} {r.customerId?.lastName}</strong>
                                        <br />
                                        <small style={{ color: 'var(--secondary-text-color)' }}>{r.customerId?.email}</small>
                                    </div>
                                )},
                                { key: 'listingId.title', label: 'Listing Target', sortable: true, render: (r) => r.listingId?.title || '-' },
                                { key: 'rating', label: 'Rating', sortable: true, render: (r) => (
                                    <span className="rating-stars">
                                        <Star sx={{ fontSize: 16, verticalAlign: 'middle', marginRight: '2px' }} />
                                        {r.rating} / 5
                                    </span>
                                )},
                                { key: 'comment', label: 'Comment Details', render: (r) => {
                                    const text = r.comment || '';
                                    const isTruncated = text.length > 50;
                                    const displayComment = isTruncated ? `${text.substring(0, 50).trim()}...` : text;
                                    return (
                                        <div style={{ maxWidth: '280px', lineHeight: 1.4 }}>
                                            <span 
                                                style={{ 
                                                    display: 'block', 
                                                    overflow: 'hidden', 
                                                    textOverflow: 'ellipsis', 
                                                    whiteSpace: 'nowrap',
                                                    color: 'var(--text-color)' 
                                                }} 
                                                title={text}
                                            >
                                                "{displayComment}"
                                            </span>
                                        </div>
                                    );
                                }},
                                { key: 'createdAt', label: 'Date', sortable: true, render: (r) => formatDateDDMMYYYY(r.createdAt) },
                                { key: 'actions', label: 'Actions', render: (r) => (
                                    <div className="table-actions">
                                        <button 
                                            className="table-action-btn view-btn" 
                                            style={{ background: 'var(--brand-green, #22c55e)', color: 'white', border: 'none', borderRadius: '6px', padding: '6px 14px', cursor: 'pointer', fontSize: '12px', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '4px' }} 
                                            onClick={() => setViewReview(r)}
                                            title="View full review"
                                        >
                                            <Visibility sx={{ fontSize: 13 }} /> View
                                        </button>
                                    </div>
                                )}
                            ]}
                            data={reviews}
                            searchKeys={['comment', 'customerId.firstName', 'customerId.lastName', 'listingId.title']}
                            pageSize={10}
                            emptyMessage="No guest reviews available."
                        />
                    </div>
                )}

                {/* 9. REPORTS VIEW */}
                {activeTab === "reports" && (
                    <div className="tab-view reports-tab">
                        <h1>User Moderation Flags & Reports</h1>
                        <p className="subtitle" style={{ color: 'var(--secondary-text-color)', marginBottom: '30px' }}>Review user flags against properties or content violating platform safety codes.</p>

                        <DataTable
                            columns={[
                                { key: 'reporterId.firstName', label: 'Reporter', sortable: true, render: (rep) => (
                                    <div>
                                        <strong>{rep.reporterId?.firstName} {rep.reporterId?.lastName}</strong>
                                        <br />
                                        <small style={{ color: 'var(--secondary-text-color)' }}>{rep.reporterId?.email}</small>
                                    </div>
                                )},
                                { key: 'targetType', label: 'Target Type', sortable: true, render: (rep) => <span style={{ textTransform: 'capitalize', fontWeight: '600' }}>{rep.targetType}</span> },
                                { key: 'reason', label: 'Reason Category', sortable: true, render: (rep) => <strong>{rep.reason}</strong> },
                                { key: 'description', label: 'Flag description', render: (rep) => (
                                    <div className="cell-text-wrap" style={{ maxWidth: '250px' }}>
                                        {rep.description || 'No description provided.'}
                                    </div>
                                )},
                                { key: 'screenshot', label: 'Screenshot', render: (rep) => {
                                    if (!rep.imagePath) return <span style={{ color: 'var(--secondary-text-color)' }}>No Image</span>;
                                    const imgUrl = rep.imagePath.startsWith('http') ? rep.imagePath : `${BACKEND_BASE_URL}/${rep.imagePath.replace(/^public[/\\]/, '')}`;
                                    return (
                                        <a href={imgUrl} target="_blank" rel="noopener noreferrer">
                                            <img
                                                src={imgUrl}
                                                alt="Screenshot"
                                                style={{ width: '60px', height: '40px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--border-color)', cursor: 'pointer' }}
                                            />
                                        </a>
                                    );
                                }},
                                { key: 'status', label: 'Resolution', sortable: true, render: (rep) => (
                                    <span className={`status-badge-table ${rep.status}`}>
                                        {rep.status.toUpperCase()}
                                    </span>
                                )},
                                { key: 'createdAt', label: 'Reported On', sortable: true, render: (rep) => formatDateDDMMYYYY(rep.createdAt) },
                                { key: 'actions', label: 'Actions', render: (rep) => (
                                    <div className="table-actions">
                                        {rep.status === 'pending' ? (
                                            <>
                                                <button className="primary" onClick={() => handleResolveReport(rep._id, 'resolved', rep.targetId)}>
                                                    Suspend Target
                                                </button>
                                                <button style={{ padding: '6px 12px', fontSize: '12px', background: '#eaeaea', border: 'none', borderRadius: '6px', cursor: 'pointer' }} onClick={() => handleResolveReport(rep._id, 'dismissed')}>
                                                    Dismiss
                                                </button>
                                            </>
                                        ) : (
                                            <span style={{ color: 'var(--secondary-text-color)', fontSize: '12px' }}>Resolved</span>
                                        )}
                                    </div>
                                )}
                            ]}
                            data={reports}
                            searchKeys={['reason', 'description', 'targetType', 'reporterId.firstName', 'reporterId.lastName']}
                            pageSize={10}
                            emptyMessage="No safety reports flagged."
                        />
                    </div>
                )}

                {/* 10. HOST REQUESTS VIEW */}
                {activeTab === "host-requests" && (
                    <div className="tab-view host-requests-tab">
                        <h1>Host Applications</h1>
                        <p className="subtitle" style={{ color: 'var(--secondary-text-color)', marginBottom: '30px' }}>Approve or reject requests from users applying to host listings.</p>
                        <DataTable
                            columns={[
                                { key: 'firstName', label: 'Name', sortable: true, render: (r) => <strong>{r.firstName} {r.lastName}</strong> },
                                { key: 'email', label: 'Email', sortable: true },
                                { key: 'phone', label: 'Phone', render: (r) => r.phone || '-' },
                                { key: 'bio', label: 'Bio / Experience', render: (r) => <div style={{ maxWidth: '250px', fontSize: '13px' }}>{r.bio || 'No details provided.'}</div> },
                                { key: 'actions', label: 'Actions', render: (r) => (
                                    <div className="table-actions">
                                        <button className="approve-action-btn" style={{ background: '#dcfce7', color: '#16a34a', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 600, marginRight: '8px' }} onClick={() => handleApproveHost(r._id)}>Approve</button>
                                        <button className="reject-action-btn" style={{ background: '#fee2e2', color: '#ef4444', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 600 }} onClick={() => handleRejectHost(r._id)}>Reject</button>
                                    </div>
                                )}
                            ]}
                            data={hostRequests}
                            searchKeys={['firstName', 'lastName', 'email', 'bio']}
                            pageSize={10}
                            emptyMessage="No pending host applications."
                        />
                    </div>
                )}

                {/* 11. HOST EARNINGS & NET INCOME VIEW */}
                {activeTab === "host-earnings" && (() => {
                    const totalGross = hostEarnings.reduce((s, h) => s + Number(h.grossRevenue || 0), 0);
                    const totalTax = hostEarnings.reduce((s, h) => s + Number(h.totalTax || 0), 0);
                    const totalPlatform = hostEarnings.reduce((s, h) => s + Number(h.totalPlatformFee || 0), 0);
                    const totalExtra = hostEarnings.reduce((s, h) => s + Number(h.totalOtherCharges || 0), 0);
                    const totalDeductions = totalTax + totalPlatform + totalExtra;
                    const totalNet = hostEarnings.reduce((s, h) => s + Number(h.netIncome || 0), 0);

                    const query = hostEarningsSearch.trim().toLowerCase();
                    const filteredHosts = hostEarnings
                        .filter((h) => {
                            if (!query) return true;
                            const name = `${h.firstName || ''} ${h.lastName || ''}`.toLowerCase();
                            const email = (h.email || '').toLowerCase();
                            return name.includes(query) || email.includes(query);
                        })
                        .sort((a, b) => {
                            if (hostEarningsSort === 'net-desc') return (b.netIncome || 0) - (a.netIncome || 0);
                            if (hostEarningsSort === 'gross-desc') return (b.grossRevenue || 0) - (a.grossRevenue || 0);
                            if (hostEarningsSort === 'bookings-desc') return (b.totalBookings || 0) - (a.totalBookings || 0);
                            if (hostEarningsSort === 'name-asc') return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
                            return 0;
                        });

                    return (
                        <div className="tab-view host-earnings-tab">
                            <div className="tab-header-flex">
                                <div>
                                    <h1>Host Earnings</h1>
                                    <p className="tab-subtitle">Check each host's net income after platform fee, GST tax, and extra charges.</p>
                                </div>
                            </div>

                            <div className="host-earnings-summary-grid">
                                <div className="summary-kpi-card">
                                    <span className="kpi-label">Gross Bookings</span>
                                    <span className="kpi-value">{formatHostAmount(totalGross)}</span>
                                    <span className="kpi-sub">Total guest payments</span>
                                </div>
                                <div className="summary-kpi-card deduction-highlight">
                                    <span className="kpi-label">Tax &amp; Fee Deductions</span>
                                    <span className="kpi-value">{formatHostAmount(totalDeductions, true)}</span>
                                    <span className="kpi-sub">Tax {formatHostAmount(totalTax)} · Fees {formatHostAmount(totalPlatform + totalExtra)}</span>
                                </div>
                                <div className="summary-kpi-card net-highlight">
                                    <span className="kpi-label">Net Host Income</span>
                                    <span className="kpi-value">{formatHostAmount(totalNet)}</span>
                                    <span className="kpi-sub">After all taxes &amp; charges</span>
                                </div>
                                <div className="summary-kpi-card">
                                    <span className="kpi-label">Active Hosts</span>
                                    <span className="kpi-value">{hostEarnings.length}</span>
                                    <span className="kpi-sub">{hostEarnings.reduce((s, h) => s + (h.totalBookings || 0), 0)} total bookings</span>
                                </div>
                            </div>

                            <div className="host-earnings-toolbar">
                                <div className="toolbar-search">
                                    <Search />
                                    <input
                                        type="text"
                                        placeholder="Search host by name or email..."
                                        value={hostEarningsSearch}
                                        onChange={(e) => setHostEarningsSearch(e.target.value)}
                                    />
                                </div>
                                <div className="toolbar-controls">
                                    <span className="host-count-pill">
                                        Showing {filteredHosts.length} of {hostEarnings.length} hosts
                                    </span>
                                    <select
                                        value={hostEarningsSort}
                                        onChange={(e) => setHostEarningsSort(e.target.value)}
                                        aria-label="Sort hosts"
                                    >
                                        <option value="net-desc">Sort: Highest Net Income</option>
                                        <option value="gross-desc">Sort: Highest Gross</option>
                                        <option value="bookings-desc">Sort: Most Bookings</option>
                                        <option value="name-asc">Sort: Host Name (A–Z)</option>
                                    </select>
                                </div>
                            </div>

                            {filteredHosts.length > 0 ? (
                                <>
                                    {/* Desktop / Large Screen Table View */}
                                    <div className="host-earnings-table-desktop">
                                        <div className="host-earnings-table-scroll">
                                            <table className="host-earnings-table">
                                                <thead>
                                                    <tr>
                                                        <th>Host</th>
                                                        <th>Properties / Bookings</th>
                                                        <th>Gross Revenue</th>
                                                        <th>Tax (GST)</th>
                                                        <th>Platform Fee</th>
                                                        <th>Extra Charges</th>
                                                        <th>Net Income</th>
                                                        <th style={{ textAlign: 'right' }}>Bookings</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {filteredHosts.map((h) => {
                                                        const name = `${h.firstName || ''} ${h.lastName || ''}`.trim() || 'Property Host';
                                                        const initial = (h.firstName?.[0] || 'H').toUpperCase();
                                                        return (
                                                            <tr key={h.hostId}>
                                                                <td>
                                                                    <div className="table-host-cell">
                                                                        {h.profileImagePath ? (
                                                                            <img
                                                                                src={resolveImageUrl(h.profileImagePath, '/assets/default.jpg')}
                                                                                alt={name}
                                                                                className="table-host-avatar"
                                                                                onError={(e) => { e.target.onerror = null; e.target.src = '/assets/default.jpg'; }}
                                                                            />
                                                                        ) : (
                                                                            <div className="table-host-initials">{initial}</div>
                                                                        )}
                                                                        <div className="table-host-meta">
                                                                            <div className="table-host-name-row">
                                                                                <strong>{name}</strong>
                                                                                {h.isVerified && <span className="verified-host-tag">Verified</span>}
                                                                            </div>
                                                                            {h.email && <span className="table-host-email">{h.email}</span>}
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <strong>{h.totalBookings}</strong> bookings
                                                                    <div style={{ fontSize: '12px', color: 'var(--secondary-text-color)' }}>
                                                                        {h.totalProperties} properties
                                                                    </div>
                                                                </td>
                                                                <td><strong>{formatHostAmount(h.grossRevenue)}</strong></td>
                                                                <td className="deduction-cell">{formatHostAmount(h.totalTax, true)}</td>
                                                                <td className="deduction-cell">{formatHostAmount(h.totalPlatformFee, true)}</td>
                                                                <td className="extra-cell">{formatHostAmount(h.totalOtherCharges, true)}</td>
                                                                <td className="net-income-cell">{formatHostAmount(h.netIncome)}</td>
                                                                <td style={{ textAlign: 'right' }}>
                                                                    <button
                                                                        type="button"
                                                                        className="table-inspect-btn"
                                                                        onClick={() => setSelectedHostIncome(h)}
                                                                    >
                                                                        <Visibility sx={{ fontSize: 15 }} /> View Bookings
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Tablet & Mobile Responsive Card View */}
                                    <div className="host-earnings-grid">
                                        {filteredHosts.map((h) => {
                                            const name = `${h.firstName || ''} ${h.lastName || ''}`.trim() || 'Property Host';
                                            const initial = (h.firstName?.[0] || 'H').toUpperCase();
                                            return (
                                                <div className="host-earning-card" key={h.hostId}>
                                                    <div className="host-card-top">
                                                        <div className="host-identity">
                                                            {h.profileImagePath ? (
                                                                <img
                                                                    src={resolveImageUrl(h.profileImagePath, '/assets/default.jpg')}
                                                                    alt={name}
                                                                    className="host-avatar"
                                                                    onError={(e) => { e.target.onerror = null; e.target.src = '/assets/default.jpg'; }}
                                                                />
                                                            ) : (
                                                                <div className="host-avatar-initials">{initial}</div>
                                                            )}
                                                            <div className="host-meta">
                                                                <div className="host-name-line">
                                                                    <strong title={name}>{name}</strong>
                                                                    {h.isVerified && <span className="verified-host-tag">Verified</span>}
                                                                </div>
                                                                {h.email && <span className="host-email" title={h.email}>{h.email}</span>}
                                                            </div>
                                                        </div>
                                                        <span className="host-counts-badge">
                                                            {h.totalProperties} prop · {h.totalBookings} bkg
                                                        </span>
                                                    </div>

                                                    <div className="host-net-callout">
                                                        <div className="net-label-wrap">
                                                            <span className="net-title">Net Income</span>
                                                            <span className="net-sub">After platform fee, tax &amp; charges</span>
                                                        </div>
                                                        <span className="net-amount">{formatHostAmount(h.netIncome)}</span>
                                                    </div>

                                                    <div className="host-breakdown-rows">
                                                        <div className="breakdown-item">
                                                            <span>Gross Revenue</span>
                                                            <strong>{formatHostAmount(h.grossRevenue)}</strong>
                                                        </div>
                                                        <div className="breakdown-item">
                                                            <span>Tax (GST)</span>
                                                            <strong className="deduction">{formatHostAmount(h.totalTax, true)}</strong>
                                                        </div>
                                                        <div className="breakdown-item">
                                                            <span>Platform Fee</span>
                                                            <strong className="deduction">{formatHostAmount(h.totalPlatformFee, true)}</strong>
                                                        </div>
                                                        <div className="breakdown-item">
                                                            <span>Extra / Host Charges</span>
                                                            <strong className="extra">{formatHostAmount(h.totalOtherCharges, true)}</strong>
                                                        </div>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        className="inspect-host-btn"
                                                        onClick={() => setSelectedHostIncome(h)}
                                                    >
                                                        <Visibility sx={{ fontSize: 16 }} /> View Bookings
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </>
                            ) : (
                                <div className="host-earnings-empty">
                                    <h3>No hosts found</h3>
                                    <p>{query ? `No host matches "${hostEarningsSearch}".` : 'No host earnings data recorded yet.'}</p>
                                </div>
                            )}
                        </div>
                    );
                })()}

                {/* 4.5 ANALYSIS DASHBOARD VIEW */}
                {
                    activeTab === "analysis" && (
                        <div className="tab-view analysis-tab">
                            <h1>Business Intelligence & Analysis</h1>
                            <p className="subtitle" style={{ color: 'var(--secondary-text-color)', marginBottom: '30px' }}>Visual metrics tracking property bookings, category revenues, and status distributions.</p>

                            <div className="analysis-charts-grid">
                                {/* 1. Income & Revenue (Primary Priority - Financial Health) */}
                                {(() => {
                                    const nowYear = new Date().getFullYear();
                                    const defaultYear = revenueYears.includes(nowYear)
                                        ? String(nowYear)
                                        : (revenueYears.length > 0 ? String(revenueYears[revenueYears.length - 1]) : '');
                                    const activeYearStr = selectedRevenueYear && revenueYears.includes(Number(selectedRevenueYear))
                                        ? selectedRevenueYear
                                        : defaultYear;
                                    const activeYearNum = Number(activeYearStr);
                                    const hasData = revenueYears.length > 0 && Boolean(activeYearStr);
                                    const activeYearSummary = hasData
                                        ? (yearlySummary[activeYearNum] || { revenue: 0, fee: 0, netIncome: 0 })
                                        : { revenue: 0, fee: 0, netIncome: 0 };
                                    const displayedMonthly = hasData
                                        ? (monthlyStatsByYear[activeYearNum] || [])
                                        : [];

                                    return (
                                        <div className="chart-card wide-chart">
                                            <div className="income-chart-header">
                                                <div>
                                                    <h3>Income & Revenue Stream</h3>
                                                    <p style={{ marginBottom: 0 }}>
                                                        {hasData
                                                            ? `Monthly net income after platform fee deduction (${activeYearStr}).`
                                                            : 'Monthly net income after platform fee deduction.'}
                                                    </p>
                                                </div>
                                                {hasData && (
                                                    <div className="revenue-year-select-wrapper">
                                                        <select
                                                            className="revenue-year-select"
                                                            aria-label="Select Revenue Year"
                                                            value={activeYearStr}
                                                            onChange={(e) => setSelectedRevenueYear(e.target.value)}
                                                        >
                                                            {revenueYears.map((yr) => (
                                                                <option key={yr} value={String(yr)}>
                                                                    {yr}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        <KeyboardArrowDown className="revenue-select-arrow" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="income-stats-row">
                                                <div className="income-stat-box gross">
                                                    <div className="stat-label">Gross Revenue</div>
                                                    <div className="stat-val">${Number(activeYearSummary.revenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                                                </div>
                                                <div className="income-stat-box fee">
                                                    <div className="stat-label">Platform Fee</div>
                                                    <div className="stat-val">-${Number(activeYearSummary.fee || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                                                </div>
                                                <div className="income-stat-box net">
                                                    <div className="stat-label">Net Income</div>
                                                    <div className="stat-val">${Number(activeYearSummary.netIncome || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                                                </div>
                                            </div>
                                            {displayedMonthly.length > 0 ? (
                                                <BarChart
                                                    data={displayedMonthly.map(m => ({ ...m, revenue: m.netRevenue }))}
                                                />
                                            ) : (
                                                <p style={{ textAlign: 'center', color: '#888', padding: '40px 0' }}>No monthly data recorded yet.</p>
                                            )}
                                        </div>
                                    );
                                })()}

                                {/* 2. User & Host Distribution */}
                                <div className="chart-card">
                                    <h3>User & Host Distribution</h3>
                                    <p>Breakdown of registered Users vs Hosts.</p>
                                    <DonutChart
                                        data={userRoleStats}
                                        colors={["#3b82f6", "#10b981"]}
                                    />
                                </div>

                                {/* 3. Trip Booking Statuses (Third Priority - Operational Transactions) */}
                                <div className="chart-card">
                                    <h3>Trip Booking Statuses</h3>
                                    <p>Distribution of bookings across all statuses.</p>
                                    <TripBookingStatusesWidget bookings={bookings} />
                                </div>

                                {/* 4. Properties by Category (Fourth Priority - Inventory/Catalog Diversity) */}
                                <div className="chart-card">
                                    <h3>Properties by Category</h3>
                                    <p>Total active properties listed under each lifestyle category.</p>
                                    <DonutChart
                                        data={propertyCategoryStats}
                                        colors={["#f87171", "#fb923c", "#fbbf24", "#34d399", "#2dd4bf", "#38bdf8", "#60a5fa", "#818cf8", "#a78bfa", "#c084fc", "#f472b6", "#fb7185"]}
                                    />
                                </div>

                                {/* 5. Property Type Distribution (Fifth Priority - Space Type breakdown) */}
                                <div className="chart-card">
                                    <h3>Property Type Distribution</h3>
                                    <p>Count of properties listed by rental space configuration.</p>
                                    <DonutChart
                                        data={propertyTypeStats}
                                        colors={["#6366f1", "#ec4899", "#14b8a6", "#8b5cf6", "#f43f5e"]}
                                    />
                                </div>

                                {/* 6. Property Approval Status (Sixth Priority - Internal Moderation Status) */}
                                <div className="chart-card">
                                    <h3>Property Approval Status</h3>
                                    <p>Breakdown of active, pending, paused, or rejected properties.</p>
                                    <DonutChart
                                        data={propertyStatusStats}
                                        colors={["#f59e0b", "#10b981", "#ef4444", "#3b82f6"]}
                                    />
                                </div>
                            </div>
                        </div>
                    )
                }


            </div>
            <ConfirmationModal
                open={refundModal.isOpen}
                title="Confirm Refund"
                message="Are you sure you want to cancel and refund this booking?"
                type="confirm"
                onConfirm={confirmRefund}
                onCancel={cancelRefund}
            />
            <ConfirmationModal
                open={deleteModalState.isOpen}
                title={deleteModalState.title}
                message={deleteModalState.message}
                type="confirm"
                onConfirm={deleteModalState.onConfirm}
                onCancel={() => setDeleteModalState(prev => ({ ...prev, isOpen: false }))}
            />
            <ConfirmationModal
                open={roleModalState.isOpen}
                title={roleModalState.targetRole === 'host' ? "Confirm Host Promotion" : "Confirm Demote to User"}
                message={
                    roleModalState.targetRole === 'host'
                        ? `Are you sure you want to promote ${roleModalState.userName} from USER to HOST? They will be granted permissions to list and manage properties.`
                        : `Are you sure you want to convert ${roleModalState.userName} from HOST to regular USER? Their hosting privileges will be revoked and all of their properties will be suspended.`
                }
                type="confirm"
                onConfirm={confirmRoleChange}
                onCancel={() => setRoleModalState(prev => ({ ...prev, isOpen: false }))}
            />

            {/* Modal for Review Details */}
            <Dialog 
                open={!!viewReview} 
                onClose={() => setViewReview(null)} 
                fullWidth 
                maxWidth="sm" 
                PaperProps={{ sx: { borderRadius: '16px', bgcolor: 'var(--card-bg, #fff)', color: 'var(--text-color, #1a202c)', p: 2.5 } }}
            >
                <DialogTitle sx={{ fontWeight: 700, px: 0, pt: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Review Details</span>
                    {viewReview && (
                        <span style={{ fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', color: '#f59e0b' }}>
                            <Star sx={{ fontSize: 18 }} /> {viewReview.rating} / 5
                        </span>
                    )}
                </DialogTitle>
                <DialogContent sx={{ px: 0, py: 1.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {/* Property Card with Image */}
                    <div style={{ display: 'flex', gap: '14px', alignItems: 'center', padding: '12px', background: 'var(--input-bg, #f8fafc)', borderRadius: '12px', border: '1px solid var(--border-color, #e2e8f0)' }}>
                        <img 
                            src={resolveImageUrl(viewReview?.listingId?.listingPhotoPaths?.[0], '/assets/default.jpg')} 
                            alt={viewReview?.listingId?.title || 'Property'} 
                            style={{ width: '90px', height: '68px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)', flexShrink: 0 }}
                            onError={(e) => { e.target.onerror = null; e.target.src = '/assets/default.jpg'; }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 700, color: 'var(--brand-green, #22c55e)', letterSpacing: '0.5px' }}>
                                Property
                            </div>
                            <h4 style={{ margin: '2px 0 0', fontSize: '15px', color: 'var(--text-color)', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {viewReview?.listingId?.title || 'Listing Stay'}
                            </h4>
                            <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--secondary-text-color)' }}>
                                {viewReview?.listingId?.city ? `${viewReview.listingId.city}, ${viewReview.listingId.province || ''}, ${viewReview.listingId.country || ''}` : ''}
                                {viewReview?.listingId?.category ? ` • ${viewReview.listingId.category}` : ''}
                            </p>
                        </div>
                    </div>

                    {/* Guest & Review Meta */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '13px', color: 'var(--secondary-text-color)', padding: '0 4px' }}>
                        <div>
                            <strong>Guest:</strong> {viewReview?.customerId?.firstName} {viewReview?.customerId?.lastName} ({viewReview?.customerId?.email})
                        </div>
                        <div>
                            <strong>Date:</strong> {formatDateDDMMYYYY(viewReview?.createdAt || Date.now())}
                        </div>
                    </div>

                    {/* Full Review Comment */}
                    <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--card-bg, #ffffff)', border: '1px solid var(--border-color, #e2e8f0)', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--secondary-text-color)', marginBottom: '6px' }}>
                            Guest Feedback:
                        </div>
                        <p style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.6, fontStyle: 'italic', color: 'var(--text-color)' }}>
                            "{viewReview?.comment}"
                        </p>
                    </div>
                </DialogContent>
                <DialogActions sx={{ px: 0, pb: 0 }}>
                    <Button onClick={() => setViewReview(null)} variant="contained" sx={{ bgcolor: 'var(--brand-green, #22c55e)', '&:hover': { bgcolor: '#16a34a' }, borderRadius: '8px', textTransform: 'none', px: 3, fontWeight: 600 }}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Property Verification & Inspection Modal */}
            <Dialog 
                open={!!selectedProperty} 
                onClose={() => setSelectedProperty(null)} 
                maxWidth="md" 
                fullWidth
                PaperProps={{ sx: { borderRadius: '16px', bgcolor: 'var(--card-bg, #fff)', color: 'var(--text-color, #1a202c)', p: { xs: 1.5, sm: 2.5 } } }}
            >
                <DialogTitle sx={{ fontWeight: 700, px: 0, pt: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span>Verify Property Listing</span>
                        {selectedProperty && (
                            <span className={`status-badge-table ${selectedProperty.isApproved || 'pending'}`}>
                                {(selectedProperty.isApproved || 'pending').toUpperCase()}
                            </span>
                        )}
                    </div>
                    {selectedProperty && (
                        <Button 
                            variant="outlined" 
                            size="small"
                            onClick={() => window.open(`/properties/${selectedProperty._id}`, '_blank')}
                            startIcon={<OpenInNew />}
                            sx={{ textTransform: 'none', borderRadius: '8px' }}
                        >
                            Open Live Page
                        </Button>
                    )}
                </DialogTitle>
                <DialogContent sx={{ px: 0, py: 1 }}>
                    {selectedProperty && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                            {/* Photo Gallery Preview */}
                            {selectedProperty.listingPhotoPaths && selectedProperty.listingPhotoPaths.length > 0 && (
                                <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '8px' }}>
                                    {selectedProperty.listingPhotoPaths.map((photo, idx) => (
                                        <img 
                                            key={idx}
                                            src={resolveImageUrl(photo, '/assets/default.jpg')}
                                            alt={`Preview ${idx + 1}`}
                                            style={{ width: '150px', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)', flexShrink: 0 }}
                                            onError={(e) => { e.target.onerror = null; e.target.src = '/assets/default.jpg'; }}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Property Main Details */}
                            <div style={{ background: 'var(--bg-color, #f8fafc)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color, #e2e8f0)' }}>
                                <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-color)' }}>
                                    {selectedProperty.title}
                                </h2>
                                <p style={{ margin: '0 0 8px 0', fontSize: '14px', color: 'var(--secondary-text-color)' }}>
                                    {selectedProperty.category} &bull; {selectedProperty.type} &bull; {selectedProperty.streetAddress ? `${selectedProperty.streetAddress}, ` : ''}{selectedProperty.city}, {selectedProperty.province}, {selectedProperty.country}
                                </p>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '13px', fontWeight: 600, color: 'var(--text-color)' }}>
                                    <span style={{ color: 'var(--primary, #16a34a)' }}>${Number(selectedProperty.price || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / night</span>
                                    <span>&bull;</span>
                                    <span>{selectedProperty.guestCount} Guests</span>
                                    <span>&bull;</span>
                                    <span>{selectedProperty.bedroomCount} Bedrooms</span>
                                    <span>&bull;</span>
                                    <span>{selectedProperty.bedCount} Beds</span>
                                    <span>&bull;</span>
                                    <span>{selectedProperty.bathroomCount} Baths</span>
                                </div>
                            </div>

                            {/* Owner Details Section */}
                            <div style={{ background: 'var(--bg-color, #f8fafc)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color, #e2e8f0)' }}>
                                <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--secondary-text-color)', marginBottom: '10px' }}>
                                    Submitted By Property Owner
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                                    <div style={{ width: '50px', height: '50px', borderRadius: '50%', overflow: 'hidden', backgroundColor: '#e2e8f0', flexShrink: 0 }}>
                                        {selectedProperty.creator?.profileImagePath ? (
                                            <img 
                                                src={resolveImageUrl(selectedProperty.creator.profileImagePath, '/assets/default.jpg')}
                                                alt={selectedProperty.creator.firstName || 'Owner'}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                onError={(e) => { e.target.onerror = null; e.target.src = '/assets/default.jpg'; }}
                                            />
                                        ) : (
                                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#10b981', color: '#fff', fontWeight: 700 }}>
                                                {(selectedProperty.creator?.firstName?.[0] || 'O').toUpperCase()}
                                            </div>
                                        )}
                                    </div>
                                    <div style={{ flex: 1, minWidth: '200px' }}>
                                        <div style={{ fontWeight: 700, fontSize: '15px' }}>
                                            {selectedProperty.creator?.firstName || ''} {selectedProperty.creator?.lastName || ''}
                                            {selectedProperty.creator?.isVerified && (
                                                <span style={{ marginLeft: '8px', fontSize: '11px', background: '#dcfce7', color: '#16a34a', padding: '2px 8px', borderRadius: '12px' }}>Verified Host</span>
                                            )}
                                        </div>
                                        <div style={{ fontSize: '13px', color: 'var(--secondary-text-color)' }}>
                                            {selectedProperty.creator?.email || 'No email provided'} {selectedProperty.creator?.phone ? `• ${selectedProperty.creator.phone}` : ''}
                                        </div>
                                    </div>
                                    <Button 
                                        variant="outlined" 
                                        size="small"
                                        onClick={() => navigate(`/chat/${selectedProperty.creator?._id || selectedProperty.creator}`)}
                                        sx={{ textTransform: 'none', borderRadius: '8px' }}
                                    >
                                        Message Host
                                    </Button>
                                </div>
                            </div>

                            {/* Description & Highlights */}
                            {selectedProperty.description && (
                                <div>
                                    <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '4px' }}>Description</div>
                                    <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: 'var(--text-color)' }}>{selectedProperty.description}</p>
                                </div>
                            )}

                            {selectedProperty.highlight && (
                                <div>
                                    <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '4px' }}>Highlight</div>
                                    <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-color)' }}>
                                        <strong>{selectedProperty.highlight}:</strong> {selectedProperty.highlightDesc}
                                    </p>
                                </div>
                            )}

                            {/* Amenities pills */}
                            {(() => {
                                const cleanAmenities = normalizeAmenities(selectedProperty.amenities);
                                return cleanAmenities.length > 0 ? (
                                    <div>
                                        <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>Amenities Offered</div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                            {cleanAmenities.map((item, idx) => (
                                                <span key={idx} style={{ background: 'rgba(0,0,0,0.06)', padding: '4px 10px', borderRadius: '14px', fontSize: '12px', fontWeight: 600 }}>
                                                    {item}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                ) : null;
                            })()}
                        </div>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 0, pb: 0, pt: 2, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                    <Button onClick={() => setSelectedProperty(null)} sx={{ textTransform: 'none' }}>
                        Close
                    </Button>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        {selectedProperty?.isApproved !== 'approved' && (
                            <Button 
                                variant="contained"
                                sx={{ bgcolor: '#16a34a', '&:hover': { bgcolor: '#15803d' }, textTransform: 'none', fontWeight: 700, px: 2.5 }}
                                onClick={() => {
                                    approveListing(selectedProperty._id, 'approved');
                                    setSelectedProperty(prev => ({ ...prev, isApproved: 'approved' }));
                                }}
                            >
                                Accept & Approve Property
                            </Button>
                        )}
                        {selectedProperty?.isApproved !== 'rejected' && (
                            <Button 
                                variant="outlined"
                                color="error"
                                sx={{ textTransform: 'none', fontWeight: 600 }}
                                onClick={() => {
                                    approveListing(selectedProperty._id, 'rejected');
                                    setSelectedProperty(prev => ({ ...prev, isApproved: 'rejected' }));
                                }}
                            >
                                Reject Property
                            </Button>
                        )}
                    </div>
                </DialogActions>
            </Dialog>

            {/* Edit Coupon Modal */}
            <Dialog 
                open={!!editingCoupon} 
                onClose={() => setEditingCoupon(null)} 
                maxWidth="sm" 
                fullWidth
                PaperProps={{ sx: { borderRadius: '16px', bgcolor: 'var(--card-bg, #fff)', color: 'var(--text-color, #1a202c)', p: 2.5 } }}
            >
                <DialogTitle sx={{ fontWeight: 700, px: 0, pt: 0, fontSize: '18px' }}>
                    Edit Coupon Details
                </DialogTitle>
                {editingCoupon && (
                    <form onSubmit={handleUpdateCoupon}>
                        <DialogContent sx={{ px: 0, py: 1, display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-color)' }}>Coupon Code</label>
                                <input
                                    type="text"
                                    required
                                    value={editingCoupon.code}
                                    onChange={(e) => setEditingCoupon({ ...editingCoupon, code: e.target.value.toUpperCase() })}
                                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)', color: 'var(--text-color)' }}
                                />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-color)' }}>Discount Type</label>
                                    <select
                                        value={editingCoupon.discountType}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, discountType: e.target.value })}
                                        style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)', color: 'var(--text-color)' }}
                                    >
                                        <option value="percentage">Percentage (%)</option>
                                        <option value="flat">Flat Amount ($)</option>
                                    </select>
                                </div>
                                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-color)' }}>Discount Value</label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        value={editingCoupon.discountValue}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, discountValue: e.target.value })}
                                        style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)', color: 'var(--text-color)' }}
                                    />
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-color)' }}>Start Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={editingCoupon.startDate}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, startDate: e.target.value })}
                                        style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)', color: 'var(--text-color)' }}
                                    />
                                </div>
                                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-color)' }}>End Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={editingCoupon.endDate}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, endDate: e.target.value })}
                                        style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)', color: 'var(--text-color)' }}
                                    />
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-color)' }}>Coupon Quantity (1 - 100)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        placeholder="1 - 100 (Max 100)"
                                        value={editingCoupon.usageLimit}
                                        onChange={(e) => {
                                            const newLimit = e.target.value;
                                            const isFilled = newLimit !== "" && (editingCoupon.usageCount || 0) >= Number(newLimit);
                                            setEditingCoupon({
                                                ...editingCoupon,
                                                usageLimit: newLimit,
                                                isActive: isFilled ? false : editingCoupon.isActive
                                            });
                                        }}
                                        style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)', color: 'var(--text-color)' }}
                                    />
                                    {editingCoupon.usageLimit !== "" && (editingCoupon.usageCount || 0) >= Number(editingCoupon.usageLimit) && (
                                        <span style={{ fontSize: '11px', color: '#ef4444', fontWeight: '600', marginTop: '2px' }}>
                                            Quantity filled up ({editingCoupon.usageCount}/{editingCoupon.usageLimit}). Auto-set to Inactive.
                                        </span>
                                    )}
                                </div>
                                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-color)' }}>Status</label>
                                    <select
                                        value={editingCoupon.isActive ? 'active' : 'inactive'}
                                        disabled={editingCoupon.usageLimit !== "" && (editingCoupon.usageCount || 0) >= Number(editingCoupon.usageLimit)}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, isActive: e.target.value === 'active' })}
                                        style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #eaeaea)', background: 'var(--input-bg)', color: 'var(--text-color)' }}
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>
                        </DialogContent>
                        <DialogActions sx={{ px: 0, pb: 0, pt: 2, display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                            <Button onClick={() => setEditingCoupon(null)} sx={{ textTransform: 'none' }}>
                                Cancel
                            </Button>
                            <Button 
                                type="submit" 
                                variant="contained" 
                                sx={{ bgcolor: '#16a34a', '&:hover': { bgcolor: '#15803d' }, textTransform: 'none', fontWeight: 700, px: 3 }}
                            >
                                Save Changes
                            </Button>
                        </DialogActions>
                    </form>
                )}
            </Dialog>

            {/* Per-Host Income Breakdown Modal */}
            <Dialog
                open={Boolean(selectedHostIncome)}
                onClose={() => setSelectedHostIncome(null)}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: '16px',
                        padding: '12px',
                        backgroundColor: 'var(--card-bg)',
                        color: 'var(--text-color)',
                        border: '1px solid var(--border-color)'
                    }
                }}
            >
                <DialogTitle sx={{ fontWeight: '700', borderBottom: '1px solid var(--border-color)', pb: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>
                        Host Income Breakdown — {selectedHostIncome ? `${selectedHostIncome.firstName || ''} ${selectedHostIncome.lastName || ''}`.trim() : ''}
                    </span>
                    <button
                        onClick={() => setSelectedHostIncome(null)}
                        style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', color: 'var(--secondary-text-color)' }}
                    >
                        &times;
                    </button>
                </DialogTitle>
                {selectedHostIncome && (
                    <DialogContent sx={{ pt: '20px !important', pb: 2 }}>
                        <div className="host-modal-summary-grid">
                            <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--input-bg)', border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--secondary-text-color)', textTransform: 'uppercase' }}>Gross Revenue</div>
                                <div style={{ fontSize: '18px', fontWeight: 800, marginTop: '4px' }}>{formatHostAmount(selectedHostIncome.grossRevenue)}</div>
                            </div>
                            <div style={{ padding: '12px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)' }}>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: '#ef4444', textTransform: 'uppercase' }}>Tax (GST)</div>
                                <div style={{ fontSize: '18px', fontWeight: 800, color: '#ef4444', marginTop: '4px' }}>{formatHostAmount(selectedHostIncome.totalTax, true)}</div>
                            </div>
                            <div style={{ padding: '12px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.28)' }}>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>Platform &amp; Extra Fees</div>
                                <div style={{ fontSize: '18px', fontWeight: 800, color: '#d97706', marginTop: '4px' }}>
                                    {formatHostAmount((selectedHostIncome.totalPlatformFee || 0) + (selectedHostIncome.totalOtherCharges || 0), true)}
                                </div>
                            </div>
                            <div style={{ padding: '12px', borderRadius: '10px', background: 'rgba(34, 197, 94, 0.12)', border: '1px solid rgba(34, 197, 94, 0.35)' }}>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>Net Host Income</div>
                                <div style={{ fontSize: '18px', fontWeight: 800, color: '#16a34a', marginTop: '4px' }}>{formatHostAmount(selectedHostIncome.netIncome)}</div>
                            </div>
                        </div>

                        {selectedHostIncome.totalDiscounts > 0 && (
                            <p style={{ fontSize: '12.5px', color: 'var(--secondary-text-color)', marginBottom: '12px' }}>
                                Total promo discounts applied across bookings: <strong>${Number(selectedHostIncome.totalDiscounts || 0).toFixed(2)}</strong>
                            </p>
                        )}

                        <h4 style={{ margin: '8px 0 12px', fontSize: '14px', fontWeight: 700 }}>
                            Booking-by-Booking Breakdown ({selectedHostIncome.bookings?.length || 0})
                        </h4>
                        {selectedHostIncome.bookings && selectedHostIncome.bookings.length > 0 ? (
                            <>
                                <div className="host-modal-table-desktop">
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                                        <thead>
                                            <tr style={{ background: 'var(--input-bg)', textAlign: 'left', borderBottom: '1px solid var(--border-color)' }}>
                                                <th style={{ padding: '10px' }}>Property</th>
                                                <th style={{ padding: '10px' }}>Guest</th>
                                                <th style={{ padding: '10px' }}>Status</th>
                                                <th style={{ padding: '10px' }}>Gross</th>
                                                <th style={{ padding: '10px' }}>Tax</th>
                                                <th style={{ padding: '10px' }}>Platform</th>
                                                <th style={{ padding: '10px' }}>Extra</th>
                                                <th style={{ padding: '10px' }}>Net Income</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedHostIncome.bookings.map((b) => (
                                                <tr key={b._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                    <td style={{ padding: '10px' }}>
                                                        <strong>{b.listingTitle}</strong>
                                                        {b.invoiceRef && <div style={{ fontSize: '11px', color: 'var(--secondary-text-color)' }}>#{b.invoiceRef}</div>}
                                                    </td>
                                                    <td style={{ padding: '10px' }}>{b.guestName}</td>
                                                    <td style={{ padding: '10px' }}>
                                                        <span className={`status-badge-table ${b.status}`}>{String(b.status).toUpperCase()}</span>
                                                    </td>
                                                    <td style={{ padding: '10px' }}>{formatHostAmount(b.grossAmount)}</td>
                                                    <td style={{ padding: '10px', color: '#ef4444' }}>{formatHostAmount(b.taxAmount, true)}</td>
                                                    <td style={{ padding: '10px', color: '#ef4444' }}>{formatHostAmount(b.platformFeeAmount, true)}</td>
                                                    <td style={{ padding: '10px', color: '#d97706' }}>{formatHostAmount(b.otherCharges, true)}</td>
                                                    <td style={{ padding: '10px', color: '#16a34a', fontWeight: 700 }}>{formatHostAmount(b.netIncome)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="host-modal-cards-mobile">
                                    {selectedHostIncome.bookings.map((b) => (
                                        <div key={b._id} className="mobile-booking-income-card">
                                            <div className="card-head">
                                                <div>
                                                    <strong>{b.listingTitle}</strong>
                                                    <div style={{ fontSize: '11.5px', color: 'var(--secondary-text-color)' }}>
                                                        {b.guestName}{b.invoiceRef ? ` · #${b.invoiceRef}` : ''}
                                                    </div>
                                                </div>
                                                <span className={`status-badge-table ${b.status}`}>{String(b.status).toUpperCase()}</span>
                                            </div>
                                            <div className="card-rows">
                                                <div className="row-pair"><span>Gross</span><strong>{formatHostAmount(b.grossAmount)}</strong></div>
                                                <div className="row-pair"><span>Tax</span><strong style={{ color: '#ef4444' }}>{formatHostAmount(b.taxAmount, true)}</strong></div>
                                                <div className="row-pair"><span>Platform</span><strong style={{ color: '#ef4444' }}>{formatHostAmount(b.platformFeeAmount, true)}</strong></div>
                                                <div className="row-pair"><span>Extra</span><strong style={{ color: '#d97706' }}>{formatHostAmount(b.otherCharges, true)}</strong></div>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border-color)', paddingTop: '6px', fontWeight: 700 }}>
                                                <span>Net Host Income</span>
                                                <span style={{ color: '#16a34a' }}>{formatHostAmount(b.netIncome)}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <p style={{ color: 'var(--secondary-text-color)', padding: '16px 0' }}>No bookings recorded for this host yet.</p>
                        )}
                    </DialogContent>
                )}
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setSelectedHostIncome(null)} variant="outlined" sx={{ textTransform: 'none' }}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>
    </div>
    )
};

export default AdminDashboard;
