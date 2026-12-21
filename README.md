# VaaniAI – Kannada AI Voice Assistant

VaaniAI is an AI-powered Kannada Voice Assistant designed to help users interact with application information through Kannada voice input and English translation.

The project combines a modern React dashboard with a Python FastAPI backend to provide a simple and user-friendly experience.

## Features

- Modern administrative dashboard
- Kannada voice recognition
- Kannada-to-English text translation
- Application management system
- Add new applications
- Update application status
- Search and filter applications
- Dashboard statistics
- SQLite database integration
- Responsive user interface

## Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Lucide React

### Backend
- Python
- FastAPI
- SQLite
- Uvicorn

### APIs and Tools
- Web Speech API
- MyMemory Translation API
- Visual Studio Code
- Git and GitHub

## Project Structure

```text
Kannada_AI_Voice_Assistant/
│
├── backend/
│   ├── main.py
│   ├── vaaniai.db
│   └── venv/
│
├── admin_dashboard/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── package.json
│   └── index.html
│
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Start the Backend

```bash
cd backend
```

Activate the virtual environment:

```powershell
.\venv\Scripts\activate
```

Start the server:

```bash
uvicorn main:app --reload
```

Backend runs at:

```text
http://127.0.0.1:8000
```

### 3. Start the Frontend

Open another terminal:

```bash
cd admin_dashboard
npm install
npm run dev
```

Open the local frontend URL displayed in your terminal.

## Future Improvements

- Improved multilingual support
- More reliable translation service
- User authentication
- Advanced analytics
- Cloud database integration
- Deployment to a public server

## Project Status

Currently developed as an academic software project.

## Author

Computer Science Engineering Student

---

**VaaniAI – Making digital services more accessible through Kannada voice technology.**
