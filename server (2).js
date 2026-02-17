// NetworkIQ Backend API Server
// Complete production-ready Node.js + Express + PostgreSQL backend

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3001;

// Database connection
const pool = new Pool({
  user: process.env.DB_USER || 'networkiq_user',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'networkiq_db',
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: '*',  // Allow all origins for local development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Backend is running' });
});

// File upload configuration
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv') {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

// Email configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Subscription tier check middleware
const requireSubscription = (minTier) => {
  return async (req, res, next) => {
    try {
      const result = await pool.query(
        'SELECT subscription_tier FROM users WHERE id = $1',
        [req.user.id]
      );
      
      const tiers = { free: 0, pro: 1, enterprise: 2 };
      const userTier = tiers[result.rows[0].subscription_tier] || 0;
      const requiredTier = tiers[minTier] || 0;
      
      if (userTier < requiredTier) {
        return res.status(403).json({ 
          error: 'Upgrade required',
          required: minTier,
          current: result.rows[0].subscription_tier
        });
      }
      next();
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  };
};

// ==================== AUTH ROUTES ====================

// Register new user
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;
    
    // Validate input
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'All fields required' });
    }
    
    // Check if user exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    
    if (existingUser.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, subscription_tier, created_at)
       VALUES ($1, $2, $3, $4, 'free', NOW())
       RETURNING id, email, first_name, last_name, subscription_tier`,
      [email, hashedPassword, firstName, lastName]
    );
    
    const user = result.rows[0];
    
    // Generate JWT
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    // Send welcome email (optional - only if email is configured)
    if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: email,
          subject: 'Welcome to NetworkIQ',
          html: `<h1>Welcome ${firstName}!</h1><p>Your network monetization journey starts now.</p>`
        });
      } catch (emailError) {
        console.log('Email sending failed (non-critical):', emailError.message);
      }
    }
    
    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        subscriptionTier: user.subscription_tier
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const result = await pool.query(
      `SELECT id, email, password_hash, first_name, last_name, subscription_tier
       FROM users WHERE email = $1`,
      [email]
    );
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const user = result.rows[0];
    
    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Generate JWT
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        subscriptionTier: user.subscription_tier
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, email, first_name, last_name, subscription_tier, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user: result.rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== NETWORK ANALYSIS ROUTES ====================

// Upload and analyze LinkedIn CSV
app.post('/api/network/upload', authenticateToken, upload.single('csv'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'CSV file required' });
    }
    
    const connections = [];
    
    // Parse CSV
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (row) => {
        connections.push({
          firstName: row['First Name'],
          lastName: row['Last Name'],
          company: row['Company'],
          position: row['Position'] || row['Job Title'],
          connectedOn: row['Connected On'],
          email: row['Email Address']
        });
      })
      .on('end', async () => {
        // Delete uploaded file
        fs.unlinkSync(req.file.path);
        
        // Analyze network
        const analysis = analyzeNetwork(connections);
        
        // Save to database
        const networkResult = await pool.query(
          `INSERT INTO networks (user_id, total_connections, network_score, market_value, analysis_data, created_at)
           VALUES ($1, $2, $3, $4, $5, NOW())
           RETURNING id`,
          [
            req.user.id,
            analysis.totalConnections,
            analysis.networkScore,
            analysis.marketValue,
            JSON.stringify(analysis)
          ]
        );
        
        const networkId = networkResult.rows[0].id;
        
        // Save connections
        const connectionInserts = connections.map(conn => {
          const classification = classifyConnection(conn.position, conn.company);
          return pool.query(
            `INSERT INTO connections (network_id, user_id, first_name, last_name, company, position, tier, weight, connected_on)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              networkId,
              req.user.id,
              conn.firstName,
              conn.lastName,
              conn.company,
              conn.position,
              classification.tier,
              classification.weight,
              conn.connectedOn
            ]
          );
        });
        
        await Promise.all(connectionInserts);
        
        res.json({
          networkId,
          analysis
        });
      });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Get network analysis
app.get('/api/network/:networkId', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM networks WHERE id = $1 AND user_id = $2`,
      [req.params.networkId, req.user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Network not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all networks for user
app.get('/api/networks', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, total_connections, network_score, market_value, created_at
       FROM networks WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    
    res.json({ networks: result.rows });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get connections for a network
app.get('/api/network/:networkId/connections', authenticateToken, requireSubscription('pro'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM connections WHERE network_id = $1 AND user_id = $2 ORDER BY weight DESC, last_name`,
      [req.params.networkId, req.user.id]
    );
    
    res.json({ connections: result.rows });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== MARKETPLACE ROUTES ====================

// Get available opportunities
app.get('/api/marketplace/opportunities', authenticateToken, async (req, res) => {
  try {
    // Get user's latest network
    const networkResult = await pool.query(
      `SELECT analysis_data FROM networks WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [req.user.id]
    );
    
    if (networkResult.rows.length === 0) {
      return res.json({ opportunities: [] });
    }
    
    const analysis = networkResult.rows[0].analysis_data;
    
    // Get marketplace opportunities
    const oppResult = await pool.query(
      `SELECT o.*, c.name as company_name, c.logo_url
       FROM opportunities o
       JOIN companies c ON o.company_id = c.id
       WHERE o.status = 'active'
       ORDER BY o.created_at DESC
       LIMIT 20`
    );
    
    // Match opportunities to user's network
    const matchedOpportunities = oppResult.rows.map(opp => {
      const matchScore = calculateOpportunityMatch(analysis, opp);
      return { ...opp, matchScore };
    }).filter(opp => opp.matchScore > 0.3)
      .sort((a, b) => b.matchScore - a.matchScore);
    
    res.json({ opportunities: matchedOpportunities });
  } catch (error) {
    console.error('Opportunities error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Apply to opportunity
app.post('/api/marketplace/opportunities/:id/apply', authenticateToken, requireSubscription('pro'), async (req, res) => {
  try {
    const { message, connections } = req.body;
    
    // Create application
    const result = await pool.query(
      `INSERT INTO opportunity_applications (opportunity_id, user_id, message, connections_offered, status, created_at)
       VALUES ($1, $2, $3, $4, 'pending', NOW())
       RETURNING id`,
      [req.params.id, req.user.id, message, JSON.stringify(connections)]
    );
    
    // Notify opportunity creator
    const oppResult = await pool.query(
      `SELECT o.title, c.contact_email
       FROM opportunities o
       JOIN companies c ON o.company_id = c.id
       WHERE o.id = $1`,
      [req.params.id]
    );
    
    if (oppResult.rows.length > 0) {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: oppResult.rows[0].contact_email,
        subject: `New Application: ${oppResult.rows[0].title}`,
        html: `<p>A new user has applied to your opportunity.</p>`
      });
    }
    
    res.json({ applicationId: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ error: 'Application failed' });
  }
});

// Get user's applications
app.get('/api/marketplace/applications', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*, o.title, o.type, o.compensation, c.name as company_name
       FROM opportunity_applications a
       JOIN opportunities o ON a.opportunity_id = o.id
       JOIN companies c ON o.company_id = c.id
       WHERE a.user_id = $1
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );
    
    res.json({ applications: result.rows });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create new opportunity (for companies)
app.post('/api/marketplace/opportunities', authenticateToken, async (req, res) => {
  try {
    const { title, description, type, compensation, requirements } = req.body;
    
    // Check if user has company account
    const companyResult = await pool.query(
      `SELECT id FROM companies WHERE owner_user_id = $1`,
      [req.user.id]
    );
    
    if (companyResult.rows.length === 0) {
      return res.status(403).json({ error: 'Company account required' });
    }
    
    const result = await pool.query(
      `INSERT INTO opportunities (company_id, title, description, type, compensation, requirements, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'active', NOW())
       RETURNING id`,
      [companyResult.rows[0].id, title, description, type, compensation, JSON.stringify(requirements)]
    );
    
    res.json({ opportunityId: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create opportunity' });
  }
});

// ==================== SUBSCRIPTION & PAYMENT ROUTES ====================

// Get subscription plans
app.get('/api/subscriptions/plans', (req, res) => {
  res.json({
    plans: [
      {
        id: 'free',
        name: 'Free',
        price: 0,
        features: [
          'Basic Network Score',
          'Tier Classification',
          'Up to 100 connections'
        ]
      },
      {
        id: 'pro',
        name: 'Pro',
        price: 49,
        priceId: process.env.STRIPE_PRO_PRICE_ID,
        features: [
          'Full Network Analytics',
          'Growth Recommendations',
          'Marketplace Access',
          'Unlimited Connections',
          'Export Reports',
          'Email Support'
        ]
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        price: 499,
        priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
        features: [
          'Everything in Pro',
          'API Access',
          'Team Features',
          'Custom Integrations',
          'Dedicated Support',
          'White-label Options'
        ]
      }
    ]
  });
});

// Create subscription checkout
app.post('/api/subscriptions/checkout', authenticateToken, async (req, res) => {
  try {
    const { planId } = req.body;
    
    // Get price ID
    const plans = {
      pro: process.env.STRIPE_PRO_PRICE_ID,
      enterprise: process.env.STRIPE_ENTERPRISE_PRICE_ID
    };
    
    if (!plans[planId]) {
      return res.status(400).json({ error: 'Invalid plan' });
    }
    
    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      customer_email: req.user.email,
      payment_method_types: ['card'],
      line_items: [
        {
          price: plans[planId],
          quantity: 1
        }
      ],
      mode: 'subscription',
      success_url: `${process.env.FRONTEND_URL}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/pricing`,
      metadata: {
        userId: req.user.id,
        planId
      }
    });
    
    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ error: 'Checkout failed' });
  }
});

// Stripe webhook
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  
  try {
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
    
    // Handle subscription events
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      
      // Update user subscription
      await pool.query(
        `UPDATE users 
         SET subscription_tier = $1, stripe_customer_id = $2, updated_at = NOW()
         WHERE id = $3`,
        [session.metadata.planId, session.customer, session.metadata.userId]
      );
      
      // Send confirmation email
      const userResult = await pool.query(
        'SELECT email, first_name FROM users WHERE id = $1',
        [session.metadata.userId]
      );
      
      if (userResult.rows.length > 0) {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: userResult.rows[0].email,
          subject: 'Welcome to NetworkIQ Pro!',
          html: `<h1>Welcome ${userResult.rows[0].first_name}!</h1><p>Your subscription is now active.</p>`
        });
      }
    }
    
    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object;
      
      // Downgrade to free
      await pool.query(
        `UPDATE users 
         SET subscription_tier = 'free', updated_at = NOW()
         WHERE stripe_customer_id = $1`,
        [subscription.customer]
      );
    }
    
    res.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(400).send(`Webhook Error: ${error.message}`);
  }
});

// ==================== ANALYTICS & REPORTING ====================

// Get user analytics
app.get('/api/analytics/dashboard', authenticateToken, async (req, res) => {
  try {
    // Network growth over time
    const networksResult = await pool.query(
      `SELECT network_score, market_value, created_at
       FROM networks WHERE user_id = $1 ORDER BY created_at`,
      [req.user.id]
    );
    
    // Application stats
    const appsResult = await pool.query(
      `SELECT COUNT(*) as total, 
              SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) as accepted,
              SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending
       FROM opportunity_applications WHERE user_id = $1`,
      [req.user.id]
    );
    
    // Earnings (simulated for demo)
    const earningsResult = await pool.query(
      `SELECT SUM(amount) as total_earnings
       FROM earnings WHERE user_id = $1`,
      [req.user.id]
    );
    
    res.json({
      networkGrowth: networksResult.rows,
      applications: appsResult.rows[0],
      earnings: earningsResult.rows[0]?.total_earnings || 0
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Export network report (PDF)
app.get('/api/reports/export/:networkId', authenticateToken, requireSubscription('pro'), async (req, res) => {
  try {
    // Get network data
    const result = await pool.query(
      `SELECT * FROM networks WHERE id = $1 AND user_id = $2`,
      [req.params.networkId, req.user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Network not found' });
    }
    
    // Generate PDF report (placeholder - would use PDF library)
    const report = {
      networkId: result.rows[0].id,
      generatedAt: new Date().toISOString(),
      data: result.rows[0].analysis_data
    };
    
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: 'Export failed' });
  }
});

// ==================== HELPER FUNCTIONS ====================

function classifyConnection(title, company) {
  const titleLower = (title || '').toLowerCase();
  
  const cSuiteTitles = ['ceo', 'cto', 'cio', 'cfo', 'coo', 'chief', 'president', 'founder'];
  if (cSuiteTitles.some(t => titleLower.includes(t))) {
    return { tier: 'A', weight: 10 };
  }
  
  const seniorTitles = ['svp', 'vice president', 'vp', 'head of', 'managing director'];
  if (seniorTitles.some(t => titleLower.includes(t))) {
    return { tier: 'B', weight: 5 };
  }
  
  const midTitles = ['director', 'manager', 'lead', 'principal'];
  if (midTitles.some(t => titleLower.includes(t))) {
    return { tier: 'C', weight: 2 };
  }
  
  return { tier: 'D', weight: 0 };
}

function analyzeNetwork(connections) {
  const analyzed = connections.map(conn => {
    const classification = classifyConnection(conn.position, conn.company);
    return { ...conn, ...classification };
  });
  
  const tierCounts = {
    A: analyzed.filter(c => c.tier === 'A').length,
    B: analyzed.filter(c => c.tier === 'B').length,
    C: analyzed.filter(c => c.tier === 'C').length,
    D: analyzed.filter(c => c.tier === 'D').length
  };
  
  const networkScore = (tierCounts.A * 10) + (tierCounts.B * 5) + (tierCounts.C * 2);
  const marketValue = networkScore * 5000;
  
  return {
    totalConnections: connections.length,
    tierCounts,
    networkScore,
    marketValue
  };
}

function calculateOpportunityMatch(networkAnalysis, opportunity) {
  // Simple matching algorithm - can be enhanced with ML
  const tierRequirements = opportunity.requirements?.tiers || {};
  const userTiers = networkAnalysis.tierCounts || {};
  
  let matchScore = 0;
  if (tierRequirements.A && userTiers.A >= tierRequirements.A) matchScore += 0.4;
  if (tierRequirements.B && userTiers.B >= tierRequirements.B) matchScore += 0.3;
  if (tierRequirements.C && userTiers.C >= tierRequirements.C) matchScore += 0.2;
  
  return Math.min(matchScore, 1);
}

// ==================== SERVER START ====================

app.listen(PORT, () => {
  console.log(`NetworkIQ API Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
