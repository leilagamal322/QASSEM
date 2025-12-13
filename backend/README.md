# Qassem Backend API

Development-ready Node.js backend for Qassem game.

## Architecture Overview

- **Framework**: Express.js
- **Database**: MongoDB (with Mongoose ODM)
- **Authentication**: JWT tokens with refresh tokens
- **Validation**: Joi schema validation
- **Security**: Helmet, CORS, rate limiting
- **Logging**: Winston logger

## Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Custom middleware
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── utils/           # Utility functions
│   ├── validators/      # Request validation schemas
│   └── app.js           # Express app setup
├── env.example          # Environment variables template
└── server.js            # Entry point
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout user

### Progress
- `GET /api/v1/progress/:userId` - Get user progress
- `POST /api/v1/progress/:userId` - Save user progress
- `DELETE /api/v1/progress/:userId` - Delete user progress

### Leaderboard
- `GET /api/v1/leaderboard` - Get leaderboard (paginated)
- `GET /api/v1/leaderboard/user/:userId` - Get user's rank

## Security Features

- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Rate limiting per IP
- Input validation and sanitization
- CORS configuration
- Helmet security headers
- Environment variable management

## Getting Started

1. Install dependencies: `npm install`
2. Copy `env.example` to `.env` and configure
3. Start development server: `npm run dev`

