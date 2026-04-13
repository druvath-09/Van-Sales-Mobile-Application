const fetch = require('node-fetch');

const API_URL = 'http://192.168.1.36:3000/plans';

console.log(`Testing connectivity to ${API_URL}...`);

fetch(API_URL)
    .then(res => {
        console.log(`Status: ${res.status}`);
        if (res.ok) {
            console.log('Success! Server is reachable.');
        } else {
            console.log('Server is reachable but returned error.');
        }
    })
    .catch(err => {
        console.error('Connection failed:', err.message);
        console.error('Make sure the server is running and the IP is correct.');
    });
