import * as XLSX from 'xlsx';

export const readExcelFile = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });

                const result = {
                    companies: [],
                    warehouses: [],
                    customers: [],
                    routes: []
                };

                // Helper to get sheet data with case-insensitive search
                const getSheetData = (namePattern) => {
                    const sheetName = workbook.SheetNames.find(n => n.toLowerCase() === namePattern.toLowerCase());
                    return sheetName ? XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]) : [];
                };

                // Try to read specific sheets
                result.companies = getSheetData('MasterData').filter(row => row.Type === 'Company');
                result.warehouses = getSheetData('MasterData').filter(row => row.Type === 'Warehouse');
                result.customers = getSheetData('Customers');
                result.routes = getSheetData('Routes');

                // Fallback: If no specific structure, inspect first sheet
                if (!result.customers.length && !result.routes.length) {
                    const firstSheetName = workbook.SheetNames[0];
                    const rawData = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName]);

                    if (rawData.length > 0) {
                        const firstRow = rawData[0];
                        // Check if it looks like Routes
                        if (firstRow['Route Name'] || firstRow['Route Code']) {
                            result.routes = rawData;
                        }
                        // Check if it looks like Customers
                        else if (firstRow['Customer Name'] || firstRow['Customer Code']) {
                            result.customers = rawData;
                        }
                    }
                }

                resolve(result);
            } catch (error) {
                reject(error);
            }
        };
        reader.onerror = (error) => reject(error);
        reader.readAsArrayBuffer(file);
    });
};

export const generateTemplate = () => {
    const wb = XLSX.utils.book_new();

    // 1. Master Data Sheet - Companies and Warehouses
    const masterData = [
        { Type: "Company", Name: "New Global Sales", Code: "CMP999" },
        { Type: "Warehouse", Name: "North Warehouse", Code: "WH999", "Company Code": "CMP999" }
    ];
    const wsMaster = XLSX.utils.json_to_sheet(masterData);
    XLSX.utils.book_append_sheet(wb, wsMaster, "MasterData");

    // 2. Customers Sheet - Only required fields
    const customers = [
        {
            "Customer Code": "CUST100",
            "Customer Name": "Downtown Cafe",
            "Address": "Main St, City Center",
            "Contact": "555-0101",
            "Route": "Downtown Route",
            "Lat": 17.4,
            "Lng": 78.4
        }
    ];
    const wsCustomers = XLSX.utils.json_to_sheet(customers);
    XLSX.utils.book_append_sheet(wb, wsCustomers, "Customers");

    // 3. Routes Sheet (Optional - for future use)
    const routes = [
        { "Route Code": "RT100", "Route Name": "Downtown Daily", "Warehouse Code": "WH999", "Sales Rep": "u1" }
    ];
    const wsRoutes = XLSX.utils.json_to_sheet(routes);
    XLSX.utils.book_append_sheet(wb, wsRoutes, "Routes");

    XLSX.writeFile(wb, "JourneyPlan_Import_Template.xlsx");
};
