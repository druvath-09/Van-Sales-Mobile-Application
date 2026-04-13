const db = require('./models');

const seed = async () => {
    try {
        console.log('Syncing database...');
        await db.sequelize.sync({ force: true });
        console.log('Database synced (force: true)');

        // 1. Companies
        console.log('Creating Companies...');
        const companies = await db.Company.bulkCreate([
            { code: 'CMP001', name: 'Metro Distributors' },
            { code: 'CMP002', name: 'Urban Retail Supplies' },
            { code: 'CMP003', name: 'Bharat FMCG Ltd' },
            { code: 'CMP004', name: 'Southern Beverages Co' },
            { code: 'CMP005', name: 'Golden Harvest Foods' }
        ]);

        // 2. Warehouses
        console.log('Creating Warehouses...');
        const warehouses = await db.Warehouse.bulkCreate([
            // Metro Distributors (CMP001) — 2 warehouses
            { code: 'WH001', name: 'Metro Central',       CompanyId: companies[0].id },
            { code: 'WH002', name: 'Metro North',         CompanyId: companies[0].id },
            // Urban Retail Supplies (CMP002) — 1 warehouse
            { code: 'WH003', name: 'Urban South',         CompanyId: companies[1].id },
            // Bharat FMCG Ltd (CMP003) — 2 warehouses
            { code: 'WH004', name: 'Bharat Secunderabad',  CompanyId: companies[2].id },
            { code: 'WH005', name: 'Bharat Kukatpally',    CompanyId: companies[2].id },
            // Southern Beverages Co (CMP004) — 2 warehouses
            { code: 'WH006', name: 'Southern Jubilee Hub', CompanyId: companies[3].id },
            { code: 'WH007', name: 'Southern LB Nagar',    CompanyId: companies[3].id },
            // Golden Harvest Foods (CMP005) — 1 warehouse
            { code: 'WH008', name: 'Golden Ameerpet',      CompanyId: companies[4].id }
        ]);

        // 3. Users
        console.log('Creating Users...');
        await db.User.bulkCreate([
            { username: 'rajesh',  name: 'Rajesh Kumar',    role: 'Van Sales', password: 'password123', CompanyId: companies[0].id },
            { username: 'suresh',  name: 'Suresh Reddy',    role: 'Van Sales', password: 'password123', CompanyId: companies[0].id },
            { username: 'vikram',  name: 'Vikram Singh',    role: 'Van Sales', password: 'password123', CompanyId: companies[1].id },
            { username: 'priya',   name: 'Priya Sharma',    role: 'Van Sales', password: 'password123', CompanyId: companies[2].id },
            { username: 'arjun',   name: 'Arjun Nair',      role: 'Van Sales', password: 'password123', CompanyId: companies[3].id },
            { username: 'meena',   name: 'Meena Devi',      role: 'Van Sales', password: 'password123', CompanyId: companies[4].id }
        ]);

        // 4. Customers
        console.log('Creating 50 Customers...');
        const customersData = [];
        const areas = ['Madhapur', 'Gachibowli', 'Kondapur', 'Hitech City', 'Jubilee Hills', 'Banjara Hills', 'Kukatpally', 'Ameerpet', 'Begumpet', 'Secunderabad'];
        const storeTypes = ['Kirana', 'General Store', 'Supermarket', 'Traders', 'Mart'];
        const firstNames = ['Sri', 'Sai', 'Venkateswara', 'Laxmi', 'Balaji', 'Durga', 'Siva', 'Ganesh', 'Om', 'Royal'];

        for (let i = 1; i <= 50; i++) {
            const code = `CUS${String(i).padStart(4, '0')}`;
            const area = areas[i % areas.length];
            const firstName = firstNames[i % firstNames.length];
            const storeType = storeTypes[i % storeTypes.length];
            const name = `${firstName} ${storeType}`;

            // Random lat/lng around Hyderabad (approx 17.3850, 78.4867)
            // Variation of ~0.1 degrees is roughly 10km
            const lat = 17.3850 + (Math.random() * 0.15 - 0.075);
            const lng = 78.4867 + (Math.random() * 0.15 - 0.075);

            customersData.push({
                code: code,
                name: name,
                address: `Plot No ${i + 10}, ${area}, Hyderabad, Telangana`,
                contactNumber: `9${Math.floor(Math.random() * 1000000000).toString().padStart(9, '0')}`,
                lat: parseFloat(lat.toFixed(6)),
                lng: parseFloat(lng.toFixed(6)),
                WarehouseId: warehouses[i % warehouses.length].id
            });
        }

        await db.Customer.bulkCreate(customersData);

        console.log('-------------------------------------------');
        console.log('✅ Seed completed successfully!');
        console.log(`Created: ${companies.length} Companies`);
        console.log(`Created: ${warehouses.length} Warehouses`);
        console.log(`Created: 6 Users`);
        console.log(`Created: ${customersData.length} Customers`);
        console.log('-------------------------------------------');

        process.exit(0);
    } catch (error) {
        console.error('❌ Seed failed:', error);
        process.exit(1);
    }
};

seed();
