# 📊 School Marks Analysis System

### A Full-Stack Academic Management & Examination Analysis Platform

A web-based academic management system developed to simplify student administration, examination marks management, academic performance analysis, and automated report generation in Sri Lankan schools.

The system is designed around the academic procedures of a typical Sri Lankan school, helping teachers and administrators manage examination-related activities while reducing repetitive manual work.

---

## 🌟 Project Background

This project originated during my volunteering period at **TRCSL**, where I had the opportunity to develop a Marks Analysis System by understanding the actual requirements and challenges faced by teachers.

The system was initially introduced through a **parallel deployment**, operating alongside the existing school workflow.

Following real-world usage, additional requirements were identified through teachers' experiences and feedback. Functionalities such as editing existing records and other workflow improvements were subsequently implemented.

This allowed the system to evolve from its initial demonstration version into a more practical solution based on actual user requirements.

---

## ✨ Key Features

### 👨‍🎓 1. Student Management
- Student registration and profile management.
- Student information management using names and index numbers.
- Class and division allocation.
- Editing and updating student records.
- Management of students' academic information.

### 🏫 2. Academic & Subject Management
- Class and division management.
- Subject management and allocation.
- Advanced Level subject selection.
- Basket-based subject selection for A/L streams.
- Maintenance of selected subjects when editing student records.
- Student promotion and academic progression management.

### 📝 3. Examination Management

The system supports two major examination workflows:

**School Term Tests**
- Examination management and marks entry.
- Marks editing and updating.
- Student performance analysis.
- Individual student report generation.

**Public Examinations**
- Public examination marks and results management.
- Examination-specific result processing.
- Academic performance analysis.
- Consolidated examination report generation.

### ✍️ 4. Marks Entry & Management
- Two different marks-entry views to simplify marks addition.
- Convenient marks entry for teachers.
- Marks editing and updating facilities.
- Examination-specific marks processing.
- Validation and handling of academic results.

### 📊 5. Academic Performance Analysis
- Individual student performance analysis.
- Subject-wise performance evaluation.
- Class-level performance analysis.
- Examination result summaries.
- Academic performance monitoring.

### 📑 6. Automated Report Generation

A major objective of the system is to reduce the manual work involved in preparing examination reports.

**Term-Test Reports**
- Individual student performance reports.
- Structured presentation of subject-wise results.
- Reports suitable for reviewing individual academic progress.

**Public Examination Reports**
- Consolidated examination reports.
- Report formatting compatible with the Zonal Education Office submission requirements.
- Automated preparation of the required reporting layout.
- Reduced manual calculations, formatting, and data rearrangement before final submission.

### 🔐 7. Authentication & Access Management
- Secure login and session management.
- Administrator and teacher access.
- Role-based authorization.
- Protected application routes.
- Controlled access to administrative operations.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Programming Language | JavaScript |
| Frontend Tooling | Vite |
| Backend | Node.js |
| Backend Framework | Express.js |
| Database | Supabase |
| Database Engine | PostgreSQL |
| Authentication | Session-based authentication |
| Version Control | Git & GitHub |
| Deployment | Vercel |

---

## 🏗️ System Architecture

The application follows a client-server architecture.

```text
             USER
               |
               v
        React Frontend
               |
               v
        Express Backend
               |
               v
      Authentication & Session
          Management
               |
               v
       Supabase PostgreSQL
               |
               v
       Academic Data Storage
```

The frontend communicates with the backend through APIs. The backend handles application logic, authentication, authorization, and database operations.

---

## 🔄 General Academic Workflow

1. Register and manage students.
2. Organize classes and divisions.
3. Allocate subjects according to academic requirements.
4. Manage school term tests and public examinations.
5. Enter examination marks using the available marks-entry views.
6. Process and analyze examination results.
7. Generate individual term-test reports.
8. Generate public examination reports in the required submission format.
9. Manage student promotion and academic progression.

---

## 💻 Getting Started

Follow these steps to set up the project locally.

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- A Supabase project with PostgreSQL configured

### 1. Clone the Repository

```bash
git clone https://github.com/AtharshaJ/Marks-analysis.git
```

### 2. Navigate to the Project

```bash
cd Marks-analysis
```

### 3. Set Up the Backend

```bash
cd backend
npm install
```

Configure the required environment variables according to the backend configuration.

Start the development server:

```bash
npm run dev
```

### 4. Set Up the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Start the Vite development server:

```bash
npm run dev
```

### 5. Database Configuration

- Create and configure a Supabase project.
- Set up the required database configuration.
- Use the provided `database.sql` file to initialize the database structure where applicable.
- Configure the backend environment variables for database connectivity.

**Note:** Keep database credentials, session secrets, and other sensitive configuration values in environment variables. Never commit actual secrets to GitHub.

---

## 🎯 Project Objectives

- Simplify school examination management.
- Reduce teachers' workload during marks entry.
- Minimize manual calculations and report preparation.
- Improve the organization of student academic records.
- Provide individual and consolidated examination reports.
- Align digital workflows with existing Sri Lankan school procedures.
- Improve the efficiency of academic administration.

---

## 🌱 Learning Outcomes

Developing this project provided valuable practical experience in:

- Full-stack web application development.
- Database design and PostgreSQL.
- REST API development.
- Authentication and session management.
- Role-based access control.
- Frontend and backend integration.
- Understanding real-world user requirements.
- Parallel deployment and continuous improvement.
- Developing solutions based on practical user feedback.

---

## 🔗 Project Links

**Live Application:**  
https://marks-analysis-vmv.vercel.app/

---

## 👨‍💻 Developer

**Atharsha Jeyakanthan**

Engineering Undergraduate | Computer Science & Engineering


---

*Built around real needs. Improved through real usage. Developed with purpose.* 💻

