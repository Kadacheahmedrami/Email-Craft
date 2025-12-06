# EmailCraft - AI Email Template Generator

## Project Overview

This is a SaaS application called EmailCraft that uses AI to generate professional, responsive email templates. The application is built with Next.js 15, uses PostgreSQL as its database with Prisma ORM, and leverages Google's Gemini AI for generating HTML email templates. The platform includes user authentication, a credits-based system for template generation, chat-based interface for iterative design, and billing functionality.

### Key Features

1. **AI-Powered Email Template Generation**: Uses Google's Gemini AI to create responsive HTML email templates based on user descriptions
2. **User Authentication**: Google OAuth integration for secure user login
3. **Credit System**: Users have daily credits for template generation based on their subscription plan
4. **Chat Interface**: Conversational UI for iterative template design with memory of previous interactions
5. **Template Management**: Save, view, copy, and download generated email templates
6. **Subscription Billing**: Pro and Enterprise subscription plans with different credit limits
7. **Image Integration**: Ability to upload images and incorporate them into email templates
8. **Responsive Design**: Templates are optimized for all email clients and devices

### Technology Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS, Tailwind CSS Animate
- **UI Components**: Radix UI primitives with shadcn/ui
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js with Google Provider
- **AI**: Google Gemini API
- **File Storage**: Supabase for image storage
- **Payment**: LemonSqueezy for subscriptions and credits
- **Styling Utilities**: Lucide React icons, Framer Motion for animations
- **Date Handling**: date-fns
- **Charts**: Recharts
- **Notifications**: Sonner
- **Form Handling**: React Hook Form with Zod validation

## Building and Running

### Prerequisites

- Node.js 18+ 
- PostgreSQL database
- Google Gemini API key
- Google OAuth credentials
- Supabase account for image storage
- LemonSqueezy account for billing

### Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/emailcraft"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-nextauth-secret"

# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Google Gemini
GEMINI_API_KEY="your-gemini-api-key"

# Supabase
NEXT_PUBLIC_SUPABASE_URL="your-supabase-url"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-key"

# LemonSqueezy (for billing)
LEMONSQUEEZY_API_KEY="your-lemonsqueezy-api-key"
LEMONSQUEEZY_STORE_ID="your-lemonsqueezy-store-id"
LEMONSQUEEZY_WEBHOOK_SECRET="your-lemonsqueezy-webhook-secret"
NEXT_PUBLIC_LEMONSQUEEZY_CREDITS_50_VARIANT_ID="credits-50-variant-id"
NEXT_PUBLIC_LEMONSQUEEZY_CREDITS_100_VARIANT_ID="credits-100-variant-id"
NEXT_PUBLIC_LEMONSQUEEZY_CREDITS_250_VARIANT_ID="credits-250-variant-id"
```

### Installation Steps

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   # or
   pnpm install
   ```
3. Set up the database:
   ```bash
   npx prisma db push
   # or for initial setup
   npx prisma migrate dev
   ```
4. Generate Prisma client:
   ```bash
   npx prisma generate
   ```
5. Run the development server:
   ```bash
   npm run dev
   # or
   pnpm dev
   ```

The application will be available at http://localhost:3000

### Production Build

To build the application for production:

```bash
npm run build
# or
pnpm build
```

Then start the production server:

```bash
npm start
# or
pnpm start
```

## Development Conventions

### File Structure

- `app/` - Next.js 13+ app directory with routes and pages
- `components/` - React components, organized by feature with UI components in `ui/` subdirectory
- `lib/` - Utility functions, authentication, database, and AI tools
- `hooks/` - Custom React hooks
- `contexts/` - React context providers
- `prisma/` - Database schema and migrations

### Component Organization

- Components are organized by feature in the `components` directory
- Reusable UI components are in `components/ui` and follow shadcn/ui patterns
- Page-specific components are co-located with their respective pages in the `app` directory
- Complex components are broken down into smaller, focused components

### Database Schema

The application uses a comprehensive PostgreSQL schema with Prisma ORM that includes:

- User management with authentication and subscription details
- Chat history and messages for conversation memory
- Image storage tracking
- Email sending history
- Credit management system with history tracking
- Subscription management

### State Management

- Client-side state for UI components uses React hooks (useState, useEffect, etc.)
- Server-side session management through NextAuth.js
- Database state is managed through Prisma ORM

### API Design

- RESTful API routes in the `app/api` directory using Next.js App Router
- Request validation and error handling with proper HTTP status codes
- Authentication required for most endpoints using NextAuth.js session verification
- Comprehensive logging for debugging and monitoring

## Project Architecture

The application follows a modern Next.js architecture with:

1. **Frontend**: Client-side React components with TypeScript
2. **API Layer**: Server-side Next.js API routes handling business logic
3. **Database Layer**: PostgreSQL with Prisma ORM for type-safe database operations
4. **AI Integration**: Google Gemini API for generating email templates
5. **Authentication**: NextAuth.js with Google OAuth provider
6. **File Storage**: Supabase for image uploads
7. **Payment Processing**: LemonSqueezy for subscription billing

## Key Components

### Chat Interface
- Real-time chat interface for describing email templates to the AI
- Shows conversation history and generated templates
- Includes credit balance display and functionality to copy/download templates

### Template Generation
- Core functionality that processes user requests through the Gemini AI
- Includes vector operations for template matching
- Memory system that remembers previous conversations and templates

### User Management
- Authentication and authorization
- Credit system with daily resets
- Subscription management with different plans (Free, Pro, Enterprise)

### Billing System
- Integration with LemonSqueezy for payment processing
- Different subscription tiers with varying credit allocations
- Credit top-up options

## Testing

While no explicit test files were found in the initial exploration, the application architecture supports testing through:
- API route testing for backend functionality
- Component testing for UI elements
- Integration testing for the complete user flow

## Deployment

The application is designed to be deployed on platforms that support Next.js applications (such as Vercel). Key deployment considerations include:
- Environment variable configuration
- Database connection setup
- Google API and other third-party service configurations
- Proper SSL certificate setup for production