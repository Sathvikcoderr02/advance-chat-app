# Real-Time Chat Application

A full-stack real-time chat application built with React Native, Node.js, Express, MongoDB, and Socket.IO. This application provides real-time messaging, online/offline status, typing indicators, and more.

## Features

- **User Authentication** - Secure JWT-based authentication
- **Real-time Messaging** - Instant message delivery with Socket.IO
- **Online/Offline Status** - See when users are online/offline
- **Typing Indicators** - Know when someone is typing
- **Read Receipts** - See when messages are delivered and read
- **Responsive Design** - Works on both mobile and web

## Prerequisites

### Server
- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Mobile
- Node.js (v14 or higher)
- npm or yarn
- Expo CLI (for local development)
- Android Studio / Xcode (for mobile emulation)

## Setup Instructions

### Server Setup

1. Navigate to the server directory:
   ```bash
   cd server
   ```

2. Install dependencies:
   ```bash
   npm install
   # or
   yarn
   ```

3. Create a `.env` file in the server root with:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/chat-app
   JWT_SECRET=your_jwt_secret_key_here
   NODE_ENV=development
   ```

4. Start the development server:
   ```bash
   npm run dev
   # or
   yarn dev
   ```

### Mobile App Setup

1. Navigate to the mobile directory:
   ```bash
   cd mobile
   ```

2. Install dependencies:
   ```bash
   npm install
   # or
   yarn
   ```

3. Create a `.env` file in the mobile root with:
   ```env
   API_BASE_URL=http://YOUR_LOCAL_IP:5000  # e.g., http://192.168.1.100:5000
   ```
   > **Note:** For local development, use your computer's local IP address instead of `localhost` when running on physical devices.

4. Start the development server:
   ```bash
   npm start
   # or
   yarn start
   ```

5. Use the Expo Go app on your mobile device or an emulator to run the application.

## Sample Users

For testing, you can use these sample users or register new ones:

| Email            | Password  | Username  |
|------------------|-----------|-----------|
| user1@example.com| password1 | user1     |
| user2@example.com| password2 | user2     |
| user3@example.com| password3 | user3     |

## Running in Development

### Server
- Development: `npm run dev` (uses nodemon for auto-reload)
- Production: `npm start`

### Mobile
- Start Expo: `npm start`
- Run on Android: Press `a` in the terminal
- Run on iOS: Press `i` in the terminal (macOS only)
- Run in web browser: Press `w` in the terminal

## Troubleshooting

### 403 Forbidden Errors
If you encounter 403 errors when trying to access messages:
1. Ensure you're logged in
2. Verify your JWT token is being sent in the Authorization header
3. Check that the server is running and accessible from your mobile device
4. Verify your IP address in the mobile `.env` file matches your computer's local IP

### Database Connection Issues
1. Ensure MongoDB is running locally or update the `MONGODB_URI` in the `.env` file
2. Check for any firewall rules blocking the connection

### Socket.IO Connection Issues
1. Verify the server is running and accessible
2. Check that the correct WebSocket URL is being used in the mobile app

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
