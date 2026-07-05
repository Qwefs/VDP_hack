# 🏥 MediWard Dashboard

A modern hospital patient management dashboard built with **React**, **Vite**, and **Firebase Realtime Database**. The application enables healthcare staff to manage patient records, medication schedules, nursing notes, and discharge information through an intuitive web interface.

---

## 📖 Overview

MediWard Dashboard is designed to simplify patient monitoring and medication management in hospitals and healthcare facilities. The dashboard provides real-time synchronization with Firebase, allowing patient information to be updated instantly across connected devices.

This project also integrates with an ESP32-based Smart Medicine Dispenser, enabling automatic medication dispensing based on schedules stored in Firebase.

---

## ✨ Features

* 👨‍⚕ Patient management dashboard
* ➕ Add new patients
* ✏ Edit patient information
* ❌ Discharge and remove patients
* 💊 Medication scheduling
* ➕ Add or remove dosages
* 📝 Clinical notes management
* 📊 Dashboard statistics
* 🔄 Real-time Firebase synchronization
* 📱 Responsive user interface
* ⚡ Built with React and Vite

---

## 🛠 Tech Stack

### Frontend

* React 19
* Vite
* CSS3

### Backend

* Firebase Realtime Database

### Hardware Integration

* ESP32 Smart Medicine Dispenser
* RFID Authentication
* Servo-controlled medicine dispenser

---

## 📂 Project Structure

```text
mediward-dashboard/
│
├── public/
│   ├── favicon.svg
│   └── icons.svg
│
├── src/
│   ├── assets/
│   ├── App.jsx
│   ├── firebase.js
│   ├── index.css
│   └── main.jsx
│
├── package.json
├── vite.config.js
└── README.md
```

---

## 🚀 Installation

### Clone the Repository

```bash
git clone https://github.com/yourusername/mediward-dashboard.git
cd mediward-dashboard
```

### Install Dependencies

```bash
npm install
```

### Start Development Server

```bash
npm run dev
```

Open your browser and visit:

```text
http://localhost:5173
```

---

## 🔥 Firebase Setup

1. Create a Firebase project.
2. Enable **Realtime Database**.
3. Register a Web App.
4. Copy your Firebase configuration.
5. Replace the configuration in:

```text
src/firebase.js
```

---

## 📁 Firebase Database Structure

```json
{
  "patients": {
    "patient_id": {
      "name": "John Doe",
      "age": 65,
      "gender": "Male",
      "bed": "1",
      "notes": [
        {
          "text": "Patient recovering well.",
          "time": "15 Jul 2025 10:30 AM"
        }
      ],
      "dosages": [
        {
          "name": "Paracetamol",
          "dose": "500 mg",
          "freq": "13:35",
          "start": "2025-07-15",
          "dur": "5 Days"
        }
      ],
      "dosage_received": false,
      "last_scanned": ""
    }
  }
}
```

---

## 💊 Medication Management

Healthcare staff can:

* Add medications
* Set dosage amounts
* Schedule administration times
* Define treatment duration
* Remove completed medications

These schedules are synchronized in real time with the ESP32 medicine dispenser.

---

## 📝 Patient Notes

Each patient includes a notes section where staff can:

* Record observations
* Add treatment updates
* Save timestamped notes
* Review previous entries

---

## 📊 Dashboard Overview

The application provides:

* Total patient count
* Active patient records
* Selected patient overview
* Medication schedules
* Clinical notes
* Quick navigation sidebar

---

## 🔄 Real-Time Synchronization

Firebase automatically synchronizes:

* New patient registrations
* Medication schedules
* Patient updates
* Clinical notes
* Patient discharge
* Medicine dispensing status from the ESP32 device

---

## 🌐 Integration with Smart Medicine Dispenser

The dashboard works alongside the ESP32 medicine dispenser.

Workflow:

```text
Doctor/Nurse
      │
      ▼
Update Patient Record
      │
      ▼
Firebase Realtime Database
      │
      ▼
ESP32 Reads Medication Schedule
      │
      ▼
RFID Patient Authentication
      │
      ▼
Automatic Medicine Dispensing
      │
      ▼
Dispensing Status Updated in Firebase
      │
      ▼
Dashboard Reflects Changes Instantly
```

---

## 📦 Available Scripts

| Command           | Description              |
| ----------------- | ------------------------ |
| `npm install`     | Install dependencies     |
| `npm run dev`     | Start development server |
| `npm run build`   | Build for production     |
| `npm run preview` | Preview production build |
| `npm run lint`    | Run ESLint               |

---

## 📸 Screenshots

Add screenshots of:

* Dashboard home
* Patient overview
* Medication management
* Notes section
* Add patient dialog

---

## 🔮 Future Improvements

* User authentication for doctors and nurses
* Role-based access control
* Patient search and filters
* Medication reminders
* Prescription history
* Charts and analytics
* PDF report generation
* Barcode/QR code patient identification
* Dark mode
* Multi-hospital support

---

## 📄 License

This project is licensed under the MIT License.

---

## 👨‍💻 Author

**Aadit**

If you found this project useful, consider giving the repository a ⭐ on GitHub.
