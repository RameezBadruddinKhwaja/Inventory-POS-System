# Deployment Guide

## Prerequisites

Before deploying, ensure you have:
- A Supabase account and project
- A Vercel account (for Next.js deployment)
- A hosting service for the AI microservice (Railway, Render, or similar)
- Environment variables configured

## Step 1: Deploy Database

### Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)

2. Run the database schema:
   - Go to SQL Editor in Supabase dashboard
   - Copy contents of `supabase/schema.sql`
   - Execute the SQL

3. (Optional) Add sample data:
   - Run `supabase/seed.sql` for demo data

4. Get your credentials:
   - Project URL: `https://your-project.supabase.co`
   - Anon key: Found in Settings > API
   - Service role key: Found in Settings > API (keep secret!)

## Step 2: Deploy AI Microservice

### Option A: Railway

1. Create account at [railway.app](https://railway.app)
2. Click "New Project" → "Deploy from GitHub repo"
3. Select your repository
4. Set root directory to `ai-service`
5. Add environment variables:
   ```
   AI_API_KEY=your-secret-key
   ```
6. Deploy
7. Copy the public URL (e.g., `https://your-service.railway.app`)

### Option B: Render

1. Create account at [render.com](https://render.com)
2. New Web Service → Connect repository
3. Settings:
   - Root Directory: `ai-service`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Add environment variable:
   ```
   AI_API_KEY=your-secret-key
   ```
5. Deploy
6. Copy the public URL

### Option C: Docker/VPS

```bash
cd ai-service
docker build -t pos-ai .
docker run -d -p 8000:8000 -e AI_API_KEY=your-key pos-ai
```

## Step 3: Deploy Next.js Application

### Vercel (Recommended)

1. Push code to GitHub

2. Go to [vercel.com](https://vercel.com) and import repository

3. Configure project:
   - Framework Preset: Next.js
   - Root Directory: `./`
   - Build Command: `npm run build`
   - Output Directory: `.next`

4. Add environment variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   NEXT_PUBLIC_AI_API_URL=https://your-ai-service.railway.app
   AI_API_KEY=your-ai-secret-key
   NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
   ```

5. Deploy

6. Configure custom domain (optional)

### Alternative: Docker

```bash
docker build -t pos-system .
docker run -p 3000:3000 --env-file .env pos-system
```

### Alternative: VPS/VM

```bash
# Clone repository
git clone https://github.com/your-repo/inventory-pos-system.git
cd inventory-pos-system

# Install dependencies
npm install

# Build
npm run build

# Start with PM2
npm install -g pm2
pm2 start npm --name "pos-system" -- start

# Setup nginx reverse proxy
# Configure SSL with Let's Encrypt
```

## Step 4: Post-Deployment Setup

### Create Admin User

1. Go to Supabase Auth section
2. Create a new user with email/password
3. Copy the user ID
4. Run SQL to create user profile:

```sql
INSERT INTO users (id, email, full_name, role, is_active)
VALUES (
  'user-id-from-auth',
  'admin@example.com',
  'Admin User',
  'admin',
  true
);
```

### Test the Application

1. Visit your deployed URL
2. Login with admin credentials
3. Test key features:
   - POS register
   - Add inventory items
   - Create a sale
   - View reports

### Configure PWA

The app will automatically prompt for installation on supported browsers.

## Step 5: Production Checklist

- [ ] All environment variables configured
- [ ] Database schema deployed
- [ ] Row Level Security policies active
- [ ] Admin user created
- [ ] Sample data loaded (optional)
- [ ] AI service running and accessible
- [ ] SSL/HTTPS enabled
- [ ] Custom domain configured (optional)
- [ ] Backup strategy in place
- [ ] Monitoring setup (Vercel Analytics, Sentry, etc.)
- [ ] Error tracking configured
- [ ] API rate limiting reviewed
- [ ] CORS settings verified
- [ ] Service worker caching tested
- [ ] Offline mode verified
- [ ] Mobile responsiveness tested
- [ ] Performance optimization done

## Monitoring & Maintenance

### Vercel Deployment

- Monitor deployments in Vercel dashboard
- Check Analytics for performance
- Review function logs for errors

### Database

- Monitor Supabase dashboard for:
  - Database size
  - Active connections
  - Slow queries
- Set up automated backups

### AI Service

- Monitor uptime and response times
- Check logs for errors
- Scale resources as needed

## Troubleshooting

### Common Issues

**Build fails on Vercel**
- Check Node version (18+)
- Verify all environment variables
- Review build logs

**Database connection errors**
- Verify Supabase URL and keys
- Check RLS policies
- Ensure user has correct role

**AI service not responding**
- Check if service is running
- Verify API key
- Check CORS settings

**Offline mode not working**
- Verify service worker registration
- Check manifest.json
- Test on HTTPS (required for PWA)

## Scaling

### Database
- Upgrade Supabase plan for more connections
- Add read replicas for heavy read loads
- Implement connection pooling

### Application
- Vercel auto-scales by default
- Add caching layer (Redis) for frequently accessed data
- Implement CDN for static assets

### AI Service
- Scale horizontally with multiple instances
- Add load balancer
- Implement request queuing for high loads

## Security

- Regularly update dependencies: `npm audit fix`
- Rotate API keys periodically
- Monitor for suspicious activity
- Implement rate limiting on API routes
- Regular security audits
- Keep Supabase and all services updated

## Backup Strategy

1. **Database**: Supabase provides daily backups
2. **Code**: Version controlled in Git
3. **Environment variables**: Document securely (1Password, etc.)
4. **Manual exports**: Regular exports of critical data

## Support

For deployment issues:
- Check documentation in `/docs`
- Review GitHub issues
- Contact support team
