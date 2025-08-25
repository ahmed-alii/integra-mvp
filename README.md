# Integra MVP - Screenplay Analysis Platform

A Next.js application for parsing, analyzing, and managing screenplays with MongoDB as the database backend.

## Prerequisites

Before running this project, make sure you have the following installed:

- **Node.js** (version 18.0 or higher)
- **npm** or **yarn** package manager
- **MongoDB** (either local installation or MongoDB Atlas cloud database)

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
# Clone the repository (if not already done)
git clone <repository-url>
cd integra-mvp

# Install dependencies
npm install
```

### 2. Database Setup

#### Option A: Local MongoDB
1. Install MongoDB locally on your machine
2. Start MongoDB service:
   ```bash
   # On macOS with Homebrew
   brew services start mongodb/brew/mongodb-community
   
   # On Ubuntu/Debian
   sudo systemctl start mongod
   
   # On Windows
   net start MongoDB
   ```

#### Option B: MongoDB Atlas (Cloud)
1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a free account and cluster
3. Get your connection string from the Atlas dashboard
4. Whitelist your IP address in the Network Access section

### 3. Environment Configuration

The project includes a `.env` file with the following configuration:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Database Configuration
# For local MongoDB:
DATABASE_URL="mongodb://localhost:27017/screenplay_parser"

# For MongoDB Atlas, replace with your connection string:
# DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/screenplay_parser?retryWrites=true&w=majority"
```

**Important:** Update the `DATABASE_URL` with your actual MongoDB connection details.

### 4. Database Schema Setup

Initialize the database schema using Prisma:

```bash
# Generate Prisma client
npx prisma generate

# Push the schema to your database
npx prisma db push
```

### 5. Running the Application

#### Development Mode
```bash
npm run dev
```

The application will start on [http://localhost:3000](http://localhost:3000)
