import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { useNavigate } from 'react-router-dom';
import { useMockData } from '../context/MockDataContext';
import CustomerSelection from '../components/CustomerSelection';
import BasicInfoStep from '../components/BasicInfoStep';
import {
    Save,
    ArrowRight,
    ArrowLeft,
    Check,
    Trash
} from 'lucide-react';

import './CreateJourneyPlan.css';

const steps = [
    { id: 1, label: 'Basic Information' },
    { id: 2, label: 'Customers' },
    { id: 3, label: 'Schedule' },
    { id: 4, label: 'Review' }
];

const CreateJourneyPlan = () => {

    const navigate = useNavigate();

    const {
        addPlan,
        users,
        companies,
        warehouses,
        customers
    } = useMockData();

    const [currentStep, setCurrentStep] = useState(1);

    const [basicInfo, setBasicInfo] = useState({
        planName: "",
        routeCode: `RT${Math.floor(Math.random() * 1000)}`,
        startDate: new Date().toISOString().split('T')[0],
        endDate: "",
        companyId: "",
        warehouseId: "",
        userId: "",
        vehicleId: "",
        status: "scheduled"
    });

    const [selectedCustomers, setSelectedCustomers] = useState([]);
    const [visitFrequency, setVisitFrequency] = useState("Daily");
    const [schedule, setSchedule] = useState([]);
    const [errors, setErrors] = useState({});
    const [existingUserSchedule, setExistingUserSchedule] = useState([]); // visits from OTHER plans for same user/dates

    /* ---------- helpers ---------- */
    /** Parse any time string (HH:MM or ISO date) to minutes since midnight */
    const toMin = (t) => {
        if (!t) return 9 * 60;
        // Handle ISO date string like "2026-02-14T17:09:05.678Z"
        if (t.includes('T')) {
            const d = new Date(t);
            if (!isNaN(d)) return d.getHours() * 60 + d.getMinutes();
        }
        const [h, m] = t.split(':').map(Number);
        return (isNaN(h) ? 9 : h) * 60 + (isNaN(m) ? 0 : m);
    };
    const fromMin = (m) => { const hh = Math.floor(((m % 1440) + 1440) % 1440 / 60); const mm = ((m % 1440) + 1440) % 1440 % 60; return `${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`; };
    /** Format minutes to 12-hr display like "09:30 AM" */
    const to12hr = (t) => {
        const mins = typeof t === 'number' ? t : toMin(t);
        const hh24 = Math.floor(((mins % 1440) + 1440) % 1440 / 60);
        const mm = ((mins % 1440) + 1440) % 1440 % 60;
        const period = hh24 >= 12 ? 'PM' : 'AM';
        const hh12 = hh24 === 0 ? 12 : hh24 > 12 ? hh24 - 12 : hh24;
        return `${hh12}:${String(mm).padStart(2,'0')} ${period}`;
    };
    /** Normalize any time value to 12-hr display */
    const displayTime = (t) => to12hr(toMin(t));

    const overlaps = (aTime, aDur, bTime, bDur) => {
        const aS = toMin(aTime), aE = aS + (aDur || 30);
        const bS = toMin(bTime), bE = bS + (bDur || 30);
        return aS < bE && bS < aE;
    };

    /** Returns a Set of customerIds whose time slots overlap with another in THIS plan */
    const getConflicts = (items) => {
        const conflicts = new Set();
        for (let i = 0; i < items.length; i++) {
            for (let j = i + 1; j < items.length; j++) {
                if (overlaps(items[i].time, items[i].duration, items[j].time, items[j].duration)) {
                    conflicts.add(items[i].customerId);
                    conflicts.add(items[j].customerId);
                }
            }
        }
        return conflicts;
    };

    /** Returns a map of customerId → { planName, visitTime } for items that clash with another plan's schedule */
    const getCrossPlanConflicts = (items) => {
        const crossConflicts = new Map();
        for (const item of items) {
            for (const ext of existingUserSchedule) {
                if (overlaps(item.time, item.duration, ext.visitTime, ext.visitDuration)) {
                    crossConflicts.set(item.customerId, {
                        planName: ext.planName,
                        visitTime: ext.visitTime,
                        customerName: ext.customerName
                    });
                    break; // one clash per row is enough to flag it
                }
            }
        }
        return crossConflicts;
    };

    const conflicts = getConflicts(schedule);
    const crossConflicts = getCrossPlanConflicts(schedule);

    // Fetch existing schedule for the selected user + date range (for cross-plan conflict detection)
    useEffect(() => {
        const fetchUserSchedule = async () => {
            if (!basicInfo.userId || !basicInfo.startDate || !basicInfo.endDate) {
                setExistingUserSchedule([]);
                return;
            }
            try {
                const params = new URLSearchParams({
                    userId: basicInfo.userId,
                    startDate: basicInfo.startDate,
                    endDate: basicInfo.endDate
                });
                const res = await fetch(`/api/plans/user-schedule?${params}`);
                if (res.ok) {
                    const data = await res.json();
                    setExistingUserSchedule(data);
                } else {
                    setExistingUserSchedule([]);
                }
            } catch (err) {
                console.error('Failed to fetch user schedule:', err);
            }
        };
        fetchUserSchedule();
    }, [basicInfo.userId, basicInfo.startDate, basicInfo.endDate]);

    // Sync schedule with selected customers
    useEffect(() => {
        setSchedule(prev => {
            const currentIds = selectedCustomers.map(c => c.id);
            let filtered = prev.filter(s => currentIds.includes(s.customerId));

            const existingIds = new Set(filtered.map(s => s.customerId));
            let nextTime = filtered.length > 0
                ? toMin(filtered[filtered.length - 1].time) + (filtered[filtered.length - 1].duration || 30)
                : 9 * 60; // start at 09:00

            selectedCustomers.forEach(c => {
                if (!existingIds.has(c.id)) {
                    filtered.push({
                        customerId: c.id,
                        customerName: c.name,
                        time: fromMin(nextTime),
                        duration: 30,
                        priority: "Normal"
                    });
                    nextTime += 30;
                }
            });
            return filtered;
        });
    }, [selectedCustomers]);

    /* =========================================
       STEP NAVIGATION
    ========================================= */

    const handleNext = () => {

        const newErrors = {};

        if (currentStep === 1) {

            if (!basicInfo.planName.trim()) newErrors.planName = "Route Name required";
            if (!basicInfo.routeCode.trim()) newErrors.routeCode = "Route Code required";
            if (!basicInfo.startDate) newErrors.startDate = "Start Date required";
            if (!basicInfo.endDate) newErrors.endDate = "End Date required";
            if (!basicInfo.companyId) newErrors.companyId = "Company required";
            if (!basicInfo.warehouseId) newErrors.warehouseId = "Warehouse required";
            if (!basicInfo.userId) newErrors.userId = "Employee required";

            if (
                basicInfo.startDate &&
                basicInfo.endDate &&
                new Date(basicInfo.endDate) < new Date(basicInfo.startDate)
            ) {
                newErrors.endDate = "End date must be after start date";
            }

        } else if (currentStep === 2) {

            if (selectedCustomers.length === 0) {
                alert("Please select at least one customer.");
                return;
            }
        } else if (currentStep === 3) {
            if (conflicts.size > 0 || crossConflicts.size > 0) {
                alert(conflicts.size > 0
                    ? "Some visits have overlapping times within this plan. Fix them before proceeding."
                    : "Some visits clash with this employee's existing plans. Adjust times to avoid double-booking."
                );
                return;
            }
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setErrors({});
        setCurrentStep(prev => prev + 1);
    };

    const handleBack = () => {
        setCurrentStep(prev => prev - 1);
    };

    /* =========================================
       CUSTOMER SELECT
    ========================================= */

    const handleToggleCustomer = (customer) => {
        if (selectedCustomers.some(c => c.id === customer.id)) {
            setSelectedCustomers(selectedCustomers.filter(c => c.id !== customer.id));
        } else {
            setSelectedCustomers([...selectedCustomers, customer]);
        }
    };

    /* =========================================
       SCHEDULE HANDLERS
    ========================================= */

    const handleScheduleChange = (customerId, field, value) => {
        setSchedule(prev =>
            prev.map(item =>
                item.customerId === customerId ? { ...item, [field]: value } : item
            )
        );
    };

    const handleRemoveSchedule = (customerId) => {
        setSelectedCustomers(prev => prev.filter(c => c.id !== customerId));
    };

    const onDragEnd = (result) => {
        if (!result.destination) return;
        const src = result.source.index;
        const dst = result.destination.index;
        setSchedule(prev => {
            const items = Array.from(prev);
            const [moved] = items.splice(src, 1);
            items.splice(dst, 0, moved);
            return items;
        });
    };

    /* =========================================
       SAVE PLAN
    ========================================= */

    const handleSave = async () => {
        try {
            const selectedUser = users.find(u => u.id == basicInfo.userId);

            const newPlan = {
                ...basicInfo,
                userName: selectedUser?.name || "",
                customers: selectedCustomers.map(c => c.id), // Send IDs only to backend
                schedule: schedule, // storing in plan object for now even if ignored by backend
                visitFrequency,
                createdAt: new Date().toISOString()
            };

            await addPlan(newPlan);
            navigate("/plans");
        } catch (err) {
            console.error('Failed to create plan:', err);
            alert('Failed to create plan: ' + (err.message || 'Unknown error'));
        }
    };

    /* =========================================
       UI
    ========================================= */

    const selectedCompany = companies.find(c => c.id == basicInfo.companyId);
    const selectedWarehouse = warehouses.find(w => w.id == basicInfo.warehouseId);
    const selectedUser = users.find(u => u.id == basicInfo.userId);

    return (
        <div className="create-plan-container">

            {/* HEADER */}
            <div style={{ marginBottom: 20 }}>
                <h2>Create a New Route</h2>
            </div>

            {/* STEPPER */}
            <div className="stepper-container">
                {steps.map(step => (
                    <div key={step.id}
                        className={`step-item ${currentStep === step.id ? "active" : ""} ${currentStep > step.id ? "completed" : ""}`}
                    >
                        <div className="step-circle">
                            {currentStep > step.id ? <Check size={18} /> : step.id}
                        </div>
                        <span className="step-label">{step.label}</span>
                    </div>
                ))}
            </div>

            {/* STEP 1 */}
            {currentStep === 1 && (
                <BasicInfoStep
                    basicInfo={basicInfo}
                    setBasicInfo={setBasicInfo}
                    errors={errors}
                />
            )}

            {/* STEP 2 */}
            {currentStep === 2 && (
                <div className="form-section">
                    <h3>Select Customers</h3>
                    <CustomerSelection
                        selectedCustomers={selectedCustomers}
                        onToggleCustomer={handleToggleCustomer}
                    />
                </div>
            )}

            {/* STEP 3 */}
            {currentStep === 3 && (
                <div className="form-section">
                    <div className="sched-toolbar">
                        <h3 style={{ margin: 0 }}>Schedule Visits</h3>
                        <div className="sched-pills">
                            {['Daily','Weekly','Monthly','Fortnightly'].map(freq => (
                                <button key={freq}
                                    onClick={() => setVisitFrequency(freq)}
                                    className={`pill ${visitFrequency === freq ? 'active' : ''}`}>{freq}</button>
                            ))}
                        </div>
                        {conflicts.size > 0 && (
                            <div className="sched-conflict-banner">
                                ⚠ {conflicts.size} visit{conflicts.size > 1 ? 's have' : ' has'} overlapping times in this plan
                            </div>
                        )}
                        {crossConflicts.size > 0 && (
                            <div className="sched-conflict-banner sched-cross-banner">
                                🚫 {crossConflicts.size} visit{crossConflicts.size > 1 ? 's clash' : ' clashes'} with this employee's other plans
                            </div>
                        )}
                    </div>

                    {existingUserSchedule.length > 0 && (
                        <div className="sched-existing-info">
                            <strong>Employee's existing schedule ({existingUserSchedule.length} visits across other plans):</strong>
                            <div className="sched-existing-chips">
                                {existingUserSchedule.map((ext, i) => (
                                    <span key={i} className="sched-existing-chip">
                                        {displayTime(ext.visitTime)} – {to12hr(toMin(ext.visitTime) + (ext.visitDuration || 30))} · {ext.customerName} <span className="chip-plan">({ext.planName})</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="sched-builder">
                        <DragDropContext onDragEnd={onDragEnd}>
                            <Droppable droppableId="schedule-list" isDropDisabled={false} isCombineEnabled={false} ignoreContainerClipping={false}>
                                {(provided) => (
                                    <div ref={provided.innerRef} {...provided.droppableProps} className="sched-list">
                                        {schedule.map((item, index) => (
                                            <Draggable key={item.customerId} draggableId={String(item.customerId)} index={index} isDragDisabled={false} disableInteractiveElementBlocking={false}>
                                                {(prov) => (
                                                    <div ref={prov.innerRef} {...prov.draggableProps}
                                                        className={`sched-row ${conflicts.has(item.customerId) ? 'sched-row-conflict' : ''} ${crossConflicts.has(item.customerId) ? 'sched-row-cross-conflict' : ''}`}>
                                                        <div className="drag" {...prov.dragHandleProps}>⋮⋮</div>
                                                        <div className="sched-order">{index+1}</div>
                                                        <div className="sched-name">
                                                            <div className="sched-title">{item.customerName}</div>
                                                            {conflicts.has(item.customerId) && (
                                                                <div className="sched-conflict-tag">⚠ Time overlap in this plan</div>
                                                            )}
                                                            {crossConflicts.has(item.customerId) && (
                                                                <div className="sched-cross-tag">
                                                                    🚫 Clashes with "{crossConflicts.get(item.customerId).customerName}" at {crossConflicts.get(item.customerId).visitTime} in {crossConflicts.get(item.customerId).planName}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="sched-time">
                                                            <input type="time" value={item.time}
                                                                onChange={(e)=>handleScheduleChange(item.customerId,'time',e.target.value)} />
                                                        </div>
                                                        <div className="sched-duration">
                                                            <input type="number" min={5} step={5} value={item.duration}
                                                                onChange={(e)=>handleScheduleChange(item.customerId,'duration',Number(e.target.value))} />
                                                            <span>min</span>
                                                        </div>
                                                        <div className="sched-priority">
                                                            <select value={item.priority} onChange={(e)=>handleScheduleChange(item.customerId,'priority',e.target.value)}>
                                                                <option>Low</option>
                                                                <option>Normal</option>
                                                                <option>High</option>
                                                            </select>
                                                        </div>
                                                        <button className="sched-remove" title="Remove" onClick={()=>handleRemoveSchedule(item.customerId)}>×</button>
                                                    </div>
                                                )}
                                            </Draggable>
                                        ))}
                                        {provided.placeholder}
                                        {schedule.length===0 && (
                                            <div className="sched-empty">No customers selected. Go back to Step 2 to add stops.</div>
                                        )}
                                    </div>
                                )}
                            </Droppable>
                        </DragDropContext>
                    </div>
                </div>
            )}

            {/* STEP 4 */}
            {currentStep === 4 && (
                <div className="form-section">
                    <h3 style={{ marginBottom: 20 }}>Review & Create</h3>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 30 }}>
                        <div style={{ padding: 20, border: '1px solid #e5e7eb', borderRadius: 8, background: '#f9fafb' }}>
                            <h4 style={{ marginTop: 0, marginBottom: 15, fontSize: '1rem', color: '#374151' }}>Route Details</h4>
                            <div style={{ display: 'grid', gap: 8, fontSize: '0.9rem' }}>
                                <p style={{ margin: 0 }}><strong>Name:</strong> {basicInfo.planName}</p>
                                <p style={{ margin: 0 }}><strong>Code:</strong> {basicInfo.routeCode}</p>
                                <p style={{ margin: 0 }}><strong>Frequency:</strong> {visitFrequency}</p>
                                <p style={{ margin: 0 }}><strong>Valid:</strong> {basicInfo.startDate} to {basicInfo.endDate}</p>
                            </div>
                        </div>

                        <div style={{ padding: 20, border: '1px solid #e5e7eb', borderRadius: 8, background: '#f9fafb' }}>
                            <h4 style={{ marginTop: 0, marginBottom: 15, fontSize: '1rem', color: '#374151' }}>Assignment</h4>
                            <div style={{ display: 'grid', gap: 8, fontSize: '0.9rem' }}>
                                <p style={{ margin: 0 }}><strong>Company:</strong> {selectedCompany?.name || "-"}</p>
                                <p style={{ margin: 0 }}><strong>Warehouse:</strong> {selectedWarehouse?.name || "-"}</p>
                                <p style={{ margin: 0 }}><strong>Sales Rep:</strong> {selectedUser?.name || "-"}</p>
                            </div>
                        </div>
                    </div>

                    <h4 style={{ marginBottom: 15 }}>Scheduled Customers ({schedule.length})</h4>
                    <div className="table-container" style={{ overflowX: 'auto', border: '1px solid #e5e7eb', borderRadius: 8 }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                            <thead style={{ background: '#f3f4f6' }}>
                                <tr>
                                    <th style={{ padding: '12px 16px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>#</th>
                                    <th style={{ padding: '12px 16px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>Customer</th>
                                    <th style={{ padding: '12px 16px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>Visit Time</th>
                                    <th style={{ padding: '12px 16px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>Duration</th>
                                    <th style={{ padding: '12px 16px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>Priority</th>
                                </tr>
                            </thead>
                            <tbody>
                                {schedule.map((item, index) => (
                                    <tr key={index} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                        <td style={{ padding: '12px 16px' }}>{index + 1}</td>
                                        <td style={{ padding: '12px 16px', fontWeight: 500 }}>{item.customerName}</td>
                                        <td style={{ padding: '12px 16px' }}>{item.time}</td>
                                        <td style={{ padding: '12px 16px' }}>{item.duration} min</td>
                                        <td style={{ padding: '12px 16px' }}>
                                            <span style={{
                                                padding: '2px 8px',
                                                borderRadius: 12,
                                                fontSize: '0.75rem',
                                                background: item.priority === 'High' ? '#fee2e2' : item.priority === 'Low' ? '#f3f4f6' : '#dbeafe',
                                                color: item.priority === 'High' ? '#991b1b' : item.priority === 'Low' ? '#374151' : '#1e40af'
                                            }}>
                                                {item.priority}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* FOOTER */}
            <div className="wizard-footer">

                <button onClick={handleBack} disabled={currentStep === 1}>
                    <ArrowLeft size={16} /> Back
                </button>

                {currentStep < 4 ? (
                    <button onClick={handleNext}>
                        Next <ArrowRight size={16} />
                    </button>
                ) : (
                    <button onClick={handleSave}>
                        <Save size={16} /> Create Route
                    </button>
                )}

            </div>

        </div>
    );
};

export default CreateJourneyPlan;
