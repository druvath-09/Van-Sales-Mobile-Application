import React, { useRef, useState } from "react";
import { useMockData } from "../context/MockDataContext";
import API from "../api/axiosConfig";
import {
    Upload,
    FileSpreadsheet,
    MapPin,
    Hash,
    Calendar,
    Building2,
    Warehouse,
    User,
    Loader2,
    CheckCircle2
} from "lucide-react";
import "./BasicInfoStep.css";

const BasicInfoStep = ({ basicInfo, setBasicInfo, errors }) => {
    const { companies, warehouses, users } = useMockData();
    const fileInputRef = useRef(null);
    const [uploading, setUploading] = useState(false);
    const [uploadSuccess, setUploadSuccess] = useState(false);

    const handleChange = (field, value) => {
        if (field === "companyId") {
            setBasicInfo(prev => ({
                ...prev,
                companyId: value,
                warehouseId: ""
            }));
        } else {
            setBasicInfo(prev => ({
                ...prev,
                [field]: value
            }));
        }
    };

    const handleExcelUpload = async (file) => {
        if (!file) return;
        try {
            setUploading(true);
            setUploadSuccess(false);
            const formData = new FormData();
            formData.append("file", file);

            const res = await API.post("/upload/excel", formData);

            setBasicInfo(prev => ({
                ...prev,
                ...res.data.basicInfo
            }));
            setUploadSuccess(true);
            setTimeout(() => setUploadSuccess(false), 3000);
        } catch (err) {
            console.error("Excel upload failed:", err);
            alert("Excel upload failed");
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const filteredWarehouses = warehouses.filter(
        w => w.CompanyId == basicInfo.companyId
    );

    return (
        <div className="basic-info-container">
            {/* Excel Upload Banner */}
            <div
                className={`excel-upload-zone ${uploading ? "uploading" : ""} ${uploadSuccess ? "success" : ""}`}
                onClick={() => !uploading && fileInputRef.current?.click()}
            >
                <input
                    type="file"
                    ref={fileInputRef}
                    accept=".xlsx,.xls"
                    style={{ display: "none" }}
                    onChange={(e) => handleExcelUpload(e.target.files[0])}
                />
                <div className="excel-upload-icon">
                    {uploading ? (
                        <Loader2 size={24} className="spin" />
                    ) : uploadSuccess ? (
                        <CheckCircle2 size={24} />
                    ) : (
                        <FileSpreadsheet size={24} />
                    )}
                </div>
                <div className="excel-upload-text">
                    <span className="excel-upload-title">
                        {uploading ? "Importing..." : uploadSuccess ? "Import Successful!" : "Quick Fill from Excel"}
                    </span>
                    <span className="excel-upload-subtitle">
                        {uploading ? "Reading your file" : uploadSuccess ? "Fields have been populated" : "Upload .xlsx to auto-fill all fields"}
                    </span>
                </div>
                {!uploading && !uploadSuccess && <Upload size={18} className="excel-upload-arrow" />}
            </div>

            {/* Form Card */}
            <div className="form-section">
                <h3 className="basic-info-section-title">Route Details</h3>

                {/* Route Name & Code - side by side */}
                <div className="basic-info-grid-2">
                    <div className="form-group">
                        <label className="form-label">
                            <MapPin size={14} className="label-icon" />
                            Route Name <span className="required">*</span>
                        </label>
                        <input
                            type="text"
                            className={`form-input ${errors?.planName ? "input-error" : ""}`}
                            placeholder="e.g. Hyderabad Route"
                            value={basicInfo.planName}
                            onChange={(e) => handleChange("planName", e.target.value)}
                        />
                        {errors?.planName && <span className="error-text">{errors.planName}</span>}
                    </div>

                    <div className="form-group">
                        <label className="form-label">
                            <Hash size={14} className="label-icon" />
                            Route Code <span className="required">*</span>
                        </label>
                        <input
                            type="text"
                            className={`form-input ${errors?.routeCode ? "input-error" : ""}`}
                            placeholder="e.g. RT101"
                            value={basicInfo.routeCode}
                            onChange={(e) => handleChange("routeCode", e.target.value)}
                        />
                        {errors?.routeCode && <span className="error-text">{errors.routeCode}</span>}
                    </div>
                </div>

                {/* Dates - side by side */}
                <div className="basic-info-grid-2">
                    <div className="form-group">
                        <label className="form-label">
                            <Calendar size={14} className="label-icon" />
                            Start Date <span className="required">*</span>
                        </label>
                        <input
                            type="date"
                            className={`form-input ${errors?.startDate ? "input-error" : ""}`}
                            value={basicInfo.startDate}
                            onChange={(e) => handleChange("startDate", e.target.value)}
                        />
                        {errors?.startDate && <span className="error-text">{errors.startDate}</span>}
                    </div>

                    <div className="form-group">
                        <label className="form-label">
                            <Calendar size={14} className="label-icon" />
                            End Date <span className="required">*</span>
                        </label>
                        <input
                            type="date"
                            className={`form-input ${errors?.endDate ? "input-error" : ""}`}
                            value={basicInfo.endDate}
                            onChange={(e) => handleChange("endDate", e.target.value)}
                        />
                        {errors?.endDate && <span className="error-text">{errors.endDate}</span>}
                    </div>
                </div>

                <div className="basic-info-divider" />

                <h3 className="basic-info-section-title">Assignment</h3>

                {/* Company & Warehouse - side by side */}
                <div className="basic-info-grid-2">
                    <div className="form-group">
                        <label className="form-label">
                            <Building2 size={14} className="label-icon" />
                            Company <span className="required">*</span>
                        </label>
                        <select
                            className={`form-select ${errors?.companyId ? "input-error" : ""}`}
                            value={basicInfo.companyId}
                            onChange={(e) => handleChange("companyId", e.target.value)}
                        >
                            <option value="">Select Company</option>
                            {companies.map(company => (
                                <option key={company.id} value={company.id}>
                                    {company.name}
                                </option>
                            ))}
                        </select>
                        {errors?.companyId && <span className="error-text">{errors.companyId}</span>}
                    </div>

                    <div className="form-group">
                        <label className="form-label">
                            <Warehouse size={14} className="label-icon" />
                            Warehouse <span className="required">*</span>
                        </label>
                        <select
                            className={`form-select ${errors?.warehouseId ? "input-error" : ""} ${!basicInfo.companyId ? "select-disabled" : ""}`}
                            value={basicInfo.warehouseId}
                            onChange={(e) => handleChange("warehouseId", e.target.value)}
                            disabled={!basicInfo.companyId}
                        >
                            <option value="">
                                {!basicInfo.companyId ? "Select a company first" : "Select Warehouse"}
                            </option>
                            {filteredWarehouses.map(warehouse => (
                                <option key={warehouse.id} value={warehouse.id}>
                                    {warehouse.name}
                                </option>
                            ))}
                        </select>
                        {errors?.warehouseId && <span className="error-text">{errors.warehouseId}</span>}
                    </div>
                </div>

                {/* Van User - full width */}
                <div className="form-group">
                    <label className="form-label">
                        <User size={14} className="label-icon" />
                        Van Sales Employee <span className="required">*</span>
                    </label>
                    <select
                        className={`form-select ${errors?.userId ? "input-error" : ""}`}
                        value={basicInfo.userId}
                        onChange={(e) => handleChange("userId", e.target.value)}
                    >
                        <option value="">Select Van User</option>
                        {users.filter(u => u.role === "Van Sales").map(user => (
                            <option key={user.id} value={user.id}>
                                {user.name}
                            </option>
                        ))}
                    </select>
                    {errors?.userId && <span className="error-text">{errors.userId}</span>}
                </div>
            </div>
        </div>
    );
};

export default BasicInfoStep;
