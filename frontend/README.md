
# CareFlow – Patient Admission Management System

CareFlow is a web-based Patient Admission Management System designed to help hospital staff manage patient admission records efficiently.

## Features

- Add new patients
- View all admitted and discharged patients
- View complete patient details
- Edit patient information
- Delete patient records with confirmation
- Search patients by name
- Filter patients by ward, department, and doctor
- Update patient status to discharged
- Manually enter and save the discharge date
- Form validation for patient information
- Responsive dashboard for different screen sizes
- Persistent data storage using SQLite

## Technology Stack

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Vite

### Backend
- Python
- Flask
- Flask-CORS

### Database
- SQLite

## Project Structure

```text
patient-admission-app/
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── patients.db
├── frontend/
│   ├── src/
│   ├── package.json
│   └── index.html
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd patient-admission-app
```

### 2. Start the Backend

```bash
cd backend
pip install -r requirements.txt
python app.py
```

The Flask backend runs at:

http://127.0.0.1:5000

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Database

The application uses SQLite to store patient records persistently.

## Author

Vaishnavi R
