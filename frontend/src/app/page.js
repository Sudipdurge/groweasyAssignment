"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Upload,
  FileSpreadsheet,
  X,
  Plus,
  Play,
  Moon,
  Sun,
  LayoutDashboard,
  Users,
  Compass,
  Megaphone,
  Briefcase,
  Layers,
  PhoneCall,
  Database,
  ArrowRight,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Settings,
  HelpCircle,
  FileText
} from "lucide-react";

export default function Home() {
  // Theme state
  const [darkMode, setDarkMode] = useState(false);

  // Modal and Flow states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  
  // CSV Data state
  const [csvData, setCsvData] = useState(null); // { filename, headers, records, totalRows }
  const fileInputRef = useRef(null);

  // Import / Processing states
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentBatch, setCurrentBatch] = useState(0);
  const [totalBatches, setTotalBatches] = useState(0);
  const [successRecords, setSuccessRecords] = useState([]);
  const [skippedRecords, setSkippedRecords] = useState([]);
  const [processingError, setProcessingError] = useState("");
  const [isFinished, setIsFinished] = useState(false);

  // Toggle Dark Mode
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // Drag and Drop Handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith(".csv")) {
        uploadCSVFile(file);
      } else {
        setUploadError("Please upload a valid CSV file (.csv).");
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.name.endsWith(".csv")) {
        uploadCSVFile(file);
      } else {
        setUploadError("Please upload a valid CSV file (.csv).");
      }
    }
  };

  // Upload CSV to Backend
  const uploadCSVFile = async (file) => {
    setIsUploading(true);
    setUploadError("");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://localhost:5000/api/upload", {
        method: "POST",
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to upload file");
      }

      const data = await response.json();
      setCsvData(data);
    } catch (err) {
      setUploadError(err.message || "An error occurred while uploading.");
    } finally {
      setIsUploading(false);
    }
  };

  // Trigger processing of CSV leads in batches
  const processImport = async () => {
    if (!csvData || csvData.records.length === 0) return;

    setIsProcessing(true);
    setProcessingError("");
    setIsFinished(false);
    setSuccessRecords([]);
    setSkippedRecords([]);

    const records = csvData.records;
    const batchSize = 5; // Split in batches of 5 for demonstration and progress feedback
    const numBatches = Math.ceil(records.length / batchSize);
    setTotalBatches(numBatches);
    setCurrentBatch(0);

    let allSuccess = [];
    let allSkipped = [];

    // Run batch imports sequentially
    for (let i = 0; i < numBatches; i++) {
      setCurrentBatch(i + 1);
      const batchRecords = records.slice(i * batchSize, (i + 1) * batchSize);
      
      let attempt = 0;
      let success = false;
      let batchResponse = null;

      while (!success && attempt < 3) {
        try {
          const response = await fetch("http://localhost:5000/api/extract-batch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ records: batchRecords })
          });

          if (!response.ok) {
            throw new Error(`Batch ${i + 1} processing failed.`);
          }

          batchResponse = await response.json();
          success = true;
        } catch (error) {
          attempt++;
          if (attempt >= 3) {
            // Provide a manual retry mechanism if automatic 3 retries fail
            setProcessingError(`Batch ${i + 1} failed after 3 attempts. Please click retry to continue.`);
            setIsProcessing(false);
            return;
          }
          // Brief backoff before retry
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      if (batchResponse) {
        allSuccess = [...allSuccess, ...batchResponse.success];
        allSkipped = [...allSkipped, ...batchResponse.skipped];
        setSuccessRecords([...allSuccess]);
        setSkippedRecords([...allSkipped]);
      }
    }

    setIsProcessing(false);
    setIsFinished(true);
    setIsModalOpen(false); // Close upload modal since flow is done
  };

  // Restart / Reset
  const handleReset = () => {
    setCsvData(null);
    setSuccessRecords([]);
    setSkippedRecords([]);
    setIsFinished(false);
    setProcessingError("");
  };

  // Helper: Download a sample CSV template for testing
  const downloadSampleTemplate = () => {
    const csvContent = 
      "created_at,name,email,country_code,mobile_without_country_code,company,city,state,country,lead_owner,crm_status,crm_note,data_source,possession_time,description\n" +
      "2026-05-13 14:20:48,John Doe,john.doe@example.com,+91,9876543210,GrowEasy,Mumbai,Maharashtra,India,varun@groweasy.ai,GOOD_LEAD_FOLLOW_UP,Needs pricing demo,leads_on_demand,Immediate,Looking for office space\n" +
      "2026-05-13 14:25:30,Sarah Johnson,sarah.johnson@example.com,,9876543211,Tech Solutions,Bangalore,Karnataka,India,varun@groweasy.ai,DID_NOT_CONNECT,Call back next week,meridian_tower,3 Months,Looking for residential plot\n" +
      ",Rajesh Patel,rajesh.patel@example.com,+91,9876543212,Startup Inc,Delhi,Delhi,India,,BAD_LEAD,Not interested,,,\n" +
      "2026-05-13 14:35:22,Priya Singh,priya.singh@example.com,,9876543213,Enterprise Corp,Pune,Maharashtra,India,,SALE_DONE,Closed,eden_park,Immediate,\n" +
      "2026-07-01 10:00:00,Invalid Contact Lead,,,,Acme Corp,Seattle,,USA,system,BAD_LEAD,Skipped record since no email/phone,,Immediate,No contacts";
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "groweasy_sample_leads.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="dashboard-container" style={{ display: "flex", minHeight: "100vh" }}>
      {/* SIDEBAR */}
      <aside className="glass" style={{
        width: "260px",
        backgroundColor: "var(--bg-sidebar)",
        color: "var(--sidebar-text)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        borderRight: "1px solid var(--border-color)",
        flexShrink: 0
      }}>
        <div>
          {/* Logo */}
          <div style={{
            padding: "24px 20px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            borderBottom: "1px solid rgba(255,255,255,0.05)"
          }}>
            <div style={{
              width: "32px",
              height: "32px",
              background: "var(--brand-gradient)",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: "800",
              color: "#fff",
              fontSize: "18px"
            }}>G</div>
            <span style={{
              fontFamily: "Outfit",
              fontSize: "20px",
              fontWeight: "700",
              color: "#ffffff"
            }}>GrowEasy</span>
          </div>

          {/* User profile summary */}
          <div style={{
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            backgroundColor: "rgba(255,255,255,0.02)"
          }}>
            <div style={{
              width: "38px",
              height: "38px",
              borderRadius: "50%",
              backgroundColor: "var(--brand-color)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "14px",
              fontWeight: "600"
            }}>TC</div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "14px", fontWeight: "600", color: "#ffffff" }}>Test Corp</span>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>OWNER</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav style={{ padding: "20px 12px" }}>
            <span style={{
              fontSize: "11px",
              fontWeight: "600",
              textTransform: "uppercase",
              paddingLeft: "12px",
              letterSpacing: "0.5px",
              color: "rgba(255,255,255,0.3)"
            }}>Main</span>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginTop: "8px", marginBottom: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", borderRadius: "6px", fontSize: "14px", cursor: "pointer" }}>
                <LayoutDashboard size={18} /> Dashboard
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", borderRadius: "6px", fontSize: "14px", cursor: "pointer" }}>
                <Compass size={18} /> Generate Leads
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", borderRadius: "6px", fontSize: "14px", cursor: "pointer" }}>
                <Users size={18} /> Manage Leads
              </div>
            </div>

            <span style={{
              fontSize: "11px",
              fontWeight: "600",
              textTransform: "uppercase",
              paddingLeft: "12px",
              letterSpacing: "0.5px",
              color: "rgba(255,255,255,0.3)"
            }}>Control Center</span>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginTop: "8px" }}>
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "10px 12px",
                borderRadius: "6px",
                fontSize: "14px",
                cursor: "pointer",
                backgroundColor: "var(--sidebar-bg-active)",
                color: "var(--sidebar-text-active)",
                fontWeight: "600"
              }}>
                <Layers size={18} /> Lead Sources
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", borderRadius: "6px", fontSize: "14px", cursor: "pointer" }}>
                <Megaphone size={18} /> Ad Accounts
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", borderRadius: "6px", fontSize: "14px", cursor: "pointer" }}>
                <Megaphone size={18} /> WhatsApp Account
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", borderRadius: "6px", fontSize: "14px", cursor: "pointer" }}>
                <PhoneCall size={18} /> Tele Calling
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", borderRadius: "6px", fontSize: "14px", cursor: "pointer" }}>
                <Database size={18} /> CRM Fields
              </div>
            </div>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div style={{
          padding: "20px",
          borderTop: "1px solid rgba(255,255,255,0.05)",
          display: "flex",
          flexDirection: "column",
          gap: "12px"
        }}>
          <button 
            onClick={() => setDarkMode(!darkMode)}
            style={{
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.15)",
              color: "#fff",
              padding: "8px 12px",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              fontSize: "13px",
              cursor: "pointer"
            }}
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            {darkMode ? "Light Mode" : "Dark Mode"}
          </button>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "rgba(255,255,255,0.3)" }}>
            <span>v1.0.0</span>
            <span>GrowEasy AI</span>
          </div>
        </div>
      </aside>

      {/* MAIN VIEW */}
      <main style={{ flexGrow: 1, padding: "40px", overflowY: "auto" }}>
        {/* HEADER */}
        <header style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "32px"
        }}>
          <div>
            <h1 style={{ fontSize: "28px", marginBottom: "6px" }}>Lead Sources</h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
              Connect, manage, and control all your lead channels from one dashboard.
            </p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)} 
            className="btn btn-primary"
            style={{ padding: "12px 20px", borderRadius: "10px" }}
          >
            <Plus size={18} />
            Import Leads via CSV
          </button>
        </header>

        {/* IF IMPORT FINISHED - DISPLAY RESULTS */}
        {isFinished ? (
          <section style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
            {/* Success/Summary Banner */}
            <div className="glass" style={{
              padding: "24px",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderLeft: "5px solid var(--success)",
              boxShadow: "var(--card-shadow)"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <div style={{
                  backgroundColor: "var(--success-bg)",
                  color: "var(--success)",
                  width: "48px",
                  height: "48px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}>
                  <CheckCircle size={28} />
                </div>
                <div>
                  <h3 style={{ fontSize: "20px", marginBottom: "4px" }}>Import Completed Successfully</h3>
                  <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
                    AI successfully parsed, cleaned, and structured your CSV leads.
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", gap: "24px", alignItems: "center" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "24px", fontWeight: "800", color: "var(--success)" }}>{successRecords.length}</div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase" }}>Imported</div>
                </div>
                <div style={{ borderRight: "1px solid var(--border-color)", height: "30px" }} />
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "24px", fontWeight: "800", color: skippedRecords.length > 0 ? "var(--warning)" : "var(--text-muted)" }}>{skippedRecords.length}</div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase" }}>Skipped</div>
                </div>
                <button onClick={handleReset} className="btn btn-secondary" style={{ marginLeft: "12px" }}>
                  <ArrowLeft size={16} /> Import Another CSV
                </button>
              </div>
            </div>

            {/* MAPPED RECORDS TABLE */}
            <div>
              <h3 style={{ fontSize: "18px", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
                <CheckCircle size={18} style={{ color: "var(--success)" }} />
                Successfully Imported Leads ({successRecords.length})
              </h3>
              {successRecords.length === 0 ? (
                <div className="glass" style={{ padding: "30px", textAlign: "center", borderRadius: "8px", color: "var(--text-muted)" }}>
                  No leads imported successfully.
                </div>
              ) : (
                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Date Created</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Mobile</th>
                        <th>Company</th>
                        <th>Status</th>
                        <th>Source</th>
                        <th>Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {successRecords.map((lead, idx) => (
                        <tr key={idx}>
                          <td>{new Date(lead.created_at).toLocaleDateString()}</td>
                          <td style={{ fontWeight: "600" }}>{lead.name || "-"}</td>
                          <td>{lead.email || "-"}</td>
                          <td>{lead.country_code ? `${lead.country_code} ` : ""}{lead.mobile_without_country_code || "-"}</td>
                          <td>{lead.company || "-"}</td>
                          <td>
                            {lead.crm_status ? (
                              <span className={`badge badge-${lead.crm_status === "SALE_DONE" ? "success" : lead.crm_status === "BAD_LEAD" ? "error" : "warning"}`}>
                                {lead.crm_status.toLowerCase().replace(/_/g, " ")}
                              </span>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td>
                            {lead.data_source ? (
                              <span style={{
                                textTransform: "capitalize",
                                backgroundColor: "rgba(0,0,0,0.05)",
                                padding: "4px 8px",
                                borderRadius: "4px",
                                fontSize: "12px"
                              }}>{lead.data_source.replace(/_/g, " ")}</span>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td title={lead.crm_note}>{lead.crm_note || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* SKIPPED RECORDS TABLE */}
            {skippedRecords.length > 0 && (
              <div>
                <h3 style={{ fontSize: "18px", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px", color: "var(--warning)" }}>
                  <AlertTriangle size={18} />
                  Skipped Records ({skippedRecords.length})
                </h3>
                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Raw Record Details</th>
                        <th>Reason for Skipping</th>
                      </tr>
                    </thead>
                    <tbody>
                      {skippedRecords.map((item, idx) => (
                        <tr key={idx}>
                          <td style={{ verticalAlign: "top" }}>
                            <pre style={{
                              fontFamily: "monospace",
                              fontSize: "11px",
                              backgroundColor: "rgba(0,0,0,0.02)",
                              padding: "6px",
                              borderRadius: "4px",
                              whiteSpace: "pre-wrap"
                            }}>
                              {JSON.stringify(item.raw, null, 2)}
                            </pre>
                          </td>
                          <td style={{ color: "var(--error)", fontWeight: "500", verticalAlign: "top", paddingTop: "18px" }}>
                            <span className="badge badge-error" style={{ display: "inline-flex", gap: "6px" }}>
                              <X size={12} /> {item.reason}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        ) : (
          /* DEFAULT DASHBOARD CARD INFO */
          <section className="glass" style={{
            padding: "40px",
            borderRadius: "16px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "var(--card-shadow)",
            maxWidth: "600px",
            margin: "0 auto",
            marginTop: "40px"
          }}>
            <div style={{
              width: "64px",
              height: "64px",
              borderRadius: "50%",
              backgroundColor: "rgba(255, 107, 74, 0.1)",
              color: "var(--brand-color)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: "20px"
            }}>
              <FileSpreadsheet size={32} />
            </div>
            <h2 style={{ fontSize: "22px", marginBottom: "12px" }}>No Lead Channels Connected</h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: "1.6", marginBottom: "24px" }}>
              To start importing leads, you can upload any valid CSV file from Google Ads, Facebook Leads, Excel sheets, or custom layouts. Our AI system will automatically map the fields.
            </p>
            <button 
              onClick={() => setIsModalOpen(true)} 
              className="btn btn-primary"
              style={{ display: "inline-flex", gap: "10px", padding: "12px 24px" }}
            >
              <Upload size={16} /> Import from CSV File
            </button>
          </section>
        )}

        {/* MODAL COMPONENT (CSV UPLOAD & PREVIEW / BATCH IMPORT FLOW) */}
        {isModalOpen && (
          <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999,
            padding: "20px"
          }}>
            <div className="glass" style={{
              width: "100%",
              maxWidth: csvData ? "1000px" : "550px",
              backgroundColor: "var(--bg-secondary)",
              borderRadius: "16px",
              boxShadow: "var(--modal-shadow)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden"
            }}>
              {/* Modal Header */}
              <div style={{
                padding: "20px 24px",
                borderBottom: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <div>
                  <h3 style={{ fontSize: "18px" }}>
                    {isProcessing ? "Processing Leads via AI" : csvData ? "Preview Uploaded CSV" : "Import Leads via CSV"}
                  </h3>
                  <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                    {csvData 
                      ? `File: ${csvData.filename} (${csvData.totalRows} records found)` 
                      : "Upload a CSV file to bulk import leads into your system."
                    }
                  </p>
                </div>
                {!isProcessing && (
                  <button 
                    onClick={() => {
                      setIsModalOpen(false);
                      setCsvData(null);
                    }} 
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "var(--text-muted)",
                      cursor: "pointer"
                    }}
                  >
                    <X size={20} />
                  </button>
                )}
              </div>

              {/* Modal Body */}
              <div style={{ padding: "24px", overflowY: "auto", maxHeight: "70vh" }}>
                
                {/* 1. Processing / Batch AI Extraction view */}
                {isProcessing && (
                  <div style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    padding: "32px 0",
                    textAlign: "center"
                  }}>
                    <div style={{ position: "relative", marginBottom: "20px" }}>
                      <RefreshCw size={48} className="animate-spin" style={{ color: "var(--brand-color)" }} />
                    </div>
                    <h3 style={{ fontSize: "18px", marginBottom: "8px" }}>AI Mapping in Progress...</h3>
                    <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginBottom: "24px", maxWidth: "350px" }}>
                      Gemini AI is parsing and mapping the CSV rows into GrowEasy CRM format in batches.
                    </p>

                    {/* Progress Bar Container */}
                    <div style={{ width: "100%", maxWidth: "400px" }}>
                      <div style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "12px",
                        fontWeight: "600",
                        marginBottom: "6px"
                      }}>
                        <span>Processing Batch {currentBatch} of {totalBatches}</span>
                        <span>{Math.round((currentBatch / totalBatches) * 100)}%</span>
                      </div>
                      <div style={{
                        height: "10px",
                        backgroundColor: "var(--border-color)",
                        borderRadius: "5px",
                        overflow: "hidden"
                      }}>
                        <div style={{
                          height: "100%",
                          width: `${(currentBatch / totalBatches) * 100}%`,
                          background: "var(--brand-gradient)",
                          transition: "width 0.3s ease"
                        }} />
                      </div>
                    </div>

                    {/* Progress Stats Summary */}
                    <div style={{ display: "flex", gap: "20px", marginTop: "24px", fontSize: "13px" }}>
                      <span>Imported so far: <strong style={{ color: "var(--success)" }}>{successRecords.length}</strong></span>
                      <span>Skipped: <strong style={{ color: "var(--warning)" }}>{skippedRecords.length}</strong></span>
                    </div>

                    {processingError && (
                      <div style={{
                        marginTop: "24px",
                        padding: "12px 16px",
                        backgroundColor: "var(--error-bg)",
                        color: "var(--error)",
                        borderRadius: "8px",
                        fontSize: "13px",
                        border: "1px solid rgba(239, 68, 68, 0.2)"
                      }}>
                        {processingError}
                        <button 
                          onClick={processImport} 
                          className="btn btn-secondary" 
                          style={{ display: "block", margin: "12px auto 0 auto", padding: "6px 12px", fontSize: "12px" }}
                        >
                          <RefreshCw size={12} /> Retry Batch
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Drag & Drop File Upload view */}
                {!csvData && !isProcessing && (
                  <div>
                    <div 
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      style={{
                        border: dragActive ? "2px dashed var(--brand-color)" : "2px dashed var(--border-color)",
                        backgroundColor: dragActive ? "rgba(255, 107, 74, 0.02)" : "rgba(0,0,0,0.01)",
                        borderRadius: "12px",
                        padding: "40px 20px",
                        textAlign: "center",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center"
                      }}
                      onClick={() => fileInputRef.current.click()}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileChange} 
                        accept=".csv"
                        style={{ display: "none" }}
                      />

                      <div style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "50%",
                        backgroundColor: "rgba(255, 107, 74, 0.1)",
                        color: "var(--brand-color)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: "16px"
                      }}>
                        <Upload size={22} />
                      </div>

                      <h4 style={{ fontSize: "16px", marginBottom: "8px" }}>
                        Drag & Drop CSV file here
                      </h4>
                      <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginBottom: "16px" }}>
                        or click to browse files
                      </p>

                      <div style={{
                        fontSize: "11px",
                        color: "var(--text-muted)",
                        backgroundColor: "var(--bg-primary)",
                        padding: "6px 12px",
                        borderRadius: "4px"
                      }}>
                        Supported file: .csv (max 5MB)
                      </div>
                    </div>

                    {uploadError && (
                      <div style={{
                        marginTop: "16px",
                        padding: "10px 14px",
                        backgroundColor: "var(--error-bg)",
                        color: "var(--error)",
                        borderRadius: "6px",
                        fontSize: "13px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px"
                      }}>
                        <X size={16} /> {uploadError}
                      </div>
                    )}

                    {isUploading && (
                      <div style={{
                        marginTop: "16px",
                        textAlign: "center",
                        fontSize: "13px",
                        color: "var(--text-secondary)"
                      }}>
                        <RefreshCw size={16} className="animate-spin" style={{ display: "inline-block", marginRight: "8px", verticalAlign: "middle" }} />
                        Uploading and parsing CSV file...
                      </div>
                    )}

                    <div style={{
                      marginTop: "24px",
                      paddingTop: "20px",
                      borderTop: "1px solid var(--border-color)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center"
                    }}>
                      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        Required columns: None (AI maps any header schema!)
                      </span>
                      <button 
                        onClick={downloadSampleTemplate} 
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "var(--brand-color)",
                          fontSize: "13px",
                          fontWeight: "600",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px"
                        }}
                      >
                        <FileText size={14} /> Download Sample CSV Template
                      </button>
                    </div>
                  </div>
                )}

                {/* 3. CSV File Preview Table view */}
                {csvData && !isProcessing && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                    <div style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      backgroundColor: "rgba(0,0,0,0.02)",
                      padding: "12px 16px",
                      borderRadius: "8px",
                      border: "1px solid var(--border-color)"
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <FileSpreadsheet size={20} style={{ color: "var(--brand-color)" }} />
                        <span style={{ fontWeight: "600", fontSize: "14px" }}>{csvData.filename}</span>
                      </div>
                      <button 
                        onClick={() => setCsvData(null)} 
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "var(--error)",
                          fontSize: "12px",
                          fontWeight: "600",
                          cursor: "pointer"
                        }}
                      >
                        Remove file
                      </button>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)" }}>
                        Raw File Content Preview (First 5 Rows)
                      </span>
                      <div className="table-container">
                        <table className="custom-table">
                          <thead>
                            <tr>
                              {csvData.headers.map((h, i) => (
                                <th key={i}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {csvData.records.slice(0, 5).map((row, rIdx) => (
                              <tr key={rIdx}>
                                {csvData.headers.map((h, cIdx) => (
                                  <td key={cIdx}>{row[h] || "-"}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div style={{
                      backgroundColor: "rgba(255, 107, 74, 0.03)",
                      border: "1px solid rgba(255, 107, 74, 0.15)",
                      padding: "16px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      lineHeight: "1.5"
                    }}>
                      <strong>💡 AI Import Ready:</strong> Clicking <strong>Confirm Import</strong> below will parse all {csvData.totalRows} leads using our AI engine in batches. The AI will map raw fields to fields like <code>created_at</code>, <code>name</code>, <code>email</code>, <code>mobile_without_country_code</code>, and <code>crm_status</code>.
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              {csvData && !isProcessing && (
                <div style={{
                  padding: "16px 24px",
                  borderTop: "1px solid var(--border-color)",
                  display: "flex",
                  justifyContent: "space-between",
                  backgroundColor: "var(--bg-primary)"
                }}>
                  <button 
                    onClick={() => {
                      setIsModalOpen(false);
                      setCsvData(null);
                    }} 
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={processImport} 
                    className="btn btn-primary"
                  >
                    Confirm Import <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
