const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const uploadController = require('../controllers/uploadController');
const db = require('../models');

/*
========================================
EXCEL UPLOAD ROUTE
========================================
*/
router.post('/upload/excel', upload.single('file'), uploadController.uploadExcel);

/*
========================================
COMPANIES
========================================
*/
router.get('/companies', async (req, res) => {
    try {
        const data = await db.Company.findAll();
        res.json(data);
    } catch (e) {
        console.error('GET /companies error:', e);
        res.status(500).json({ error: e.message });
    }
});

/*
========================================
WAREHOUSES
========================================
*/
router.get('/warehouses', async (req, res) => {
    try {
        const data = await db.Warehouse.findAll({ include: db.Company });
        res.json(data);
    } catch (e) {
        console.error('GET /warehouses error:', e);
        res.status(500).json({ error: e.message });
    }
});

/*
========================================
CUSTOMERS
========================================
*/
router.get('/customers', async (req, res) => {
    try {
        const data = await db.Customer.findAll({ include: db.Warehouse });
        res.json(data);
    } catch (e) {
        console.error('GET /customers error:', e);
        res.status(500).json({ error: e.message });
    }
});

/*
========================================
PLANS
========================================
*/
router.get('/plans', async (req, res) => {
    try {
        const data = await db.JourneyPlan.findAll({
            include: [
                { model: db.User, include: [db.Company] },
                {
                    model: db.Customer,
                    include: [{ model: db.Warehouse, include: [db.Company] }],
                    through: { attributes: ['visitTime', 'visitDuration', 'priority', 'status', 'notes', 'reason', 'orders'] }
                }
            ]
        });
        res.json(data);
    } catch (e) {
        console.error('GET /plans error:', e);
        res.status(500).json({ error: e.message });
    }
});

router.post('/plans', async (req, res) => {
    try {
        const { planName, routeCode, userId, startDate, endDate, customers, schedule, visitFrequency } = req.body;

        if (!customers || customers.length === 0) {
            return res.status(400).json({ error: 'At least one customer is required.' });
        }

        const plan = await db.JourneyPlan.create({
            name: planName,
            code: routeCode,
            startDate,
            endDate,
            UserId: userId,
            visitFrequency: visitFrequency || null
        });

        if (customers && customers.length > 0) {
            // Build a schedule lookup by customerId for visit time/duration
            const schedMap = {};
            if (schedule && Array.isArray(schedule)) {
                schedule.forEach(s => { schedMap[String(s.customerId)] = s; });
            }

            const customerInstances = await db.Customer.findAll({
                where: { id: customers }
            });

            for (const cust of customerInstances) {
                const sched = schedMap[String(cust.id)] || {};
                await plan.addCustomer(cust, {
                    through: {
                        visitTime: sched.time || null,
                        visitDuration: sched.duration || 30,
                        priority: sched.priority || 'Normal'
                    }
                });
            }
        }

        res.json(plan);
    } catch (e) {
        console.error('POST /plans error:', e.message, e.original?.message || '');
        res.status(500).json({ error: e.message });
    }
});

/*
========================================
USER SCHEDULE (cross-plan conflict check)
========================================
*/
router.get('/plans/user-schedule', async (req, res) => {
    try {
        const { userId, startDate, endDate, excludePlanId } = req.query;
        if (!userId) return res.json([]);

        // Op already imported at top of file

        // Find all plans for this user whose date range overlaps the requested range
        const where = { UserId: userId };
        if (startDate && endDate) {
            where.startDate = { [Op.lte]: endDate };
            where.endDate = { [Op.gte]: startDate };
        }
        if (excludePlanId) {
            where.id = { [Op.ne]: excludePlanId };
        }

        const plans = await db.JourneyPlan.findAll({ where });
        if (plans.length === 0) return res.json([]);

        const planIds = plans.map(p => p.id);
        const pcs = await db.PlanCustomer.findAll({
            where: { JourneyPlanId: planIds },
            include: [{ model: db.Customer, attributes: ['id', 'name'] }]
        });

        // Return flat list of { planId, planName, customerId, customerName, visitTime, visitDuration }
        const result = pcs
            .filter(pc => pc.visitTime) // only entries that have a time set
            .map(pc => {
                const plan = plans.find(p => p.id === pc.JourneyPlanId);
                return {
                    planId: pc.JourneyPlanId,
                    planName: plan?.name || '',
                    customerId: pc.CustomerId,
                    customerName: pc.Customer?.name || '',
                    visitTime: pc.visitTime,
                    visitDuration: pc.visitDuration || 30
                };
            });

        res.json(result);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

router.put('/plans/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { customers } = req.body; // Expecting full plan object or just customers

        const plan = await db.JourneyPlan.findByPk(id);
        if (!plan) return res.status(404).json({ error: 'Plan not found' });

        // Update customer statuses
        if (customers && Array.isArray(customers)) {
            for (const c of customers) {
                // Find the join table entry
                const planCustomer = await db.PlanCustomer.findOne({
                    where: {
                        JourneyPlanId: id,
                        CustomerId: c.id
                    }
                });

                if (planCustomer) {
                    await planCustomer.update({
                        status: c.status,
                        notes: c.notes,
                        visitTime: c.visitTime,
                        reason: c.reason,
                        orders: c.orders
                    });
                }
            }

            // Auto-calculate plan status based on customer visit statuses
            const allPlanCustomers = await db.PlanCustomer.findAll({
                where: { JourneyPlanId: id }
            });

            const statuses = allPlanCustomers.map(pc => (pc.status || 'Pending').toLowerCase());
            const total = statuses.length;
            const completedCount = statuses.filter(s => s === 'completed' || s === 'zero_sales').length;
            const inProgressCount = statuses.filter(s => s !== 'pending').length;

            let newPlanStatus = 'Draft';
            const isDaily = (plan.visitFrequency || '').toLowerCase() === 'daily';
            const today = new Date().toISOString().split('T')[0];

            if (total > 0) {
                if (completedCount === total) {
                    // For daily plans, only mark "Completed" if today is the last day (endDate)
                    if (isDaily && plan.endDate && today < plan.endDate) {
                        newPlanStatus = 'In Progress';
                    } else {
                        newPlanStatus = 'Completed';
                    }
                } else if (inProgressCount > 0) {
                    newPlanStatus = 'In Progress';
                } else {
                    newPlanStatus = 'Pending';
                }
            }

            await plan.update({ status: newPlanStatus });
        }
        await plan.reload();
        res.json({ message: 'Plan updated', status: plan.status });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

router.delete('/plans/:id', async (req, res) => {
    try {
        const plan = await db.JourneyPlan.findByPk(req.params.id);
        if (!plan) return res.status(404).json({ error: 'Plan not found' });

        // Delete associated PlanCustomer rows first
        await db.PlanCustomer.destroy({ where: { JourneyPlanId: plan.id } });
        await plan.destroy();

        res.json({ message: 'Plan deleted successfully' });
    } catch (e) {
        console.error('DELETE /plans/:id error:', e);
        res.status(500).json({ error: e.message });
    }
});

/*
========================================
USERS
========================================
*/
router.get('/users', async (req, res) => {
    try {
        const users = await db.User.findAll();
        res.json(users);
    } catch (e) {
        console.error('GET /users error:', e);
        res.status(500).json({ error: e.message });
    }
});

/*
========================================
VEHICLES
========================================
*/
router.get('/vehicles', async (req, res) => {
    // Return empty array or fetch from DB if model exists
    res.json([]);
});

module.exports = router;
