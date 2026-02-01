# Approval Process Manager

Approval Process Manager is a mobile application built using **React Native with Expo** that manages a multi-level approval workflow.  
The app supports multiple user roles such as Requester, Coordinator, Approver, Authorizer, and Proprietor, each with role-specific screens and actions.

---

## 📌 Project Overview

This project implements a role-based approval system where:
- Users can sign up and log in
- Requesters can create new requests
- Other roles can view, approve, reject, or process requests based on permissions
- Authentication and backend services are handled using Supabase

The app is designed to demonstrate real-world workflow management using modern mobile development tools.

---

## ✨ Features

- Role-based authentication and navigation
- Separate screens for each user role
- Request creation and request detail viewing
- Supabase integration for authentication and data handling
- Modular and scalable screen structure

---

## 🛠 Tech Stack

- **Frontend:** React Native  
- **Framework:** Expo  
- **Backend:** Supabase  
- **Language:** JavaScript  
- **Package Manager:** npm  

---

## 📂 Project Structure

approval-process-manager/
├── assets/

│ └── plogo.png

├── Screens/

  ├── LoginScreen.js

  ├── SignUpScreen.js

  ├── SplashScreen.js

  ├── RoleBasedScreen.js

  ├── RequesterScreen.js

  ├── CoordinatorScreen.js

  ├── ApproverScreen.js

  ├── AuthorizerScreen.js

  ├── ProprietorScreen.js

  ├── NewRequestScreen.js

  └── RequestDetailsScreen.js

├── App.js

├── supabase.js

├── package.json

└── README.md

---

## 🚀 Getting Started

### 1. Clone the repository
git clone https://github.com/harshinimamidipalli/approval-process-manager.git
cd approval-process-manager

2. Install dependencies
npm install

3. Run the application
npm start

This will start the Expo development server.
You can run the app on:
  Expo Go (physical device)
  Android emulator
  iOS simulator

# 🔐 Supabase Configuration

Update the Supabase credentials in supabase.js with your own project URL and public API key before running the app.

# 📈 Future Enhancements

Role-based access control using Supabase policies

Request status history and tracking

Push notifications

UI/UX improvements

# 👩‍💻 Author

Harshini

GitHub: https://github.com/harshinimamidipalli
