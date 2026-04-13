const sequelize = require('../config/database');
const { DataTypes } = require('sequelize');

const Company = sequelize.define('Company', {
    code: { type: DataTypes.STRING, unique: true, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    status: { type: DataTypes.STRING, defaultValue: 'Active' }
});

const Warehouse = sequelize.define('Warehouse', {
    code: { type: DataTypes.STRING, unique: true, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
});

const Customer = sequelize.define('Customer', {
    code: { type: DataTypes.STRING, unique: true, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    address: { type: DataTypes.TEXT },
    lat: { type: DataTypes.FLOAT },
    lng: { type: DataTypes.FLOAT },
    contactNumber: { type: DataTypes.STRING }
});

const User = sequelize.define('User', {
    username: { type: DataTypes.STRING, unique: true, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.STRING, defaultValue: 'Sales' },
    password: { type: DataTypes.STRING, allowNull: false } // Keeping it simple for now
});

const JourneyPlan = sequelize.define('JourneyPlan', {
    code: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    startDate: { type: DataTypes.DATEONLY, allowNull: false },
    endDate: { type: DataTypes.DATEONLY, allowNull: false },
    status: { type: DataTypes.STRING, defaultValue: 'Draft' }, // Draft, Scheduled, Completed
    visitFrequency: { type: DataTypes.STRING }
});

// Relationships
Company.hasMany(Warehouse);
Warehouse.belongsTo(Company);

Warehouse.hasMany(Customer);
Customer.belongsTo(Warehouse);

User.belongsTo(Company); // Optional linkage

const PlanCustomer = sequelize.define('PlanCustomer', {
    status: { type: DataTypes.STRING, defaultValue: 'Pending' },
    visitDate: { type: DataTypes.DATEONLY }, // Specific scheduled date if daily plan
    visitTime: { type: DataTypes.STRING },   // e.g. '09:00'
    visitDuration: { type: DataTypes.INTEGER, defaultValue: 30 }, // minutes
    priority: { type: DataTypes.STRING, defaultValue: 'Normal' },
    notes: { type: DataTypes.TEXT, defaultValue: '' },
    reason: { type: DataTypes.STRING, defaultValue: '' },
    orders: { type: DataTypes.TEXT, defaultValue: '[]',
        get() { try { return JSON.parse(this.getDataValue('orders') || '[]'); } catch { return []; } },
        set(val) { this.setDataValue('orders', JSON.stringify(val || [])); }
    },
});

JourneyPlan.belongsTo(User);
User.hasMany(JourneyPlan);

JourneyPlan.belongsToMany(Customer, { through: PlanCustomer });
Customer.belongsToMany(JourneyPlan, { through: PlanCustomer });

// Direct associations on PlanCustomer for include-queries (reuse same FK, no extra constraints)
PlanCustomer.belongsTo(Customer, { foreignKey: 'CustomerId', constraints: false });
PlanCustomer.belongsTo(JourneyPlan, { foreignKey: 'JourneyPlanId', constraints: false });
Customer.hasMany(PlanCustomer, { foreignKey: 'CustomerId', constraints: false });
JourneyPlan.hasMany(PlanCustomer, { foreignKey: 'JourneyPlanId', constraints: false });

const db = {
    sequelize,
    Company,
    Warehouse,
    Customer,
    User,
    JourneyPlan,
    PlanCustomer
};

module.exports = db;
