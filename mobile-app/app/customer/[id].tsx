import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, FlatList } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useMockData, Customer, Visit, JourneyPlan, Product, PlanCustomer } from '../../src/context/MockDataContext';
import { Ionicons } from '@expo/vector-icons';

const ZERO_SALES_REASONS = [
    'Stock Full',
    'No Cash / Funds',
    'Competitor Activity',
    'Owner Not Interested',
    'Damaged Goods Issue',
    'Other'
];

const MISSED_REASONS = [
    'Shop Closed',
    'Owner Unavailable',
    'Address Not Found',
    'Vehicle Breakdown',
    'Traffic / Late',
    'Other'
];

export default function CustomerDetailsScreen() {
    const { id } = useLocalSearchParams();
    const { customers, plans, products, currentUser, updateVisitStatus, addOrder, addOrders, getPlanForDate } = useMockData();
    const router = useRouter();

    const [customer, setCustomer] = useState<Customer | undefined>(undefined);
    // Using PlanCustomer basically acts as the Visit + property
    const [visit, setVisit] = useState<any>(undefined);
    const [todaysPlan, setTodaysPlan] = useState<JourneyPlan | undefined>(undefined);
    // Track the actual planId for this customer (important with merged plans)
    const [actualPlanId, setActualPlanId] = useState<string | undefined>(undefined);
    const [notes, setNotes] = useState('');

    // Reason Modal State
    const [reasonModalVisible, setReasonModalVisible] = useState(false);
    const [selectedStatusForReason, setSelectedStatusForReason] = useState<Visit['status'] | null>(null);

    // Order Modal State
    const [orderModalVisible, setOrderModalVisible] = useState(false);
    const [quantities, setQuantities] = useState<{ [key: string]: number }>({});

    const TODAY = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (!currentUser || !id) return;

        const foundCustomer = customers.find(c => c.id === id);
        setCustomer(foundCustomer);

        // Use getPlanForDate which merges all matching plans
        const plan = getPlanForDate(TODAY, currentUser.id);
        setTodaysPlan(plan);

        if (plan && plan.customers) {
            // Find in customers array (which serves as visits)
            const foundVisit = plan.customers.find((c: any) => c.id === id);
            setVisit(foundVisit);
            // Use the per-customer planId if available (from merged plans), else plan.id
            setActualPlanId(foundVisit?.planId || plan.id);
            if (foundVisit?.notes) setNotes(foundVisit.notes);
        }
    }, [id, currentUser, customers, plans, TODAY, getPlanForDate]);

    const initiateUpdateStatus = (status: Visit['status']) => {
        if (status === 'zero_sales' || status === 'missed') {
            setSelectedStatusForReason(status);
            setReasonModalVisible(true);
        } else {
            handleUpdateStatus(status);
        }
    };

    const handleUpdateStatus = (status: Visit['status'], reason?: string) => {
        if (!todaysPlan || !visit || !actualPlanId) return;

        // Use actualPlanId which tracks the real plan this customer belongs to
        updateVisitStatus(actualPlanId, visit.id, status, notes, reason);
        // Update visit state directly for immediate UI feedback (don't navigate away)
        // Clear orders if not completed (orders only valid for visited/sales)
        const shouldClearOrders = status === 'missed' || status === 'zero_sales' || status === 'pending';
        setVisit((prev: any) => ({
            ...prev,
            status,
            reason: reason || prev.reason,
            notes,
            orders: shouldClearOrders ? [] : prev.orders
        }));
        Alert.alert('Success', `Visit marked as ${status.replace('_', ' ').toUpperCase()}`);
        setReasonModalVisible(false);
    };

    const handleQuantityChange = (productId: string, delta: number) => {
        setQuantities(prev => ({
            ...prev,
            [productId]: Math.max(0, (prev[productId] || 0) + delta)
        }));
    };

    const saveOrders = () => {
        if (!todaysPlan || !visit || !actualPlanId) return;

        // Batch all items into a single update to avoid race condition
        const items = Object.entries(quantities)
            .filter(([, qty]) => qty > 0)
            .map(([productId, qty]) => ({ productId, quantity: qty }));

        if (items.length > 0) {
            addOrders(actualPlanId, visit.id, items);

            // Directly update visit state for immediate UI feedback
            setVisit((prev: any) => {
                let newOrders = prev.orders ? [...prev.orders] : [];
                for (const item of items) {
                    const product = products.find(p => p.id === item.productId);
                    const price = product?.price || 0;
                    const existingIdx = newOrders.findIndex((o: any) => o.productId === item.productId);
                    if (existingIdx >= 0) {
                        newOrders[existingIdx] = {
                            ...newOrders[existingIdx],
                            quantity: newOrders[existingIdx].quantity + item.quantity,
                            price
                        };
                    } else {
                        newOrders.push({ productId: item.productId, quantity: item.quantity, price });
                    }
                }
                return { ...prev, orders: newOrders };
            });
        }

        setQuantities({});
        setOrderModalVisible(false);
    };

    // Helper to get text color for reason badge
    const getReasonColor = (status: Visit['status']) => {
        if (status === 'zero_sales') return '#f59e0b';
        if (status === 'missed') return '#f43f5e';
        return '#64748b';
    };

    if (!customer || !visit) {
        return (
            <View style={styles.loadingContainer}>
                <Text>Loading or Customer Not Found in Today's Plan...</Text>
            </View>
        );
    }

    const currentOrderTotal = (visit.orders || []).reduce((sum: number, order: any) => {
        const product = products.find(p => p.id === order.productId);
        return sum + (product ? product.price * order.quantity : 0);
    }, 0);

    return (
        <View style={{ flex: 1, backgroundColor: '#f1f5f9' }}>
            <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
                <View style={styles.contentWrapper}>
                    <Stack.Screen options={{ title: customer.name }} />

                    {/* Quick Actions Header */}
                    <View style={styles.quickActionsContainer}>
                        <TouchableOpacity style={styles.quickActionButton} onPress={() => Alert.alert('Call', `Calling ${customer.contactNumber}...`)}>
                            <View style={[styles.iconCircle, { backgroundColor: '#dbeafe' }]}>
                                <Ionicons name="call" size={24} color="#2563eb" />
                            </View>
                            <Text style={styles.quickActionText}>Call</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.quickActionButton} onPress={() => Alert.alert('Navigate', `Navigating to ${customer.address}...`)}>
                            <View style={[styles.iconCircle, { backgroundColor: '#dcfce7' }]}>
                                <Ionicons name="navigate" size={24} color="#16a34a" />
                            </View>
                            <Text style={styles.quickActionText}>Navigate</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.quickActionButton} onPress={() => Alert.alert('History', `Viewing history for ${customer.name}...`)}>
                            <View style={[styles.iconCircle, { backgroundColor: '#f3f4f6' }]}>
                                <Ionicons name="time" size={24} color="#4b5563" />
                            </View>
                            <Text style={styles.quickActionText}>History</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Customer Details</Text>
                        <View style={styles.card}>
                            <View style={styles.row}>
                                <Text style={styles.label}>Code:</Text>
                                <Text style={styles.value}>{customer.code}</Text>
                            </View>
                            <View style={styles.row}>
                                <Text style={styles.label}>Address:</Text>
                                <Text style={styles.value}>{customer.address}</Text>
                            </View>
                            <View style={styles.row}>
                                <Text style={styles.label}>Contact:</Text>
                                <Text style={styles.value}>{customer.contactNumber}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Visit Actions — shown first so user can mark status */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Visit Actions</Text>
                        <View style={styles.card}>
                            <View style={styles.statusRow}>
                                <Text style={styles.statusLabel}>
                                    {'Current Status: '}
                                    <Text style={styles.statusValue}>{(visit.status || 'pending').replace('_', ' ').toUpperCase()}</Text>
                                </Text>
                                {visit.reason ? (
                                    <View style={[styles.reasonBadge, { backgroundColor: getReasonColor(visit.status) + '20' }]}>
                                        <Text style={[styles.reasonText, { color: getReasonColor(visit.status) }]}>{visit.reason}</Text>
                                    </View>
                                ) : null}
                            </View>

                            <Text style={styles.label}>Notes:</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Add visit notes..."
                                value={notes}
                                onChangeText={setNotes}
                                multiline
                            />

                            <View style={styles.buttonGroup}>
                                <TouchableOpacity
                                    style={[styles.button, styles.successButton]}
                                    onPress={() => initiateUpdateStatus('completed')}
                                >
                                    <Text style={styles.buttonText}>Mark Visited / Sales</Text>
                                </TouchableOpacity>

                                <View style={styles.rowButtons}>
                                    <TouchableOpacity
                                        style={[styles.button, styles.flexBtn, styles.warningButton]}
                                        onPress={() => initiateUpdateStatus('zero_sales')}
                                    >
                                        <Text style={styles.buttonText}>Zero Sales</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.button, styles.flexBtn, styles.dangerButton]}
                                        onPress={() => initiateUpdateStatus('missed')}
                                    >
                                        <Text style={styles.buttonText}>Missed / Closed</Text>
                                    </TouchableOpacity>
                                </View>

                                <TouchableOpacity
                                    style={[styles.button, styles.neutralButton]}
                                    onPress={() => initiateUpdateStatus('pending')}
                                >
                                    <Text style={styles.neutralButtonText}>Reset to Pending</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>

                    {/* Sales Orders Section — only available after Mark Visited/Sales */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Sales Orders</Text>
                            {visit.status === 'completed' ? (
                                <TouchableOpacity onPress={() => setOrderModalVisible(true)}>
                                    <Text style={styles.actionLink}>+ Add Items</Text>
                                </TouchableOpacity>
                            ) : (
                                <Text style={styles.actionLinkDisabled}>+ Add Items</Text>
                            )}
                        </View>
                        {visit.status !== 'completed' ? (
                            <View style={styles.card}>
                                <Text style={styles.emptyText}>Mark as "Visited / Sales" first to add items.</Text>
                            </View>
                        ) : (
                            <View style={styles.card}>
                                {visit.orders && visit.orders.length > 0 ? (
                                    <View>
                                        {visit.orders.map((order: any, index: number) => {
                                            const product = products.find(p => p.id === order.productId);
                                            return (
                                                <View key={index} style={styles.orderItem}>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.productName}>{product?.name || 'Unknown Product'}</Text>
                                                        <Text style={styles.productPrice}>₹{product?.price} x {order.quantity}</Text>
                                                    </View>
                                                    <Text style={styles.itemTotal}>₹{(product?.price || 0) * order.quantity}</Text>
                                                </View>
                                            );
                                        })}
                                        <View style={styles.orderTotalRow}>
                                            <Text style={styles.totalLabel}>Total Amount</Text>
                                            <Text style={styles.totalValue}>₹{currentOrderTotal}</Text>
                                        </View>
                                    </View>
                                ) : (
                                    <Text style={styles.emptyText}>No items added yet. Tap "+ Add Items" above.</Text>
                                )}
                            </View>
                        )}
                    </View>
                </View>
            </ScrollView>

            {/* Reason Selection Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={reasonModalVisible}
                onRequestClose={() => setReasonModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                Select Reason for {selectedStatusForReason?.replace('_', ' ').toUpperCase()}
                            </Text>
                            <TouchableOpacity onPress={() => setReasonModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#64748b" />
                            </TouchableOpacity>
                        </View>

                        <FlatList
                            data={selectedStatusForReason === 'zero_sales' ? ZERO_SALES_REASONS : MISSED_REASONS}
                            keyExtractor={(item) => item}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={styles.reasonItem}
                                    onPress={() => handleUpdateStatus(selectedStatusForReason!, item)}
                                >
                                    <Text style={styles.reasonTextItem}>{item}</Text>
                                    <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>

            {/* Order Selection Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={orderModalVisible}
                onRequestClose={() => setOrderModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { maxHeight: '80%' }]}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Add Items</Text>
                            <TouchableOpacity onPress={() => setOrderModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#64748b" />
                            </TouchableOpacity>
                        </View>

                        <FlatList
                            data={products}
                            keyExtractor={(item) => item.id}
                            contentContainerStyle={{ paddingBottom: 20 }}
                            renderItem={({ item }) => (
                                <View style={styles.productItem}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.productName}>{item.name}</Text>
                                        <Text style={styles.productPrice}>₹{item.price}</Text>
                                    </View>

                                    <View style={styles.qtyControl}>
                                        <TouchableOpacity
                                            onPress={() => handleQuantityChange(item.id, -1)}
                                            style={styles.qtyBtn}
                                        >
                                            <Ionicons name="remove" size={20} color="#64748b" />
                                        </TouchableOpacity>
                                        <Text style={styles.qtyText}>{quantities[item.id] || 0}</Text>
                                        <TouchableOpacity
                                            onPress={() => handleQuantityChange(item.id, 1)}
                                            style={styles.qtyBtn}
                                        >
                                            <Ionicons name="add" size={20} color="#64748b" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}
                        />
                        <TouchableOpacity style={styles.saveButton} onPress={saveOrders}>
                            <Text style={styles.saveButtonText}>Add Selected Items</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
        alignItems: 'center', // Center content on large screens
    },
    contentWrapper: {
        width: '100%',
        maxWidth: 600, // Limit width for tablet readability
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#334155',
    },
    // Quick Actions
    quickActionsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 24,
        backgroundColor: 'white',
        paddingVertical: 16,
        borderRadius: 12,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    quickActionButton: {
        alignItems: 'center',
        gap: 8,
    },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    quickActionText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#475569',
    },
    actionLink: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#2563eb',
    },
    actionLinkDisabled: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#cbd5e1',
    },
    card: {
        backgroundColor: 'white',
        padding: 16,
        borderRadius: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    row: {
        marginBottom: 8,
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        color: '#64748b',
        fontWeight: '600',
    },
    value: {
        fontSize: 16,
        color: '#1e293b',
    },
    statusLabel: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    statusValue: {
        color: '#2563eb',
    },
    reasonBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    reasonText: {
        fontSize: 12,
        fontWeight: '600',
    },
    input: {
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 8,
        padding: 12,
        height: 100,
        textAlignVertical: 'top',
        marginBottom: 16,
        backgroundColor: '#f8fafc',
    },
    buttonGroup: {
        gap: 12,
    },
    rowButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    flexBtn: {
        flex: 1,
    },
    button: {
        paddingVertical: 14,
        borderRadius: 8,
        alignItems: 'center',
    },
    successButton: {
        backgroundColor: '#10b981', // emerald-500
    },
    warningButton: {
        backgroundColor: '#f59e0b', // amber-500
    },
    dangerButton: {
        backgroundColor: '#f43f5e', // rose-500
    },
    neutralButton: {
        backgroundColor: '#e2e8f0',
    },
    buttonText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 16,
    },
    neutralButtonText: {
        color: '#475569',
        fontWeight: '600',
        fontSize: 16,
    },
    emptyText: {
        color: '#94a3b8',
        fontStyle: 'italic',
        textAlign: 'center',
        marginVertical: 10,
    },
    // Order List Styles
    orderItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    productName: {
        fontSize: 16,
        color: '#1e293b',
        fontWeight: '500',
    },
    productPrice: {
        fontSize: 12,
        color: '#64748b',
    },
    itemTotal: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#334155',
    },
    orderTotalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#e2e8f0',
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    totalValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#2563eb',
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: 'white',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        maxHeight: '60%',
        width: '100%',
        maxWidth: 600, // Tablet optimization
        alignSelf: 'center',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    reasonItem: {
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    reasonTextItem: {
        fontSize: 16,
        color: '#334155',
    },
    // Product List Styles
    productItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    qtyControl: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    qtyBtn: {
        padding: 4,
        backgroundColor: '#f1f5f9',
        borderRadius: 4,
    },
    qtyText: {
        fontSize: 16,
        fontWeight: '600',
        minWidth: 20,
        textAlign: 'center',
    },
    saveButton: {
        backgroundColor: '#2563eb',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 12,
    },
    saveButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    }
});
