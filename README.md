
# Eventify – Cloud Based Event Management System

Eventify is a **cloud-based event management web application** that allows **event organizers to create and manage events**, while **users can browse and book events by category**.

The platform is inspired by modern event discovery platforms like District by Zomato and demonstrates the use of **cloud services such as DBaaS, storage, hosting, and authentication**.

---

# Features

## User

* Sign up / Login
* Browse events by category
* View event details
* Book tickets
* View booked events

## Event Organizer

* Create organizer account
* Create and publish events
* Select event category
* Upload event posters
* Set event date, venue, and ticket price
* Track event bookings

---

# Cloud Services Used

This project demonstrates multiple cloud service models.

**DBaaS (Database as a Service)**

* Supabase for storing users, events, and bookings

**Storage as a Service**

* Supabase Storage for storing event posters and media

**Authentication / Security**

* Supabase Authentication for secure login and user management

**Hosting (PaaS)**

* Vercel for deploying the frontend application

**Infrastructure (IaaS)**

* Cloud infrastructure provided by the hosting platform

---

# Tech Stack

Frontend

* React / Next.js
* Tailwind CSS
* shadcn/ui components
* Lucide Icons

Backend / Database

* Supabase (PostgreSQL)

Storage

* Supabase Storage

Deployment

* Vercel

---

# Application Pages

* Home Page – Browse events by category
* Event Details Page – View event information and booking option
* User Dashboard – View booked events
* Organizer Dashboard – Manage events and bookings
* Create Event Page – Form to create and publish new events

---

# Project Structure

```
event-management-app
│
├── components
├── pages
├── lib
├── public
├── styles
└── README.md
```

---

# How to Run the Project

1. Clone the repository

```
git clone https://github.com/yourusername/event-management-app.git
```

2. Install dependencies

```
npm install
```

3. Add environment variables

Create a `.env.local` file and add your Supabase credentials.

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key
```

4. Run the development server

```
npm run dev
```

The app will run on:

```
http://localhost:3000
```

---

# Future Improvements

* QR code ticket generation
* Event recommendations
* Payment gateway integration
* Event reviews and ratings
* Location-based event discovery

---


If you want, I can also give you a **much better README that looks like a real open-source GitHub project (with badges, screenshots, and sections)** — which makes your repo look **much more professional to evaluators.**
