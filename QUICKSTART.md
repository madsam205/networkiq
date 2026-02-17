# NetworkIQ - Quick Start Guide

## 🚀 Get Running in 10 Minutes

### Prerequisites
- Docker installed
- Terminal/command line access
- Text editor

### Step 1: Navigate to Project (30 seconds)
```bash
cd /mnt/user-data/outputs/networkiq-platform
```

### Step 2: Configure Environment (3 minutes)
```bash
# Copy environment template
cp backend/.env.example backend/.env

# Edit the file
nano backend/.env
```

**Minimum required changes:**
```bash
# Generate a random JWT secret
JWT_SECRET=change_this_to_random_32_character_string

# For testing, these can stay as is
DB_PASSWORD=test_password
EMAIL_USER=test@example.com
EMAIL_PASSWORD=test_password
```

**For Stripe (optional for testing):**
```bash
# Get from dashboard.stripe.com/test/apikeys
STRIPE_SECRET_KEY=sk_test_your_key_here
```

Save and exit (Ctrl+X, Y, Enter)

### Step 3: Start Everything (2 minutes)
```bash
docker-compose up -d
```

This will:
- Start PostgreSQL database
- Start Redis
- Start backend API server
- Start frontend React app
- Initialize database tables

### Step 4: Verify It's Running (1 minute)
```bash
# Check all services are up
docker-compose ps

# Check backend logs
docker-compose logs backend
```

You should see:
```
backend    | NetworkIQ API Server running on port 3001
postgres   | database system is ready to accept connections
```

### Step 5: Access the Application (30 seconds)
Open your browser:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001

### Step 6: Create First User (2 minutes)

1. Click "Sign In" button
2. Click "Sign up" link
3. Enter:
   - First Name: Test
   - Last Name: User
   - Email: test@example.com
   - Password: password123
4. Click "Create Account"

### Step 7: Test with Sample Data (1 minute)

1. Click "Load Sample" button
2. See your Network Equity Score calculated
3. Browse through the tabs:
   - Dashboard
   - Opportunities
   - Growth
   - Network

**Congratulations! NetworkIQ is running! 🎉**

---

## Common Commands

### Stop all services:
```bash
docker-compose down
```

### Restart after changes:
```bash
docker-compose restart backend
```

### View logs:
```bash
docker-compose logs -f backend
docker-compose logs -f postgres
```

### Reset everything (fresh start):
```bash
docker-compose down -v  # Warning: deletes all data
docker-compose up -d
```

### Access database directly:
```bash
docker-compose exec postgres psql -U networkiq_user -d networkiq_db
```

---

## Next Steps

Now that it's running locally:

### 1. Test Core Features ✓
- Upload a real LinkedIn CSV
- Browse opportunities
- Try upgrading (with test Stripe keys)

### 2. Customize for Your Use
- Edit company opportunities in database
- Modify scoring weights in backend/server.js
- Customize frontend colors/branding

### 3. Deploy to Production
See `DEPLOYMENT.md` for:
- AWS deployment
- Railway deployment
- Vercel + Railway split

### 4. Set Up Stripe
1. Create account at stripe.com
2. Create products ($49 Pro, $499 Enterprise)
3. Add Price IDs to .env
4. Configure webhooks

### 5. Launch Marketing
- Create LinkedIn content
- Launch on Product Hunt
- Start paid ads campaign

---

## Troubleshooting

### "Cannot connect to database"
```bash
# Wait 30 seconds for PostgreSQL to initialize
docker-compose logs postgres

# If still failing, restart
docker-compose restart postgres
```

### "Port 3000 already in use"
```bash
# Change frontend port in docker-compose.yml
ports:
  - "3001:3000"  # Now access at localhost:3001
```

### "Permission denied" errors
```bash
sudo chown -R $USER:$USER .
```

### Frontend shows blank page
```bash
# Check if backend is accessible
curl http://localhost:3001/health

# Check frontend logs
docker-compose logs frontend
```

---

## File Upload Format

Your LinkedIn CSV should have these columns:
- First Name
- Last Name
- Company
- Position (or Job Title)
- Connected On
- Email Address (optional)

Export from: LinkedIn → Settings → Data Privacy → Get a copy of your data → Connections

---

## Support

- Full docs: See `DEPLOYMENT.md`
- Business plan: See `BUSINESS_PLAN.md`
- Technical details: See `README.md`

---

**You're all set! Start building your network monetization empire! 💪**
