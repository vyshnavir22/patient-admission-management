# CareFlow – Hospital Management System

CareFlow is a web-based Hospital Management System designed to simplify patient admission and discharge management. It provides an interactive dashboard to register, view, update, search, and manage patient records.

## Live Demo

[Open CareFlow Website](https://patient-admission-management-1.onrender.com)

## Features

- Interactive hospital dashboard
- Patient registration
- View individual patient details
- Update patient information
- Patient search and filtering
- Ward and department management
- Manual patient discharge with discharge date
- Discharged patient records
- PostgreSQL database integration
- Responsive user interface

## Technologies Used

**Frontend**
- React.js
- JavaScript
- HTML5
- CSS3
- Vite

**Backend**
- Python
- Flask
- Flask-CORS
- REST API

**Database**
- PostgreSQL

**Deployment**
- Render
- GitHub

## Project Structure

```text
patient-admission-management/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── app.py
├── requirements.txt
└── README.md
```

## Run Locally

### Backend

```bash
pip install -r requirements.txt
python app.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Deployment

The frontend and Flask backend are deployed on Render, with PostgreSQL used for data storage.

## Developer

Vaishnavi R

MCA Graduate | Data Analytics & Full Stack Development


## Application Screenshots

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Patient List
![Patient List](screenshots/patients.png)

### Add Patient
![Add Patient](screenshots/add-patient.png)

### Patient Management
![Patient Management](screenshots/patient-management.png)
