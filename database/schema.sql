-- NetworkIQ Database Schema
-- PostgreSQL Database Structure

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==================== USERS TABLE ====================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    subscription_tier VARCHAR(20) DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'enterprise')),
    stripe_customer_id VARCHAR(255),
    linkedin_profile_url TEXT,
    profile_image_url TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_subscription ON users(subscription_tier);

-- ==================== NETWORKS TABLE ====================
CREATE TABLE networks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) DEFAULT 'My Network',
    total_connections INTEGER NOT NULL,
    network_score INTEGER NOT NULL,
    activated_score INTEGER,
    market_value DECIMAL(15, 2) NOT NULL,
    unrealized_value DECIMAL(15, 2),
    engagement_rate DECIMAL(5, 2),
    top_industry VARCHAR(100),
    industry_concentration DECIMAL(5, 2),
    analysis_data JSONB, -- Full analysis object
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_networks_user ON networks(user_id);
CREATE INDEX idx_networks_score ON networks(network_score DESC);
CREATE INDEX idx_networks_created ON networks(created_at DESC);

-- ==================== CONNECTIONS TABLE ====================
CREATE TABLE connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    network_id UUID NOT NULL REFERENCES networks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    company VARCHAR(255),
    position VARCHAR(255),
    tier CHAR(1) CHECK (tier IN ('A', 'B', 'C', 'D')),
    weight INTEGER,
    industry VARCHAR(100),
    email VARCHAR(255),
    linkedin_url TEXT,
    connected_on DATE,
    days_since_connection INTEGER,
    is_active BOOLEAN DEFAULT false,
    last_interaction DATE,
    notes TEXT,
    tags TEXT[], -- Array of tags
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_connections_network ON connections(network_id);
CREATE INDEX idx_connections_user ON connections(user_id);
CREATE INDEX idx_connections_tier ON connections(tier);
CREATE INDEX idx_connections_company ON connections(company);

-- ==================== COMPANIES TABLE ====================
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    logo_url TEXT,
    website VARCHAR(255),
    industry VARCHAR(100),
    description TEXT,
    contact_email VARCHAR(255),
    owner_user_id UUID REFERENCES users(id),
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_companies_name ON companies(name);
CREATE INDEX idx_companies_owner ON companies(owner_user_id);

-- ==================== OPPORTUNITIES TABLE ====================
CREATE TABLE opportunities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    type VARCHAR(50) CHECK (type IN ('expert_network', 'executive_search', 'advisory', 'deal_flow', 'consulting')),
    compensation_type VARCHAR(50) CHECK (compensation_type IN ('per_call', 'success_fee', 'retainer', 'equity', 'commission')),
    compensation_amount DECIMAL(15, 2),
    compensation_description TEXT,
    requirements JSONB, -- Tier requirements, industry, etc.
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'paused', 'closed', 'filled')),
    applications_count INTEGER DEFAULT 0,
    views_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP,
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_opportunities_company ON opportunities(company_id);
CREATE INDEX idx_opportunities_type ON opportunities(type);
CREATE INDEX idx_opportunities_status ON opportunities(status);
CREATE INDEX idx_opportunities_created ON opportunities(created_at DESC);

-- ==================== OPPORTUNITY APPLICATIONS TABLE ====================
CREATE TABLE opportunity_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    opportunity_id UUID NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT,
    connections_offered JSONB, -- Array of connection details
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'accepted', 'rejected', 'withdrawn')),
    company_notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    reviewed_at TIMESTAMP
);

CREATE INDEX idx_applications_opportunity ON opportunity_applications(opportunity_id);
CREATE INDEX idx_applications_user ON opportunity_applications(user_id);
CREATE INDEX idx_applications_status ON opportunity_applications(status);

-- ==================== EARNINGS TABLE ====================
CREATE TABLE earnings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    opportunity_id UUID REFERENCES opportunities(id),
    application_id UUID REFERENCES opportunity_applications(id),
    amount DECIMAL(15, 2) NOT NULL,
    type VARCHAR(50) CHECK (type IN ('expert_call', 'placement_fee', 'advisory_fee', 'referral_bonus', 'commission')),
    description TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'paid', 'cancelled')),
    paid_at TIMESTAMP,
    stripe_payment_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_earnings_user ON earnings(user_id);
CREATE INDEX idx_earnings_status ON earnings(status);
CREATE INDEX idx_earnings_created ON earnings(created_at DESC);

-- ==================== SUBSCRIPTIONS TABLE ====================
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stripe_subscription_id VARCHAR(255) UNIQUE,
    plan_id VARCHAR(50) NOT NULL,
    status VARCHAR(20) CHECK (status IN ('active', 'cancelled', 'past_due', 'trialing')),
    current_period_start TIMESTAMP,
    current_period_end TIMESTAMP,
    cancel_at_period_end BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe ON subscriptions(stripe_subscription_id);

-- ==================== PAYMENT TRANSACTIONS TABLE ====================
CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    stripe_payment_intent_id VARCHAR(255),
    amount DECIMAL(15, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(20) CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
    description TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_transactions_user ON payment_transactions(user_id);
CREATE INDEX idx_transactions_status ON payment_transactions(status);

-- ==================== ACTIVITY LOG TABLE ====================
CREATE TABLE activity_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id UUID,
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_activity_user ON activity_log(user_id);
CREATE INDEX idx_activity_action ON activity_log(action);
CREATE INDEX idx_activity_created ON activity_log(created_at DESC);

-- ==================== REFERRALS TABLE ====================
CREATE TABLE referrals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    referrer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    referred_email VARCHAR(255) NOT NULL,
    referred_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'signed_up', 'converted')),
    referral_code VARCHAR(50) UNIQUE NOT NULL,
    reward_amount DECIMAL(10, 2),
    reward_paid BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    converted_at TIMESTAMP
);

CREATE INDEX idx_referrals_referrer ON referrals(referrer_user_id);
CREATE INDEX idx_referrals_code ON referrals(referral_code);

-- ==================== NOTIFICATIONS TABLE ====================
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    link VARCHAR(500),
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(is_read);
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);

-- ==================== API KEYS TABLE (for Enterprise) ====================
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    last_used_at TIMESTAMP,
    rate_limit INTEGER DEFAULT 1000, -- requests per hour
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP
);

CREATE INDEX idx_api_keys_user ON api_keys(user_id);
CREATE INDEX idx_api_keys_hash ON api_keys(key_hash);

-- ==================== VIEWS ====================

-- Network leaderboard view
CREATE VIEW network_leaderboard AS
SELECT 
    u.id as user_id,
    u.first_name,
    u.last_name,
    n.network_score,
    n.market_value,
    n.total_connections,
    RANK() OVER (ORDER BY n.network_score DESC) as rank
FROM users u
JOIN networks n ON u.id = n.user_id
WHERE n.id IN (
    SELECT DISTINCT ON (user_id) id
    FROM networks
    ORDER BY user_id, created_at DESC
);

-- User analytics view
CREATE VIEW user_analytics AS
SELECT 
    u.id as user_id,
    u.subscription_tier,
    COUNT(DISTINCT n.id) as total_networks,
    MAX(n.network_score) as max_network_score,
    COUNT(DISTINCT oa.id) as total_applications,
    COALESCE(SUM(e.amount), 0) as total_earnings,
    COUNT(DISTINCT CASE WHEN oa.status = 'accepted' THEN oa.id END) as accepted_applications
FROM users u
LEFT JOIN networks n ON u.id = n.user_id
LEFT JOIN opportunity_applications oa ON u.id = oa.user_id
LEFT JOIN earnings e ON u.id = e.user_id AND e.status = 'paid'
GROUP BY u.id, u.subscription_tier;

-- ==================== FUNCTIONS ====================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_networks_updated_at BEFORE UPDATE ON networks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_connections_updated_at BEFORE UPDATE ON connections
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_opportunities_updated_at BEFORE UPDATE ON opportunities
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON opportunity_applications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==================== SEED DATA ====================

-- Sample companies (for marketplace)
INSERT INTO companies (name, logo_url, website, industry, description, contact_email, is_verified) VALUES
('GLG (Gerson Lehrman Group)', 'https://via.placeholder.com/150', 'https://glg.it', 'Expert Networks', 'Leading expert network connecting executives for consultations', 'partnerships@glg.it', true),
('AlphaSights', 'https://via.placeholder.com/150', 'https://alphasights.com', 'Expert Networks', 'Global expert network for business insights', 'connect@alphasights.com', true),
('Russell Reynolds Associates', 'https://via.placeholder.com/150', 'https://russellreynolds.com', 'Executive Search', 'Premier executive search and leadership advisory firm', 'partnerships@russellreynolds.com', true),
('Korn Ferry', 'https://via.placeholder.com/150', 'https://kornferry.com', 'Executive Search', 'Organizational consulting and executive search', 'business@kornferry.com', true),
('Andreessen Horowitz', 'https://via.placeholder.com/150', 'https://a16z.com', 'Venture Capital', 'Leading VC firm seeking deal flow in fintech', 'dealflow@a16z.com', true);

-- Sample opportunities
INSERT INTO opportunities (company_id, title, description, type, compensation_type, compensation_amount, compensation_description, requirements, status) VALUES
((SELECT id FROM companies WHERE name = 'GLG (Gerson Lehrman Group)'), 
 'Fintech CIO Expert Network Calls', 
 'We are seeking C-level executives from major financial institutions to participate in 60-minute expert consultations with our clients.', 
 'expert_network', 
 'per_call', 
 1500.00,
 '$1,500 per hour-long consultation call',
 '{"tiers": {"A": 1}, "industries": ["Financial Services", "Fintech"], "experience_years": 10}',
 'active'),

((SELECT id FROM companies WHERE name = 'Russell Reynolds Associates'), 
 'VP of Engineering - Fintech Startup', 
 'Seeking experienced engineering leaders for a high-growth fintech company. Placement fee: 25% of first year salary.', 
 'executive_search', 
 'success_fee', 
 100000.00,
 '25% of first year salary (~$400K)',
 '{"tiers": {"B": 5}, "industries": ["Technology", "Fintech"], "experience_years": 8}',
 'active'),

((SELECT id FROM companies WHERE name = 'Andreessen Horowitz'), 
 'Advisory Board Member - Payments Infrastructure', 
 'Looking for experienced executives to join advisory boards of portfolio companies in payments space.', 
 'advisory', 
 'retainer', 
 25000.00,
 '$25K annual retainer + equity',
 '{"tiers": {"A": 1}, "industries": ["Fintech", "Payments"], "board_experience": true}',
 'active');

-- ==================== INDEXES FOR PERFORMANCE ====================

-- Full-text search indexes
CREATE INDEX idx_connections_search ON connections USING gin(to_tsvector('english', first_name || ' ' || last_name || ' ' || company));
CREATE INDEX idx_opportunities_search ON opportunities USING gin(to_tsvector('english', title || ' ' || description));

-- JSON indexes for requirements matching
CREATE INDEX idx_opportunities_requirements ON opportunities USING gin(requirements);
CREATE INDEX idx_networks_analysis ON networks USING gin(analysis_data);

-- Composite indexes for common queries
CREATE INDEX idx_connections_user_tier ON connections(user_id, tier, weight DESC);
CREATE INDEX idx_applications_user_status ON opportunity_applications(user_id, status, created_at DESC);
CREATE INDEX idx_earnings_user_status ON earnings(user_id, status, created_at DESC);

COMMENT ON TABLE users IS 'Core user accounts with authentication and subscription information';
COMMENT ON TABLE networks IS 'Network analysis snapshots for each user upload';
COMMENT ON TABLE connections IS 'Individual LinkedIn connections with tier classification';
COMMENT ON TABLE opportunities IS 'Marketplace opportunities from companies';
COMMENT ON TABLE opportunity_applications IS 'User applications to marketplace opportunities';
COMMENT ON TABLE earnings IS 'Financial transactions and earnings tracking';
