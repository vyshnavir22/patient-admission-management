
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = `${import.meta.env.VITE_API_URL || "http://127.0.0.1:5000"}/api`;

const wards = [
  "General Ward", "ICU", "Private Ward", "Emergency Ward"
];

const departments = [
  "Cardiology", "Neurology", "Orthopedics", "Pediatrics",
  "General Medicine", "Dermatology", "Gynecology"
];

const doctors = [
  "Dr. Ananya Rao",
  "Dr. Rahul Sharma",
  "Dr. Priya Nair",
  "Dr. Arjun Kumar",
  "Dr. Meera Iyer"
];

const genders = ["Male", "Female", "Other"];

function getToday() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString().split("T")[0];
}

const today = getToday();

const emptyForm = {
  name: "",
  age: "",
  gender: "",
  ward: "",
  department: "",
  doctor: "",
  admission_date: today
};

async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || result.message || "Something went wrong.");
  }

  return result;
}

function App() {
  const [patients, setPatients] = useState([]);
  const [page, setPage] = useState("Dashboard");

  const [search, setSearch] = useState("");
  const [wardFilter, setWardFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showDischargeForm, setShowDischargeForm] = useState(false);

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [dischargingPatient, setDischargingPatient] = useState(null);
  const [dischargeDate, setDischargeDate] = useState(today);
  const [dischargeError, setDischargeError] = useState("");

  const [activeHelp, setActiveHelp] = useState("overview");

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [discharging, setDischarging] = useState(false);

  const [formError, setFormError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // LOAD PATIENTS
  async function loadPatients() {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(`${API}/patients`);
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        "Cannot connect to the backend. Please make sure Flask is running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPatients();
  }, []);

  // FILTER PATIENTS
  const filteredPatients = useMemo(() => {
    return patients.filter((patient) => {
      const matchesSearch =
        (patient.name || "").toLowerCase().includes(search.toLowerCase()) ||
        String(patient.id).includes(search);

      const matchesWard =
        !wardFilter || patient.ward === wardFilter;

      const matchesDepartment =
        !departmentFilter || patient.department === departmentFilter;

      const matchesDoctor =
        !doctorFilter || patient.doctor === doctorFilter;

      const matchesStatus =
        !statusFilter || patient.status === statusFilter;

      const matchesPage =
        page === "Discharged"
          ? patient.status === "Discharged"
          : true;

      return (
        matchesSearch &&
        matchesWard &&
        matchesDepartment &&
        matchesDoctor &&
        matchesStatus &&
        matchesPage
      );
    });
  }, [
    patients,
    search,
    wardFilter,
    departmentFilter,
    doctorFilter,
    statusFilter,
    page
  ]);

  // DASHBOARD COUNTS
  const totalPatients = patients.length;

  const admittedPatients = patients.filter(
    (p) => p.status === "Admitted"
  ).length;

  const dischargedPatients = patients.filter(
    (p) => p.status === "Discharged"
  ).length;

  const todayAdmissions = patients.filter(
    (p) => p.admission_date === today && p.status === "Admitted"
  ).length;

  const wardCounts = wards.map((ward) => ({
    name: ward,
    count: patients.filter(
      (p) => p.ward === ward && p.status === "Admitted"
    ).length
  }));

  // RESET FILTERS
  function clearFilters() {
    setSearch("");
    setWardFilter("");
    setDepartmentFilter("");
    setDoctorFilter("");
    setStatusFilter("");
  }

  // NAVIGATION
  function navigate(destination) {
    setPage(destination);
    clearFilters();
    setNotice("");
    setError("");
    setSelectedPatient(null);
  }

  // ADD PATIENT
  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  }

  // EDIT PATIENT
  function openEditForm(patient) {
    setEditingId(patient.id);

    setForm({
      name: patient.name || "",
      age: patient.age ?? "",
      gender: patient.gender || "",
      ward: patient.ward || "",
      department: patient.department || "",
      doctor: patient.doctor || "",
      admission_date: patient.admission_date || patient.date || today
    });

    setFormError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  // VALIDATE PATIENT
  function validateForm() {
    const name = form.name.trim();

    if (!name) return "Please enter the patient's name.";

    if (name.length < 2 || name.length > 100) {
      return "Name must contain 2 to 100 characters.";
    }

    if (!/^[\p{L}\s]+$/u.test(name)) {
      return "Name must contain letters only.";
    }

    if (form.age === "") return "Please enter the patient's age.";

    const age = Number(form.age);

    if (!Number.isInteger(age) || age < 0 || age > 120) {
      return "Age must be a whole number between 0 and 120.";
    }

    if (!genders.includes(form.gender)) return "Please select gender.";
    if (!wards.includes(form.ward)) return "Please select ward.";
    if (!departments.includes(form.department)) {
      return "Please select department.";
    }
    if (!doctors.includes(form.doctor)) return "Please select doctor.";

    if (!form.admission_date) return "Please select admission date.";

    if (form.admission_date > today) {
      return "Admission date cannot be in the future.";
    }

    return "";
  }

  // SAVE PATIENT
  async function savePatient(event) {
    event.preventDefault();

    const validation = validateForm();

    if (validation) {
      setFormError(validation);
      return;
    }

    const wasEditing = editingId !== null;

    try {
      setSaving(true);
      setFormError("");

      const payload = {
        ...form,
        name: form.name.trim(),
        age: Number(form.age)
      };

      const result = await apiRequest(
        wasEditing
          ? `${API}/patients/${editingId}`
          : `${API}/patients`,
        {
          method: wasEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }
      );

      closeForm();
      setNotice(result.message);
      setPage("Patients");
      await loadPatients();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // OPEN MANUAL DISCHARGE FORM
  function openDischargeForm(patient) {
    if (patient.status === "Discharged") return;

    setDischargingPatient(patient);
    setDischargeDate(today);
    setDischargeError("");
    setShowDischargeForm(true);
  }

  // CONFIRM MANUAL DISCHARGE
  async function confirmDischarge(event) {
    event.preventDefault();

    if (!dischargingPatient) return;

    if (!dischargeDate) {
      setDischargeError("Please select a discharge date.");
      return;
    }

    if (dischargeDate > today) {
      setDischargeError("Discharge date cannot be in the future.");
      return;
    }

    if (dischargeDate < dischargingPatient.admission_date) {
      setDischargeError(
        "Discharge date cannot be earlier than admission date."
      );
      return;
    }

    try {
      setDischarging(true);
      setDischargeError("");

      const result = await apiRequest(
        `${API}/patients/${dischargingPatient.id}/discharge`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            discharge_date: dischargeDate
          })
        }
      );

      setShowDischargeForm(false);
      setDischargingPatient(null);
      setNotice(result.message);
      setSelectedPatient(null);

      await loadPatients();
    } catch (err) {
      setDischargeError(err.message);
    } finally {
      setDischarging(false);
    }
  }

  function closeDischargeForm() {
    if (discharging) return;
    setShowDischargeForm(false);
    setDischargingPatient(null);
    setDischargeError("");
  }

  // DELETE PATIENT
  async function deletePatient(patient) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${patient.name}'s record?`
    );

    if (!confirmed) return;

    try {
      const result = await apiRequest(
        `${API}/patients/${patient.id}`,
        { method: "DELETE" }
      );

      setSelectedPatient(null);
      setNotice(result.message);
      await loadPatients();
    } catch (err) {
      setError(err.message);
    }
  }

  const pageTitle =
    page === "Dashboard"
      ? "Dashboard"
      : page === "Discharged"
      ? "Discharged Patients"
      : "All Patients";

  return (
    <div className="app-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">✚</div>
          <div>
            <h2>CareFlow</h2>
            <span>Hospital Management</span>
          </div>
        </div>

        <div className="menu-heading">MAIN MENU</div>

        <nav className="sidebar-nav">
          <button
            className={`nav-item ${page === "Dashboard" ? "active" : ""}`}
            onClick={() => navigate("Dashboard")}
          >
            <span className="nav-icon">▦</span>
            Dashboard
          </button>

          <button
            className={`nav-item ${page === "Patients" ? "active" : ""}`}
            onClick={() => navigate("Patients")}
          >
            <span className="nav-icon">♙</span>
            All Patients
          </button>

          <button
            className={`nav-item ${page === "Discharged" ? "active" : ""}`}
            onClick={() => navigate("Discharged")}
          >
            <span className="nav-icon">✓</span>
            Discharged Patients
          </button>

          <button className="nav-item" onClick={openAddForm}>
            <span className="nav-icon">＋</span>
            Add Patient
          </button>
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="sidebar-help"
            onClick={() => {
              setActiveHelp("overview");
              setShowHelp(true);
            }}
          >
            <div className="help-icon">?</div>
            <div>
              <strong>Need help?</strong>
              <span>CareFlow support</span>
            </div>
            <span className="help-arrow">›</span>
          </button>

          <div className="sidebar-version">CareFlow v1.0</div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">CareFlow / {pageTitle}</div>
            <h3>{pageTitle}</h3>
          </div>

          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <span>Hospital Staff</span>
            </div>
          </div>
        </header>

        <div className="content">

          {notice && (
            <div className="alert success-alert">
              <span>✓ {notice}</span>
              <button onClick={() => setNotice("")}>×</button>
            </div>
          )}

          {error && (
            <div className="alert error-alert">
              <span>{error}</span>
              <button onClick={() => setError("")}>×</button>
            </div>
          )}

          {/* DASHBOARD */}
          {page === "Dashboard" && (
            <>
              <section className="welcome-section">
                <div>
                  <p className="eyebrow">OVERVIEW</p>
                  <h1>Welcome to CareFlow</h1>
                  <p>
                    Manage patient admissions and hospital records
                    from one place.
                  </p>
                </div>

                <button className="primary-button" onClick={openAddForm}>
                  ＋ Add New Patient
                </button>
              </section>

              <section className="stats-grid">
                <StatCard
                  title="Total Patients"
                  value={totalPatients}
                  icon="♙"
                  color="blue"
                  description="All registered records"
                />
                <StatCard
                  title="Currently Admitted"
                  value={admittedPatients}
                  icon="✚"
                  color="green"
                  description="Patients in hospital"
                />
                <StatCard
                  title="Discharged Patients"
                  value={dischargedPatients}
                  icon="✓"
                  color="purple"
                  description="Completed admissions"
                />
                <StatCard
                  title="Today's Admissions"
                  value={todayAdmissions}
                  icon="▣"
                  color="orange"
                  description="Admitted today"
                />
              </section>

              <section className="dashboard-grid">
                <div className="panel ward-panel">
                  <div className="section-heading">
                    <div>
                      <h2>Ward Overview</h2>
                      <p>Currently admitted patients by ward</p>
                    </div>
                  </div>

                  <div className="ward-list">
                    {wardCounts.map((item) => {
                      const percentage = admittedPatients > 0
                        ? item.count / admittedPatients * 100
                        : 0;

                      return (
                        <div className="ward-item" key={item.name}>
                          <div className="ward-info">
                            <span>{item.name}</span>
                            <strong>{item.count}</strong>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="panel quick-panel">
                  <div className="section-heading">
                    <div>
                      <h2>Quick Actions</h2>
                      <p>Frequently used options</p>
                    </div>
                  </div>

                  <button className="quick-action" onClick={openAddForm}>
                    <span className="quick-icon blue-bg">＋</span>
                    <span>
                      <strong>Register Patient</strong>
                      <small>Add a new patient record</small>
                    </span>
                    <b>›</b>
                  </button>

                  <button
                    className="quick-action"
                    onClick={() => navigate("Patients")}
                  >
                    <span className="quick-icon green-bg">♙</span>
                    <span>
                      <strong>View All Patients</strong>
                      <small>Search and manage records</small>
                    </span>
                    <b>›</b>
                  </button>

                  <button
                    className="quick-action"
                    onClick={() => navigate("Discharged")}
                  >
                    <span className="quick-icon purple-bg">✓</span>
                    <span>
                      <strong>Discharged Records</strong>
                      <small>View discharged patients</small>
                    </span>
                    <b>›</b>
                  </button>

                  <button
                    className="quick-action"
                    onClick={() => {
                      setActiveHelp("overview");
                      setShowHelp(true);
                    }}
                  >
                    <span className="quick-icon blue-bg">?</span>
                    <span>
                      <strong>Help & Support</strong>
                      <small>Learn how to use CareFlow</small>
                    </span>
                    <b>›</b>
                  </button>
                </div>
              </section>

              <section className="panel table-panel">
                <div className="section-heading">
                  <div>
                    <h2>Recent Patients</h2>
                    <p>Latest registered patient records</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => navigate("Patients")}
                  >
                    View all patients →
                  </button>
                </div>

                {loading ? (
                  <div className="empty-state">Loading patients...</div>
                ) : (
                  <PatientTable
                    patients={[...patients]
                      .sort((a, b) => b.id - a.id)
                      .slice(0, 5)}
                    onView={setSelectedPatient}
                    onEdit={openEditForm}
                    onDischarge={openDischargeForm}
                    onDelete={deletePatient}
                  />
                )}
              </section>
            </>
          )}

          {/* PATIENT PAGES */}
          {(page === "Patients" || page === "Discharged") && (
            <>
              <section className="list-heading">
                <div>
                  <p className="eyebrow">PATIENT RECORDS</p>
                  <h1>{pageTitle}</h1>
                  <p>
                    {page === "Discharged"
                      ? "View patients whose admissions have been completed."
                      : "Search, view, edit and manage patient records."}
                  </p>
                </div>

                {page === "Patients" && (
                  <button className="primary-button" onClick={openAddForm}>
                    ＋ Add New Patient
                  </button>
                )}
              </section>

              <section className="panel filter-panel">
                <div className="filter-heading">
                  <div>
                    <h2>Search & Filters</h2>
                    <p>Find patient records quickly</p>
                  </div>
                  <button className="text-button" onClick={clearFilters}>
                    Reset filters
                  </button>
                </div>

                <div className="filter-grid">
                  <div className="filter-field">
                    <label>Search Patient</label>
                    <input
                      type="text"
                      placeholder="Search by name or patient ID..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>

                  <div className="filter-field">
                    <label>Ward</label>
                    <select
                      value={wardFilter}
                      onChange={(e) => setWardFilter(e.target.value)}
                    >
                      <option value="">All Wards</option>
                      {wards.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </div>

                  <div className="filter-field">
                    <label>Department</label>
                    <select
                      value={departmentFilter}
                      onChange={(e) => setDepartmentFilter(e.target.value)}
                    >
                      <option value="">All Departments</option>
                      {departments.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </div>

                  <div className="filter-field">
                    <label>Doctor</label>
                    <select
                      value={doctorFilter}
                      onChange={(e) => setDoctorFilter(e.target.value)}
                    >
                      <option value="">All Doctors</option>
                      {doctors.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </div>

                  {page === "Patients" && (
                    <div className="filter-field">
                      <label>Status</label>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                      >
                        <option value="">All Statuses</option>
                        <option value="Admitted">Admitted</option>
                        <option value="Discharged">Discharged</option>
                      </select>
                    </div>
                  )}
                </div>
              </section>

              <section className="panel table-panel">
                <div className="section-heading">
                  <div>
                    <h2>Patient List</h2>
                    <p>
                      Showing {filteredPatients.length} of {
                        page === "Discharged"
                          ? dischargedPatients
                          : totalPatients
                      } records
                    </p>
                  </div>
                </div>

                {loading ? (
                  <div className="empty-state">Loading patients...</div>
                ) : (
                  <PatientTable
                    patients={filteredPatients}
                    onView={setSelectedPatient}
                    onEdit={openEditForm}
                    onDischarge={openDischargeForm}
                    onDelete={deletePatient}
                  />
                )}
              </section>
            </>
          )}
        </div>
      </main>

      {/* ADD / EDIT PATIENT */}
      {showForm && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) closeForm();
          }}
        >
          <div className="modal">
            <div className="modal-header">
              <div>
                <p className="eyebrow">PATIENT MANAGEMENT</p>
                <h2>{editingId ? "Edit Patient Details" : "Register New Patient"}</h2>
                <p>Enter the patient information below.</p>
              </div>
              <button
                className="close-button"
                onClick={closeForm}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={savePatient}>
              <div className="form-grid">
                <div className="form-field full-width">
                  <label>Patient Name *</label>
                  <input
                    type="text"
                    name="name"
                    placeholder="Enter full name"
                    value={form.name}
                    onChange={handleChange}
                    maxLength="100"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Age *</label>
                  <input
                    type="number"
                    name="age"
                    placeholder="Enter age"
                    min="0"
                    max="120"
                    step="1"
                    value={form.age}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Gender *</label>
                  <select
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select gender</option>
                    {genders.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Ward *</label>
                  <select
                    name="ward"
                    value={form.ward}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select ward</option>
                    {wards.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Department *</label>
                  <select
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select department</option>
                    {departments.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div className="form-field full-width">
                  <label>Doctor *</label>
                  <select
                    name="doctor"
                    value={form.doctor}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select doctor</option>
                    {doctors.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div className="form-field full-width">
                  <label>Admission Date *</label>
                  <input
                    type="date"
                    name="admission_date"
                    value={form.admission_date}
                    max={today}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              {formError && <div className="form-error">{formError}</div>}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Register Patient"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW PATIENT */}
      {selectedPatient && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedPatient(null);
          }}
        >
          <div className="modal">
            <div className="modal-header">
              <div>
                <p className="eyebrow">PATIENT INFORMATION</p>
                <h2>Patient Details</h2>
                <p>Complete patient admission information.</p>
              </div>
              <button
                className="close-button"
                onClick={() => setSelectedPatient(null)}
              >
                ×
              </button>
            </div>

            <div className="patient-details">
              <div className="patient-details-profile">
                <div className="patient-avatar large-avatar">
                  {(selectedPatient.name || "P").charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2>{selectedPatient.name}</h2>
                  <span>Patient #{selectedPatient.id}</span>
                </div>
              </div>

              <div className="details-grid">
                <DetailItem label="Age" value={`${selectedPatient.age} years`} />
                <DetailItem label="Gender" value={selectedPatient.gender} />
                <DetailItem label="Ward" value={selectedPatient.ward} />
                <DetailItem label="Department" value={selectedPatient.department} />
                <DetailItem label="Assigned Doctor" value={selectedPatient.doctor} />
                <DetailItem label="Admission Date" value={selectedPatient.admission_date} />
                <DetailItem label="Patient Status" value={selectedPatient.status} />
                <DetailItem
                  label="Discharge Date"
                  value={selectedPatient.discharge_date || "Not discharged"}
                />
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={() => setSelectedPatient(null)}
              >
                Close
              </button>
              <button
                className="primary-button"
                onClick={() => {
                  const patient = selectedPatient;
                  setSelectedPatient(null);
                  openEditForm(patient);
                }}
              >
                Edit Patient
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL DISCHARGE MODAL */}
      {showDischargeForm && dischargingPatient && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeDischargeForm();
          }}
        >
          <div className="modal discharge-modal">
            <div className="modal-header">
              <div>
                <p className="eyebrow">PATIENT MANAGEMENT</p>
                <h2>Discharge Patient</h2>
                <p>Enter the patient's discharge date.</p>
              </div>
              <button
                type="button"
                className="close-button"
                onClick={closeDischargeForm}
                disabled={discharging}
              >
                ×
              </button>
            </div>

            <div className="discharge-patient-info">
              <strong>{dischargingPatient.name}</strong>
              <span>Patient #{dischargingPatient.id}</span>
              <span>
                Admission date: {dischargingPatient.admission_date}
              </span>
            </div>

            <form onSubmit={confirmDischarge}>
              <div className="form-field">
                <label>Discharge Date *</label>
                <input
                  type="date"
                  value={dischargeDate}
                  min={dischargingPatient.admission_date}
                  max={today}
                  onChange={(e) => {
                    setDischargeDate(e.target.value);
                    setDischargeError("");
                  }}
                  required
                />
              </div>

              {dischargeError && (
                <div className="form-error">{dischargeError}</div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeDischargeForm}
                  disabled={discharging}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={discharging}
                >
                  {discharging ? "Saving..." : "Confirm Discharge"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INTERACTIVE HELP MODAL */}
      {showHelp && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowHelp(false);
          }}
        >
          <div className="modal help-modal">
            <div className="modal-header">
              <div>
                <p className="eyebrow">CAREFLOW SUPPORT</p>
                <h2>Help & User Guide</h2>
                <p>Select a topic to see instructions.</p>
              </div>
              <button
                type="button"
                className="close-button"
                onClick={() => setShowHelp(false)}
              >
                ×
              </button>
            </div>

            <div className="help-layout">
              <div className="help-topic-list">
                {[
                  ["overview", "Dashboard"],
                  ["add", "Add Patient"],
                  ["view", "View Patient"],
                  ["edit", "Edit Patient"],
                  ["search", "Search & Filters"],
                  ["discharge", "Discharge Patient"],
                  ["delete", "Delete Patient"]
                ].map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    className={`help-topic ${activeHelp === key ? "selected" : ""}`}
                    onClick={() => setActiveHelp(key)}
                  >
                    {label}
                    <span>›</span>
                  </button>
                ))}
              </div>

              <div className="help-instructions">
                {activeHelp === "overview" && (
                  <>
                    <h3>Dashboard</h3>
                    <p>The dashboard provides an overview of hospital records.</p>
                    <ul>
                      <li>Check total registered patients.</li>
                      <li>See currently admitted patients.</li>
                      <li>View discharged patient counts.</li>
                      <li>Check ward-wise patient statistics.</li>
                    </ul>
                  </>
                )}

                {activeHelp === "add" && (
                  <>
                    <h3>Add New Patient</h3>
                    <p>Follow these steps to register a patient.</p>
                    <ul>
                      <li>Click Add Patient in the sidebar.</li>
                      <li>Enter patient name and age.</li>
                      <li>Select gender, ward and department.</li>
                      <li>Select the assigned doctor.</li>
                      <li>Choose the admission date.</li>
                      <li>Click Register Patient.</li>
                    </ul>
                  </>
                )}

                {activeHelp === "view" && (
                  <>
                    <h3>View Patient Details</h3>
                    <p>Open All Patients and click View in the patient row.</p>
                    <ul>
                      <li>View patient ID and name.</li>
                      <li>Check ward and department.</li>
                      <li>See assigned doctor.</li>
                      <li>Check admission and discharge dates.</li>
                      <li>View patient status.</li>
                    </ul>
                  </>
                )}

                {activeHelp === "edit" && (
                  <>
                    <h3>Edit Patient</h3>
                    <p>Click Edit beside the patient you want to update.</p>
                    <ul>
                      <li>Update the required information.</li>
                      <li>Check the details before saving.</li>
                      <li>Click Save Changes.</li>
                    </ul>
                  </>
                )}

                {activeHelp === "search" && (
                  <>
                    <h3>Search & Filters</h3>
                    <p>Find a patient using the search and filter options.</p>
                    <ul>
                      <li>Search using patient name or ID.</li>
                      <li>Filter by ward.</li>
                      <li>Filter by department.</li>
                      <li>Filter by assigned doctor.</li>
                      <li>Filter by admission status.</li>
                      <li>Click Reset Filters to clear selections.</li>
                    </ul>
                  </>
                )}

                {activeHelp === "discharge" && (
                  <>
                    <h3>Discharge Patient</h3>
                    <p>You can manually select the discharge date.</p>
                    <ul>
                      <li>Click Discharge beside an admitted patient.</li>
                      <li>Select the correct discharge date.</li>
                      <li>The date cannot be before admission.</li>
                      <li>The date cannot be in the future.</li>
                      <li>Click Confirm Discharge.</li>
                      <li>The status and date will be saved.</li>
                    </ul>
                  </>
                )}

                {activeHelp === "delete" && (
                  <>
                    <h3>Delete Patient</h3>
                    <p>Delete a patient record only when it is no longer required.</p>
                    <ul>
                      <li>Click Delete beside the patient.</li>
                      <li>Read the confirmation message.</li>
                      <li>Confirm to permanently delete the record.</li>
                      <li>Cancel to keep the record.</li>
                    </ul>
                  </>
                )}
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="primary-button"
                onClick={() => setShowHelp(false)}
              >
                Close Help
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// STAT CARD
function StatCard({ title, value, icon, color, description }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div className="stat-details">
        <p>{title}</p>
        <h2>{value}</h2>
        <span>{description}</span>
      </div>
    </div>
  );
}


// DETAIL ITEM
function DetailItem({ label, value }) {
  return (
    <div className="detail-item">
      <span>{label}</span>
      <strong>{value || "—"}</strong>
    </div>
  );
}


// PATIENT TABLE
function PatientTable({
  patients,
  onView,
  onEdit,
  onDischarge,
  onDelete
}) {
  if (!patients.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">♙</div>
        <h3>No patient records found</h3>
        <p>Patient records will appear here when available.</p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="patient-table">
        <thead>
          <tr>
            <th>Patient</th>
            <th>Age / Gender</th>
            <th>Ward</th>
            <th>Department</th>
            <th>Doctor</th>
            <th>Admission Date</th>
            <th>Discharge Date</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {patients.map((patient) => (
            <tr key={patient.id}>
              <td>
                <div className="patient-cell">
                  <div className="patient-avatar">
                    {(patient.name || "P").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <strong>{patient.name}</strong>
                    <small>Patient #{patient.id}</small>
                  </div>
                </div>
              </td>

              <td>{patient.age} / {patient.gender}</td>
              <td>{patient.ward}</td>
              <td>{patient.department}</td>
              <td>{patient.doctor || "—"}</td>
              <td>{patient.admission_date || "—"}</td>
              <td>{patient.discharge_date || "—"}</td>

              <td>
                <span className={`status-badge ${
                  patient.status === "Discharged" ? "discharged" : "admitted"
                }`}>
                  {patient.status || "Admitted"}
                </span>
              </td>

              <td>
                <div className="action-buttons">
                  <button
                    className="action-button view-action"
                    onClick={() => onView(patient)}
                  >
                    View
                  </button>

                  <button
                    className="action-button edit-action"
                    onClick={() => onEdit(patient)}
                  >
                    Edit
                  </button>

                  {patient.status !== "Discharged" && (
                    <button
                      className="action-button discharge-action"
                      onClick={() => onDischarge(patient)}
                    >
                      Discharge
                    </button>
                  )}

                  <button
                    className="action-button delete-action"
                    onClick={() => onDelete(patient)}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;
