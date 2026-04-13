import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { Alert, Platform, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const CACHE_KEYS = {
    customers: 'cache_customers',
    users: 'cache_users',
    plans: 'cache_plans',
    timestamp: 'cache_timestamp',
    syncQueue: 'cache_sync_queue',
    currentUser: 'cache_current_user',
};

// Type for queued offline operations
interface SyncQueueItem {
    id: string;
    type: 'updateStatus' | 'addOrder';
    planId: string;
    payload: any; // The full updatedPlan body to PUT
    createdAt: string;
}

export interface Customer {
    id: string;
    code: string;
    name: string;
    address: string;
    contactNumber: string;
    route: string;
    lat: number;
    lng: number;
}

export interface Product {
    id: string;
    name: string;
    price: number;
}

export interface OrderItem {
    productId: string;
    quantity: number;
}

export interface User {
    id: string;
    name: string;
    username: string; // Added for login
    role: 'Admin' | 'Van Sales';
    password?: string; // In a real app, never store plain text
}

export interface Visit {
    id: string;
    customerId: string; // Keep for reference, but data might be merged in 'customers' array of plan
    status: 'pending' | 'completed' | 'skipped' | 'missed' | 'zero_sales';
    notes?: string;
    reason?: string; // Reason for Zero Sales or Missed
    orders: OrderItem[];
    visitTime?: string;
}

// Combined type for what's actually in the plan's 'customers' array
export interface PlanCustomer extends Customer {
    status: 'pending' | 'completed' | 'skipped' | 'missed' | 'zero_sales';
    notes?: string;
    reason?: string;
    orders: OrderItem[];
    visitTime?: string;
    planId?: string;
    planName?: string;
}

export interface JourneyPlan {
    id: string;
    userId: string;
    date?: string; // YYYY-MM-DD
    startDate?: string;
    endDate?: string;
    visitFrequency?: string; // 'Daily', 'Weekly', etc.
    visits?: Visit[]; // Deprecated, keeping for backward compat if needed
    customers: PlanCustomer[]; // New field matching Admin Panel/DB
}

interface MockDataContextType {
    customers: Customer[];
    users: User[];
    products: Product[];
    plans: JourneyPlan[];
    currentUser: User | null;
    authReady: boolean;
    isOffline: boolean;
    login: (username: string) => boolean;
    logout: () => void;
    getPlanForDate: (date: string, userId: string) => JourneyPlan | undefined;
    updateVisitStatus: (planId: string, customerId: string, status: Visit['status'], notes?: string, reason?: string) => void;
    addOrder: (planId: string, customerId: string, productId: string, quantity: number) => void;
    addOrders: (planId: string, customerId: string, items: { productId: string; quantity: number }[]) => void;
}

const MockDataContext = createContext<MockDataContextType | undefined>(undefined);

export const useMockData = () => {
    const context = useContext(MockDataContext);
    if (!context) {
        throw new Error('useMockData must be used within a MockDataProvider');
    }
    return context;
};

// Dummy Data
// You can fetch products from backend if available, else keep as static
const INITIAL_PRODUCTS: Product[] = [
    { id: 'prod1', name: 'Biscuits (Pack)', price: 20 },
    { id: 'prod2', name: 'Chocolate Bar', price: 10 },
    { id: 'prod3', name: 'Chips (Large)', price: 30 },
    { id: 'prod4', name: 'Soft Drink (500ml)', price: 40 },
    { id: 'prod5', name: 'Water Bottle (1L)', price: 20 },
    { id: 'prod6', name: 'Fruit Juice', price: 50 },
];



export const MockDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [plans, setPlans] = useState<any[]>([]); // Use any for now, adapt as needed
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isOffline, setIsOffline] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const [authReady, setAuthReady] = useState(false);
    const syncIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Restore persisted login on mount
    useEffect(() => {
        AsyncStorage.getItem(CACHE_KEYS.currentUser).then(stored => {
            if (stored) {
                try { setCurrentUser(JSON.parse(stored)); } catch {}
            }
        }).finally(() => {
            setAuthReady(true);
        });
    }, []);

    // API BASE URL CONFIGURATION
    // Auto-detect IP from Expo dev server so it works on any network
    const getApiBaseUrl = () => {
        if (Platform.OS === 'web') {
            return 'http://localhost:3000/api';
        }
        // Extract host IP from Expo's debuggerHost (e.g., "192.168.1.5:8081" → "192.168.1.5")
        const debuggerHost = Constants.expoConfig?.hostUri || Constants.manifest2?.extra?.expoGo?.debuggerHost || Constants.manifest?.debuggerHost;
        const hostIp = debuggerHost?.split(':')[0];
        if (hostIp) {
            console.log(`[API] Auto-detected server IP: ${hostIp}`);
            return `http://${hostIp}:3000/api`;
        }
        // Fallback
        return 'http://localhost:3000/api';
    };
    const API_BASE_URL = getApiBaseUrl();

    // Helper: Save data to AsyncStorage cache
    const saveToCache = async (robustCustomers: any[], robustUsers: any[], robustPlans: any[]) => {
        try {
            await AsyncStorage.multiSet([
                [CACHE_KEYS.customers, JSON.stringify(robustCustomers)],
                [CACHE_KEYS.users, JSON.stringify(robustUsers)],
                [CACHE_KEYS.plans, JSON.stringify(robustPlans)],
                [CACHE_KEYS.timestamp, new Date().toISOString()],
            ]);
            console.log('[Cache] Data saved to AsyncStorage');
        } catch (e) {
            console.warn('[Cache] Failed to save:', e);
        }
    };

    // Helper: Load data from AsyncStorage cache
    const loadFromCache = async (): Promise<boolean> => {
        try {
            const [[, cachedCustomers], [, cachedUsers], [, cachedPlans], [, cachedTime]] =
                await AsyncStorage.multiGet([
                    CACHE_KEYS.customers,
                    CACHE_KEYS.users,
                    CACHE_KEYS.plans,
                    CACHE_KEYS.timestamp,
                ]);

            if (cachedCustomers && cachedUsers && cachedPlans) {
                setCustomers(JSON.parse(cachedCustomers));
                setUsers(JSON.parse(cachedUsers));
                setPlans(JSON.parse(cachedPlans));
                console.log(`[Cache] Loaded cached data from ${cachedTime}`);
                return true;
            }
        } catch (e) {
            console.warn('[Cache] Failed to load:', e);
        }
        return false;
    };

    // ── Sync Queue Helpers ──────────────────────────────────────────
    const loadSyncQueue = async (): Promise<SyncQueueItem[]> => {
        try {
            const raw = await AsyncStorage.getItem(CACHE_KEYS.syncQueue);
            return raw ? JSON.parse(raw) : [];
        } catch { return []; }
    };

    const saveSyncQueue = async (queue: SyncQueueItem[]) => {
        try {
            await AsyncStorage.setItem(CACHE_KEYS.syncQueue, JSON.stringify(queue));
        } catch (e) {
            console.warn('[SyncQueue] Failed to save:', e);
        }
    };

    const addToSyncQueue = async (item: Omit<SyncQueueItem, 'id' | 'createdAt'>) => {
        const queue = await loadSyncQueue();
        // Replace any existing entry for the same plan (latest state wins)
        const filtered = queue.filter(q => !(q.planId === item.planId));
        filtered.push({
            ...item,
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            createdAt: new Date().toISOString(),
        });
        await saveSyncQueue(filtered);
        console.log(`[SyncQueue] Queued ${item.type} for plan ${item.planId} (${filtered.length} pending)`);
    };

    // Process all queued items — called when connectivity returns
    const processSyncQueue = useCallback(async () => {
        const queue = await loadSyncQueue();
        if (queue.length === 0) return;

        console.log(`[SyncQueue] Processing ${queue.length} queued operations...`);
        setIsSyncing(true);

        const remaining: SyncQueueItem[] = [];

        for (const item of queue) {
            try {
                const response = await fetch(`${API_BASE_URL}/plans/${item.planId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(item.payload),
                });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                console.log(`[SyncQueue] Synced ${item.type} for plan ${item.planId}`);
            } catch (err) {
                console.warn(`[SyncQueue] Failed to sync plan ${item.planId}:`, err);
                remaining.push(item); // Keep for next retry
            }
        }

        await saveSyncQueue(remaining);
        setIsSyncing(false);

        if (remaining.length === 0 && queue.length > 0) {
            console.log('[SyncQueue] All queued changes synced successfully!');
        } else if (remaining.length > 0) {
            console.log(`[SyncQueue] ${remaining.length} items still pending`);
        }
    }, [API_BASE_URL]);

    // ── Auto-sync: retry every 30s + on app foreground ──────────────
    useEffect(() => {
        // Periodic retry
        syncIntervalRef.current = setInterval(async () => {
            const queue = await loadSyncQueue();
            if (queue.length > 0) {
                // Quick connectivity check
                try {
                    const res = await fetch(`${API_BASE_URL}/../`, { method: 'GET' });
                    if (res.ok) {
                        setIsOffline(false);
                        await processSyncQueue();
                    }
                } catch {
                    // Still offline
                }
            }
        }, 30000);

        // App foreground listener
        const subscription = AppState.addEventListener('change', async (state) => {
            if (state === 'active') {
                const queue = await loadSyncQueue();
                if (queue.length > 0) {
                    try {
                        const res = await fetch(`${API_BASE_URL}/../`, { method: 'GET' });
                        if (res.ok) {
                            setIsOffline(false);
                            await processSyncQueue();
                        }
                    } catch { /* still offline */ }
                }
            }
        });

        return () => {
            if (syncIntervalRef.current) clearInterval(syncIntervalRef.current);
            subscription.remove();
        };
    }, [processSyncQueue, API_BASE_URL]);

    // Fetch data from backend with offline fallback
    const fetchData = useCallback(async (silent = false) => {
        try {
            if (!silent) setLoading(true);
            const [customersRes, usersRes, plansRes] = await Promise.all([
                fetch(`${API_BASE_URL}/customers`),
                fetch(`${API_BASE_URL}/users`),
                fetch(`${API_BASE_URL}/plans`)
            ]);

            if (!customersRes.ok || !usersRes.ok || !plansRes.ok) {
                throw new Error('Failed to fetch data from server');
            }
            const customersData = await customersRes.json();
            const usersData = await usersRes.json();
            const plansData = await plansRes.json();

            // Ensure robustness: Provide defaults for missing fields and normalize keys
            const robustPlans = plansData.map((plan: any) => ({
                ...plan,
                id: plan.id.toString(),
                userId: (plan.userId || plan.UserId || '').toString(),
                date: plan.date || plan.startDate, // Ensure date field exists if logic uses it
                visitFrequency: plan.visitFrequency || null,
                customers: (plan.Customers || plan.customers || []).map((c: any) => ({
                    ...c,
                    id: c.id.toString(),
                    status: (c.PlanCustomer?.status || c.status || 'pending').toLowerCase(),
                    orders: c.PlanCustomer?.orders || c.orders || [],
                    notes: c.PlanCustomer?.notes || c.notes || '',
                    reason: c.PlanCustomer?.reason || c.reason || '',
                    visitTime: c.PlanCustomer?.visitTime || c.visitTime || null,
                    visitDuration: c.PlanCustomer?.visitDuration || c.visitDuration || 30,
                    priority: c.PlanCustomer?.priority || c.priority || 'Normal'
                }))
            }));

            const robustCustomers = customersData.map((c: any) => ({
                ...c,
                id: c.id.toString()
            }));

            const robustUsers = usersData.map((u: any) => ({
                ...u,
                id: u.id.toString()
            }));

            setCustomers(robustCustomers);
            setUsers(robustUsers);
            setPlans(robustPlans);
            setError(null);
            setIsOffline(false);

            // Save fresh data to cache for offline use
            await saveToCache(robustCustomers, robustUsers, robustPlans);

            // Process any queued offline changes now that we're online
            await processSyncQueue();
        } catch (err: any) {
            if (!silent) console.error("Fetch Error:", err);
            setError(err.message || 'Unknown error');

            // OFFLINE FALLBACK: Load cached data
            const loaded = await loadFromCache();
            if (loaded) {
                setIsOffline(true);
                console.log('[Offline] Using cached data');
            } else {
                console.log('[Offline] No cached data available');
            }
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, processSyncQueue]);

    // Initial fetch + poll every 15 seconds for new plan assignments
    const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    useEffect(() => {
        fetchData(); // Initial load

        // Poll for new/updated plans every 15 seconds (silent — no loading spinner)
        pollIntervalRef.current = setInterval(() => {
            fetchData(true);
        }, 15000);

        return () => {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        };
    }, [fetchData]);

    const login = (username: string) => {
        const user = users.find(u => u.username === username || u.name === username);
        if (user) {
            setCurrentUser(user);
            AsyncStorage.setItem(CACHE_KEYS.currentUser, JSON.stringify(user));
            return true;
        }
        return false;
    };

    const logout = () => {
        setCurrentUser(null);
        AsyncStorage.removeItem(CACHE_KEYS.currentUser);
    };

    // You may need to adapt this to match your backend plan structure
    const getPlanForDate = useCallback((date: string, userId: string) => {
        console.log(`[MockDataContext] getPlanForDate: requesting date=${date} userId=${userId}`);
        // Find ALL plans that cover the current date for this user
        const matchingPlans = plans.filter((p: any) => {
            const matchesUser = p.userId === userId;
            if (!matchesUser) return false;

            if (p.date) {
                return p.date === date;
            }
            if (p.startDate && p.endDate) {
                return date >= p.startDate && date <= p.endDate;
            }
            return false;
        });

        console.log(`[MockDataContext] getPlanForDate: found ${matchingPlans.length} matching plans`);

        if (matchingPlans.length === 0) return undefined;

        // Helper: For daily plans, reset customer status if the visit was on a previous day
        const applyDailyReset = (plan: any): any => {
            const freq = (plan.visitFrequency || '').toLowerCase();
            if (freq !== 'daily') return plan;

            const resetCustomers = (plan.customers || []).map((c: any) => {
                // If customer was visited on a different day, reset to pending for today
                if (c.visitTime) {
                    const visitDay = c.visitTime.split('T')[0];
                    if (visitDay !== date) {
                        console.log(`[DailyReset] Customer ${c.id} visited on ${visitDay}, resetting for ${date}`);
                        return { ...c, status: 'pending', notes: '', reason: '', orders: [], visitTime: null };
                    }
                }
                return c;
            });
            return { ...plan, customers: resetCustomers };
        };

        // Merge all matching plans' customers into one combined plan
        if (matchingPlans.length === 1) return applyDailyReset(matchingPlans[0]);

        const mergedCustomers: PlanCustomer[] = [];
        for (const plan of matchingPlans) {
            const resetPlan = applyDailyReset(plan);
            if (resetPlan.customers) {
                for (const c of resetPlan.customers) {
                    // Avoid duplicates — same customer across plans
                    if (!mergedCustomers.find(m => m.id === c.id)) {
                        mergedCustomers.push({ ...c, planId: plan.id, planName: plan.name });
                    }
                }
            }
        }

        // Return a merged virtual plan
        const merged: JourneyPlan = {
            ...matchingPlans[0],
            customers: mergedCustomers
        };
        console.log(`[MockDataContext] getPlanForDate: merged ${mergedCustomers.length} customers from ${matchingPlans.length} plans`);
        return merged;
    }, [plans]);

    // These should be updated to call backend API for real sync
    const updateVisitStatus = async (planId: string, customerId: string, status: Visit['status'], notes?: string, reason?: string) => {
        // Find the plan to update
        const planToUpdate = plans.find(p => p.id === planId);
        if (!planToUpdate) return;

        // Clear orders if status is missed, zero_sales, or pending (orders only valid for completed)
        const shouldClearOrders = status === 'missed' || status === 'zero_sales' || status === 'pending';

        const updatedPlan = {
            ...planToUpdate,
            customers: planToUpdate.customers.map((c: any) => {
                if (c.id !== customerId) return c;
                return {
                    ...c,
                    status,
                    notes,
                    reason,
                    visitTime: new Date().toISOString(),
                    orders: shouldClearOrders ? [] : c.orders
                };
            })
        };

        // Optimistic update + cache
        setPlans(prevPlans => {
            const updated = prevPlans.map(p => p.id === planId ? updatedPlan : p);
            saveToCache(customers, users, updated);
            return updated;
        });

        try {
            // Sync with backend
            const response = await fetch(`${API_BASE_URL}/plans/${planId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedPlan),
            });

            if (!response.ok) {
                throw new Error('Failed to update visit status on server');
            }
        } catch (err) {
            console.error("Error updating visit status:", err);
            // Queue for later sync
            await addToSyncQueue({ type: 'updateStatus', planId, payload: updatedPlan });
        }
    };

    // Batch add multiple order items at once (avoids race condition from looping addOrder)
    const addOrders = async (planId: string, customerId: string, items: { productId: string; quantity: number }[]) => {
        if (!items || items.length === 0) return;

        // Find the plan to update
        const planToUpdate = plans.find(p => p.id === planId);
        if (!planToUpdate) return;

        const updatedPlan = {
            ...planToUpdate,
            customers: planToUpdate.customers.map((c: any) => {
                if (c.id !== customerId) return c;

                let newOrders = c.orders ? [...c.orders] : [];

                for (const item of items) {
                    const product = INITIAL_PRODUCTS.find(p => p.id === item.productId);
                    const price = product?.price || 0;

                    const existingOrderIndex = newOrders.findIndex((o: any) => o.productId === item.productId);
                    if (existingOrderIndex >= 0) {
                        newOrders[existingOrderIndex] = {
                            ...newOrders[existingOrderIndex],
                            quantity: newOrders[existingOrderIndex].quantity + item.quantity,
                            price
                        };
                    } else {
                        newOrders.push({ productId: item.productId, quantity: item.quantity, price });
                    }
                }

                return { ...c, orders: newOrders };
            })
        };

        // Optimistic update + cache
        setPlans(prevPlans => {
            const updated = prevPlans.map(p => p.id === planId ? updatedPlan : p);
            saveToCache(customers, users, updated);
            return updated;
        });

        try {
            // Sync with backend
            const response = await fetch(`${API_BASE_URL}/plans/${planId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedPlan),
            });

            if (!response.ok) {
                throw new Error('Failed to save orders to server');
            }
        } catch (err) {
            console.error("Error adding orders:", err);
            // Queue for later sync
            await addToSyncQueue({ type: 'addOrder', planId, payload: updatedPlan });
        }
    };

    // Single item convenience wrapper — delegates to addOrders
    const addOrder = async (planId: string, customerId: string, productId: string, quantity: number) => {
        await addOrders(planId, customerId, [{ productId, quantity }]);
    };

    return (
        <MockDataContext.Provider value={{ customers, users, products: INITIAL_PRODUCTS, plans, currentUser, authReady, isOffline, login, logout, getPlanForDate, updateVisitStatus, addOrder, addOrders }}>
            {children}
        </MockDataContext.Provider>
    );
};
