const XLSX = require('xlsx');
const db = require('../models');

exports.uploadExcel = async (req, res) => {
    try {
        console.log("Upload request received");
        if (!req.file) {
            console.error("No file in request");
            return res.status(400).json({ error: "No file uploaded" });
        }

        console.log("File received:", req.file.originalname, req.file.size);

        let workbook;
        try {
            workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
        } catch (parseError) {
            console.error("XLSX Parse Error:", parseError);
            return res.status(400).json({ error: "Invalid Excel file format" });
        }

        const sheetName = workbook.SheetNames[0];
        console.log("Sheet Name:", sheetName);
        const sheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(sheet);

        console.log("Data extracted, rows:", data.length);

        if (!data.length) {
            return res.status(400).json({ error: "Excel file is empty" });
        }

        const row = data[0]; // Basic version → first row only
        console.log("Processing First Row:", JSON.stringify(row));

        // Find matching DB records
        let company = null;
        let warehouse = null;
        let user = null;

        // Try to find company by code OR name
        if (row.companyCode) {
            company = await db.Company.findOne({ where: { code: row.companyCode } });
            console.log("Company found by code:", company ? company.name : "No");
        } else if (row['Company Name'] || row.companyName) {
            const companyName = row['Company Name'] || row.companyName;
            company = await db.Company.findOne({ where: { name: companyName } });
            console.log("Company found by name:", company ? company.name : "No");
        }

        // Try to find warehouse by code OR name
        if (row.warehouseCode) {
            warehouse = await db.Warehouse.findOne({ where: { code: row.warehouseCode } });
            console.log("Warehouse found by code:", warehouse ? warehouse.name : "No");
        } else if (row['WareHouse Name'] || row['Warehouse Name'] || row['Warehouse'] || row.warehouseName) {
            const warehouseName = row['WareHouse Name'] || row['Warehouse Name'] || row['Warehouse'] || row.warehouseName;
            warehouse = await db.Warehouse.findOne({ where: { name: warehouseName } });
            console.log("Warehouse found by name:", warehouse ? warehouse.name : "No");
        }

        // Try to find user by name
        if (row.userName || row['userName']) {
            const userName = row.userName || row['userName'];
            user = await db.User.findOne({ where: { name: userName } });
            console.log("User found:", user ? user.name : "No");
        }

        res.json({
            basicInfo: {
                planName: row.planName || "",
                routeCode: row.routeCode || "",
                startDate: row.startDate || "",
                endDate: row.endDate || "",
                companyId: company ? company.id : "",
                warehouseId: warehouse ? warehouse.id : "",
                userId: user ? user.id : ""
            }
        });

    } catch (err) {
        console.error("Upload Controller Error:", err);
        res.status(500).json({ error: err.message });
    }
};
