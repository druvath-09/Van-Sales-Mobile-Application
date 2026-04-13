const XLSX = require('xlsx');

// Create a new workbook
const wb = XLSX.utils.book_new();

// 1. Master Data Sheet - Companies and Warehouses
const masterData = [
    // Companies
    { Type: "Company", Name: "ABC Distributors Ltd", Code: "CMP001" },
    { Type: "Company", Name: "XYZ Trading Co", Code: "CMP002" },
    { Type: "Company", Name: "Global Foods Inc", Code: "CMP003" },

    // Warehouses
    { Type: "Warehouse", Name: "Central Warehouse", Code: "WH001", "Company Code": "CMP001" },
    { Type: "Warehouse", Name: "North Zone Storage", Code: "WH002", "Company Code": "CMP001" },
    { Type: "Warehouse", Name: "South Hub", Code: "WH003", "Company Code": "CMP002" },
    { Type: "Warehouse", Name: "East Distribution Center", Code: "WH004", "Company Code": "CMP003" }
];
const wsMaster = XLSX.utils.json_to_sheet(masterData);
XLSX.utils.book_append_sheet(wb, wsMaster, "MasterData");

// 2. Customers Sheet - Test data with required fields only
const customers = [
    {
        "Customer Code": "CUST001",
        "Customer Name": "Green Valley Supermarket",
        "Address": "123 Main Street, Hyderabad",
        "Contact": "9876543210",
        "Route": "Central Route",
        "Lat": 17.3850,
        "Lng": 78.4867
    },
    {
        "Customer Code": "CUST002",
        "Customer Name": "Fresh Mart",
        "Address": "456 Park Road, Hyderabad",
        "Contact": "9876543211",
        "Route": "Central Route",
        "Lat": 17.4065,
        "Lng": 78.4772
    },
    {
        "Customer Code": "CUST003",
        "Customer Name": "City Grocers",
        "Address": "789 Lake View, Hyderabad",
        "Contact": "9876543212",
        "Route": "North Route",
        "Lat": 17.4239,
        "Lng": 78.4738
    },
    {
        "Customer Code": "CUST004",
        "Customer Name": "Quick Stop Store",
        "Address": "321 Hill Top, Hyderabad",
        "Contact": "9876543213",
        "Route": "North Route",
        "Lat": 17.4486,
        "Lng": 78.3908
    },
    {
        "Customer Code": "CUST005",
        "Customer Name": "Daily Needs",
        "Address": "654 Garden Street, Hyderabad",
        "Contact": "9876543214",
        "Route": "South Route",
        "Lat": 17.3616,
        "Lng": 78.4747
    },
    {
        "Customer Code": "CUST006",
        "Customer Name": "Metro Bazaar",
        "Address": "987 Ring Road, Hyderabad",
        "Contact": "9876543215",
        "Route": "South Route",
        "Lat": 17.3753,
        "Lng": 78.4983
    },
    {
        "Customer Code": "CUST007",
        "Customer Name": "Corner Shop",
        "Address": "147 Station Road, Hyderabad",
        "Contact": "9876543216",
        "Route": "East Route",
        "Lat": 17.4399,
        "Lng": 78.5482
    },
    {
        "Customer Code": "CUST008",
        "Customer Name": "Family Store",
        "Address": "258 Temple Street, Hyderabad",
        "Contact": "9876543217",
        "Route": "East Route",
        "Lat": 17.4526,
        "Lng": 78.5234
    },
    {
        "Customer Code": "CUST009",
        "Customer Name": "Super Saver",
        "Address": "369 Market Area, Hyderabad",
        "Contact": "9876543218",
        "Route": "West Route",
        "Lat": 17.4147,
        "Lng": 78.3996
    },
    {
        "Customer Code": "CUST010",
        "Customer Name": "Mega Mart",
        "Address": "741 Shopping Complex, Hyderabad",
        "Contact": "9876543219",
        "Route": "West Route",
        "Lat": 17.4326,
        "Lng": 78.4071
    }
];
const wsCustomers = XLSX.utils.json_to_sheet(customers);
XLSX.utils.book_append_sheet(wb, wsCustomers, "Customers");

// 3. Routes Sheet (Optional - for future use)
const routes = [
    { "Route Code": "RT001", "Route Name": "Central Daily Route", "Warehouse Code": "WH001", "Sales Rep": "u1" },
    { "Route Code": "RT002", "Route Name": "North Zone Route", "Warehouse Code": "WH002", "Sales Rep": "u2" },
    { "Route Code": "RT003", "Route Name": "South Hub Route", "Warehouse Code": "WH003", "Sales Rep": "u3" },
    { "Route Code": "RT004", "Route Name": "East Distribution Route", "Warehouse Code": "WH004", "Sales Rep": "u4" },
    { "Route Code": "RT005", "Route Name": "West Coverage Route", "Warehouse Code": "WH001", "Sales Rep": "u5" }
];
const wsRoutes = XLSX.utils.json_to_sheet(routes);
XLSX.utils.book_append_sheet(wb, wsRoutes, "Routes");

// Write the file
XLSX.writeFile(wb, "JourneyPlan_Test_Data.xlsx");
console.log("✅ Test Excel file generated: JourneyPlan_Test_Data.xlsx");
