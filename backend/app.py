
from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
import os
from datetime import date

app = Flask(__name__)
CORS(app)

DATABASE = os.path.join(os.path.dirname(__file__), "patients.db")

WARDS = [
    "General Ward",
    "ICU",
    "Private Ward",
    "Emergency Ward"
]

DEPARTMENTS = [
    "Cardiology",
    "Neurology",
    "Orthopedics",
    "Pediatrics",
    "General Medicine",
    "Dermatology",
    "Gynecology"
]

GENDERS = ["Male", "Female", "Other"]

DOCTORS = [
    "Dr. Ananya Rao",
    "Dr. Rahul Sharma",
    "Dr. Priya Nair",
    "Dr. Arjun Kumar",
    "Dr. Meera Iyer"
]

STATUSES = ["Admitted", "Discharged"]


def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


# DATABASE
def create_table():
    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS patients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            age INTEGER NOT NULL,
            gender TEXT NOT NULL,
            ward TEXT NOT NULL,
            department TEXT NOT NULL,
            admission_date TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Admitted',
            doctor TEXT DEFAULT '',
            discharge_date TEXT
        )
    """)

    columns = {
        row["name"]
        for row in conn.execute(
            "PRAGMA table_info(patients)"
        ).fetchall()
    }

    additions = {
        "name": "TEXT",
        "age": "INTEGER DEFAULT 0",
        "gender": "TEXT DEFAULT 'Other'",
        "ward": "TEXT DEFAULT 'General Ward'",
        "department": "TEXT DEFAULT 'General Medicine'",
        "admission_date": "TEXT",
        "status": "TEXT DEFAULT 'Admitted'",
        "doctor": "TEXT DEFAULT ''",
        "discharge_date": "TEXT"
    }

    for column, definition in additions.items():
        if column not in columns:
            conn.execute(
                f'ALTER TABLE patients ADD COLUMN "{column}" {definition}'
            )

    columns = {
        row["name"]
        for row in conn.execute(
            "PRAGMA table_info(patients)"
        ).fetchall()
    }

    if "date" in columns:
        conn.execute("""
            UPDATE patients
            SET admission_date = date
            WHERE admission_date IS NULL OR admission_date = ''
        """)

    conn.execute("""
        UPDATE patients
        SET admission_date = ?
        WHERE admission_date IS NULL OR admission_date = ''
    """, (date.today().isoformat(),))

    conn.execute("""
        UPDATE patients
        SET status = 'Admitted'
        WHERE status IS NULL OR status = ''
           OR status NOT IN ('Admitted', 'Discharged')
    """)

    conn.execute("""
        UPDATE patients
        SET doctor = ?
        WHERE doctor IS NULL OR doctor = ''
    """, (DOCTORS[0],))

    conn.commit()
    conn.close()


# VALIDATION
def validate_patient(data):
    if not isinstance(data, dict):
        return "Invalid patient information."

    required = [
        "name",
        "age",
        "gender",
        "ward",
        "department",
        "doctor",
        "admission_date"
    ]

    for field in required:
        if data.get(field) is None or str(data[field]).strip() == "":
            return f"{field.replace('_', ' ').title()} is required."

    name = str(data["name"]).strip()

    if len(name) < 2 or len(name) > 100:
        return "Name must contain 2 to 100 characters."

    if not all(char.isalpha() or char.isspace() for char in name):
        return "Name must contain letters only."

    raw_age = data["age"]

    if isinstance(raw_age, bool):
        return "Age must be a valid whole number."

    try:
        age = int(raw_age)

        if str(raw_age).strip() != str(age):
            return "Age must be a whole number."

        if age < 0 or age > 120:
            return "Age must be between 0 and 120."

    except (ValueError, TypeError):
        return "Age must be a valid whole number."

    if data["gender"] not in GENDERS:
        return "Please select a valid gender."

    if data["ward"] not in WARDS:
        return "Please select a valid ward."

    if data["department"] not in DEPARTMENTS:
        return "Please select a valid department."

    if data["doctor"] not in DOCTORS:
        return "Please select a valid doctor."

    try:
        admission_date = date.fromisoformat(
            str(data["admission_date"])
        )

        if admission_date > date.today():
            return "Admission date cannot be in the future."

    except (ValueError, TypeError):
        return "Please enter a valid admission date."

    return None


# FORMAT PATIENT
def format_patient(row):
    patient = dict(row)

    patient["admission_date"] = (
        patient.get("admission_date")
        or patient.get("date")
        or ""
    )

    patient["status"] = patient.get("status") or "Admitted"
    patient["doctor"] = patient.get("doctor") or ""
    patient["discharge_date"] = patient.get("discharge_date") or None

    return patient


# ADD / UPDATE PATIENT
def save_patient(data, patient_id=None):
    conn = get_db()

    columns = {
        row["name"]
        for row in conn.execute(
            "PRAGMA table_info(patients)"
        ).fetchall()
    }

    values = {
        "name": data["name"].strip(),
        "age": int(data["age"]),
        "gender": data["gender"],
        "ward": data["ward"],
        "department": data["department"],
        "doctor": data["doctor"],
        "admission_date": data["admission_date"]
    }

    if "date" in columns:
        values["date"] = data["admission_date"]

    for field in ("phone", "disease"):
        if field in columns:
            values[field] = ""

    if patient_id is None:
        values["status"] = "Admitted"

        table_info = conn.execute(
            "PRAGMA table_info(patients)"
        ).fetchall()

        insert_columns = []
        insert_values = []

        for column, value in values.items():
            if column in columns:
                insert_columns.append(column)
                insert_values.append(value)

        for info in table_info:
            column = info["name"]

            if (
                column == "id"
                or column in insert_columns
                or not info["notnull"]
                or info["dflt_value"] is not None
            ):
                continue

            insert_columns.append(column)
            insert_values.append("")

        names = ", ".join(f'"{c}"' for c in insert_columns)
        placeholders = ", ".join(["?"] * len(insert_columns))

        cursor = conn.execute(
            f"INSERT INTO patients ({names}) VALUES ({placeholders})",
            insert_values
        )

        patient_id = cursor.lastrowid

    else:
        assignments = []
        update_values = []

        for column, value in values.items():
            if column in columns:
                assignments.append(f'"{column}" = ?')
                update_values.append(value)

        update_values.append(patient_id)

        conn.execute(
            f"""
            UPDATE patients
            SET {", ".join(assignments)}
            WHERE id = ?
            """,
            update_values
        )

    row = conn.execute(
        "SELECT * FROM patients WHERE id = ?",
        (patient_id,)
    ).fetchone()

    conn.commit()
    conn.close()

    return format_patient(row)


# HOME
@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "CareFlow Patient Admission API is running"
    })


# DROPDOWN OPTIONS
@app.route("/api/options", methods=["GET"])
def get_options():
    return jsonify({
        "genders": GENDERS,
        "wards": WARDS,
        "departments": DEPARTMENTS,
        "doctors": DOCTORS,
        "statuses": STATUSES
    })


# GET PATIENTS
@app.route("/api/patients", methods=["GET"])
def get_patients():
    conn = get_db()

    search = request.args.get("search", "").strip()
    ward = request.args.get("ward", "").strip()
    department = request.args.get("department", "").strip()
    doctor = request.args.get("doctor", "").strip()
    status = request.args.get("status", "").strip()

    query = "SELECT * FROM patients WHERE 1=1"
    values = []

    if search:
        query += " AND (name LIKE ? OR CAST(id AS TEXT) LIKE ?)"
        values.extend([f"%{search}%", f"%{search}%"])

    if ward:
        query += " AND ward = ?"
        values.append(ward)

    if department:
        query += " AND department = ?"
        values.append(department)

    if doctor:
        query += " AND doctor = ?"
        values.append(doctor)

    if status in STATUSES:
        query += " AND status = ?"
        values.append(status)

    query += " ORDER BY id DESC"

    rows = conn.execute(query, values).fetchall()
    conn.close()

    return jsonify([format_patient(row) for row in rows])


# GET ONE PATIENT
@app.route("/api/patients/<int:patient_id>", methods=["GET"])
def get_patient(patient_id):
    conn = get_db()

    row = conn.execute(
        "SELECT * FROM patients WHERE id = ?",
        (patient_id,)
    ).fetchone()

    conn.close()

    if not row:
        return jsonify({"error": "Patient not found."}), 404

    return jsonify(format_patient(row))


# ADD PATIENT
@app.route("/api/patients", methods=["POST"])
def add_patient():
    data = request.get_json(silent=True) or {}

    error = validate_patient(data)

    if error:
        return jsonify({"error": error}), 400

    patient = save_patient(data)

    return jsonify({
        "message": "Patient registered successfully.",
        "patient": patient
    }), 201


# EDIT PATIENT
@app.route("/api/patients/<int:patient_id>", methods=["PUT"])
def update_patient(patient_id):
    data = request.get_json(silent=True) or {}

    error = validate_patient(data)

    if error:
        return jsonify({"error": error}), 400

    conn = get_db()

    existing = conn.execute(
        "SELECT id FROM patients WHERE id = ?",
        (patient_id,)
    ).fetchone()

    conn.close()

    if not existing:
        return jsonify({"error": "Patient not found."}), 404

    patient = save_patient(data, patient_id)

    return jsonify({
        "message": "Patient updated successfully.",
        "patient": patient
    })


# DISCHARGE PATIENT WITH MANUAL DATE
@app.route(
    "/api/patients/<int:patient_id>/discharge",
    methods=["PATCH"]
)
def discharge_patient(patient_id):
    data = request.get_json(silent=True) or {}
    selected_date = str(data.get("discharge_date", "")).strip()

    if not selected_date:
        return jsonify({
            "error": "Please select a discharge date."
        }), 400

    try:
        discharge_date = date.fromisoformat(selected_date)
    except ValueError:
        return jsonify({
            "error": "Please enter a valid discharge date."
        }), 400

    if discharge_date > date.today():
        return jsonify({
            "error": "Discharge date cannot be in the future."
        }), 400

    conn = get_db()

    existing = conn.execute(
        "SELECT * FROM patients WHERE id = ?",
        (patient_id,)
    ).fetchone()

    if not existing:
        conn.close()
        return jsonify({"error": "Patient not found."}), 404

    if existing["status"] == "Discharged":
        conn.close()
        return jsonify({
            "error": "This patient is already discharged."
        }), 400

    admission_value = (
        existing["admission_date"]
        or existing["date"]
        or ""
    )

    try:
        admission_date = date.fromisoformat(admission_value)
    except ValueError:
        conn.close()
        return jsonify({
            "error": "Patient admission date is invalid."
        }), 400

    if discharge_date < admission_date:
        conn.close()
        return jsonify({
            "error": "Discharge date cannot be earlier than admission date."
        }), 400

    conn.execute("""
        UPDATE patients
        SET status = 'Discharged',
            discharge_date = ?
        WHERE id = ?
    """, (selected_date, patient_id))

    updated = conn.execute(
        "SELECT * FROM patients WHERE id = ?",
        (patient_id,)
    ).fetchone()

    conn.commit()
    conn.close()

    return jsonify({
        "message": "Patient discharged successfully.",
        "patient": format_patient(updated)
    })


# DELETE PATIENT
@app.route("/api/patients/<int:patient_id>", methods=["DELETE"])
def delete_patient(patient_id):
    conn = get_db()

    cursor = conn.execute(
        "DELETE FROM patients WHERE id = ?",
        (patient_id,)
    )

    conn.commit()
    conn.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "Patient not found."}), 404

    return jsonify({
        "message": "Patient deleted successfully."
    })



# Initialize database when the application loads
create_table()

if __name__ == "__main__":
    app.run(
        debug=False,
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000))
    )
