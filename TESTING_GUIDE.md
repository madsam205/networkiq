# Local Testing Guide - NetworkIQ

## Prerequisites Check

Before you start, make sure you have:

- [ ] **Docker Desktop installed** and running
  - Mac: https://docs.docker.com/desktop/install/mac-install/
  - Windows: https://docs.docker.com/desktop/install/windows-install/
  - Linux: https://docs.docker.com/engine/install/

- [ ] **Terminal/Command Line** access
  - Mac: Terminal app
  - Windows: PowerShell or Command Prompt
  - Linux: Any terminal

- [ ] **Web Browser** (Chrome, Firefox, Safari, or Edge)

- [ ] **4GB RAM available** (check your system resources)

---

## Option 1: Automated Setup (Easiest - 5 minutes)

### Step 1: Open Terminal and Navigate to Project

```bash
# Navigate to the project folder
cd /mnt/user-data/outputs/networkiq-platform

# Make the test script executable (Mac/Linux)
chmod +x test-local.sh

# Run the automated setup
./test-local.sh
```

**For Windows PowerShell:**
```powershell
cd C:\path\to\networkiq-platform
docker-compose up -d
```

That's it! The script will:
- ✅ Check Docker is installed
- ✅ Create environment variables
- ✅ Start all services
- ✅ Verify everything is running

**Wait for the success message, then skip to "Testing the Application" below.**

---

## Option 2: Manual Setup (10 minutes)

### Step 1: Navigate to Project Directory

```bash
cd /mnt/user-data/outputs/networkiq-platform
```

### Step 2: Create Environment File

```bash
# Copy the example environment file
cp backend/.env.example backend/.env
```

### Step 3: Edit Environment Variables (Optional but Recommended)

Open `backend/.env` in a text editor and update:

```bash
# Generate a random string for JWT_SECRET (or use this one for testing)
JWT_SECRET=test_jwt_secret_change_in_production_xyz123

# Database password (can keep default for local testing)
DB_PASSWORD=secure_password_change_me

# Email (not required for basic testing)
EMAIL_USER=test@example.com
EMAIL_PASSWORD=test_password
```

**For full functionality, add Stripe keys (optional for now):**
```bash
# Get from https://dashboard.stripe.com/test/apikeys
STRIPE_SECRET_KEY=sk_test_your_key_here
STRIPE_PRO_PRICE_ID=price_your_pro_id
STRIPE_ENTERPRISE_PRICE_ID=price_your_enterprise_id
```

### Step 4: Start Docker Containers

```bash
docker-compose up -d
```

This will download images and start:
- PostgreSQL database
- Redis cache
- Backend API server
- Frontend React app

**First run takes 2-5 minutes to download images.**

### Step 5: Verify Services Are Running

```bash
# Check all containers are up
docker-compose ps
```

You should see:
```
NAME                   STATUS
networkiq-backend      Up
networkiq-postgres     Up (healthy)
networkiq-redis        Up (healthy)
networkiq-frontend     Up
```

### Step 6: Check Logs (If Any Issues)

```bash
# View all logs
docker-compose logs

# View backend logs only
docker-compose logs backend

# Follow logs in real-time
docker-compose logs -f
```

---

## Testing the Application

### 1. Access the Frontend

Open your browser and go to:
```
http://localhost:3000
```

You should see the NetworkIQ landing page with:
- "Turn Your LinkedIn Network Into Revenue" heading
- Sign In button
- Three value proposition icons

### 2. Create an Account

1. Click **"Sign In"** button (top right)
2. Click **"Sign up"** link at the bottom
3. Fill in the form:
   - First Name: `Test`
   - Last Name: `User`
   - Email: `test@example.com`
   - Password: `password123`
4. Click **"Create Account"**

You should be logged in and redirected to the upload page.

### 3. Test with Sample Data (Quickest)

1. Click the **"Load Sample"** button
2. Wait 2 seconds for processing
3. You'll see your Network Analysis Dashboard with:
   - Network Equity Score: ~1,247
   - Estimated Market Value: ~$6.2M
   - Total Connections: 30
   - Engagement Rate: ~34%

### 4. Test with Real CSV Upload

1. Download the sample CSV:
   - File is at: `sample-data/sample-linkedin-connections.csv`
   - Or use your own LinkedIn export

2. Click **"Choose File"** button
3. Select the CSV file
4. Click to upload
5. Wait for analysis (5-10 seconds)

### 5. Explore All Features

**Dashboard Tab:**
- View network score and metrics
- See tier distribution (A/B/C/D)
- Check industry breakdown
- Network health indicators

**Opportunities Tab:**
- Browse monetization opportunities
- See matched opportunities based on your network
- Apply to opportunities (Pro feature)

**Growth Tab:**
- AI-powered recommendations
- Activation strategies
- Industry diversification tips
- Rising stars to cultivate

**Network Tab:**
- Detailed connection list
- Filter by tier and industry
- View individual connection details

### 6. Test Upgrade Flow (with Stripe keys)

1. Click **"Upgrade"** button
2. Select Pro or Enterprise plan
3. You'll be redirected to Stripe checkout
4. Use test card: `4242 4242 4242 4242`
5. Complete checkout
6. Redirected back with Pro access

---

## Verification Checklist

After setup, verify these work:

- [ ] Frontend loads at http://localhost:3000
- [ ] Can create new account
- [ ] Can log in with created account
- [ ] Sample data loads and shows dashboard
- [ ] Can upload CSV file
- [ ] Network score calculates correctly
- [ ] All tabs are accessible
- [ ] Charts and visualizations render
- [ ] Can log out and log back in
- [ ] Data persists after logout

---

## Testing Different Features

### Test Network Scoring

Create test CSVs with different profiles:

**High-Value Network (should get 2000+ score):**
- 50 C-Suite connections
- 30 VPs
- 20 Directors

**Medium Network (800-1200 score):**
- 10 C-Suite
- 30 VPs
- 50 Directors

**Low Network (200-500 score):**
- 5 C-Suite
- 10 VPs
- 100 Directors

### Test User Flows

1. **New User Onboarding:**
   - Sign up → Upload → See score → Explore features

2. **Returning User:**
   - Log in → View saved analysis → Upload new network

3. **Upgrade Flow:**
   - Free user → Click upgrade → See pricing → (Test checkout with Stripe)

4. **Marketplace:**
   - Browse opportunities → Apply → Track applications

---

## Common Issues & Solutions

### Issue: "Cannot connect to Docker"
**Solution:**
```bash
# Make sure Docker Desktop is running
# Mac: Open Docker Desktop app
# Windows: Open Docker Desktop
# Linux: sudo systemctl start docker
```

### Issue: "Port 3000 already in use"
**Solution:**
```bash
# Find and kill the process using port 3000
# Mac/Linux:
lsof -ti:3000 | xargs kill -9

# Or change the port in docker-compose.yml
ports:
  - "3001:3000"  # Access at localhost:3001
```

### Issue: "Database connection failed"
**Solution:**
```bash
# Wait 30 seconds for PostgreSQL to initialize
docker-compose logs postgres

# If still failing, restart containers
docker-compose restart postgres backend

# Or reset everything
docker-compose down -v
docker-compose up -d
```

### Issue: "Frontend shows blank page"
**Solution:**
```bash
# Check if backend is accessible
curl http://localhost:3001/health

# Check frontend logs
docker-compose logs frontend

# Rebuild frontend
docker-compose up -d --build frontend
```

### Issue: "CSV upload not working"
**Solution:**
- Verify CSV has correct columns (First Name, Last Name, Company, Position)
- Check file size is under 10MB
- Ensure backend is running: `docker-compose logs backend`
- Check browser console for errors (F12 → Console tab)

### Issue: "Stripe checkout not working"
**Solution:**
- Add Stripe keys to backend/.env
- Restart backend: `docker-compose restart backend`
- Check Stripe dashboard for webhook logs

---

## Performance Testing

### Load Test the API

```bash
# Test authentication endpoint
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Test network analysis (replace TOKEN)
curl -X GET http://localhost:3001/api/networks \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Test Database Performance

```bash
# Connect to database
docker-compose exec postgres psql -U networkiq_user -d networkiq_db

# Check number of connections
SELECT count(*) FROM pg_stat_activity;

# Check table sizes
SELECT pg_size_pretty(pg_total_relation_size('users'));
SELECT pg_size_pretty(pg_total_relation_size('connections'));

# Exit
\q
```

---

## Data Inspection

### View Database Records

```bash
# Connect to database
docker-compose exec postgres psql -U networkiq_user -d networkiq_db

# View users
SELECT id, email, subscription_tier, created_at FROM users;

# View networks
SELECT id, user_id, network_score, market_value, created_at FROM networks;

# View connections
SELECT first_name, last_name, company, position, tier, weight FROM connections LIMIT 10;

# View opportunities
SELECT title, company_id, type, compensation_amount FROM opportunities;

# Exit
\q
```

### View Application Logs

```bash
# All logs
docker-compose logs

# Last 100 lines
docker-compose logs --tail=100

# Real-time logs
docker-compose logs -f

# Specific service
docker-compose logs backend -f
docker-compose logs postgres
docker-compose logs redis
```

---

## Stopping and Restarting

### Stop Services (Keeps Data)
```bash
docker-compose stop
```

### Start Again
```bash
docker-compose start
```

### Restart After Code Changes
```bash
# Restart specific service
docker-compose restart backend

# Rebuild and restart
docker-compose up -d --build
```

### Complete Shutdown (Keeps Data)
```bash
docker-compose down
```

### Reset Everything (Deletes All Data)
```bash
docker-compose down -v
docker-compose up -d
```

---

## Next Steps After Testing

Once everything works locally:

1. **Deploy to Production**
   - See DEPLOYMENT.md for full guide
   - Choose AWS, Railway, or Vercel+Railway

2. **Set Up Stripe**
   - Create products and pricing
   - Configure webhooks
   - Test checkout flow

3. **Invite Beta Users**
   - Send app link to 10-20 people
   - Collect feedback
   - Fix issues

4. **Launch Marketing**
   - Product Hunt
   - LinkedIn content
   - Paid ads

---

## Getting Help

**Check Documentation:**
- QUICKSTART.md - Quick reference
- DEPLOYMENT.md - Production setup
- BUSINESS_PLAN.md - Strategy and marketing
- README.md - Feature overview

**Common Commands:**
```bash
# View running containers
docker-compose ps

# View logs
docker-compose logs -f

# Restart everything
docker-compose restart

# Stop everything
docker-compose down

# Start fresh
docker-compose down -v && docker-compose up -d
```

**Still stuck?** Check logs:
```bash
docker-compose logs backend | tail -50
docker-compose logs frontend | tail -50
```

---

## Success! What Now?

If everything is working:

✅ You have a working LinkedIn network monetization platform
✅ You can create accounts and analyze networks  
✅ You can see the monetization marketplace
✅ You understand the user flow

**Next steps:**
1. Test with your real LinkedIn data
2. Invite 5 friends to try it
3. Collect feedback on UX
4. Deploy to production (see DEPLOYMENT.md)
5. Set up Stripe for real payments
6. Start marketing and getting users

**Your MVP is ready to launch! 🚀**
