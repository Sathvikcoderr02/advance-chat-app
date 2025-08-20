# Chat App Server

This is the backend server for the real-time chat application built with Node.js, Express, MongoDB, and Socket.IO.

## Features

- User authentication (JWT)
- Real-time messaging
- Online/offline status
- Typing indicators
- Message read receipts
- Conversation management

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

## Installation

1. Clone the repository
   ```bash
   git clone <repository-url>
   cd chat-app/server
   ```

2. Install dependencies
   ```bash
   npm install
   # or
   yarn
   ```

3. Create a `.env` file in the server root directory with the following variables:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/chat-app
   JWT_SECRET=your_jwt_secret_key_here
   NODE_ENV=development
   ```

4. Start the development server
   ```bash
   npm run dev
   # or
   yarn dev
   ```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile

### Users

- `GET /api/users` - Get all users (except current user)
- `PUT /api/users/status` - Update user online status

### Messages

- `GET /api/messages/:conversationId` - Get messages for a conversation
- `POST /api/messages` - Send a new message
- `PUT /api/messages/read` - Mark messages as read

## Socket.IO Events

### Client to Server

- `authenticate` - Authenticate socket connection
- `message:send` - Send a new message
- `typing:start` - User started typing
- `typing:stop` - User stopped typing
- `message:read` - Mark messages as read

### Server to Client

- `message:new` - New message received
- `typing:started` - Other user started typing
- `typing:stopped` - Other user stopped typing
- `messages:read` - Messages were read by recipient
- `user:status` - User online/offline status changed
- `conversation:updated` - Conversation was updated

## Environment Variables

- `PORT` - Server port (default: 5000)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT
- `NODE_ENV` - Application environment (development/production)

## License

MIT
