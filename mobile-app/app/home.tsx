import React, { useEffect, useState, useMemo } from 'react';

import { View, Text, FlatList, StyleSheet, SafeAreaView, TouchableOpacity, TextInput, ScrollView, useWindowDimensions, ActivityIndicator } from 'react-native';
import { useRouter, Stack, useRootNavigationState } from 'expo-router';
import { useMockData, JourneyPlan, Visit, PlanCustomer } from '../src/context/MockDataContext';
import CustomerListItem from '../src/components/CustomerListItem';
// Use react-native-safe-area-context for better handling
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

type Tab = 'All' | 'Pending' | 'Visited' | 'Missed' | 'Zero Sales';
export default function HomeScreen() {
    const { currentUser, getPlanForDate, customers, logout, isOffline, authReady } = useMockData();
    const [todaysPlan, setTodaysPlan] = useState<JourneyPlan | undefined>(undefined);
    const [activeTab, setActiveTab] = useState<Tab>('Pending'); // Default to Pending as per use case
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);

    const router = useRouter();
    const rootNavigationState = useRootNavigationState();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const numColumns = width > 768 ? 2 : 1;
    const TODAY = new Date().toISOString().split('T')[0];

    useEffect(() => {
        const isNavigationReady = rootNavigationState?.key;
        if (!isNavigationReady || !authReady) return;

        if (!currentUser) {
            const timeout = setTimeout(() => {
                router.replace('/');
            }, 0);
            return () => clearTimeout(timeout);
        }
        const plan = getPlanForDate(TODAY, currentUser.id);
        setTodaysPlan(plan);
        setLoading(false);
    }, [currentUser, TODAY, getPlanForDate, rootNavigationState?.key, authReady]);

    const handleLogout = () => {
        logout();
        router.replace('/');
    };

    const filteredCustomers = useMemo(() => {
        if (!todaysPlan || !todaysPlan.customers) return [];

        // Using customers array from the plan
        return todaysPlan.customers.filter(customer => {
            // 1. Search Filter
            const matchesSearch =
                (customer.name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (customer.code ?? '').toLowerCase().includes(searchQuery.toLowerCase());

            if (!matchesSearch) return false;

            // 2. Tab Filter
            if (activeTab === 'All') return true;
            if (activeTab === 'Pending') return customer.status === 'pending';
            if (activeTab === 'Visited') return customer.status === 'completed';
            if (activeTab === 'Missed') return customer.status === 'missed' || customer.status === 'skipped';
            if (activeTab === 'Zero Sales') return customer.status === 'zero_sales';

            return true;
        });
    }, [todaysPlan, activeTab, searchQuery]);

    const renderItem = ({ item }: { item: PlanCustomer }) => {
        // Construct a Visit object for the component
        // Using customer ID as visit ID since we have one visit per customer per plan usually
        const visit: Visit = {
            id: item.id,
            customerId: item.id,
            status: item.status,
            notes: item.notes,
            reason: item.reason,
            orders: item.orders,
            visitTime: item.visitTime
        };

        // item itself is a Customer (PlanCustomer extends Customer)
        return <CustomerListItem visit={visit} customer={item} />;
    };

    if (!currentUser) return null;

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>Hello, {currentUser.name}</Text>
                    <Text style={styles.date}>{new Date().toDateString()}</Text>
                </View>
                <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
                    <Ionicons name="log-out-outline" size={24} color="#ef4444" />
                </TouchableOpacity>
            </View>

            {/* Offline Banner */}
            {isOffline ? (
                <View style={styles.offlineBanner}>
                    <Ionicons name="cloud-offline-outline" size={16} color="#fff" />
                    <Text style={styles.offlineBannerText}>You're offline — showing cached data</Text>
                </View>
            ) : null}

            {/* Tabs */}
            <View style={styles.tabContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScrollContent}>
                    {(['Pending', 'Visited', 'Missed', 'Zero Sales', 'All'] as Tab[]).map((tab) => (
                        <TouchableOpacity
                            key={tab}
                            style={[styles.tab, activeTab === tab && styles.activeTab]}
                            onPress={() => setActiveTab(tab)}
                        >
                            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                                {tab.toUpperCase()}
                            </Text>
                            {activeTab === tab ? <View style={styles.activeIndicator} /> : null}
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#94a3b8" style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search by Customer Name/ Code"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholderTextColor="#94a3b8"
                />
                <View style={styles.mapButton}>
                    <Ionicons name="map-outline" size={20} color="#1e293b" />
                    <Text style={styles.mapText}>Map View</Text>
                </View>
            </View>

            {/* Content */}
            <View style={styles.content}>
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#2563eb" />
                        <Text style={styles.loadingText}>Loading your journey plan...</Text>
                    </View>
                ) : todaysPlan ? (
                    <FlatList
                        key={numColumns} // Force re-render when columns change
                        data={filteredCustomers}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        numColumns={numColumns}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Text style={styles.emptyText}>No customers found for "{activeTab}".</Text>
                            </View>
                        }
                        columnWrapperStyle={numColumns > 1 ? { justifyContent: 'space-between' } : undefined}
                    />
                ) : (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No Journey Plan assigned for today.</Text>
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: '#fff',
    },
    greeting: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    date: {
        fontSize: 14,
        color: '#64748b',
    },
    logoutButton: {
        padding: 8,
    },
    // Offline Banner
    offlineBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f59e0b',
        paddingVertical: 8,
        paddingHorizontal: 16,
        gap: 8,
    },
    offlineBannerText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
    },
    // Tabs
    tabContainer: {
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
    },
    tabScrollContent: {
        paddingHorizontal: 10,
    },
    tab: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        marginRight: 4,
        alignItems: 'center',
    },
    activeTab: {
        // borderBottomWidth: 2, // Indicator handles this now for better animation feel
        // borderBottomColor: '#2563eb',
    },
    tabText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#64748b',
    },
    activeTabText: {
        color: '#2563eb', // Blue-600
    },
    activeIndicator: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        height: 3,
        backgroundColor: '#2563eb',
        borderTopLeftRadius: 3,
        borderTopRightRadius: 3,
    },
    // Search
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        color: '#1e293b',
        height: 40,
    },
    mapButton: {
        flexDirection: 'row',
        alignItems: 'center',
        borderLeftWidth: 1,
        borderLeftColor: '#e2e8f0',
        paddingLeft: 12,
        marginLeft: 8,
    },
    mapText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1e293b',
        marginLeft: 4,
    },
    // List
    content: {
        flex: 1,
        backgroundColor: '#f8fafc', // Light gray background for list area
    },
    listContent: {
        padding: 16,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
        marginTop: 40,
    },
    emptyText: {
        fontSize: 16,
        color: '#94a3b8',
        textAlign: 'center',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#64748b',
        textAlign: 'center',
    },
});
