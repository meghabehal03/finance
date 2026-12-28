import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  LayoutDashboard,
  PlusCircle,
  Users,
  UserCheck,
  Clock,
  ReceiptIndianRupee,
  PhoneCall,
  ShieldCheck,
  FileSpreadsheet,
  Lock,
  LogOut,
  IndianRupee,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Camera,
  Search,
  Printer,
  Menu,
  X,
  Wallet,
  FileCheck2,
  ArrowRight,
  Trash2,
  Download,
  Upload,
  ExternalLink,
  Plus,
  Eye,
  Edit3,
} from "lucide-react";
import api from "./api";
import Login from "./Login";

const PRINT_STYLES = `
@media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body, #app, .jf-app, .jf-main-wrap, .jf-content {
    margin: 0 !important;
    padding: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    overflow: visible !important;
    height: auto !important;
    background: #ffffff !important;
  }
  .jf-sidebar,
  .jf-header,
  .jf-backdrop,
  .jf-toast,
  .jf-loader-overlay,
  .jf-filter-bar,
  .jf-no-print {
    display: none !important;
  }
  body.jf-printing-profile .jf-main-wrap,
  body.jf-printing-profile .jf-modal-bg:not(.jf-profile-modal-bg) {
    display: none !important;
  }
  body.jf-printing-profile .jf-profile-modal-bg {
    display: block !important;
    position: static !important;
    inset: auto !important;
    padding: 0 !important;
    margin: 0 !important;
    background: #ffffff !important;
    overflow: visible !important;
    height: auto !important;
  }
  body.jf-printing-profile .jf-profile-modal-bg::before {
    display: none !important;
  }
  body.jf-printing-profile .jf-profile-modal-box {
    display: block !important;
    position: static !important;
    width: 100% !important;
    max-width: 100% !important;
    max-height: none !important;
    height: auto !important;
    overflow: visible !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    animation: none !important;
  }
  body.jf-printing-profile .jf-profile-modal-body {
    max-height: none !important;
    height: auto !important;
    overflow: visible !important;
    padding: 14px 16px !important;
    background: #ffffff !important;
  }
  body.jf-printing-profile .jf-profile-modal-box .jf-row {
    display: flex !important;
    flex-wrap: wrap !important;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  body.jf-printing-profile .jf-profile-modal-box .jf-col-25 {
    width: 25% !important;
    flex: 0 0 25% !important;
    max-width: 25% !important;
  }
  body.jf-printing-profile .jf-profile-modal-box .jf-col-50 {
    width: 50% !important;
    flex: 0 0 50% !important;
    max-width: 50% !important;
  }
  .jf-card,
  .jf-tbl-scroll {
    box-shadow: none !important;
    overflow: visible !important;
    max-height: none !important;
  }
  .jf-tbl {
    min-width: 0 !important;
    width: 100% !important;
  }
}
`;

const formatINR = (num) => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(num || 0);
  } catch {
    return "Rs. " + Math.round(Number(num) || 0).toLocaleString();
  }
};

const calcLoan = (amount, rate, months) => {
  const amt = Number(amount) || 0;
  const r = Number(rate) || 0;
  const m = Math.max(1, Number(months) || 1);
  const monthlyInterest = amt * (r / 100);
  const totalInterest = monthlyInterest * m;
  const totalPayable = amt + totalInterest;
  const monthlyInstallment = totalPayable / m;
  return { monthlyInterest, totalInterest, totalPayable, monthlyInstallment };
};

const getDocUrl = (doc) => {
  if (!doc) return "";
  if (doc.url) return doc.url;
  if (doc.file_path) return `/storage/${doc.file_path}`;
  return "";
};

const INITIAL_FORM = {
  customer_id: "",
  person_name: "",
  last_name: "",
  mobile: "",
  alternate_mobile: "",
  city: "",
  address: "",
  gender: "Male",
  occupation: "",
  aadhar_number: "",
  guarantor_name: "",
  guarantor_last_name: "",
  guarantor_mobile: "",
  guarantor_alternate_mobile: "",
  guarantor_city: "",
  guarantor_address: "",
  guarantor_aadhar: "",
  guarantor_occupation: "",
  loan_type: "Personal Loan",
  collateral_details: "",
  is_item_held: false,
  loan_amount: "50000",
  interest_rate: "4",
  duration_months: "10",
};

const EMPTY_CHEQUE = { cheque_number: "", bank_name: "", amount: "", cheque_date: "" };

const EMPTY_PAY_FORM = {
  amount: "",
  payment_date: new Date().toISOString().slice(0, 10),
  payment_mode: "Cash",
  upi_reference: "",
  received_by: "",
  note: "",
  settle_close: false,
};

export default function FinanceApp() {
  // Auth state
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("jf_user");
      const token = localStorage.getItem("jf_token");
      return saved && token ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // UI & Loading state
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState({ msg: "", type: "success" });
  const [pageLoading, setPageLoading] = useState(false);
  const [busyText, setBusyText] = useState("");
  const [saving, setSaving] = useState(false);

  const [refreshing, setRefreshing] = useState(false);
  const [istTime, setIstTime] = useState("");

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          weekday: "short",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        }).format(new Date());
        setIstTime(formatted + " IST");
      } catch {
        setIstTime(new Date().toLocaleTimeString() + " IST");
      }
    };
    updateClock();
    const clockTimer = setInterval(updateClock, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  // Confirm Popup state
  const [confirmPopup, setConfirmPopup] = useState(null);

  // Data state
  const [loans, setLoans] = useState([]);
  const [callingList, setCallingList] = useState([]);
  const [stats, setStats] = useState({
    daily_collection: 0,
    monthly_collection: 0,
    total_collection: 0,
    total_loan_given: 0,
    total_pending: 0,
    pending_installments: 0,
    overdue_count: 0,
  });

  // Universal Filters (Name, Guarantor, Date Range)
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [filterName, setFilterName] = useState("");
  const [filterGuarantor, setFilterGuarantor] = useState("");
  const [filterFromDate, setFilterFromDate] = useState("");
  const [filterToDate, setFilterToDate] = useState("");

  // Payment Modal & Installment Selection
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [payForm, setPayForm] = useState(EMPTY_PAY_FORM);
  const [installmentLoanId, setInstallmentLoanId] = useState("");

  // NEW: Loan Detail / Print / Edit Modal state
  const [detailLoan, setDetailLoan] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editCheques, setEditCheques] = useState([]);
  const [editChequeImages, setEditChequeImages] = useState([]);
  const [editOtherImages, setEditOtherImages] = useState([]);
  const [editCustomerPhoto, setEditCustomerPhoto] = useState(null);
  const [editErrors, setEditErrors] = useState({});

  // Datewise Excel state
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");
  const [importDate, setImportDate] = useState(new Date().toISOString().slice(0, 10));

  // New Loan Form + Inline Errors
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [cheques, setCheques] = useState([{ ...EMPTY_CHEQUE }]);
  const [chequeImages, setChequeImages] = useState([]);
  const [otherImages, setOtherImages] = useState([]);

  // Change Password Form
  const [passForm, setPassForm] = useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });

  const isAdmin = !user?.role || user.role === "admin";

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "", type: "success" }), 3200);
  };

  const clearFilters = () => {
    setFilterName("");
    setFilterGuarantor("");
    setFilterFromDate("");
    setFilterToDate("");
    setSearch("");
    setTypeFilter("All");
  };

  // Toggle body class during print so customer profile modal prints cleanly
  useEffect(() => {
    const onBeforePrint = () => {
      if (detailLoan) {
        document.body.classList.add("jf-printing-profile");
      }
    };
    const onAfterPrint = () => {
      document.body.classList.remove("jf-printing-profile");
    };
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
      document.body.classList.remove("jf-printing-profile");
    };
  }, [detailLoan]);

  const handlePrintProfile = () => {
    document.body.classList.add("jf-printing-profile");
    window.print();
    setTimeout(() => document.body.classList.remove("jf-printing-profile"), 500);
  };

  // Auto-logout when API returns 401
  useEffect(() => {
    const onForceLogout = () => setUser(null);
    window.addEventListener("jf-logout", onForceLogout);
    return () => window.removeEventListener("jf-logout", onForceLogout);
  }, []);

  const loadAllData = useCallback(
    async (showLoader = false, isManual = false) => {
      if (!user) return;
      if (showLoader) setPageLoading(true);
      if (isManual) setRefreshing(true);
      try {
        const results = await Promise.allSettled([
          api.get("/dashboard/stats"),
          api.get("/loans", { params: { search, loan_type: typeFilter } }),
          api.get("/calling-list"),
        ]);

        const [statsRes, loansRes, callRes] = results;
        const failed = [];

        if (statsRes.status === "fulfilled") {
          setStats(statsRes.value.data);
        } else {
          const code = statsRes.reason?.response?.status || "ERR";
          failed.push(`/dashboard/stats (${code})`);
        }

        if (loansRes.status === "fulfilled") {
          const freshLoans = Array.isArray(loansRes.value.data) ? loansRes.value.data : [];
          setLoans(freshLoans);
          setDetailLoan((prev) =>
            prev ? freshLoans.find((item) => item.id === prev.id) || prev : null
          );
        } else {
          const code = loansRes.reason?.response?.status || "ERR";
          failed.push(`/loans (${code})`);
        }

        if (callRes.status === "fulfilled") {
          setCallingList(Array.isArray(callRes.value.data) ? callRes.value.data : []);
        } else {
          const code = callRes.reason?.response?.status || "ERR";
          failed.push(`/calling-list (${code})`);
        }

        if (failed.length > 0) {
          console.error("Failed endpoints:", results);
          if (isManual) showToast(`Failed: ${failed.join(", ")}`, "error");
        } else if (isManual) {
          showToast("Data refreshed!");
        }
      } finally {
        if (showLoader) setPageLoading(false);
        if (isManual) setRefreshing(false);
      }
    },
    [user, search, typeFilter]
  );

  useEffect(() => {
    loadAllData(true);
    if (!user) return;
    const timer = setInterval(() => loadAllData(false), 25000);
    return () => clearInterval(timer);
  }, [user, loadAllData]);

  // Derived metrics
  const calc = useMemo(
    () => calcLoan(form.loan_amount, form.interest_rate, form.duration_months),
    [form.loan_amount, form.interest_rate, form.duration_months]
  );
  const editCalc = useMemo(
    () => calcLoan(editForm.loan_amount, editForm.interest_rate, editForm.duration_months),
    [editForm.loan_amount, editForm.interest_rate, editForm.duration_months]
  );

  const recoveryRate = useMemo(() => {
    const totalExpected = Number(stats.total_collection) + Number(stats.total_pending);
    if (!totalExpected) return 0;
    return Math.min(100, Math.round((Number(stats.total_collection) / totalExpected) * 100));
  }, [stats.total_collection, stats.total_pending]);

  const thisMonthStr = new Date().toISOString().slice(0, 7);

  const dueThisMonthCount = useMemo(
    () =>
      loans.filter((l) =>
        (l.installments || []).some(
          (i) => i.status !== "paid" && i.due_date && i.due_date.slice(0, 7) === thisMonthStr
        )
      ).length,
    [loans, thisMonthStr]
  );

  const overdueCustomersCount = useMemo(
    () => loans.filter((l) => l.status === "overdue").length,
    [loans]
  );

  // Dashboard pending/overdue installments list (Admin action panel)
  const dashboardActionInstallments = useMemo(() => {
    const rows = [];
    loans.forEach((l) => {
      (l.installments || []).forEach((inst) => {
        if (inst.status !== "paid") {
          const isOverdue = inst.status === "overdue";
          const isThisMonth = inst.due_date && inst.due_date.slice(0, 7) === thisMonthStr;
          if (isOverdue || isThisMonth) {
            rows.push({
              ...inst,
              loan: l,
              customer: `${l.person_name} ${l.last_name || ""}`.trim(),
              file_number: l.file_number,
            });
          }
        }
      });
    });
    return rows.sort((a, b) => String(a.due_date || "").localeCompare(String(b.due_date || "")));
  }, [loans, thisMonthStr]);

  const allPayments = useMemo(
    () =>
      loans.reduce(
        (acc, l) =>
          acc.concat(
            (l.payments || []).map((p) => ({
              ...p,
              file_number: l.file_number,
              customer: `${l.person_name} ${l.last_name || ""}`.trim(),
            }))
          ),
        []
      ),
    [loans]
  );

  const allCheques = useMemo(
    () =>
      loans.reduce(
        (acc, l) =>
          acc.concat(
            (l.cheques || []).map((c) => ({
              ...c,
              file_number: l.file_number,
              customer: `${l.person_name} ${l.last_name || ""}`.trim(),
            }))
          ),
        []
      ),
    [loans]
  );

  const allDocuments = useMemo(
    () =>
      loans.reduce(
        (acc, l) =>
          acc.concat(
            (l.documents || []).map((d) => ({
              ...d,
              file_number: l.file_number,
              customer: `${l.person_name} ${l.last_name || ""}`.trim(),
            }))
          ),
        []
      ),
    [loans]
  );
  const [vaultTab, setVaultTab] = useState("customer"); // "customer" | "cheques" | "docs"

  const handleDownloadDoc = async (doc, loan) => {
    const url = getDocUrl(doc);
    const fileName = `${loan?.file_number || "doc"}-${doc.category || "file"}-${doc.id || "img"}.jpg`;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, "_blank", "noreferrer");
    }
  };

  // Universal Filter Helpers
  const matchDateRange = (dateVal) => {
    if (!filterFromDate && !filterToDate) return true;
    if (!dateVal) return false;
    const d = String(dateVal).slice(0, 10);
    if (filterFromDate && d < filterFromDate) return false;
    if (filterToDate && d > filterToDate) return false;
    return true;
  };

  const matchLoanFilters = (l, dateField = "loan_date") => {
    const fullName = `${l.person_name || ""} ${l.last_name || ""} ${l.mobile || ""} ${l.file_number || ""} ${l.customer_id || ""}`.toLowerCase();
    const guarantorStr = `${l.guarantor_name || ""} ${l.guarantor_last_name || ""} ${l.guarantor_mobile || ""}`.toLowerCase();

    if (filterName && !fullName.includes(filterName.toLowerCase())) return false;
    if (filterGuarantor && !guarantorStr.includes(filterGuarantor.toLowerCase())) return false;
    if (!matchDateRange(l[dateField])) return false;
    return true;
  };

  const filteredLoans = useMemo(
    () => loans.filter((l) => matchLoanFilters(l, "loan_date")),
    [loans, filterName, filterGuarantor, filterFromDate, filterToDate]
  );

  const filteredCallingList = useMemo(
    () => callingList.filter((l) => matchLoanFilters(l, "next_due_date")),
    [callingList, filterName, filterGuarantor, filterFromDate, filterToDate]
  );

  const filteredPayments = useMemo(
    () =>
      allPayments.filter((p) => {
        const loan = loans.find((l) => l.file_number === p.file_number);
        const gStr = loan
          ? `${loan.guarantor_name || ""} ${loan.guarantor_last_name || ""} ${loan.guarantor_mobile || ""}`.toLowerCase()
          : "";
        if (filterName && !`${p.customer} ${p.file_number}`.toLowerCase().includes(filterName.toLowerCase()))
          return false;
        if (filterGuarantor && !gStr.includes(filterGuarantor.toLowerCase())) return false;
        if (!matchDateRange(p.payment_date)) return false;
        return true;
      }),
    [allPayments, loans, filterName, filterGuarantor, filterFromDate, filterToDate]
  );

  const filteredCheques = useMemo(
    () =>
      allCheques.filter((c) => {
        const loan = loans.find((l) => l.file_number === c.file_number);
        const gStr = loan
          ? `${loan.guarantor_name || ""} ${loan.guarantor_last_name || ""} ${loan.guarantor_mobile || ""}`.toLowerCase()
          : "";
        if (
          filterName &&
          !`${c.customer} ${c.file_number} ${c.cheque_number}`.toLowerCase().includes(filterName.toLowerCase())
        )
          return false;
        if (filterGuarantor && !gStr.includes(filterGuarantor.toLowerCase())) return false;
        if (!matchDateRange(c.cheque_date)) return false;
        return true;
      }),
    [allCheques, loans, filterName, filterGuarantor, filterFromDate, filterToDate]
  );

  // If not logged in -> show Login screen
  if (!user) {
    return (
      <>
        <style>{PRINT_STYLES}</style>
        <Login onLogin={(loggedInUser) => setUser(loggedInUser)} />
      </>
    );
  }

  // Logout
  const handleLogout = async () => {
    setBusyText("Signing out...");
    try {
      await api.post("/logout");
    } catch {
      // ignore
    } finally {
      setBusyText("");
      localStorage.removeItem("jf_token");
      localStorage.removeItem("jf_user");
      setUser(null);
    }
  };

  // Multi-cheque row helpers
  const addChequeRow = () => setCheques([...cheques, { ...EMPTY_CHEQUE }]);
  const updateChequeRow = (idx, field, val) => {
    const copy = cheques.slice();
    copy[idx] = { ...copy[idx], [field]: val };
    setCheques(copy);
  };
  const removeChequeRow = (idx) => {
    setCheques(cheques.length === 1 ? [{ ...EMPTY_CHEQUE }] : cheques.filter((_, i) => i !== idx));
  };

  // NEW: Open Loan Detail Modal & pre-fill Edit Form
  const openLoanDetail = (loan, startEdit = false) => {
    setDetailLoan(loan);
    setEditMode(startEdit);
    setEditErrors({});
    setEditForm({
      person_name: loan.person_name || "",
      last_name: loan.last_name || "",
      mobile: loan.mobile || "",
      alternate_mobile: loan.alternate_mobile || "",
      city: loan.city || "",
      address: loan.address || "",
      gender: loan.gender || "Male",
      occupation: loan.occupation || "",
      aadhar_number: loan.aadhar_number || "",
      guarantor_name: loan.guarantor_name || "",
      guarantor_last_name: loan.guarantor_last_name || "",
      loan_amount: loan.loan_amount !== undefined ? String(loan.loan_amount) : "",
      interest_rate: loan.interest_rate !== undefined ? String(loan.interest_rate) : "",
      duration_months: loan.duration_months !== undefined ? String(loan.duration_months) : "",
      guarantor_mobile: loan.guarantor_mobile || "",
      guarantor_alternate_mobile: loan.guarantor_alternate_mobile || "",
      guarantor_city: loan.guarantor_city || "",
      guarantor_address: loan.guarantor_address || "",
      guarantor_aadhar: loan.guarantor_aadhar || "",
      guarantor_occupation: loan.guarantor_occupation || "",
      loan_type: loan.loan_type || "Personal Loan",
      collateral_details: loan.collateral_details || "",
      notes: loan.notes || "",
    });
    setEditCheques(
      (loan.cheques || []).length > 0
        ? loan.cheques.map((c) => ({
            id: c.id,
            cheque_number: c.cheque_number || "",
            bank_name: c.bank_name || "",
            amount: c.amount === null || c.amount === undefined ? "" : String(c.amount),
            cheque_date: c.cheque_date ? String(c.cheque_date).slice(0, 10) : "",
            status: c.status || "held",
          }))
        : [{ ...EMPTY_CHEQUE }]
    );
    setEditChequeImages([]);
    setEditOtherImages([]);
    setEditCustomerPhoto(null);
  };

  // Create Loan (with inline validation + blank cheque support)
  const handleAddLoan = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.person_name.trim()) errs.person_name = "First Name is required.";
    if (!form.mobile.trim()) errs.mobile = "Primary Mobile is required.";
    if (!form.loan_amount || Number(form.loan_amount) <= 0) errs.loan_amount = "Enter valid amount.";
    if (form.interest_rate === "" || Number(form.interest_rate) < 0) errs.interest_rate = "Enter valid rate.";
    if (!form.duration_months || Number(form.duration_months) < 1) errs.duration_months = "Min 1 month.";

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      showToast("Please fix the highlighted required fields.", "error");
      return;
    }

    setFormErrors({});
    setSaving(true);
    setBusyText("Saving loan & generating schedule...");
    try {
      const fd = new FormData();
      Object.keys(form).forEach((k) => {
        const val = form[k];
        if (typeof val === "boolean") {
          fd.append(k, val ? "1" : "0");
        } else {
          fd.append(k, val ?? "");
        }
      });

      fd.append(
        "cheques",
        JSON.stringify(
          cheques
            .filter((c) => c.cheque_number.trim() !== "")
            .map((c) => ({
              cheque_number: c.cheque_number.trim(),
              bank_name: c.bank_name || "",
              amount: c.amount === "" ? "" : c.amount,
              cheque_date: c.cheque_date || "",
            }))
        )
      );
      chequeImages.forEach((file) => fd.append("cheque_images[]", file));
      otherImages.forEach((file) => fd.append("other_images[]", file));

      const res = await api.post("/loans", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      showToast(res.data.message || "Loan file created!");
      setForm(INITIAL_FORM);
      setFormErrors({});
      setCheques([{ ...EMPTY_CHEQUE }]);
      setChequeImages([]);
      setOtherImages([]);
      await loadAllData(false);
      setActiveTab("loans");
    } catch (err) {
      const data = err?.response?.data;
      let clearMsg = "Error saving loan. Please try again.";

      if (data?.errors && typeof data.errors === "object") {
        const mapped = {};
        Object.keys(data.errors).forEach((k) => {
          mapped[k] = data.errors[k]?.[0] || "Invalid value.";
        });
        setFormErrors(mapped);
        const firstField = Object.keys(data.errors)[0];
        clearMsg = data.errors[firstField]?.[0] || data.message || clearMsg;
      } else if (data?.message) {
        clearMsg = data.message;
      } else if (err?.response?.status) {
        clearMsg = `Server error (${err.response.status}).`;
      }

      console.error("Save Loan Error:", err?.response || err);
      showToast(clearMsg, "error");
    } finally {
      setSaving(false);
      setBusyText("");
    }
  };

  // NEW: Save Edited Loan (Customer + Guarantor + Cheques + Images)
  const handleSaveLoanEdit = async (e) => {
    e.preventDefault();
    if (!detailLoan) return;
    const errs = {};
    if (!editForm.person_name?.trim()) errs.person_name = "First Name is required.";
    if (!editForm.mobile?.trim()) errs.mobile = "Primary Mobile is required.";
    if (Object.keys(errs).length > 0) {
      setEditErrors(errs);
      showToast("First Name and Primary Mobile are required.", "error");
      return;
    }

    setEditErrors({});
    setSaving(true);
    setBusyText("Updating loan, cheques & photos...");
    try {
      const fd = new FormData();
      Object.keys(editForm).forEach((k) => {
        fd.append(k, editForm[k] ?? "");
      });
      fd.append(
        "cheques",
        JSON.stringify(
          editCheques
            .filter((c) => (c.cheque_number || "").trim() !== "")
            .map((c) => ({
              id: c.id || undefined,
              cheque_number: c.cheque_number.trim(),
              bank_name: c.bank_name || "",
              amount: c.amount === "" ? "" : c.amount,
              cheque_date: c.cheque_date || "",
              status: c.status || "held",
            }))
        )
      );

      if (editCustomerPhoto) fd.append("customer_photo", editCustomerPhoto);
      editChequeImages.forEach((f) => fd.append("cheque_images[]", f));
      editOtherImages.forEach((f) => fd.append("other_images[]", f));

      const res = await api.post(`/loans/${detailLoan.id}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setDetailLoan(res.data.loan);
      setEditMode(false);
      setEditChequeImages([]);
      setEditOtherImages([]);
      setEditCustomerPhoto(null);
      showToast(res.data.message || "Details updated!");
      await loadAllData(false);
    } catch (err) {
      const data = err?.response?.data;
      if (data?.errors && typeof data.errors === "object") {
        const mapped = {};
        Object.keys(data.errors).forEach((k) => {
          mapped[k] = data.errors[k]?.[0] || "Invalid value.";
        });
        setEditErrors(mapped);
        showToast(Object.values(data.errors)[0]?.[0] || "Update failed.", "error");
      } else {
        showToast(data?.message || "Update failed.", "error");
      }
    } finally {
      setSaving(false);
      setBusyText("");
    }
  };

  // NEW: Delete single uploaded document/image
  const handleDeleteDocument = async (docId) => {
    if (!detailLoan) return;
    setBusyText("Deleting image...");
    try {
      const res = await api.delete(`/loans/${detailLoan.id}/documents/${docId}`);
      setDetailLoan(res.data.loan);
      showToast("Image deleted!");
      await loadAllData(false);
    } catch {
      showToast("Could not delete image.", "error");
    } finally {
      setBusyText("");
    }
  };

  // Receive Payment (Full / Partial / Settlement Close)
  const handleReceivePayment = async () => {
    if (!selectedLoan || !payForm.amount || Number(payForm.amount) <= 0) {
      showToast("Please enter a valid payment amount.", "error");
      return;
    }
    setSaving(true);
    setBusyText(payForm.settle_close ? "Settling & closing loan..." : "Recording payment...");
    try {
      const res = await api.post(`/loans/${selectedLoan.id}/pay`, {
        amount: Number(payForm.amount),
        payment_date: payForm.payment_date,
        payment_mode: payForm.payment_mode,
        upi_reference: payForm.upi_reference,
        received_by: payForm.received_by || user.name || "",
        note: payForm.note,
        settle_close: payForm.settle_close,
      });
      showToast(res.data.message || "Payment recorded!");
      setSelectedLoan(null);
      setPayForm(EMPTY_PAY_FORM);
      await loadAllData(false);
    } catch {
      showToast("Payment failed. Please try again.", "error");
    } finally {
      setSaving(false);
      setBusyText("");
    }
  };

  // Quick Installment Update (Admin Only)
  const handleUpdateInstallment = async (inst, updates) => {
    if (!isAdmin) {
      showToast("Only admin can update installments.", "error");
      return;
    }
    setBusyText(`Updating installment #${inst.installment_no}...`);
    try {
      await api.put(`/installments/${inst.id}`, {
        status: updates.status !== undefined ? updates.status : inst.status,
        paid_amount: updates.paid_amount !== undefined ? updates.paid_amount : inst.paid_amount,
        payment_mode: updates.payment_mode || inst.payment_mode || "Cash",
        payment_reference: updates.payment_reference || inst.payment_reference || "",
      });
      showToast(`Installment #${inst.installment_no} marked ${updates.payment_mode}!`);
      await loadAllData(false);
    } catch {
      showToast("Could not update installment.", "error");
    } finally {
      setBusyText("");
    }
  };

  // Confirm before marking installment Paid (Cash / UPI)
  const requestMarkInstallmentPaid = (inst, mode) => {
    if (!isAdmin) {
      showToast("Only admin can update installments.", "error");
      return;
    }
    setConfirmPopup({
      title: `Confirm ${mode} Payment`,
      message: `Mark Installment #${inst.installment_no} (${formatINR(inst.amount)}) as Paid via ${mode}?`,
      confirmLabel: `Yes, Mark Paid (${mode})`,
      onConfirm: async () => {
        setConfirmPopup(null);
        await handleUpdateInstallment(inst, {
          status: "paid",
          paid_amount: inst.amount,
          payment_mode: mode,
        });
      },
    });
  };

  // Confirm before rolling back a Paid installment to Pending
  const requestRollbackInstallment = (inst) => {
    if (!isAdmin) {
      showToast("Only admin can rollback installments.", "error");
      return;
    }
    setConfirmPopup({
      title: "Rollback Installment",
      message: `Rollback Installment #${inst.installment_no} (${formatINR(inst.paid_amount || inst.amount)}) back to PENDING?`,
      confirmLabel: "Yes, Rollback",
      onConfirm: async () => {
        setConfirmPopup(null);
        setBusyText(`Rolling back installment #${inst.installment_no}...`);
        try {
          await api.put(`/installments/${inst.id}`, {
            status: "pending",
            paid_amount: 0,
            payment_mode: null,
            payment_reference: "",
          });
          showToast(`Installment #${inst.installment_no} rolled back to Pending.`);
          await loadAllData(false);
        } catch {
          showToast("Could not rollback installment.", "error");
        } finally {
          setBusyText("");
        }
      },
    });
  };

  // Close Loan (Confirm Popup)
  const requestCloseLoan = (loan) => {
    setConfirmPopup({
      title: "Close Loan File",
      message: `Are you sure you want to mark ${loan.file_number} (${loan.person_name} ${loan.last_name || ""}) as CLOSED? Remaining pending amount (${formatINR(loan.pending_amount)}) will be cleared.`,
      confirmLabel: "Yes, Close Loan",
      onConfirm: async () => {
        setConfirmPopup(null);
        setBusyText("Closing loan file...");
        try {
          const res = await api.post(`/loans/${loan.id}/close`, {
            note: "Closed by admin",
          });
          showToast(res.data.message);
          await loadAllData(false);
        } catch {
          showToast("Could not close loan.", "error");
        } finally {
          setBusyText("");
        }
      },
    });
  };

  // NEW: Permanently Delete Closed Loan (Confirm Popup)
  const requestDeleteLoan = (loan) => {
    setConfirmPopup({
      title: "Delete Closed Loan",
      message: `Permanently delete closed file ${loan.file_number} (${loan.person_name} ${loan.last_name || ""}) and all its installments, payments, cheques & photos? This cannot be undone.`,
      confirmLabel: "Yes, Delete Permanently",
      onConfirm: async () => {
        setConfirmPopup(null);
        setBusyText("Deleting loan file...");
        try {
          const res = await api.delete(`/loans/${loan.id}`);
          showToast(res.data.message || "Loan deleted!");
          if (detailLoan?.id === loan.id) setDetailLoan(null);
          await loadAllData(false);
        } catch (err) {
          showToast(err?.response?.data?.message || "Delete failed.", "error");
        } finally {
          setBusyText("");
        }
      },
    });
  };

  // Renew Loan (Confirm Popup)
  const requestRenewLoan = (loan) => {
    setConfirmPopup({
      title: "Renew Loan File",
      message: `Are you sure you want to close ${loan.file_number} and create a renewed file for ${loan.person_name} ${loan.last_name || ""}?`,
      confirmLabel: "Yes, Renew Loan",
      onConfirm: async () => {
        setConfirmPopup(null);
        setBusyText("Renewing loan file...");
        try {
          const res = await api.post(`/loans/${loan.id}/renew`);
          showToast(`Renewed! New file: ${res.data.loan.file_number}`);
          await loadAllData(false);
        } catch {
          showToast("Renew failed.", "error");
        } finally {
          setBusyText("");
        }
      },
    });
  };

  // Datewise Excel Export
  const handleExport = async (type) => {
    setBusyText(`Preparing ${type} Excel file...`);
    try {
      const params = {};
      if (type !== "template") {
        if (exportFrom) params.from = exportFrom;
        if (exportTo) params.to = exportTo;
      }
      const res = await api.get(`/export/${type}`, { params, responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      const label =
        type !== "template" && (exportFrom || exportTo)
          ? `${exportFrom || "start"}-to-${exportTo || "today"}`
          : new Date().toISOString().slice(0, 10);
      a.download = `jaspreet-finance-${type}-${label}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Downloaded ${type} report!`);
    } catch {
      showToast("Export failed.", "error");
    } finally {
      setBusyText("");
    }
  };

  // Datewise Excel Import
  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBusyText("Importing CSV loans...");
    const fd = new FormData();
    fd.append("file", file);
    if (importDate) fd.append("default_date", importDate);
    try {
      const res = await api.post("/import/loans", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      showToast(res.data.message);
      await loadAllData(false);
    } catch {
      showToast("Import failed. Please use the Sample Template format.", "error");
    } finally {
      setBusyText("");
      e.target.value = "";
    }
  };

  // Change Password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSaving(true);
    setBusyText("Updating password...");
    try {
      const res = await api.post("/change-password", passForm);
      showToast(res.data.message);
      setPassForm({ current_password: "", new_password: "", new_password_confirmation: "" });
    } catch (err) {
      showToast(
        (err.response && err.response.data && err.response.data.message) || "Password change failed.",
        "error"
      );
    } finally {
      setSaving(false);
      setBusyText("");
    }
  };

  const navItems = [
    { section: "OVERVIEW" },
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "new", label: "New Loan & Calc", icon: PlusCircle },
    { section: "MANAGEMENT" },
    { id: "loans", label: "All Loan Files", icon: Users },
    { id: "customers", label: "Customers Directory", icon: UserCheck },
    { id: "installments", label: "Installments & Pay", icon: Clock },
    { id: "payments", label: "Collection Ledger", icon: ReceiptIndianRupee },
    { id: "calling", label: "Calling List", icon: PhoneCall, badge: stats.overdue_count },
    { id: "cheques", label: "Cheques & Docs Vault", icon: ShieldCheck },
    { section: "TOOLS & SECURITY" },
    { id: "excel", label: "Excel Import / Export", icon: FileSpreadsheet },
    { id: "settings", label: "Change Password", icon: Lock },
  ];

  const activeInstLoan =
    loans.find((l) => String(l.id) === String(installmentLoanId)) || loans[0];
  const currentNav = navItems.find((n) => n.id === activeTab);

  return (
    <div className="jf-app">
      <style>{PRINT_STYLES}</style>

      {/* Global Action Loader Overlay */}
      {busyText && (
        <div className="jf-loader-overlay">
          <div className="jf-loader-card animate-scale-in">
            <div className="jf-spinner" style={{ marginBottom: 10 }} />
            <div>{busyText}</div>
          </div>
        </div>
      )}

      {/* Toast Notification Popup */}
      {toast.msg && (
        <div className={`jf-toast animate-scale-in ${toast.type === "error" ? "error" : ""}`}>
          {toast.type === "error" ? (
            <AlertCircle size={16} style={{ color: "#fda4af", marginRight: 8 }} />
          ) : (
            <CheckCircle2 size={16} style={{ color: "#fbbf24", marginRight: 8 }} />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Mobile Backdrop */}
      <div
        className={`jf-backdrop ${mobileMenu ? "open" : ""}`}
        onClick={() => setMobileMenu(false)}
      />

      {/* Sidebar */}
      <aside className={`jf-sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="jf-brand">
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td style={{ width: 52, verticalAlign: "middle" }}>
                  <img src="/images/logo.jpeg" alt="Jaspreet Finance" className="jf-logo" />
                </td>
                <td style={{ verticalAlign: "middle" }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "#fcd34d" }}>
                    Jaspreet Finance
                  </div>
                  <div style={{ fontSize: 11, color: "#cbd5e1" }}>Goraya, Jalandhar</div>
                </td>
                <td style={{ width: 28, textAlign: "right", verticalAlign: "middle" }}>
                  <button
                    type="button"
                    className="jf-menu-btn"
                    style={{ background: "transparent", border: 0, color: "#cbd5e1", margin: 0 }}
                    onClick={() => setMobileMenu(false)}
                  >
                    <X size={18} />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <nav className="jf-nav">
          {navItems.map((item, idx) => {
            if (item.section) {
              return (
                <p key={idx} className="jf-nav-sec">
                  {item.section}
                </p>
              );
            }
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenu(false);
                }}
                className={`jf-nav-btn ${active ? "active" : ""}`}
              >
                <span className="jf-nav-btn-icon">
                  <Icon size={16} />
                </span>
                <span className="jf-nav-btn-text">{item.label}</span>
                {item.badge > 0 && (
                  <span className="jf-nav-btn-badge">
                    <span className="jf-nav-badge">{item.badge}</span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="jf-signout-wrap">
          <button type="button" onClick={handleLogout} className="jf-signout-btn">
            <LogOut size={15} style={{ marginRight: 6 }} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="jf-main-wrap">
        <header className="jf-header">
          <table className="jf-header-tbl">
            <tbody>
              <tr>
                <td style={{ verticalAlign: "middle" }}>
                  <button
                    type="button"
                    className="jf-menu-btn"
                    onClick={() => setMobileMenu(true)}
                  >
                    <Menu size={18} />
                  </button>
                  <span style={{ fontSize: 18, fontWeight: 700, color: "#0b1d42", verticalAlign: "middle" }}>
                    {currentNav ? currentNav.label : "Dashboard"}
                  </span>
                </td>
                <td style={{ textAlign: "right", verticalAlign: "middle", whiteSpace: "nowrap" }}>
                  <span
                    className="jf-hide-sm"
                    style={{
                      display: "inline-block",
                      backgroundColor: "#f1f5f9",
                      border: "1px solid #e2e8f0",
                      color: "#0b1d42",
                      borderRadius: 8,
                      padding: "5px 10px",
                      fontSize: 11,
                      fontWeight: 700,
                      marginRight: 10,
                      verticalAlign: "middle",
                    }}
                  >
                    <Clock size={12} style={{ marginRight: 5, verticalAlign: "-2px", color: "#d97706" }} />
                    {istTime}
                  </span>
                  <span className="jf-hide-sm" style={{ fontSize: 12, color: "#64748b", marginRight: 10 }}>
                    {user.name}
                  </span>
                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={() => loadAllData(false, true)}
                    className="jf-btn jf-btn-outline jf-btn-sm"
                    style={{ marginRight: 8 }}
                    title="Refresh Data"
                  >
                    <RefreshCw
                      size={14}
                      style={{
                        display: "inline-block",
                        animation: refreshing ? "spin 0.8s linear infinite" : "none",
                      }}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("new")}
                    className="jf-btn jf-btn-navy"
                  >
                    <PlusCircle size={15} style={{ marginRight: 5 }} />
                    New Loan
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </header>

        <main className="jf-content">
          {pageLoading && loans.length === 0 ? (
            <div className="jf-card" style={{ textAlign: "center", padding: 48 }}>
              <div className="jf-spinner" style={{ marginBottom: 12 }} />
              <div style={{ color: "#64748b", fontWeight: 600 }}>Loading Jaspreet Finance...</div>
            </div>
          ) : (
            <>
              {/* 1. DASHBOARD */}
              {activeTab === "dashboard" && (
                <div className="animate-fade-up">
                  <div className="jf-alert-strip">
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <tbody>
                        <tr>
                          <td style={{ verticalAlign: "middle" }}>
                            <div style={{ fontSize: 15, fontWeight: 700, color: "#fcd34d", marginBottom: 4 }}>
                              <AlertCircle size={16} style={{ marginRight: 6 }} />
                              Monthly Notifications &amp; Payment Alerts
                            </div>
                            <div style={{ fontSize: 12, color: "#cbd5e1", marginBottom: 8 }}>
                              {dueThisMonthCount > 0 || overdueCustomersCount > 0
                                ? `${dueThisMonthCount} customers have pending installments this month, and ${overdueCustomersCount} accounts are overdue.`
                                : "All payments are up to date! No pending alerts right now."}
                            </div>
                            <div>
                              <button
                                type="button"
                                onClick={() => setActiveTab("installments")}
                                className="jf-pill-alert jf-pill-amber"
                              >
                                {dueThisMonthCount} Pending This Month
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveTab("calling")}
                                className="jf-pill-alert jf-pill-red"
                              >
                                {overdueCustomersCount} Overdue Calls
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveTab("loans")}
                                className="jf-pill-alert jf-pill-green"
                              >
                                {loans.filter((l) => l.status !== "closed").length} Active Files
                              </button>
                            </div>
                          </td>
                          <td className="jf-hide-sm" style={{ width: 250, textAlign: "right", verticalAlign: "middle" }}>
                            <div style={{ fontSize: 12, fontWeight: 700, color: "#fcd34d" }}>
                              Recovery Rate: {recoveryRate}%
                            </div>
                            <div className="jf-progress-track" style={{ marginLeft: "auto" }}>
                              <div className="jf-progress-fill" style={{ width: `${recoveryRate}%` }} />
                            </div>
                            <div style={{ fontSize: 11, color: "#cbd5e1", marginTop: 6 }}>
                              Disbursed: {formatINR(stats.total_loan_given)}
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="jf-row">
                    <div className="jf-col-25">
                      <StatCard title="Today's Collection" value={formatINR(stats.daily_collection)} sub="Received today" icon={IndianRupee} accent="green" iconBg="#059669" iconColor="#ffffff" />
                    </div>
                    <div className="jf-col-25">
                      <StatCard title="Monthly Collection" value={formatINR(stats.monthly_collection)} sub="Collected this month" icon={TrendingUp} accent="blue" iconBg="#2563eb" iconColor="#ffffff" />
                    </div>
                    <div className="jf-col-25">
                      <StatCard title="Total Collected" value={formatINR(stats.total_collection)} sub={`${recoveryRate}% overall recovery`} icon={Wallet} accent="gold" iconBg="#d97706" iconColor="#ffffff" />
                    </div>
                    <div className="jf-col-25">
                      <StatCard title="Total Pending" value={formatINR(stats.total_pending)} sub={`${stats.pending_installments} pending installments`} icon={AlertCircle} accent="red" iconBg="#e11d48" iconColor="#ffffff" onClick={() => setActiveTab("calling")} />
                    </div>
                  </div>

                  <div className="jf-row">
                    <div className="jf-col-33">
                      <StatCard title="Total Disbursed" value={formatINR(stats.total_loan_given)} sub="Principal amount given" icon={FileCheck2} accent="indigo" iconBg="#4f46e5" iconColor="#ffffff" />
                    </div>
                    <div className="jf-col-33">
                      <StatCard title="Active Loan Files" value={`${loans.filter((l) => l.status !== "closed").length} Files`} sub={`${loans.filter((l) => l.status === "closed").length} closed files`} icon={Users} accent="slate" iconBg="#0b1d42" iconColor="#fcd34d" onClick={() => setActiveTab("loans")} />
                    </div>
                    <div className="jf-col-33">
                      <StatCard title="Overdue Calling List" value={`${stats.overdue_count} Overdue`} sub="Click to call customers" icon={PhoneCall} accent="red" iconBg="#e11d48" iconColor="#ffffff" onClick={() => setActiveTab("calling")} />
                    </div>
                  </div>

                  {/* DASHBOARD: PENDING / OVERDUE INSTALLMENTS (ADMIN ONLY UPDATE) */}
                  <div className="jf-card">
                    <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12 }}>
                      <tbody>
                        <tr>
                          <td>
                            <strong style={{ color: "#0b1d42", fontSize: 15 }}>
                              Pending &amp; Overdue Installments (This Month)
                            </strong>
                            <span
                              style={{
                                marginLeft: 8,
                                backgroundColor: "#fffbeb",
                                color: "#b45309",
                                border: "1px solid #fde68a",
                                borderRadius: 99,
                                padding: "2px 8px",
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              {dashboardActionInstallments.length} Due
                            </span>
                          </td>
                          <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                            <button
                              type="button"
                              onClick={() => setActiveTab("installments")}
                              className="jf-btn jf-btn-sm jf-btn-outline"
                            >
                              Open Full Schedule
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="jf-tbl-scroll">
                      <table className="jf-tbl">
                        <thead>
                          <tr>
                            <th>Customer / File</th>
                            <th>Installment #</th>
                            <th>Due Date</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th style={{ textAlign: "right" }}>Admin Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dashboardActionInstallments.length === 0 ? (
                            <tr>
                              <td colSpan="6" style={{ textAlign: "center", padding: 24, color: "#059669", fontWeight: 700 }}>
                                All installments for this month are cleared!
                              </td>
                            </tr>
                          ) : (
                            dashboardActionInstallments.slice(0, 8).map((item) => (
                              <tr key={item.id}>
                                <td>
                                  <div style={{ fontWeight: 700, color: "#0b1d42" }}>{item.customer}</div>
                                  <div style={{ fontSize: 11, color: "#64748b" }}>{item.file_number}</div>
                                </td>
                                <td style={{ fontWeight: 700 }}>#{item.installment_no}</td>
                                <td>{item.due_date ? item.due_date.slice(0, 10) : "-"}</td>
                                <td style={{ fontWeight: 700 }}>{formatINR(item.amount)}</td>
                                <td><StatusBadge status={item.status} /></td>
                                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                  {isAdmin ? (
                                    <span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleUpdateInstallment(item, {
                                            status: "paid",
                                            paid_amount: item.amount,
                                            payment_mode: "Cash",
                                          })
                                        }
                                        className="jf-btn jf-btn-green jf-btn-sm"
                                        style={{ marginRight: 6 }}
                                      >
                                        Paid Cash
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleUpdateInstallment(item, {
                                            status: "paid",
                                            paid_amount: item.amount,
                                            payment_mode: "UPI",
                                          })
                                        }
                                        className="jf-btn jf-btn-blue jf-btn-sm"
                                        style={{ marginRight: 6 }}
                                      >
                                        Paid UPI
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedLoan(item.loan);
                                          setPayForm({
                                            amount: String(Math.max(0, Number(item.amount) - Number(item.paid_amount || 0))),
                                            payment_date: new Date().toISOString().slice(0, 10),
                                            payment_mode: "Cash",
                                            upi_reference: "",
                                            received_by: user.name || "",
                                            note: `Installment #${item.installment_no}`,
                                            settle_close: false,
                                          });
                                        }}
                                        className="jf-btn jf-btn-gold jf-btn-sm"
                                      >
                                        Partial
                                      </button>
                                    </span>
                                  ) : (
                                    <span style={{ fontSize: 12, color: "#94a3b8" }}>Admin Only</span>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* RECENT LOAN FILES */}
                  <div className="jf-card">
                    <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12 }}>
                      <tbody>
                        <tr>
                          <td>
                            <strong style={{ color: "#0b1d42", fontSize: 15 }}>Recent Loan Files</strong>
                          </td>
                          <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                            <button
                              type="button"
                              onClick={() => setActiveTab("loans")}
                              className="jf-btn jf-btn-sm"
                              style={{ backgroundColor: "#fffbeb", border: "1px solid #fde68a", color: "#b45309" }}
                            >
                              View All <ArrowRight size={13} style={{ marginLeft: 4 }} />
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    <div className="jf-tbl-scroll">
                      <table className="jf-tbl">
                        <thead>
                          <tr>
                            <th>Customer / File</th>
                            <th>City</th>
                            <th>Monthly Installment</th>
                            <th>Pending</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loans.length === 0 ? (
                            <tr>
                              <td colSpan="5" style={{ textAlign: "center", padding: 28, color: "#64748b" }}>
                                No loan files yet. Click <strong>New Loan</strong> to create your first file.
                              </td>
                            </tr>
                          ) : (
                            loans.slice(0, 6).map((l) => (
                              <tr key={l.id} onClick={() => openLoanDetail(l)} style={{ cursor: "pointer" }}>
                                <td>
                                  <div style={{ fontWeight: 700, color: "#0b1d42" }}>
                                    {l.person_name} {l.last_name}
                                  </div>
                                  <div style={{ fontSize: 11, color: "#64748b" }}>
                                    {l.file_number} • {l.customer_id}
                                  </div>
                                </td>
                                <td>{l.city || "-"}</td>
                                <td style={{ fontWeight: 700 }}>{formatINR(l.monthly_installment)}</td>
                                <td style={{ fontWeight: 700, color: "#e11d48" }}>{formatINR(l.pending_amount)}</td>
                                <td><StatusBadge status={l.status} /></td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. NEW LOAN & CALCULATOR */}
              {activeTab === "new" && (
                <form onSubmit={handleAddLoan} className="animate-fade-up">
                  <div className="jf-row">
                    <div className="jf-col-66">
                      <div className="jf-card">
                        <h3 style={{ margin: "0 0 14px 0", color: "#0b1d42", fontSize: 15 }}>Customer Details</h3>
                        <div className="jf-row">
                          <div className="jf-col-33"><Input label="Customer ID (Auto if blank)" value={form.customer_id} onChange={(v) => setForm({ ...form, customer_id: v })} /></div>
                          <div className="jf-col-33"><Input label="First Name *" value={form.person_name} error={formErrors.person_name} onChange={(v) => { setForm({ ...form, person_name: v }); if (formErrors.person_name) setFormErrors({ ...formErrors, person_name: "" }); }} /></div>
                          <div className="jf-col-33"><Input label="Last Name" value={form.last_name} onChange={(v) => setForm({ ...form, last_name: v })} /></div>
                          <div className="jf-col-33"><Input label="Primary Mobile *" value={form.mobile} error={formErrors.mobile} onChange={(v) => { setForm({ ...form, mobile: v }); if (formErrors.mobile) setFormErrors({ ...formErrors, mobile: "" }); }} /></div>
                          <div className="jf-col-33"><Input label="Alternate Mobile" value={form.alternate_mobile} onChange={(v) => setForm({ ...form, alternate_mobile: v })} /></div>
                          <div className="jf-col-33"><Input label="City" value={form.city} onChange={(v) => setForm({ ...form, city: v })} /></div>
                          <div className="jf-col-33"><Input label="Occupation / Business" value={form.occupation} onChange={(v) => setForm({ ...form, occupation: v })} /></div>
                          <div className="jf-col-33"><Input label="ID Proof Number" value={form.aadhar_number} onChange={(v) => setForm({ ...form, aadhar_number: v })} /></div>
                          <div className="jf-col-33">
                            <label className="jf-label">Gender</label>
                            <SearchableSelect
                              value={form.gender}
                              onChange={(val) => setForm({ ...form, gender: val })}
                              options={["Male", "Female", "Other"]}
                            />
                          </div>
                        </div>
                        <div style={{ marginBottom: 14 }}>
                          <Input label="Full Address" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
                        </div>

                        <h3 style={{ margin: "18px 0 14px 0", paddingTop: 14, borderTop: "1px solid #e2e8f0", color: "#0b1d42", fontSize: 15 }}>Guarantor Details</h3>
                        <div className="jf-row">
                          <div className="jf-col-33"><Input label="Guarantor First Name" value={form.guarantor_name} onChange={(v) => setForm({ ...form, guarantor_name: v })} /></div>
                          <div className="jf-col-33"><Input label="Guarantor Last Name" value={form.guarantor_last_name} onChange={(v) => setForm({ ...form, guarantor_last_name: v })} /></div>
                          <div className="jf-col-33"><Input label="Guarantor Mobile" value={form.guarantor_mobile} onChange={(v) => setForm({ ...form, guarantor_mobile: v })} /></div>
                          <div className="jf-col-33"><Input label="Guarantor Alt Mobile" value={form.guarantor_alternate_mobile} onChange={(v) => setForm({ ...form, guarantor_alternate_mobile: v })} /></div>
                          <div className="jf-col-33"><Input label="Guarantor City" value={form.guarantor_city} onChange={(v) => setForm({ ...form, guarantor_city: v })} /></div>
                          <div className="jf-col-33"><Input label="Guarantor ID Number" value={form.guarantor_aadhar} onChange={(v) => setForm({ ...form, guarantor_aadhar: v })} /></div>
                        </div>

                        <h3 style={{ margin: "18px 0 14px 0", paddingTop: 14, borderTop: "1px solid #e2e8f0", color: "#0b1d42", fontSize: 15 }}>Loan Security &amp; Multiple Cheques</h3>
                        <div className="jf-row">
                          <div className="jf-col-50">
                            <label className="jf-label">Loan Type</label>
                            <SearchableSelect
                              value={form.loan_type}
                              onChange={(val) => setForm({ ...form, loan_type: val })}
                              options={["Personal Loan", "Gold Loan", "Vehicle Loan", "Property Loan"]}
                            />
                          </div>
                          <div className="jf-col-50">
                            <Input label="Collateral / Held Item Details" value={form.collateral_details} onChange={(v) => setForm({ ...form, collateral_details: v })} />
                          </div>
                        </div>

                        <div style={{ marginTop: 6, marginBottom: 14 }}>
                          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 8 }}>
                            <tbody>
                              <tr>
                                <td><span className="jf-label" style={{ margin: 0 }}>Cheque Numbers (Blank amount/bank/date allowed)</span></td>
                                <td style={{ textAlign: "right" }}>
                                  <button type="button" onClick={addChequeRow} style={{ background: "none", border: 0, color: "#d97706", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
                                    <Plus size={13} style={{ marginRight: 2 }} /> Add Another Cheque
                                  </button>
                                </td>
                              </tr>
                            </tbody>
                          </table>

                          {cheques.map((ch, idx) => (
                            <div key={idx} className="jf-row" style={{ marginBottom: 4 }}>
                              <div className="jf-col-25" style={{ paddingBottom: 8 }}>
                                <input placeholder="Cheque No" value={ch.cheque_number} onChange={(e) => updateChequeRow(idx, "cheque_number", e.target.value)} className="jf-input" />
                              </div>
                              <div className="jf-col-25" style={{ paddingBottom: 8 }}>
                                <input placeholder="Bank Name (Optional)" value={ch.bank_name} onChange={(e) => updateChequeRow(idx, "bank_name", e.target.value)} className="jf-input" />
                              </div>
                              <div className="jf-col-25" style={{ paddingBottom: 8 }}>
                                <input placeholder="Amount (Blank ok)" type="number" value={ch.amount} onChange={(e) => updateChequeRow(idx, "amount", e.target.value)} className="jf-input" />
                              </div>
                              <div className="jf-col-25" style={{ paddingBottom: 8 }}>
                                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                  <tbody>
                                    <tr>
                                      <td><input type="date" value={ch.cheque_date} onChange={(e) => updateChequeRow(idx, "cheque_date", e.target.value)} className="jf-input" /></td>
                                      <td style={{ width: 32, textAlign: "right" }}>
                                        <button type="button" onClick={() => removeChequeRow(idx)} style={{ background: "none", border: 0, color: "#e11d48", cursor: "pointer", padding: 4 }}>
                                          <Trash2 size={15} />
                                        </button>
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="jf-row">
                          <div className="jf-col-50">
                            <label className="jf-upload-box">
                              <Camera size={16} style={{ color: "#d97706", marginRight: 6 }} />
                              Cheque Images ({chequeImages.length} selected)
                              <input type="file" multiple accept="image/*" style={{ display: "none" }} onChange={(e) => setChequeImages(Array.from(e.target.files))} />
                            </label>
                          </div>
                          <div className="jf-col-50">
                            <label className="jf-upload-box">
                              <Camera size={16} style={{ color: "#2563eb", marginRight: 6 }} />
                              Other / Document Images ({otherImages.length} selected)
                              <input type="file" multiple accept="image/*" style={{ display: "none" }} onChange={(e) => setOtherImages(Array.from(e.target.files))} />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="jf-col-33">
                      <div className="jf-calc-panel">
                        <h3 style={{ margin: "0 0 14px 0", color: "#fcd34d", fontSize: 16 }}>Live Loan Calculator</h3>
                        <div style={{ marginBottom: 12 }}>
                          <label style={{ display: "block", fontSize: 11, color: "#cbd5e1", marginBottom: 4 }}>Loan Amount (Rs.)</label>
                          <input type="number" value={form.loan_amount} onChange={(e) => { setForm({ ...form, loan_amount: e.target.value }); if (formErrors.loan_amount) setFormErrors({ ...formErrors, loan_amount: "" }); }} className="jf-input-dark" style={formErrors.loan_amount ? { borderColor: "#fb7185" } : undefined} />
                          {formErrors.loan_amount && <div style={{ color: "#fda4af", fontSize: 11, marginTop: 3 }}>{formErrors.loan_amount}</div>}
                        </div>
                        <div className="jf-row">
                          <div className="jf-col-50">
                            <label style={{ display: "block", fontSize: 11, color: "#cbd5e1", marginBottom: 4 }}>Interest % / mo</label>
                            <input type="number" step="0.5" value={form.interest_rate} onChange={(e) => { setForm({ ...form, interest_rate: e.target.value }); if (formErrors.interest_rate) setFormErrors({ ...formErrors, interest_rate: "" }); }} className="jf-input-dark" style={formErrors.interest_rate ? { borderColor: "#fb7185" } : undefined} />
                            {formErrors.interest_rate && <div style={{ color: "#fda4af", fontSize: 11, marginTop: 3 }}>{formErrors.interest_rate}</div>}
                          </div>
                          <div className="jf-col-50">
                            <label style={{ display: "block", fontSize: 11, color: "#cbd5e1", marginBottom: 4 }}>Months</label>
                            <input type="number" min="1" value={form.duration_months} onChange={(e) => { setForm({ ...form, duration_months: e.target.value }); if (formErrors.duration_months) setFormErrors({ ...formErrors, duration_months: "" }); }} className="jf-input-dark" style={formErrors.duration_months ? { borderColor: "#fb7185" } : undefined} />
                            {formErrors.duration_months && <div style={{ color: "#fda4af", fontSize: 11, marginTop: 3 }}>{formErrors.duration_months}</div>}
                          </div>
                        </div>

                        <div style={{ borderTop: "1px solid rgba(255,255,255,0.18)", paddingTop: 12, marginTop: 6, fontSize: 13 }}>
                          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 10 }}>
                            <tbody>
                              <tr>
                                <td style={{ color: "#cbd5e1", padding: "4px 0" }}>Monthly Interest</td>
                                <td style={{ textAlign: "right", padding: "4px 0" }}>{formatINR(calc.monthlyInterest)}</td>
                              </tr>
                              <tr>
                                <td style={{ color: "#cbd5e1", padding: "4px 0" }}>Total Interest</td>
                                <td style={{ textAlign: "right", padding: "4px 0" }}>{formatINR(calc.totalInterest)}</td>
                              </tr>
                              <tr style={{ fontWeight: 700 }}>
                                <td style={{ padding: "4px 0" }}>Total Payable</td>
                                <td style={{ textAlign: "right", padding: "4px 0" }}>{formatINR(calc.totalPayable)}</td>
                              </tr>
                            </tbody>
                          </table>

                          <div style={{ backgroundColor: "rgba(251,191,36,0.15)", border: "1px solid #fbbf24", borderRadius: 10, padding: 12, marginBottom: 16 }}>
                            <table style={{ width: "100%", borderCollapse: "collapse" }}>
                              <tbody>
                                <tr>
                                  <td style={{ color: "#fcd34d", fontWeight: 700 }}>Monthly Installment</td>
                                  <td style={{ textAlign: "right", color: "#fcd34d", fontWeight: 700, fontSize: 19 }}>{formatINR(calc.monthlyInstallment)}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          <button disabled={saving} type="submit" className="jf-btn jf-btn-gold jf-btn-block" style={{ padding: 12 }}>
                            {saving && <span className="jf-spinner-sm jf-spinner-dark" />}
                            {saving ? "Saving..." : "Save Loan & Generate Schedule"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {/* 3. ALL LOANS */}
              {activeTab === "loans" && (
                <div className="animate-fade-up">
                  <FilterBar
                    name={filterName}
                    setName={setFilterName}
                    guarantor={filterGuarantor}
                    setGuarantor={setFilterGuarantor}
                    from={filterFromDate}
                    setFrom={setFilterFromDate}
                    to={filterToDate}
                    setTo={setFilterToDate}
                    onClear={clearFilters}
                    dateLabel="Loan Date"
                  />

                  <div className="jf-card jf-filter-bar">
                    <div className="jf-row">
                      <div className="jf-col-66" style={{ paddingBottom: 0 }}>
                        <div style={{ position: "relative" }}>
                          <Search size={15} style={{ position: "absolute", left: 10, top: 10, color: "#94a3b8" }} />
                          <input placeholder="Server search: name, customer ID, mobile, city, cheque..." value={search} onChange={(e) => setSearch(e.target.value)} className="jf-input" style={{ paddingLeft: 32 }} />
                        </div>
                      </div>
                      <div className="jf-col-33" style={{ paddingBottom: 0 }}>
                        <SearchableSelect
                          value={typeFilter}
                          onChange={(val) => setTypeFilter(val)}
                          options={["All", "Personal Loan", "Gold Loan", "Vehicle Loan", "Property Loan"]}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="jf-row">
                    {filteredLoans.length === 0 ? (
                      <div style={{ padding: 24, textAlign: "center", color: "#64748b", fontSize: 14 }}>
                        No loan files match your filters.
                      </div>
                    ) : (
                      filteredLoans.map((l) => (
                        <div key={l.id} className="jf-col-33">
                          <div className="jf-card" style={{ marginBottom: 0 }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 10 }}>
                              <tbody>
                                <tr>
                                  <td>
                                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{l.file_number} • {l.customer_id}</div>
                                    <div style={{ fontWeight: 700, fontSize: 15, color: "#0b1d42" }}>{l.person_name} {l.last_name}</div>
                                    <div style={{ fontSize: 12, color: "#64748b" }}>{l.mobile} {l.city ? `• ${l.city}` : ""}</div>
                                  </td>
                                  <td style={{ textAlign: "right", verticalAlign: "top" }}>
                                    <StatusBadge status={l.status} />
                                  </td>
                                </tr>
                              </tbody>
                            </table>

                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 12 }}>
                              <tbody>
                                <tr>
                                  <td style={{ padding: "2px 0", color: "#475569" }}>Monthly Installment</td>
                                  <td style={{ textAlign: "right", fontWeight: 700 }}>{formatINR(l.monthly_installment)}</td>
                                </tr>
                                <tr>
                                  <td style={{ padding: "2px 0", color: "#059669" }}>Paid</td>
                                  <td style={{ textAlign: "right", color: "#059669", fontWeight: 700 }}>{formatINR(l.total_paid)}</td>
                                </tr>
                                <tr>
                                  <td style={{ padding: "2px 0", color: "#e11d48" }}>Pending</td>
                                  <td style={{ textAlign: "right", color: "#e11d48", fontWeight: 700 }}>{formatINR(l.pending_amount)}</td>
                                </tr>
                              </tbody>
                            </table>

                            <table style={{ width: "100%", borderCollapse: "collapse" }}>
                              <tbody>
                                <tr>
                                  {Number(l.pending_amount) > 0 && (
                                    <td style={{ paddingRight: 4 }}>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedLoan(l);
                                          setPayForm({
                                            ...EMPTY_PAY_FORM,
                                            amount: String(l.monthly_installment),
                                            received_by: user.name || "",
                                          });
                                        }}
                                        className="jf-btn jf-btn-navy jf-btn-sm jf-btn-block"
                                      >
                                        Pay
                                      </button>
                                    </td>
                                  )}
                                  {l.status !== "closed" ? (
                                    <td style={{ width: 52, paddingRight: 4 }}>
                                      <button
                                        type="button"
                                        onClick={() => requestCloseLoan(l)}
                                        className="jf-btn jf-btn-red jf-btn-sm jf-btn-block"
                                        title="Close Loan"
                                      >
                                        Close
                                      </button>
                                    </td>
                                  ) : (
                                    <td style={{ width: 34, paddingRight: 4 }}>
                                      <button
                                        type="button"
                                        onClick={() => requestDeleteLoan(l)}
                                        className="jf-btn jf-btn-red jf-btn-sm"
                                        title="Delete Closed Loan"
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </td>
                                  )}
                                  <td style={{ paddingRight: 4 }}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setInstallmentLoanId(String(l.id));
                                        setActiveTab("installments");
                                      }}
                                      className="jf-btn jf-btn-outline jf-btn-sm jf-btn-block"
                                    >
                                      Installment
                                    </button>
                                  </td>
                                  <td style={{ width: 34, paddingRight: 4 }}>
                                    <button
                                      type="button"
                                      onClick={() => openLoanDetail(l)}
                                      className="jf-btn jf-btn-outline jf-btn-sm"
                                      title="View / Edit / Print File"
                                    >
                                      <Eye size={13} />
                                    </button>
                                  </td>
                                  <td style={{ width: 34 }}>
                                    <button type="button" onClick={() => requestRenewLoan(l)} className="jf-btn jf-btn-outline jf-btn-sm" title="Renew Loan">
                                      <RefreshCw size={13} />
                                    </button>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* 4. CUSTOMERS DIRECTORY */}
              {activeTab === "customers" && (
                <div className="animate-fade-up">
                  <FilterBar
                    name={filterName}
                    setName={setFilterName}
                    guarantor={filterGuarantor}
                    setGuarantor={setFilterGuarantor}
                    from={filterFromDate}
                    setFrom={setFilterFromDate}
                    to={filterToDate}
                    setTo={setFilterToDate}
                    onClear={clearFilters}
                    dateLabel="Loan Date"
                  />

                  <div className="jf-card">
                    <div className="jf-tbl-scroll">
                      <table className="jf-tbl">
                        <thead>
                          <tr>
                            <th>Customer ID</th>
                            <th>Name</th>
                            <th>Phone Numbers</th>
                            <th>City / Address</th>
                            <th>Guarantor</th>
                            <th>Loan Date</th>
                            <th style={{ textAlign: "right" }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredLoans.length === 0 ? (
                            <tr><td colSpan="7" style={{ textAlign: "center", padding: 24, color: "#94a3b8" }}>No customers match your filters.</td></tr>
                          ) : (
                            filteredLoans.map((l) => (
                              <tr key={l.id}>
                                <td style={{ fontWeight: 700 }}>{l.customer_id}</td>
                                <td>{l.person_name} {l.last_name}</td>
                                <td>{l.mobile}{l.alternate_mobile ? `, ${l.alternate_mobile}` : ""}</td>
                                <td>{l.city || "-"} {l.address ? `• ${l.address}` : ""}</td>
                                <td>{l.guarantor_name} ({l.guarantor_mobile || "-"})</td>
                                <td>{l.loan_date ? l.loan_date.slice(0, 10) : "-"}</td>
                                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                  <button type="button" onClick={() => openLoanDetail(l)} className="jf-btn jf-btn-outline jf-btn-sm">
                                    <Eye size={13} style={{ marginRight: 4 }} /> View / Print
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. INSTALLMENTS & CASH/UPI/PARTIAL EDITOR */}
              {activeTab === "installments" && (
                <div className="animate-fade-up">
                  <div className="jf-card jf-filter-bar">
                    <label className="jf-label">Select Loan File (Searchable)</label>
                    <div style={{ maxWidth: 440 }}>
                      <SearchableSelect
                        value={activeInstLoan ? activeInstLoan.id : ""}
                        onChange={(val) => setInstallmentLoanId(val)}
                        placeholder="Select loan file..."
                        searchPlaceholder="Search file no, name, mobile..."
                        options={loans.map((l) => ({
                          value: l.id,
                          label: `${l.file_number} — ${l.person_name} ${l.last_name || ""} (${l.mobile})`,
                        }))}
                      />
                    </div>
                  </div>
                  {activeInstLoan && (
                    <div className="jf-card">
                      <div className="jf-tbl-scroll">
                        <table className="jf-tbl">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Due Date</th>
                              <th>Amount</th>
                              <th>Paid</th>
                              <th>Mode</th>
                              <th>Status</th>
                              <th>Admin Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(activeInstLoan.installments || []).map((inst) => (
                              <tr key={inst.id}>
                                <td style={{ fontWeight: 700 }}>{inst.installment_no}</td>
                                <td>{inst.due_date ? inst.due_date.slice(0, 10) : "-"}</td>
                                <td style={{ fontWeight: 700 }}>{formatINR(inst.amount)}</td>
                                <td style={{ color: "#059669", fontWeight: 700 }}>{formatINR(inst.paid_amount || 0)}</td>
                                <td>{inst.payment_mode || "-"}</td>
                                <td><StatusBadge status={inst.status} /></td>
                                <td>
                                  {inst.status === "paid" ? (
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                      <span style={{ color: "#059669", fontWeight: 700, fontSize: 12 }}>
                                        Completed
                                      </span>
                                      {isAdmin && (
                                        <button
                                          type="button"
                                          onClick={() => requestRollbackInstallment(inst)}
                                          className="jf-btn jf-btn-red jf-btn-sm"
                                          style={{ padding: "4px 10px", fontSize: 11 }}
                                        >
                                          Rollback
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                      <button
                                        type="button"
                                        onClick={() => requestMarkInstallmentPaid(inst, "Cash")}
                                        className="jf-btn jf-btn-green jf-btn-sm"
                                      >
                                        Paid Cash
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => requestMarkInstallmentPaid(inst, "UPI")}
                                        className="jf-btn jf-btn-sm"
                                        style={{ backgroundColor: "#2563eb", color: "#ffffff", border: "none" }}
                                      >
                                        Paid UPI
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedLoan(activeInstLoan);
                                          setPayForm({
                                            ...EMPTY_PAY_FORM,
                                            amount: String(Math.max(0, Number(inst.amount) - Number(inst.paid_amount || 0))),
                                          });
                                        }}
                                        className="jf-btn jf-btn-gold jf-btn-sm"
                                      >
                                        Partial Pay
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 6. COLLECTION LEDGER */}
              {activeTab === "payments" && (
                <div className="animate-fade-up">
                  <FilterBar
                    name={filterName}
                    setName={setFilterName}
                    guarantor={filterGuarantor}
                    setGuarantor={setFilterGuarantor}
                    from={filterFromDate}
                    setFrom={setFilterFromDate}
                    to={filterToDate}
                    setTo={setFilterToDate}
                    onClear={clearFilters}
                    dateLabel="Pay Date"
                  />

                  <div className="jf-card">
                    <div className="jf-tbl-scroll">
                      <table className="jf-tbl">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>File / Customer</th>
                            <th>Amount</th>
                            <th>Mode</th>
                            <th>UPI / Ref No</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredPayments.length === 0 ? (
                            <tr><td colSpan="5" style={{ textAlign: "center", padding: 24, color: "#94a3b8" }}>No payments match your filters.</td></tr>
                          ) : (
                            filteredPayments.map((p) => (
                              <tr key={p.id}>
                                <td>{p.payment_date ? p.payment_date.slice(0, 10) : "-"}</td>
                                <td style={{ fontWeight: 700 }}>{p.customer} ({p.file_number})</td>
                                <td style={{ color: "#059669", fontWeight: 700 }}>{formatINR(p.amount)}</td>
                                <td>{p.payment_mode}</td>
                                <td style={{ fontSize: 12, color: "#64748b" }}>{p.upi_reference || "-"}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 7. CALLING LIST */}
              {activeTab === "calling" && (
                <div className="animate-fade-up">
                  <FilterBar
                    name={filterName}
                    setName={setFilterName}
                    guarantor={filterGuarantor}
                    setGuarantor={setFilterGuarantor}
                    from={filterFromDate}
                    setFrom={setFilterFromDate}
                    to={filterToDate}
                    setTo={setFilterToDate}
                    onClear={clearFilters}
                    dateLabel="Due Date"
                  />

                  <div className="jf-card">
                    <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12 }}>
                      <tbody>
                        <tr>
                          <td><strong style={{ color: "#0b1d42", fontSize: 15 }}>Calling List (Pending Payments)</strong></td>
                          <td style={{ textAlign: "right" }}>
                            <button type="button" onClick={() => window.print()} className="jf-btn jf-btn-navy jf-btn-sm jf-no-print">
                              <Printer size={14} style={{ marginRight: 5 }} /> Print List
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    <div className="jf-tbl-scroll">
                      <table className="jf-tbl">
                        <thead>
                          <tr>
                            <th>Customer / File</th>
                            <th>Guarantor</th>
                            <th>Pending</th>
                            <th style={{ textAlign: "right" }}>Call</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredCallingList.length === 0 ? (
                            <tr><td colSpan="4" style={{ textAlign: "center", padding: 24, color: "#94a3b8" }}>No pending calls match your filters.</td></tr>
                          ) : (
                            filteredCallingList.map((l) => (
                              <tr key={l.id}>
                                <td>
                                  <strong>{l.person_name} {l.last_name}</strong>{" "}
                                  <span style={{ fontSize: 11, color: "#64748b" }}>({l.file_number})</span>
                                </td>
                                <td style={{ fontSize: 12, color: "#64748b" }}>{l.guarantor_name} ({l.guarantor_mobile || "-"})</td>
                                <td style={{ fontWeight: 700, color: "#e11d48" }}>{formatINR(l.pending_amount)}</td>
                                <td style={{ textAlign: "right" }}>
                                  <a href={`tel:${l.mobile}`} className="jf-btn jf-btn-green jf-btn-sm">
                                    <PhoneCall size={13} style={{ marginRight: 5 }} /> Call {l.mobile}
                                  </a>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 8. CHEQUES & DOCUMENTS VAULT */}
              {activeTab === "cheques" && (
                <div className="animate-fade-up">
                  <FilterBar
                    name={filterName}
                    setName={setFilterName}
                    guarantor={filterGuarantor}
                    setGuarantor={setFilterGuarantor}
                    from={filterFromDate}
                    setFrom={setFilterFromDate}
                    to={filterToDate}
                    setTo={setFilterToDate}
                    onClear={clearFilters}
                    dateLabel="Cheque Date"
                  />

                  {(() => {
                    const hasFilter = Boolean(
                      filterName || filterGuarantor || filterFromDate || filterToDate
                    );
                    const fileMap = new Map();

                    filteredCheques.forEach((c) => {
                      const key = c.file_number || "UNKNOWN";
                      if (!fileMap.has(key)) {
                        fileMap.set(key, {
                          file_number: key,
                          customer: c.customer || key,
                          cheques: [],
                          docs: [],
                        });
                      }
                      fileMap.get(key).cheques.push(c);
                    });

                    const visibleDocs = allDocuments.filter((d) => {
                      if (!hasFilter) return true;
                      const key = d.file_number || "";
                      const nameMatch =
                        !filterName ||
                        key.toLowerCase().includes(filterName.toLowerCase()) ||
                        (d.customer || "").toLowerCase().includes(filterName.toLowerCase()) ||
                        fileMap.has(key);
                      return nameMatch;
                    });

                    visibleDocs.forEach((d) => {
                      const key = d.file_number || "UNKNOWN";
                      if (!fileMap.has(key)) {
                        fileMap.set(key, {
                          file_number: key,
                          customer: d.customer || key,
                          cheques: [],
                          docs: [],
                        });
                      }
                      fileMap.get(key).docs.push(d);
                    });

                    const groupedFiles = Array.from(fileMap.values());

                    return (
                      <div>
                        {/* View Switch Tabs */}
                        <div className="jf-no-print" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                          <button
                            type="button"
                            onClick={() => setVaultTab("customer")}
                            className={`jf-btn jf-btn-sm ${vaultTab === "customer" ? "jf-btn-gold" : "jf-btn-outline"}`}
                          >
                            By Customer ({groupedFiles.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setVaultTab("cheques")}
                            className={`jf-btn jf-btn-sm ${vaultTab === "cheques" ? "jf-btn-gold" : "jf-btn-outline"}`}
                          >
                            Security Cheques ({filteredCheques.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setVaultTab("docs")}
                            className={`jf-btn jf-btn-sm ${vaultTab === "docs" ? "jf-btn-gold" : "jf-btn-outline"}`}
                          >
                            All Documents ({visibleDocs.length})
                          </button>
                        </div>

                        {/* TAB 1: BY CUSTOMER (Cheques + Documents side-by-side) */}
                        {vaultTab === "customer" && (
                          <div>
                            {groupedFiles.length === 0 ? (
                              <div className="jf-card" style={{ textAlign: "center", padding: 28, color: "#94a3b8" }}>
                                No cheques or documents match your filters.
                              </div>
                            ) : (
                              groupedFiles.map((group) => (
                                <div key={group.file_number} className="jf-card" style={{ padding: 0, overflow: "hidden", marginBottom: 14 }}>
                                  {/* Customer Header */}
                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      flexWrap: "wrap",
                                      gap: 8,
                                      padding: "11px 16px",
                                      background: "#f8fafc",
                                      borderBottom: "1px solid #e2e8f0",
                                    }}
                                  >
                                    <div>
                                      <strong style={{ color: "#0b1d42", fontSize: 14 }}>{group.customer}</strong>
                                      <span
                                        style={{
                                          marginLeft: 8,
                                          fontSize: 11,
                                          fontWeight: 700,
                                          color: "#1d4ed8",
                                          background: "#eff6ff",
                                          padding: "2px 8px",
                                          borderRadius: 99,
                                        }}
                                      >
                                        {group.file_number}
                                      </span>
                                    </div>
                                    <div style={{ display: "flex", gap: 6, fontSize: 11, fontWeight: 700 }}>
                                      <span style={{ background: "#fef3c7", color: "#92400e", padding: "3px 9px", borderRadius: 99 }}>
                                        {group.cheques.length} {group.cheques.length === 1 ? "Cheque" : "Cheques"}
                                      </span>
                                      <span style={{ background: "#dcfce7", color: "#166534", padding: "3px 9px", borderRadius: 99 }}>
                                        {group.docs.length} {group.docs.length === 1 ? "Document" : "Documents"}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Side-by-Side Body */}
                                  <div className="jf-row" style={{ padding: 14 }}>
                                    {/* Left: Cheques */}
                                    <div className="jf-col-50" style={{ paddingBottom: 8 }}>
                                      <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase", marginBottom: 8 }}>
                                        Security Cheques
                                      </div>
                                      {group.cheques.length === 0 ? (
                                        <div style={{ border: "1px dashed #cbd5e1", borderRadius: 8, padding: 14, textAlign: "center", fontSize: 12, color: "#94a3b8" }}>
                                          No cheques added.
                                        </div>
                                      ) : (
                                        <div className="jf-tbl-scroll" style={{ border: "1px solid #e2e8f0", borderRadius: 8 }}>
                                          <table className="jf-tbl" style={{ margin: 0, fontSize: 12 }}>
                                            <thead>
                                              <tr>
                                                <th>Cheque No</th>
                                                <th>Bank</th>
                                                <th>Amount</th>
                                                <th>Date</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {group.cheques.map((c) => (
                                                <tr key={c.id}>
                                                  <td style={{ fontWeight: 700, color: "#0b1d42" }}>{c.cheque_number}</td>
                                                  <td>{c.bank_name || "-"}</td>
                                                  <td>{c.amount ? formatINR(c.amount) : "Blank"}</td>
                                                  <td>{c.cheque_date ? c.cheque_date.slice(0, 10) : "-"}</td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      )}
                                    </div>

                                    {/* Right: Uploaded Documents & Photos */}
                                    <div className="jf-col-50" style={{ paddingBottom: 8 }}>
                                      <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase", marginBottom: 8 }}>
                                        Uploaded Photos &amp; Documents
                                      </div>
                                      {group.docs.length === 0 ? (
                                        <div style={{ border: "1px dashed #cbd5e1", borderRadius: 8, padding: 14, textAlign: "center", fontSize: 12, color: "#94a3b8" }}>
                                          No documents uploaded.
                                        </div>
                                      ) : (
                                        <div className="jf-row">
                                          {group.docs.map((d) => (
                                            <div key={d.id} className="jf-col-50" style={{ paddingBottom: 8 }}>
                                              <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden", background: "#f8fafc" }}>
                                                <img
                                                  src={getDocUrl(d)}
                                                  alt={d.label || d.category}
                                                  style={{ width: "100%", height: 105, objectFit: "cover", display: "block" }}
                                                />
                                                <div style={{ padding: "7px 9px" }}>
                                                  <div style={{ fontSize: 11, fontWeight: 700, color: "#0b1d42", textTransform: "capitalize", marginBottom: 6 }}>
                                                    {d.category || "Document"}
                                                  </div>
                                                  <div className="jf-no-print" style={{ display: "flex", gap: 6 }}>
                                                    <a
                                                      href={getDocUrl(d)}
                                                      target="_blank"
                                                      rel="noreferrer"
                                                      className="jf-btn jf-btn-outline jf-btn-sm"
                                                      style={{ flex: 1, textAlign: "center", textDecoration: "none", fontSize: 11, padding: "4px 6px" }}
                                                    >
                                                      <ExternalLink size={12} style={{ marginRight: 3 }} /> View
                                                    </a>
                                                    <button
                                                      type="button"
                                                      onClick={() => handleDownloadDoc(d)}
                                                      className="jf-btn jf-btn-gold jf-btn-sm"
                                                      style={{ flex: 1, fontSize: 11, padding: "4px 6px" }}
                                                    >
                                                      <Download size={12} style={{ marginRight: 3 }} /> Download
                                                    </button>
                                                  </div>
                                                </div>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        )}

                        {/* TAB 2: ALL SECURITY CHEQUES REGISTER */}
                        {vaultTab === "cheques" && (
                          <div className="jf-card">
                            <h3 style={{ margin: "0 0 12px 0", color: "#0b1d42", fontSize: 15 }}>Security Cheques Register</h3>
                            <div className="jf-tbl-scroll">
                              <table className="jf-tbl">
                                <thead>
                                  <tr>
                                    <th>File / Customer</th>
                                    <th>Cheque No</th>
                                    <th>Bank</th>
                                    <th>Amount</th>
                                    <th>Date</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {filteredCheques.length === 0 ? (
                                    <tr>
                                      <td colSpan="5" style={{ textAlign: "center", padding: 24, color: "#94a3b8" }}>
                                        No cheques match your filters.
                                      </td>
                                    </tr>
                                  ) : (
                                    filteredCheques.map((c) => (
                                      <tr key={c.id}>
                                        <td style={{ fontWeight: 700 }}>{c.customer} ({c.file_number})</td>
                                        <td>{c.cheque_number}</td>
                                        <td>{c.bank_name || "-"}</td>
                                        <td>{c.amount ? formatINR(c.amount) : "Blank"}</td>
                                        <td>{c.cheque_date ? c.cheque_date.slice(0, 10) : "-"}</td>
                                      </tr>
                                    ))
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* TAB 3: ALL DOCUMENTS GALLERY */}
                        {vaultTab === "docs" && (
                          <div className="jf-card">
                            <h3 style={{ margin: "0 0 12px 0", color: "#0b1d42", fontSize: 15 }}>Uploaded Images &amp; Documents</h3>
                            {visibleDocs.length === 0 ? (
                              <div style={{ textAlign: "center", padding: 24, color: "#94a3b8", fontSize: 13 }}>
                                No documents uploaded yet.
                              </div>
                            ) : (
                              <div className="jf-row">
                                {visibleDocs.map((d) => (
                                  <div key={d.id} className="jf-col-25" style={{ paddingBottom: 12 }}>
                                    <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden", background: "#f8fafc" }}>
                                      <img
                                        src={getDocUrl(d)}
                                        alt={d.label || d.category}
                                        style={{ width: "100%", height: 120, objectFit: "cover", display: "block" }}
                                      />
                                      <div style={{ padding: "8px 10px" }}>
                                        <div style={{ fontSize: 12, fontWeight: 700, color: "#0b1d42", marginBottom: 2 }}>
                                          {d.customer || d.file_number}
                                        </div>
                                        <div style={{ fontSize: 11, color: "#64748b", marginBottom: 8, textTransform: "capitalize" }}>
                                          {d.file_number} • {d.category || "Document"}
                                        </div>
                                        <div className="jf-no-print" style={{ display: "flex", gap: 6 }}>
                                          <a
                                            href={getDocUrl(d)}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="jf-btn jf-btn-outline jf-btn-sm"
                                            style={{ flex: 1, textAlign: "center", textDecoration: "none", fontSize: 11, padding: "4px 6px" }}
                                          >
                                            <ExternalLink size={12} style={{ marginRight: 3 }} /> View
                                          </a>
                                          <button
                                            type="button"
                                            onClick={() => handleDownloadDoc(d)}
                                            className="jf-btn jf-btn-gold jf-btn-sm"
                                            style={{ flex: 1, fontSize: 11, padding: "4px 6px" }}
                                          >
                                            <Download size={12} style={{ marginRight: 3 }} /> Download
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* 9. EXCEL IMPORT / EXPORT (DATEWISE) */}
              {activeTab === "excel" && (
                <div className="jf-row animate-fade-up">
                  <div className="jf-col-50">
                    <div className="jf-card">
                      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12 }}>
                        <tbody>
                          <tr>
                            <td><strong style={{ color: "#0b1d42", fontSize: 15 }}>Export Reports (Datewise CSV)</strong></td>
                            <td style={{ textAlign: "right" }}>
                              {(exportFrom || exportTo) && (
                                <button type="button" onClick={() => { setExportFrom(""); setExportTo(""); }} style={{ background: "none", border: 0, color: "#e11d48", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
                                  Clear Dates
                                </button>
                              )}
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, marginBottom: 12 }}>
                        <div className="jf-row">
                          <div className="jf-col-50" style={{ paddingBottom: 0 }}>
                            <label className="jf-label">From Date</label>
                            <input type="date" value={exportFrom} onChange={(e) => setExportFrom(e.target.value)} className="jf-input" />
                          </div>
                          <div className="jf-col-50" style={{ paddingBottom: 0 }}>
                            <label className="jf-label">To Date</label>
                            <input type="date" value={exportTo} onChange={(e) => setExportTo(e.target.value)} className="jf-input" />
                          </div>
                        </div>
                      </div>

                      {[
                        { key: "loans", label: "All Loan Files (by Loan Date)" },
                        { key: "installments", label: "Installments Schedule (by Due Date)" },
                        { key: "payments", label: "Collections / Payments (by Payment Date)" },
                        { key: "calling", label: "Pending Calling List (by Next Due Date)" },
                        { key: "cheques", label: "Security Cheques (by Cheque Date)" },
                        { key: "template", label: "Download Sample Import Template" },
                      ].map((r) => (
                        <button key={r.key} type="button" onClick={() => handleExport(r.key)} className="jf-btn jf-btn-outline jf-btn-block" style={{ textAlign: "left", marginBottom: 8, position: "relative", paddingRight: 36 }}>
                          {r.label}
                          <Download size={15} style={{ position: "absolute", right: 12, top: 10, color: "#059669" }} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="jf-col-50">
                    <div className="jf-card">
                      <h3 style={{ margin: "0 0 8px 0", color: "#0b1d42", fontSize: 15 }}>Import Old Loans (Datewise CSV)</h3>
                      <p style={{ fontSize: 13, color: "#64748b", marginBottom: 14 }}>
                        If the CSV row has a <strong>Loan Date</strong> column filled, that date is used. If blank, the default date selected below will be applied automatically.
                      </p>
                      <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, marginBottom: 14 }}>
                        <label className="jf-label">Default Loan Date (for blank rows)</label>
                        <input type="date" value={importDate} onChange={(e) => setImportDate(e.target.value)} className="jf-input" />
                      </div>
                      <label className="jf-upload-box" style={{ padding: 36 }}>
                        <Upload size={28} style={{ color: "#94a3b8", marginBottom: 8 }} />
                        <div>Click to upload CSV file</div>
                        <input type="file" accept=".csv,.txt" style={{ display: "none" }} onChange={handleImport} />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* 10. CHANGE PASSWORD */}
              {activeTab === "settings" && (
                <form onSubmit={handleChangePassword} className="jf-card animate-fade-up" style={{ maxWidth: 420 }}>
                  <h3 style={{ margin: "0 0 14px 0", color: "#0b1d42", fontSize: 16 }}>Change Admin Password</h3>
                  <div style={{ marginBottom: 10 }}>
                    <input type="password" required placeholder="Current Password" value={passForm.current_password} onChange={(e) => setPassForm({ ...passForm, current_password: e.target.value })} className="jf-input" />
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <input type="password" required placeholder="New Password (min 6 chars)" value={passForm.new_password} onChange={(e) => setPassForm({ ...passForm, new_password: e.target.value })} className="jf-input" />
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <input type="password" required placeholder="Confirm New Password" value={passForm.new_password_confirmation} onChange={(e) => setPassForm({ ...passForm, new_password_confirmation: e.target.value })} className="jf-input" />
                  </div>
                  <button type="submit" disabled={saving} className="jf-btn jf-btn-navy jf-btn-block" style={{ padding: 11 }}>
                    {saving && <span className="jf-spinner-sm" />}
                    {saving ? "Updating..." : "Update Password"}
                  </button>
                </form>
              )}
            </>
          )}
        </main>
      </div>

      {/* LOAN DETAIL, PRINT / SAVE PDF & EDIT MODAL */}
      {detailLoan && (
        <div className="jf-modal-bg jf-profile-modal-bg" style={{ overflowY: "auto", padding: 16 }}>
          <div
            className="jf-modal-box jf-profile-modal-box animate-scale-in"
            style={{
              maxWidth: 860,
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: 0,
              borderRadius: 16,
              overflow: "hidden",
              boxShadow: "0 20px 50px rgba(11, 29, 66, 0.25)",
            }}
          >
            {/* Modal Header with Company Logo */}
            <div
              style={{
                background: "linear-gradient(135deg, #0b1d42 0%, #152e63 100%)",
                padding: "16px 22px",
                borderBottom: "3px solid #fbbf24",
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <tbody>
                  <tr>
                    <td style={{ width: 64, verticalAlign: "middle", paddingRight: 14 }}>
                      <img
                        src="/images/logo.jpeg"
                        alt="Jaspreet Finance"
                        style={{
                          width: 54,
                          height: 54,
                          objectFit: "cover",
                          borderRadius: 10,
                          border: "2px solid #fbbf24",
                          backgroundColor: "#ffffff",
                          display: "block",
                        }}
                      />
                    </td>
                    <td style={{ verticalAlign: "middle" }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#fcd34d", letterSpacing: 0.4, marginBottom: 3 }}>
                        Jaspreet Finance • <span style={{ color: "#cbd5e1", fontWeight: 500 }}>Goraya, Jalandhar</span>
                      </div>
                      <h3 style={{ margin: "0 0 5px 0", color: "#ffffff", fontSize: 20, fontWeight: 700 }}>
                        {detailLoan.person_name} {detailLoan.last_name || ""}
                      </h3>
                      <div>
                        <span
                          style={{
                            display: "inline-block",
                            backgroundColor: "rgba(255,255,255,0.14)",
                            color: "#fcd34d",
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 9px",
                            borderRadius: 99,
                            marginRight: 6,
                          }}
                        >
                          {detailLoan.file_number}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            color: "#cbd5e1",
                            fontWeight: 600,
                            marginRight: 8,
                          }}
                        >
                          {detailLoan.customer_id}
                        </span>
                        <StatusBadge status={detailLoan.status} />
                      </div>
                    </td>
                    <td className="jf-no-print" style={{ textAlign: "right", verticalAlign: "middle", whiteSpace: "nowrap" }}>
                      <button
                        type="button"
                        onClick={handlePrintProfile}
                        className="jf-btn jf-btn-sm"
                        style={{
                          marginRight: 6,
                          backgroundColor: "rgba(255,255,255,0.12)",
                          color: "#ffffff",
                          border: "1px solid rgba(255,255,255,0.28)",
                        }}
                      >
                        <Printer size={13} style={{ marginRight: 4 }} /> Print / PDF
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setEditMode(!editMode)}
                          className="jf-btn jf-btn-gold jf-btn-sm"
                          style={{ marginRight: 6 }}
                        >
                          <Edit3 size={13} style={{ marginRight: 4 }} /> {editMode ? "Cancel Edit" : "Edit"}
                        </button>
                      )}
                      {isAdmin && detailLoan.status === "closed" && (
                        <button
                          type="button"
                          onClick={() => requestDeleteLoan(detailLoan)}
                          className="jf-btn jf-btn-red jf-btn-sm"
                          style={{ marginRight: 6 }}
                          title="Delete Closed Loan"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => { setDetailLoan(null); setEditMode(false); }}
                        className="jf-btn jf-btn-sm"
                        style={{
                          backgroundColor: "rgba(255,255,255,0.12)",
                          color: "#ffffff",
                          border: "1px solid rgba(255,255,255,0.25)",
                          padding: "6px 8px",
                        }}
                      >
                        <X size={15} />
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Scrollable Body */}
            <div className="jf-profile-modal-body" style={{ padding: "20px 22px", maxHeight: "calc(90vh - 86px)", overflowY: "auto", backgroundColor: "#f8fafc" }}>
              {!editMode ? (
                <div>
                  {/* 4 Financial KPI Mini Cards */}
                  <div className="jf-row" style={{ marginBottom: 14 }}>
                    <div className="jf-col-25" style={{ paddingBottom: 8 }}>
                      <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderTop: "3px solid #0b1d42", borderRadius: 10, padding: "11px 13px" }}>
                        <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>Principal</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: "#0b1d42", marginTop: 3 }}>{formatINR(detailLoan.loan_amount)}</div>
                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{detailLoan.interest_rate}% / mo • {detailLoan.duration_months} mo</div>
                      </div>
                    </div>
                    <div className="jf-col-25" style={{ paddingBottom: 8 }}>
                      <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderTop: "3px solid #d97706", borderRadius: 10, padding: "11px 13px" }}>
                        <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>Monthly EMI</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: "#b45309", marginTop: 3 }}>{formatINR(detailLoan.monthly_installment)}</div>
                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>Total: {formatINR(detailLoan.total_payable)}</div>
                      </div>
                    </div>
                    <div className="jf-col-25" style={{ paddingBottom: 8 }}>
                      <div style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", borderTop: "3px solid #059669", borderRadius: 10, padding: "11px 13px" }}>
                        <div style={{ fontSize: 10, fontWeight: 700, color: "#047857", textTransform: "uppercase", letterSpacing: 0.5 }}>Total Paid</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: "#059669", marginTop: 3 }}>{formatINR(detailLoan.total_paid)}</div>
                        <div style={{ fontSize: 11, color: "#047857", marginTop: 2 }}>
                          {Math.min(100, Math.round(((Number(detailLoan.total_paid) || 0) / Math.max(1, Number(detailLoan.total_payable) || 1)) * 100))}% recovered
                        </div>
                      </div>
                    </div>
                    <div className="jf-col-25" style={{ paddingBottom: 8 }}>
                      <div style={{ background: "#fff1f2", border: "1px solid #fecdd3", borderTop: "3px solid #e11d48", borderRadius: 10, padding: "11px 13px" }}>
                        <div style={{ fontSize: 10, fontWeight: 700, color: "#be123c", textTransform: "uppercase", letterSpacing: 0.5 }}>Pending Balance</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: "#e11d48", marginTop: 3 }}>{formatINR(detailLoan.pending_amount)}</div>
                        <div style={{ fontSize: 11, color: "#be123c", marginTop: 2 }}>
                          Due: {detailLoan.next_due_date ? String(detailLoan.next_due_date).slice(0, 10) : "Cleared"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Customer & Guarantor Aligned Detail Cards */}
                  <div className="jf-row" style={{ marginBottom: 14 }}>
                    <div className="jf-col-50" style={{ paddingBottom: 8 }}>
                      <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "14px 16px", height: "100%" }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: "#0b1d42", textTransform: "uppercase", letterSpacing: 0.5, paddingBottom: 8, marginBottom: 8, borderBottom: "1px solid #e2e8f0" }}>
                          Customer Details
                        </div>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                          <tbody>
                            <tr>
                              <td style={{ padding: "5px 0", color: "#64748b", width: 110 }}>Mobile</td>
                              <td style={{ padding: "5px 0", color: "#0b1d42", fontWeight: 600, textAlign: "right" }}>
                                {detailLoan.mobile}{detailLoan.alternate_mobile ? `, ${detailLoan.alternate_mobile}` : ""}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ padding: "5px 0", color: "#64748b", borderTop: "1px dashed #f1f5f9" }}>City</td>
                              <td style={{ padding: "5px 0", color: "#0b1d42", fontWeight: 600, textAlign: "right", borderTop: "1px dashed #f1f5f9" }}>{detailLoan.city || "—"}</td>
                            </tr>
                            <tr>
                              <td style={{ padding: "5px 0", color: "#64748b", borderTop: "1px dashed #f1f5f9" }}>Address</td>
                              <td style={{ padding: "5px 0", color: "#0b1d42", fontWeight: 600, textAlign: "right", borderTop: "1px dashed #f1f5f9" }}>{detailLoan.address || "—"}</td>
                            </tr>
                            <tr>
                              <td style={{ padding: "5px 0", color: "#64748b", borderTop: "1px dashed #f1f5f9" }}>ID Proof</td>
                              <td style={{ padding: "5px 0", color: "#0b1d42", fontWeight: 600, textAlign: "right", borderTop: "1px dashed #f1f5f9" }}>{detailLoan.aadhar_number || "—"}</td>
                            </tr>
                            <tr>
                              <td style={{ padding: "5px 0", color: "#64748b", borderTop: "1px dashed #f1f5f9" }}>Occupation</td>
                              <td style={{ padding: "5px 0", color: "#0b1d42", fontWeight: 600, textAlign: "right", borderTop: "1px dashed #f1f5f9" }}>{detailLoan.occupation || "—"}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="jf-col-50" style={{ paddingBottom: 8 }}>
                      <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "14px 16px", height: "100%" }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: "#0b1d42", textTransform: "uppercase", letterSpacing: 0.5, paddingBottom: 8, marginBottom: 8, borderBottom: "1px solid #e2e8f0" }}>
                          Guarantor &amp; Loan Info
                        </div>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                          <tbody>
                            <tr>
                              <td style={{ padding: "5px 0", color: "#64748b", width: 125 }}>Guarantor</td>
                              <td style={{ padding: "5px 0", color: "#0b1d42", fontWeight: 600, textAlign: "right" }}>
                                {detailLoan.guarantor_name || "—"} {detailLoan.guarantor_last_name || ""}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ padding: "5px 0", color: "#64748b", borderTop: "1px dashed #f1f5f9" }}>Guarantor Mobile</td>
                              <td style={{ padding: "5px 0", color: "#0b1d42", fontWeight: 600, textAlign: "right", borderTop: "1px dashed #f1f5f9" }}>{detailLoan.guarantor_mobile || "—"}</td>
                            </tr>
                            <tr>
                              <td style={{ padding: "5px 0", color: "#64748b", borderTop: "1px dashed #f1f5f9" }}>Loan Type</td>
                              <td style={{ padding: "5px 0", color: "#0b1d42", fontWeight: 600, textAlign: "right", borderTop: "1px dashed #f1f5f9" }}>
                                <span style={{ display: "inline-block", background: "#eff6ff", color: "#1d4ed8", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99 }}>
                                  {detailLoan.loan_type}
                                </span>
                              </td>
                            </tr>
                            <tr>
                              <td style={{ padding: "5px 0", color: "#64748b", borderTop: "1px dashed #f1f5f9" }}>Loan Date</td>
                              <td style={{ padding: "5px 0", color: "#0b1d42", fontWeight: 600, textAlign: "right", borderTop: "1px dashed #f1f5f9" }}>
                                {detailLoan.loan_date ? String(detailLoan.loan_date).slice(0, 10) : "—"}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ padding: "5px 0", color: "#64748b", borderTop: "1px dashed #f1f5f9" }}>Collateral</td>
                              <td style={{ padding: "5px 0", color: "#0b1d42", fontWeight: 600, textAlign: "right", borderTop: "1px dashed #f1f5f9" }}>
                                {detailLoan.collateral_details || "—"}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Security Cheques Card */}
                  <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "14px 16px", marginBottom: 14 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 10 }}>
                      <tbody>
                        <tr>
                          <td>
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#0b1d42", textTransform: "uppercase", letterSpacing: 0.5 }}>
                              Security Cheques
                            </span>
                            <span style={{ marginLeft: 8, background: "#f1f5f9", color: "#475569", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99 }}>
                              {(detailLoan.cheques || []).length}
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    {(detailLoan.cheques || []).length === 0 ? (
                      <div style={{ border: "1px dashed #cbd5e1", borderRadius: 8, padding: 14, textAlign: "center", fontSize: 12, color: "#64748b", background: "#f8fafc" }}>
                        No security cheques attached.
                      </div>
                    ) : (
                      <div className="jf-tbl-scroll" style={{ border: "1px solid #e2e8f0", borderRadius: 8 }}>
                        <table className="jf-tbl" style={{ margin: 0 }}>
                          <thead>
                            <tr>
                              <th>Cheque No</th>
                              <th>Bank</th>
                              <th>Amount</th>
                              <th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {detailLoan.cheques.map((c) => (
                              <tr key={c.id}>
                                <td style={{ fontWeight: 700, color: "#0b1d42" }}>{c.cheque_number}</td>
                                <td>{c.bank_name || "—"}</td>
                                <td style={{ fontWeight: 600 }}>
                                  {c.amount ? (
                                    formatINR(c.amount)
                                  ) : (
                                    <span style={{ background: "#fffbeb", color: "#b45309", border: "1px solid #fde68a", borderRadius: 99, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>
                                      Blank
                                    </span>
                                  )}
                                </td>
                                <td>{c.cheque_date ? String(c.cheque_date).slice(0, 10) : "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Uploaded Photos & Documents Card */}
                  <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "14px 16px" }}>
                    <div style={{ marginBottom: 10 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#0b1d42", textTransform: "uppercase", letterSpacing: 0.5 }}>
                        Uploaded Photos &amp; Documents
                      </span>
                      <span style={{ marginLeft: 8, background: "#f1f5f9", color: "#475569", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99 }}>
                        {(detailLoan.documents || []).length}
                      </span>
                    </div>

                    {(detailLoan.documents || []).length === 0 ? (
                      <div style={{ border: "1px dashed #cbd5e1", borderRadius: 8, padding: 18, textAlign: "center", fontSize: 12, color: "#64748b", background: "#f8fafc" }}>
                        <Camera size={20} style={{ color: "#94a3b8", display: "block", margin: "0 auto 6px auto" }} />
                        No documents or photos uploaded yet.
                      </div>
                    ) : (
                      <div className="jf-row">
                        {detailLoan.documents.map((d) => (
                          <div key={d.id} className="jf-col-25">
                            <a href={getDocUrl(d)} target="_blank" rel="noreferrer" style={{ display: "block", border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden", textDecoration: "none", color: "#1e293b", background: "#ffffff" }}>
                              <img src={getDocUrl(d)} alt={d.label} style={{ width: "100%", height: 110, objectFit: "cover", display: "block" }} />
                              <div style={{ fontSize: 11, padding: "6px 8px", fontWeight: 700, textTransform: "capitalize" }}>{d.category}</div>
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveLoanEdit} style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
                  <div className="jf-row">
                    <div className="jf-col-33"><Input label="First Name *" value={editForm.person_name} error={editErrors.person_name} onChange={(v) => setEditForm({ ...editForm, person_name: v })} /></div>
                    <div className="jf-col-33"><Input label="Last Name" value={editForm.last_name} onChange={(v) => setEditForm({ ...editForm, last_name: v })} /></div>
                    <div className="jf-col-33"><Input label="Primary Mobile *" value={editForm.mobile} error={editErrors.mobile} onChange={(v) => setEditForm({ ...editForm, mobile: v })} /></div>
                    <div className="jf-col-33"><Input label="Alternate Mobile" value={editForm.alternate_mobile} onChange={(v) => setEditForm({ ...editForm, alternate_mobile: v })} /></div>
                    <div className="jf-col-33"><Input label="City" value={editForm.city} onChange={(v) => setEditForm({ ...editForm, city: v })} /></div>
                    <div className="jf-col-33"><Input label="ID Proof Number" value={editForm.aadhar_number} onChange={(v) => setEditForm({ ...editForm, aadhar_number: v })} /></div>
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <Input label="Full Address" value={editForm.address} onChange={(v) => setEditForm({ ...editForm, address: v })} />
                  </div>
                  <div className="jf-row">
                    <div className="jf-col-33"><Input label="Guarantor First Name" value={editForm.guarantor_name} onChange={(v) => setEditForm({ ...editForm, guarantor_name: v })} /></div>
                    <div className="jf-col-33"><Input label="Guarantor Last Name" value={editForm.guarantor_last_name} onChange={(v) => setEditForm({ ...editForm, guarantor_last_name: v })} /></div>
                    <div className="jf-col-33"><Input label="Guarantor Mobile" value={editForm.guarantor_mobile} onChange={(v) => setEditForm({ ...editForm, guarantor_mobile: v })} /></div>
                  </div>

                  {/* Editable Live Loan Calculator */}
                  <div className="jf-calc-panel" style={{ marginTop: 14, marginBottom: 14 }}>
                    <h3 style={{ margin: "0 0 12px 0", color: "#fcd34d", fontSize: 15 }}>
                      Live Loan Calculator (Editable)
                    </h3>

                    <div className="jf-row">
                      <div className="jf-col-50" style={{ paddingBottom: 8 }}>
                        <label style={{ display: "block", fontSize: 11, color: "#cbd5e1", marginBottom: 4 }}>
                          Loan Amount (Rs.)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={editForm.loan_amount}
                          onChange={(e) => setEditForm({ ...editForm, loan_amount: e.target.value })}
                          className="jf-input-dark"
                        />
                      </div>
                      <div className="jf-col-25" style={{ paddingBottom: 8 }}>
                        <label style={{ display: "block", fontSize: 11, color: "#cbd5e1", marginBottom: 4 }}>
                          Interest % / mo
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={editForm.interest_rate}
                          onChange={(e) => setEditForm({ ...editForm, interest_rate: e.target.value })}
                          className="jf-input-dark"
                        />
                      </div>
                      <div className="jf-col-25" style={{ paddingBottom: 8 }}>
                        <label style={{ display: "block", fontSize: 11, color: "#cbd5e1", marginBottom: 4 }}>
                          Months
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={editForm.duration_months}
                          onChange={(e) => setEditForm({ ...editForm, duration_months: e.target.value })}
                          className="jf-input-dark"
                        />
                      </div>
                    </div>

                    <div style={{ borderTop: "1px solid rgba(255,255,255,0.18)", paddingTop: 10, marginTop: 4, fontSize: 13 }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 10 }}>
                        <tbody>
                          <tr>
                            <td style={{ color: "#cbd5e1", padding: "3px 0" }}>Monthly Interest</td>
                            <td style={{ textAlign: "right", padding: "3px 0" }}>{formatINR(editCalc.monthlyInterest)}</td>
                          </tr>
                          <tr>
                            <td style={{ color: "#cbd5e1", padding: "3px 0" }}>Total Interest</td>
                            <td style={{ textAlign: "right", padding: "3px 0" }}>{formatINR(editCalc.totalInterest)}</td>
                          </tr>
                          <tr style={{ fontWeight: 700 }}>
                            <td style={{ padding: "3px 0" }}>Total Payable</td>
                            <td style={{ textAlign: "right", padding: "3px 0" }}>{formatINR(editCalc.totalPayable)}</td>
                          </tr>
                          <tr>
                            <td style={{ color: "#fda4af", padding: "3px 0" }}>New Pending Balance</td>
                            <td style={{ textAlign: "right", color: "#fda4af", fontWeight: 700, padding: "3px 0" }}>
                              {formatINR(Math.max(0, editCalc.totalPayable - Number(detailLoan.total_paid || 0)))}
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      <div style={{ backgroundColor: "rgba(251,191,36,0.15)", border: "1px solid #fbbf24", borderRadius: 10, padding: 10 }}>
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                          <tbody>
                            <tr>
                              <td style={{ color: "#fcd34d", fontWeight: 700 }}>Monthly Installment</td>
                              <td style={{ textAlign: "right", color: "#fcd34d", fontWeight: 700, fontSize: 18 }}>
                                {formatINR(editCalc.monthlyInstallment)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {Number(detailLoan.total_paid || 0) > 0 && (
                      <div style={{ marginTop: 8, fontSize: 11, color: "#fde68a" }}>
                        Note: {formatINR(detailLoan.total_paid)} has already been paid on this loan. Total Payable and Pending Balance will update, while existing paid installments will remain unchanged.
                      </div>
                    )}
                  </div>

                  {/* Edit Security Cheques */}
                  <h4 style={{ margin: "14px 0 8px 0", paddingTop: 12, borderTop: "1px solid #e2e8f0", color: "#0b1d42", fontSize: 14 }}>
                    Edit Security Cheques
                  </h4>
                  {editCheques.map((ch, idx) => (
                    <div key={idx} className="jf-row" style={{ marginBottom: 6 }}>
                      <div className="jf-col-25" style={{ paddingBottom: 6 }}>
                        <input
                          className="jf-input"
                          placeholder="Cheque No."
                          value={ch.cheque_number}
                          onChange={(e) => {
                            const copy = [...editCheques];
                            copy[idx] = { ...copy[idx], cheque_number: e.target.value };
                            setEditCheques(copy);
                          }}
                        />
                      </div>
                      <div className="jf-col-25" style={{ paddingBottom: 6 }}>
                        <input
                          className="jf-input"
                          placeholder="Bank Name"
                          value={ch.bank_name}
                          onChange={(e) => {
                            const copy = [...editCheques];
                            copy[idx] = { ...copy[idx], bank_name: e.target.value };
                            setEditCheques(copy);
                          }}
                        />
                      </div>
                      <div className="jf-col-25" style={{ paddingBottom: 6 }}>
                        <input
                          className="jf-input"
                          type="number"
                          placeholder="Amount (Optional)"
                          value={ch.amount}
                          onChange={(e) => {
                            const copy = [...editCheques];
                            copy[idx] = { ...copy[idx], amount: e.target.value };
                            setEditCheques(copy);
                          }}
                        />
                      </div>
                      <div className="jf-col-25" style={{ paddingBottom: 6 }}>
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                          <tbody>
                            <tr>
                              <td>
                                <input
                                  className="jf-input"
                                  type="date"
                                  value={ch.cheque_date}
                                  onChange={(e) => {
                                    const copy = [...editCheques];
                                    copy[idx] = { ...copy[idx], cheque_date: e.target.value };
                                    setEditCheques(copy);
                                  }}
                                />
                              </td>
                              <td style={{ width: 34, textAlign: "right" }}>
                                <button
                                  type="button"
                                  className="jf-btn jf-btn-red jf-btn-sm"
                                  onClick={() =>
                                    setEditCheques(
                                      editCheques.length === 1
                                        ? [{ ...EMPTY_CHEQUE }]
                                        : editCheques.filter((_, i) => i !== idx)
                                    )
                                  }
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="jf-btn jf-btn-outline jf-btn-sm"
                    onClick={() => setEditCheques([...editCheques, { ...EMPTY_CHEQUE }])}
                  >
                    + Add Cheque
                  </button>

                  {/* Edit Photos / Documents */}
                  <h4 style={{ margin: "14px 0 8px 0", paddingTop: 12, borderTop: "1px solid #e2e8f0", color: "#0b1d42", fontSize: 14 }}>
                    Update Photos &amp; Documents
                  </h4>
                  <div className="jf-row">
                    <div className="jf-col-33">
                      <label className="jf-label">Replace Customer Photo</label>
                      <input type="file" accept="image/*" className="jf-input" onChange={(e) => setEditCustomerPhoto(e.target.files?.[0] || null)} />
                    </div>
                    <div className="jf-col-33">
                      <label className="jf-label">Add Cheque Photos</label>
                      <input type="file" multiple accept="image/*" className="jf-input" onChange={(e) => setEditChequeImages(Array.from(e.target.files || []))} />
                    </div>
                    <div className="jf-col-33">
                      <label className="jf-label">Add Other Doc Photos</label>
                      <input type="file" multiple accept="image/*" className="jf-input" onChange={(e) => setEditOtherImages(Array.from(e.target.files || []))} />
                    </div>
                  </div>

                  {(detailLoan.documents || []).length > 0 && (
                    <div className="jf-row" style={{ marginTop: 10 }}>
                      {detailLoan.documents.map((d) => (
                        <div key={d.id} className="jf-col-25">
                          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 6, textAlign: "center" }}>
                            <img
                              src={getDocUrl(d)}
                              alt={d.label}
                              style={{ width: "100%", height: 90, objectFit: "cover", borderRadius: 6, marginBottom: 4 }}
                            />
                            <button
                              type="button"
                              onClick={() => handleDeleteDocument(d.id)}
                              className="jf-btn jf-btn-red jf-btn-sm jf-btn-block"
                            >
                              Delete Image
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ marginTop: 16, textAlign: "right" }}>
                    <button type="button" onClick={() => setEditMode(false)} className="jf-btn jf-btn-outline" style={{ marginRight: 8 }}>
                      Cancel
                    </button>
                    <button type="submit" disabled={saving} className="jf-btn jf-btn-green">
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Advanced Receive Payment Popup (Partial + Full + Settlement Close) */}
      {selectedLoan && (
        <div className="jf-modal-bg">
          <div className="jf-modal-box animate-scale-in" style={{ maxWidth: 440 }}>
            <h3 style={{ margin: "0 0 6px 0", color: "#0b1d42", fontSize: 16 }}>
              Receive Payment — {selectedLoan.person_name} {selectedLoan.last_name || ""}
            </h3>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
              File: <strong>{selectedLoan.file_number}</strong> • Pending: <strong style={{ color: "#e11d48" }}>{formatINR(selectedLoan.pending_amount)}</strong>
            </div>

            <div style={{ marginBottom: 10 }}>
              <button
                type="button"
                onClick={() => setPayForm({ ...payForm, amount: String(selectedLoan.monthly_installment), settle_close: false })}
                className="jf-btn jf-btn-outline jf-btn-sm"
                style={{ marginRight: 6, marginBottom: 4 }}
              >
                Full Installment ({formatINR(selectedLoan.monthly_installment)})
              </button>
              <button
                type="button"
                onClick={() => setPayForm({ ...payForm, amount: String(Math.round(selectedLoan.monthly_installment / 2)), settle_close: false })}
                className="jf-btn jf-btn-outline jf-btn-sm"
                style={{ marginRight: 6, marginBottom: 4 }}
              >
                50% Installment
              </button>
              <button
                type="button"
                onClick={() => setPayForm({ ...payForm, amount: String(selectedLoan.pending_amount), settle_close: true })}
                className="jf-btn jf-btn-gold jf-btn-sm"
                style={{ marginBottom: 4 }}
              >
                Full Close ({formatINR(selectedLoan.pending_amount)})
              </button>
            </div>

            <div className="jf-row">
              <div className="jf-col-50" style={{ paddingBottom: 8 }}>
                <label className="jf-label">Amount Paying (Rs.) *</label>
                <input
                  type="number"
                  min="1"
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                  className="jf-input"
                />
              </div>
              <div className="jf-col-50" style={{ paddingBottom: 8 }}>
                <label className="jf-label">Payment Date</label>
                <input
                  type="date"
                  value={payForm.payment_date}
                  onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })}
                  className="jf-input"
                />
              </div>
            </div>

            {payForm.amount && (
              <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: "8px 10px", fontSize: 12, marginBottom: 10 }}>
                Remaining after payment:{" "}
                <strong style={{ color: payForm.settle_close ? "#059669" : "#0b1d42" }}>
                  {payForm.settle_close
                    ? "Rs. 0 (Closed via settlement)"
                    : formatINR(Math.max(0, Number(selectedLoan.pending_amount) - Number(payForm.amount)))}
                </strong>
              </div>
            )}

            <div className="jf-row">
              <div className="jf-col-50" style={{ paddingBottom: 8 }}>
                <label className="jf-label">Payment Mode</label>
                <SearchableSelect
                  value={payForm.payment_mode}
                  onChange={(val) => setPayForm({ ...payForm, payment_mode: val })}
                  options={["Cash", "UPI", "Bank Transfer", "Cheque"]}
                />
              </div>
              <div className="jf-col-50" style={{ paddingBottom: 8 }}>
                <label className="jf-label">UPI / UTR Ref (Optional)</label>
                <input
                  type="text"
                  value={payForm.upi_reference}
                  onChange={(e) => setPayForm({ ...payForm, upi_reference: e.target.value })}
                  className="jf-input"
                />
              </div>
            </div>

            <div style={{ marginBottom: 10 }}>
              <label className="jf-label">Remarks / Note (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Partial payment, balance next week"
                value={payForm.note}
                onChange={(e) => setPayForm({ ...payForm, note: e.target.value })}
                className="jf-input"
              />
            </div>

            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#0b1d42", marginBottom: 14, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={payForm.settle_close}
                onChange={(e) => setPayForm({ ...payForm, settle_close: e.target.checked })}
                style={{ marginRight: 8, verticalAlign: "middle" }}
              />
              Close / Settle this loan after saving payment
            </label>

            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <tbody>
                <tr>
                  <td style={{ paddingRight: 6 }}>
                    <button type="button" onClick={() => setSelectedLoan(null)} className="jf-btn jf-btn-outline jf-btn-block">
                      Cancel
                    </button>
                  </td>
                  <td style={{ paddingLeft: 6 }}>
                    <button type="button" disabled={saving} onClick={handleReceivePayment} className="jf-btn jf-btn-green jf-btn-block">
                      {saving && <span className="jf-spinner-sm" />}
                      {payForm.settle_close ? "Save & Close Loan" : "Confirm Paid"}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Custom Confirm Popup */}
      {confirmPopup && (
        <div className="jf-modal-bg">
          <div className="jf-modal-box animate-scale-in">
            <h3 style={{ margin: "0 0 8px 0", color: "#0b1d42", fontSize: 16 }}>
              {confirmPopup.title}
            </h3>
            <p style={{ fontSize: 13, color: "#475569", margin: "0 0 18px 0" }}>
              {confirmPopup.message}
            </p>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <tbody>
                <tr>
                  <td style={{ paddingRight: 6 }}>
                    <button type="button" onClick={() => setConfirmPopup(null)} className="jf-btn jf-btn-outline jf-btn-block">Cancel</button>
                  </td>
                  <td style={{ paddingLeft: 6 }}>
                    <button type="button" onClick={confirmPopup.onConfirm} className="jf-btn jf-btn-gold jf-btn-block">
                      {confirmPopup.confirmLabel}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterBar({ name, setName, guarantor, setGuarantor, from, setFrom, to, setTo, onClear, dateLabel = "Date" }) {
  const hasAny = name || guarantor || from || to;
  return (
    <div className="jf-card jf-filter-bar">
      <div className="jf-row">
        <div className="jf-col-25" style={{ paddingBottom: 6 }}>
          <label className="jf-label">Customer / File / Mobile</label>
          <input placeholder="Search name or mobile..." value={name} onChange={(e) => setName(e.target.value)} className="jf-input" />
        </div>
        <div className="jf-col-25" style={{ paddingBottom: 6 }}>
          <label className="jf-label">Guarantor Name / Mobile</label>
          <input placeholder="Search guarantor..." value={guarantor} onChange={(e) => setGuarantor(e.target.value)} className="jf-input" />
        </div>
        <div className="jf-col-25" style={{ paddingBottom: 6 }}>
          <label className="jf-label">From {dateLabel}</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="jf-input" />
        </div>
        <div className="jf-col-25" style={{ paddingBottom: 6 }}>
          <label className="jf-label">To {dateLabel}</label>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td>
                  <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="jf-input" />
                </td>
                {hasAny && (
                  <td style={{ width: 58, paddingLeft: 6 }}>
                    <button type="button" onClick={onClear} className="jf-btn jf-btn-red jf-btn-sm">
                      Clear
                    </button>
                  </td>
                )}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SearchableSelect({ options = [], value, onChange, placeholder = "Select...", searchPlaceholder = "Search..." }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const normalized = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );

  const selected = normalized.find((o) => String(o.value) === String(value));
  const filtered = normalized.filter((o) =>
    String(o.label).toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div ref={wrapRef} className={`jf-ss-wrap ${open ? "open" : ""}`}>
      <button
        type="button"
        className="jf-ss-trigger"
        onClick={() => {
          setOpen(!open);
          setQuery("");
        }}
      >
        <span>{selected ? selected.label : placeholder}</span>
        <span className="jf-ss-arrow">▾</span>
      </button>

      {open && (
        <div className="jf-ss-menu">
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="jf-ss-search"
          />
          <div className="jf-ss-list">
            {filtered.length === 0 ? (
              <div className="jf-ss-empty">No match found</div>
            ) : (
              filtered.map((opt) => (
                <button
                  key={String(opt.value)}
                  type="button"
                  className={`jf-ss-item ${String(opt.value) === String(value) ? "selected" : ""}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setQuery("");
                  }}
                >
                  {opt.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, sub, icon: Icon, accent, iconBg, iconColor, onClick }) {
  return (
    <div onClick={onClick} className={`jf-stat-card ${accent || ""} ${onClick ? "clickable" : ""}`}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <tbody>
          <tr>
            <td style={{ verticalAlign: "top" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: 0.4 }}>
                {title}
              </div>
              <div style={{ fontSize: 23, fontWeight: 700, color: "#0b1d42", marginTop: 6 }}>
                {value}
              </div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                {sub}
              </div>
            </td>
            <td style={{ width: 52, textAlign: "right", verticalAlign: "middle" }}>
              <span className="jf-icon-pill" style={{ backgroundColor: iconBg || "#0b1d42", color: iconColor || "#ffffff" }}>
                <span className="jf-icon-pill-inner">
                  <Icon size={20} />
                </span>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Input({ label, value, onChange, error }) {
  return (
    <div>
      <label className="jf-label">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="jf-input"
        style={error ? { borderColor: "#e11d48" } : undefined}
      />
      {error && (
        <div style={{ color: "#e11d48", fontSize: 11, marginTop: 3, fontWeight: 600 }}>
          {error}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    active: { bg: "#eff6ff", color: "#1d4ed8" },
    pending: { bg: "#fffbeb", color: "#b45309" },
    partial: { bg: "#fff7ed", color: "#c2410c" },
    overdue: { bg: "#fff1f2", color: "#be123c" },
    paid: { bg: "#ecfdf5", color: "#047857" },
    closed: { bg: "#ecfdf5", color: "#047857" },
  };
  const s = map[status] || map.active;
  return (
    <span
      style={{
        display: "inline-block",
        backgroundColor: s.bg,
        color: s.color,
        padding: "3px 9px",
        borderRadius: 99,
        fontSize: 11,
        fontWeight: 700,
        textTransform: "capitalize",
      }}
    >
      {status}
    </span>
  );
}
