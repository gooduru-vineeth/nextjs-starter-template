# Next.js Starter Template

A minimal starter template with Next.js 16, Shadcn UI, Tailwind CSS, and JWT authentication.

## Quick Start

```bash
# Clone with your project name
git clone <this-repo-url> my-app
cd my-app

# Remove git history and start fresh
rm -rf .git
git init

# Install dependencies
npm install

# Set up environment
cp .env.example .env.local
# Edit .env.local with your DATABASE_URL and JWT_SECRET

# Run database migrations
npx drizzle-kit generate
npx drizzle-kit push

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## What's Included

- **Next.js 16** with App Router
- **Shadcn UI** components (50+ ready-to-use)
- **Tailwind CSS v4** for styling
- **PostgreSQL + Drizzle ORM** for database
- **JWT Authentication** with email/password
- **Dark/Light theme** support
- **Command palette** (Cmd+K)
- **TypeScript** configured
- **ESLint + Prettier + Husky** for code quality

## Environment Variables

```env
# Required
DATABASE_URL=postgresql://user:password@localhost:5432/mydb
JWT_SECRET=generate-with-openssl-rand-base64-32

# Optional
JWT_EXPIRES_IN=7d
```

## Project Structure

```
src/
├── app/                  # Pages and API routes
│   ├── auth/            # Login/Register pages
│   ├── dashboard/       # Protected pages
│   └── api/auth/        # Auth endpoints
├── components/
│   ├── ui/              # Shadcn components
│   └── layout/          # Layout components
├── lib/
│   ├── auth/            # JWT, password, session
│   └── db/              # Drizzle config & schema
├── hooks/               # Custom hooks
└── store/               # Zustand stores
```

## Adding New Pages

1. Create a new folder in `src/app/dashboard/`
2. Add `page.tsx` with your content
3. Update `src/config/nav-config.ts` to add navigation

## Scripts

```bash
npm run dev       # Development
npm run build     # Production build
npm run lint      # Lint code
npm run format    # Format code
```

## License

MIT
