import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useMockData } from '../src/context/MockDataContext';

export default function LoginScreen() {
    const [username, setUsername] = useState('rajesh'); // Pre-fill with valid user
    const [password, setPassword] = useState('');
    const router = useRouter();
    const { login } = useMockData();

    const handleLogin = () => {
        if (login(username)) {
            router.replace('/home');
        } else {
            Alert.alert('Login Failed', 'Invalid username or password');
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.logoContainer}>
                <Text style={styles.title}>Van Sales App</Text>
                <Text style={styles.subtitle}>Journey Plan Management</Text>
            </View>

            <View style={styles.formContainer}>
                <Text style={styles.label}>Username</Text>
                <TextInput
                    style={styles.input}
                    value={username}
                    onChangeText={setUsername}
                    placeholder="Enter username"
                    autoCapitalize="none"
                />

                <Text style={styles.label}>Password</Text>
                <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter password"
                    secureTextEntry
                />

                <TouchableOpacity style={styles.button} onPress={handleLogin}>
                    <Text style={styles.buttonText}>Login</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#cbd5e1', // Slate-300
        justifyContent: 'center',
        padding: 20,
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 40,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#1e293b', // Slate-800
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#475569', // Slate-600
    },
    formContainer: {
        backgroundColor: 'white',
        padding: 24,
        borderRadius: 16,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        width: '100%',
        maxWidth: 400, // Limit width on tablets
        alignSelf: 'center', // Center on tablets
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#334155', // Slate-700
        marginBottom: 6,
    },
    input: {
        backgroundColor: '#f1f5f9', // Slate-100
        borderWidth: 1,
        borderColor: '#e2e8f0', // Slate-200
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        marginBottom: 16,
        color: '#0f172a',
    },
    button: {
        backgroundColor: '#2563eb', // Blue-600
        paddingVertical: 14,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 8,
    },
    buttonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
