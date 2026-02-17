# NetworkIQ Platform - Complete Deployment Guide

## Overview
NetworkIQ is a full-stack SaaS platform for LinkedIn network monetization with:
- Node.js/Express backend with PostgreSQL
- React frontend
- Stripe payment integration
- Marketplace for monetization opportunities
- Complete authentication and authorization

## 📋 Prerequisites

### Required Services:
1. **Stripe Account** - For payment processing
2. **Email Service** - Gmail or SendGrid for transactional emails
3. **Domain Name** - For production deployment
4. **SSL Certificate** - Let's Encrypt (free) or paid

### System Requirements:
- Docker & Docker Compose
- Node.js 18+ (for local development)
- PostgreSQL 15+ (or use Docker)
- 2GB RAM minimum (4GB recommended)

## 🚀 Quick Start (Local Development)

### 1. Clone and Setup

```bash
cd networkiq-platform

# Copy environment variables
cp backend/.env.example backend/.env

# Edit .env with your credentials
nano backend/.env
```

### 2. Configure Environment Variables

Edit `backend/.env`:

```bash
# Generate JWT secret: openssl rand -base64 32
JWT_SECRET=your_generated_jwt_secret_here

# Stripe keys (get from https://dashboard.stripe.com)
STRIPE_SECRET_KEY=sk_test_your_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
STRIPE_PRO_PRICE_ID=price_your_pro_id
STRIPE_ENTERPRISE_PRICE_ID=price_your_enterprise_id

# Email (Gmail example)
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your_app_password

# Database (auto-configured for Docker)
DB_PASSWORD=change_this_secure_password
```

### 3. Start with Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Check status
docker-compose ps
```

### 4. Initialize Database

```bash
# Database is auto-initialized from schema.sql
# Verify tables exist:
docker-compose exec postgres psql -U networkiq_user -d networkiq_db -c "\dt"
```

### 5. Access Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Database: localhost:5432

## 🏗️ Manual Setup (Without Docker)

### Backend Setup:

```bash
cd backend

# Install dependencies
npm install

# Setup PostgreSQL database
createdb networkiq_db
psql -d networkiq_db -f ../database/schema.sql

# Start server
npm start
```

### Frontend Setup:

```bash
cd frontend

# Install dependencies
npm install

# Create .env
echo "REACT_APP_API_URL=http://localhost:3001/api" > .env

# Start development server
npm start
```

## 💳 Stripe Configuration

### 1. Create Products and Prices

Go to Stripe Dashboard → Products:

**Pro Plan:**
- Name: "NetworkIQ Pro"
- Price: $49/month
- Billing: Recurring
- Copy Price ID → `STRIPE_PRO_PRICE_ID`

**Enterprise Plan:**
- Name: "NetworkIQ Enterprise"
- Price: $499/month
- Billing: Recurring
- Copy Price ID → `STRIPE_ENTERPRISE_PRICE_ID`

### 2. Setup Webhook

1. Go to Stripe Dashboard → Developers → Webhooks
2. Add endpoint: `https://your-domain.com/api/webhooks/stripe`
3. Select events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.deleted`
   - `customer.subscription.updated`
4. Copy Signing Secret → `STRIPE_WEBHOOK_SECRET`

### 3. Test Payments

Use Stripe test card:
- Card: 4242 4242 4242 4242
- Expiry: Any future date
- CVC: Any 3 digits
- ZIP: Any 5 digits

## 🌐 Production Deployment

### Option 1: AWS EC2 + RDS

#### 1. Launch EC2 Instance

```bash
# Ubuntu 22.04 LTS
# t3.medium (2 vCPU, 4GB RAM) minimum
# Security Groups: 80, 443, 22

# SSH into instance
ssh ubuntu@your-ec2-ip
```

#### 2. Install Docker

```bash
sudo apt update
sudo apt install -y docker.io docker-compose
sudo usermod -aG docker ubuntu
```

#### 3. Setup SSL with Let's Encrypt

```bash
sudo apt install certbot
sudo certbot certonly --standalone -d your-domain.com
```

#### 4. Deploy Application

```bash
git clone your-repo
cd networkiq-platform

# Setup production .env
cp backend/.env.example backend/.env
nano backend/.env  # Add production values

# Start with production profile
docker-compose --profile production up -d
```

#### 5. Configure RDS (Recommended)

Instead of Docker PostgreSQL:

```bash
# Update .env
DB_HOST=your-rds-endpoint.rds.amazonaws.com
DB_PORT=5432
DB_NAME=networkiq_db
DB_USER=admin
DB_PASSWORD=your_rds_password

# Import schema to RDS
psql -h your-rds-endpoint.rds.amazonaws.com -U admin -d networkiq_db -f database/schema.sql
```

### Option 2: Vercel (Frontend) + Railway (Backend)

#### Frontend on Vercel:

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy frontend
cd frontend
vercel

# Set environment variables in Vercel dashboard
REACT_APP_API_URL=https://your-backend.railway.app/api
```

#### Backend on Railway:

1. Go to railway.app
2. New Project → Deploy from GitHub
3. Select `networkiq-platform/backend`
4. Add PostgreSQL plugin
5. Set environment variables
6. Deploy

### Option 3: DigitalOcean App Platform

```bash
# Create app.yaml
doctl apps create --spec deployment/digitalocean-app.yaml
```

## 📊 Database Migrations

### Create New Migration:

```bash
cd backend

# Create migration file
cat > migrations/002_add_feature.sql << EOF
-- Add new column
ALTER TABLE users ADD COLUMN new_field VARCHAR(255);
EOF

# Run migration
npm run db:migrate
```

### Backup Database:

```bash
# Local backup
docker-compose exec postgres pg_dump -U networkiq_user networkiq_db > backup.sql

# Restore
docker-compose exec -T postgres psql -U networkiq_user networkiq_db < backup.sql
```

## 🔒 Security Checklist

- [ ] Change all default passwords
- [ ] Generate strong JWT secret (32+ characters)
- [ ] Enable HTTPS with valid SSL certificate
- [ ] Configure CORS properly
- [ ] Set up rate limiting
- [ ] Enable Stripe webhook signature verification
- [ ] Regular database backups
- [ ] Monitor error logs (Sentry)
- [ ] Use environment variables for secrets
- [ ] Enable PostgreSQL SSL connections
- [ ] Set up firewall rules
- [ ] Regular security updates

## 📈 Monitoring & Maintenance

### Application Logs:

```bash
# Docker logs
docker-compose logs -f backend
docker-compose logs -f postgres

# Production logs
tail -f /var/log/networkiq/backend.log
```

### Database Monitoring:

```bash
# Connection count
docker-compose exec postgres psql -U networkiq_user -d networkiq_db -c "SELECT count(*) FROM pg_stat_activity;"

# Database size
docker-compose exec postgres psql -U networkiq_user -d networkiq_db -c "SELECT pg_size_pretty(pg_database_size('networkiq_db'));"
```

### Performance Optimization:

```bash
# Add database indexes for slow queries
CREATE INDEX idx_custom ON table_name(column_name);

# Enable query caching with Redis
# Already configured in docker-compose.yml
```

## 🧪 Testing

### Backend Tests:

```bash
cd backend
npm test

# Run specific test
npm test -- auth.test.js

# Coverage report
npm test -- --coverage
```

### Frontend Tests:

```bash
cd frontend
npm test

# E2E tests
npm run test:e2e
```

## 🔄 Updates & Maintenance

### Update Application:

```bash
git pull
docker-compose down
docker-compose build
docker-compose up -d
```

### Database Maintenance:

```bash
# Vacuum database
docker-compose exec postgres psql -U networkiq_user -d networkiq_db -c "VACUUM ANALYZE;"

# Reindex
docker-compose exec postgres psql -U networkiq_user -d networkiq_db -c "REINDEX DATABASE networkiq_db;"
```

## 💰 Cost Estimates

### AWS Deployment:
- EC2 t3.medium: $30/month
- RDS db.t3.micro: $15/month
- Load Balancer: $18/month
- CloudFront CDN: $10-50/month
- **Total: ~$75-115/month**

### Vercel + Railway:
- Vercel Pro: $20/month
- Railway Pro: $20/month + usage
- **Total: ~$50-80/month**

### Revenue Potential:
- 100 Pro users ($49): $4,900/month
- 10 Enterprise users ($499): $4,990/month
- Marketplace fees (15%): $1,000-5,000/month
- **Potential MRR: $10,000-15,000**

## 🐛 Troubleshooting

### Database Connection Failed:
```bash
# Check PostgreSQL is running
docker-compose ps postgres

# Check credentials
docker-compose exec postgres psql -U networkiq_user -d networkiq_db

# Reset database
docker-compose down -v
docker-compose up -d
```

### Stripe Webhook Issues:
```bash
# Test webhook locally with Stripe CLI
stripe listen --forward-to localhost:3001/api/webhooks/stripe
stripe trigger checkout.session.completed
```

### Email Not Sending:
```bash
# Gmail: Enable "Less secure app access"
# Or use App Password
# Test: node -e "require('./backend/server.js')"
```

## 📞 Support & Resources

- Documentation: https://docs.networkiq.com
- API Reference: https://api.networkiq.com/docs
- Stripe Docs: https://stripe.com/docs
- PostgreSQL: https://www.postgresql.org/docs/

## 🎯 Next Steps

1. **Launch MVP**: Deploy with Docker Compose
2. **Get Users**: Offer free trials, run LinkedIn ads
3. **Iterate**: Add features based on user feedback
4. **Scale**: Move to managed services (RDS, Redis Cloud)
5. **Expand**: Add API access, white-label options

---

## Quick Commands Reference

```bash
# Start everything
docker-compose up -d

# Stop everything
docker-compose down

# View logs
docker-compose logs -f

# Restart backend
docker-compose restart backend

# Database backup
docker-compose exec postgres pg_dump -U networkiq_user networkiq_db > backup.sql

# Run migrations
docker-compose exec backend npm run db:migrate

# Check health
curl http://localhost:3001/health
```

---

**Built with ❤️ for monetizing professional networks**
