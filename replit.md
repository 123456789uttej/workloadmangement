# Overview

This is a comprehensive Hospital Management System built as a full-stack web application. The system allows healthcare facilities to manage patients, doctors, rooms, and generate reports through an intuitive dashboard interface. It features user authentication, real-time data visualization with charts, and complete CRUD operations for all core entities.

The application uses a modern tech stack with React/TypeScript frontend, Express.js backend, PostgreSQL database with Drizzle ORM, and is styled with Tailwind CSS and shadcn/ui components. The system is designed to streamline hospital operations by providing centralized management of patient records, doctor assignments, room allocations, and comprehensive reporting capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client-side is built with React 18 using TypeScript and follows a component-based architecture. The application uses Wouter for client-side routing and TanStack Query for efficient server state management and caching. The UI is constructed with shadcn/ui components built on top of Radix UI primitives, providing accessible and consistent design patterns.

Key frontend decisions:
- **State Management**: TanStack Query handles server state while React's built-in state manages local component state
- **Styling**: Tailwind CSS with CSS custom properties for theming, allowing for consistent design tokens
- **Component Library**: shadcn/ui provides pre-built, customizable components reducing development time
- **Animations**: Framer Motion adds smooth transitions and micro-interactions enhancing user experience
- **Forms**: React Hook Form with Zod validation ensures type-safe form handling

## Backend Architecture
The server follows a RESTful API design using Express.js with TypeScript. Authentication is implemented using Passport.js with local strategy and express-session for session management. The architecture separates concerns through dedicated modules for authentication, routing, storage, and configuration.

Key backend decisions:
- **API Design**: RESTful endpoints following conventional HTTP methods and status codes
- **Authentication**: Session-based authentication with secure password hashing using Node.js crypto module
- **Middleware**: Express middleware for request logging, JSON parsing, and error handling
- **Error Handling**: Centralized error handling with consistent error response format
- **Development**: Hot reloading with Vite integration for efficient development workflow

## Database Design
The system uses PostgreSQL with Drizzle ORM for type-safe database operations. The schema defines four main entities: users, patients, doctors, and rooms with appropriate foreign key relationships. Drizzle provides compile-time type checking and automatic migration generation.

Database architecture:
- **Users**: Authentication and authorization with hashed passwords
- **Patients**: Core patient information with condition tracking and doctor assignments
- **Doctors**: Healthcare provider profiles with specialization and experience
- **Rooms**: Hospital room management with occupancy status and patient assignments
- **Relationships**: Foreign keys maintain data integrity between patients, doctors, and rooms

## Session Management
The application uses in-memory session storage for development with PostgreSQL session store capability for production. Sessions are configured with secure settings including HTTPS-only cookies in production and proper session timeout handling.

# External Dependencies

## Database
- **PostgreSQL**: Primary database using Neon serverless PostgreSQL for cloud deployment
- **Drizzle ORM**: Type-safe database operations with automatic migration support
- **connect-pg-simple**: PostgreSQL session store for production session persistence

## Authentication
- **Passport.js**: Flexible authentication middleware with local strategy implementation
- **express-session**: Secure session management with configurable storage backends

## UI Framework
- **shadcn/ui**: Comprehensive component library built on Radix UI primitives
- **Radix UI**: Unstyled, accessible components for complex UI patterns
- **Tailwind CSS**: Utility-first CSS framework for rapid UI development
- **Lucide React**: Consistent icon library with extensive icon set

## Data Visualization
- **Recharts**: React charting library for dashboard analytics and reports
- **Chart.js integration**: Additional charting capabilities for complex data visualization

## Development Tools
- **Vite**: Fast build tool with Hot Module Replacement for development
- **TypeScript**: Type safety across frontend and backend codebases
- **ESBuild**: Fast JavaScript bundler for production builds
- **Replit Integration**: Development environment plugins for enhanced Replit experience