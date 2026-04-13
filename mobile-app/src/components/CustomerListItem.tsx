import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Link } from 'expo-router';
import { Customer, Visit } from '../context/MockDataContext';

interface CustomerListItemProps {
    visit: Visit;
    customer: Customer;
}

export default function CustomerListItem({ visit, customer }: CustomerListItemProps) {
    const getStatusColor = (status: Visit['status']) => {
        switch (status) {
            case 'completed': return '#10b981'; // emerald-500
            case 'missed': return '#f43f5e'; // rose-500
            case 'zero_sales': return '#f59e0b'; // amber-500
            case 'skipped': return '#64748b'; // slate-500
            default: return '#3b82f6'; // blue-500 (pending)
        }
    };

    const statusColor = getStatusColor(visit.status);

    return (
        <Link href={`/customer/${customer.id}`} asChild>
            <TouchableOpacity style={StyleSheet.flatten([styles.card, { flex: 1, margin: 8 }])}>
                <View style={[styles.statusStrip, { backgroundColor: statusColor }]} />

                <View style={styles.content}>
                    <Text style={styles.name}>{customer.name}</Text>
                    <Text style={styles.route}>{customer.address || ''}</Text>

                    <View style={styles.divider} />

                    <View style={styles.detailsRow}>
                        <Text style={styles.label}>Customer Code</Text>
                        <Text style={styles.separator}>:</Text>
                        <Text style={styles.value}>{customer.code}</Text>
                    </View>

                    <View style={styles.detailsRow}>
                        <Text style={styles.label}>Contact No.</Text>
                        <Text style={styles.separator}>:</Text>
                        <Text style={styles.value}>{customer.contactNumber}</Text>
                    </View>

                    {visit.status && visit.status !== 'pending' ? (
                        <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
                            <Text style={[styles.statusText, { color: statusColor }]}>
                                {visit.status.replace('_', ' ').toUpperCase()}
                            </Text>
                        </View>
                    ) : null}
                </View>
            </TouchableOpacity>
        </Link>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: 'white',
        borderRadius: 12,
        marginBottom: 16,
        flexDirection: 'row',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        overflow: 'hidden',
    },
    statusStrip: {
        width: 6,
        height: '100%',
    },
    content: {
        flex: 1,
        padding: 16,
    },
    name: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1e293b',
        marginBottom: 4,
    },
    route: {
        fontSize: 14,
        color: '#94a3b8',
        marginBottom: 12,
    },
    divider: {
        height: 1,
        backgroundColor: '#f1f5f9',
        marginBottom: 12,
    },
    detailsRow: {
        flexDirection: 'row',
        marginBottom: 6,
    },
    label: {
        width: 100,
        fontSize: 14,
        color: '#64748b',
    },
    separator: {
        width: 10,
        fontSize: 14,
        color: '#64748b',
    },
    value: {
        flex: 1,
        fontSize: 14,
        fontWeight: '600',
        color: '#334155', // Slate-700 for better contrast
    },
    statusBadge: {
        position: 'absolute',
        top: 16,
        right: 16,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    statusText: {
        fontSize: 10,
        fontWeight: 'bold',
    }

});
