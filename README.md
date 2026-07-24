# ⚡ Trackly - Smart Price Tracker for Algeria 🇩🇿

Trackly is a modern, premium web application designed to help buyers in Algeria find the best deals on e-commerce platforms like **Ouedkniss** and **Echrily**. It tracks product prices, records history, and notifies you immediately via email when prices drop below a custom threshold.

---

## ✨ Features

- 🔍 **Multi-Site Search:** Search for items across Ouedkniss (via GraphQL API integrations) and Echrily (via HTML scraping) simultaneously.
- 📉 **Price History Tracking:** Save products to your dashboard and track their price trends over time.
- 🔔 **Instant Email Alerts:** Configure a target price threshold for any product and receive an automated email notification when the price drops below it.
- ☁️ **Real-Time Cloud Sync:** Built on Firebase Auth and Firestore for fast, secure database updates across devices.
- 🌓 **Aesthetic Modern UI:** Complete with glassmorphism, background gradients, light/dark mode toggles, and smooth micro-animations.
- 🌐 **Bi-lingual Interface:** Native support for French (FR) and English (EN).

---

## 🛠️ Technology Stack

### Frontend
- **HTML5 & Vanilla CSS3:** Sleek layouts with CSS variables, responsive design, and CSS grids.
- **JavaScript (ES6+):** Vanilla logic handling API interaction, Firestore bindings, and interactive views.
- **Firebase client SDK (v10):** Integrated directly for authentication (Google & Email/Password) and UI state notifications.

### Backend
- **Python Flask:** Lightweight, robust REST API server.
- **BeautifulSoup4 & Selenium:** Web scraping engines for extracting pricing data from Algeria's marketplaces.
- **Firebase Admin SDK:** Server-side validation and database management.
- **APScheduler:** Background scheduler to periodically trigger scraping and verify price drops.

---

## 🚀 Setup & Installation

### Backend

1. Navigate to the backend directory:
   ```bash
   cd Backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install required packages (e.g. `Flask`, `beautifulsoup4`, `selenium`, `firebase-admin`, `flask-cors`, `apscheduler`, etc.):
   ```bash
   pip install flask flask-cors beautifulsoup4 selenium firebase-admin apscheduler
   ```
4. Create a `.env` file in the `Backend` directory containing:
   ```env
   ALERT_SENDER_EMAIL=your-email@gmail.com
   ALERT_SENDER_PASSWORD=your-app-password
   CRON_SECRET=some-secret-key
   ```
5. Place your Firestore credentials file (`serviceAccountKey.json`) inside the `Backend` folder.
6. Launch the backend API server:
   ```bash
   python app.py
   ```

### Frontend

1. Simply serve the `Frontend/frontend/` folder using any HTTP server (e.g., Live Server VS Code extension, or run `npx serve Frontend/frontend/` or open `index.html` directly).
2. The UI will communicate with the backend running on `http://127.0.0.1:5000`.

---

## 📁 Project Structure

```
├── Backend/
│   ├── app.py                  # Main Flask routes and endpoints
│   ├── models.py               # Firestore database interface functions
│   ├── scraper.py              # Scraping logic for Ouedkniss & Echrily
│   ├── scheduler.py            # Automated background task manager
│   ├── notifications.py        # Email SMTP sender configuration
│   └── serviceAccountKey.json  # Firebase Secret Key (gitignored/sensitive)
└── Frontend/
    └── frontend/
        ├── index.html          # Main single-page application entry
        ├── css/
        │   ├── base.css        # Base styles, variables and layout
        │   └── components.css  # Modular components and animations
        ├── js/
        │   ├── app.js          # Core app controller and event handlers
        │   ├── auth.js         # Firebase Authentication handler
        │   ├── firebase.js     # Firebase client setup
        │   ├── lang.js         # Language translations (FR / EN)
        │   ├── products.js     # Firestore product CRUD
        │   └── ui.js           # Responsive UI renders & toasts
        └── assets/             # Site icons and graphic assets
```

---

## 📝 License

This project is open-source. Feel free to clone, edit, and contribute!
