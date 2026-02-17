import React, { useState, useEffect } from 'react';
import { Upload, TrendingUp, DollarSign, Users, Target, Award, AlertCircle, Download, Network, Lightbulb, Briefcase, LogIn, LogOut, Settings, Menu, X, CreditCard, CheckCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Area, AreaChart } from 'recharts';

// API Configuration
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const NetworkIQ = () => {
  // Authentication State
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'

  // Application State
  const [connections, setConnections] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('upload');
  const [opportunities, setOpportunities] = useState([]);
  const [applications, setApplications] = useState([]);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);

  // Load user on mount
  useEffect(() => {
    if (token) {
      loadUser();
    }
  }, [token]);

  // Load opportunities when authenticated
  useEffect(() => {
    if (user && activeTab === 'opportunities') {
      loadOpportunities();
    }
  }, [user, activeTab]);

  // ==================== API CALLS ====================

  const api = async (endpoint, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: { ...headers, ...options.headers }
    });

    if (response.status === 401) {
      // Token expired
      setToken(null);
      setUser(null);
      localStorage.removeItem('token');
      setShowAuthModal(true);
      throw new Error('Session expired');
    }

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  };

  const loadUser = async () => {
    try {
      const data = await api('/auth/me');
      setUser(data.user);
    } catch (error) {
      console.error('Load user error:', error);
    }
  };

  const handleLogin = async (email, password) => {
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('token', data.token);
      setShowAuthModal(false);
    } catch (error) {
      alert(error.message);
    }
  };

  const handleRegister = async (formData) => {
    try {
      const data = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('token', data.token);
      setShowAuthModal(false);
    } catch (error) {
      alert(error.message);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    setAnalysis(null);
    setActiveTab('upload');
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!user) {
      setShowAuthModal(true);
      return;
    }

    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('csv', file);

      const response = await fetch(`${API_URL}/network/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await response.json();
      
      if (!response.ok) throw new Error(data.error);

      setAnalysis(data.analysis);
      setActiveTab('dashboard');
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadOpportunities = async () => {
    try {
      const data = await api('/marketplace/opportunities');
      setOpportunities(data.opportunities);
    } catch (error) {
      console.error('Load opportunities error:', error);
    }
  };

  const handleApplyToOpportunity = async (opportunityId, message, connections) => {
    if (user.subscriptionTier === 'free') {
      setShowUpgradeModal(true);
      return;
    }

    try {
      await api(`/marketplace/opportunities/${opportunityId}/apply`, {
        method: 'POST',
        body: JSON.stringify({ message, connections })
      });
      
      alert('Application submitted successfully!');
      setSelectedOpportunity(null);
      loadOpportunities();
    } catch (error) {
      alert(error.message);
    }
  };

  const handleUpgrade = async (planId) => {
    try {
      const data = await api('/subscriptions/checkout', {
        method: 'POST',
        body: JSON.stringify({ planId })
      });
      
      // Redirect to Stripe checkout
      window.location.href = data.url;
    } catch (error) {
      alert(error.message);
    }
  };

  // ==================== COMPONENTS ====================

  const AuthModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">
            {authMode === 'login' ? 'Welcome Back' : 'Get Started'}
          </h2>
          <button onClick={() => setShowAuthModal(false)}>
            <X className="w-6 h-6" />
          </button>
        </div>

        {authMode === 'login' ? (
          <LoginForm onSubmit={handleLogin} />
        ) : (
          <RegisterForm onSubmit={handleRegister} />
        )}

        <div className="mt-4 text-center text-sm">
          {authMode === 'login' ? (
            <p>
              Don't have an account?{' '}
              <button
                onClick={() => setAuthMode('register')}
                className="text-blue-600 font-semibold"
              >
                Sign up
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button
                onClick={() => setAuthMode('login')}
                className="text-blue-600 font-semibold"
              >
                Log in
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const LoginForm = ({ onSubmit }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleSubmit = (e) => {
      e.preventDefault();
      onSubmit(email, password);
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
        >
          Log In
        </button>
      </form>
    );
  };

  const RegisterForm = ({ onSubmit }) => {
    const [formData, setFormData] = useState({
      firstName: '',
      lastName: '',
      email: '',
      password: ''
    });

    const handleSubmit = (e) => {
      e.preventDefault();
      onSubmit(formData);
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              First Name
            </label>
            <input
              type="text"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Last Name
            </label>
            <input
              type="text"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Password
          </label>
          <input
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
        >
          Create Account
        </button>
      </form>
    );
  };

  const UpgradeModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold">Upgrade Your Plan</h2>
          <button onClick={() => setShowUpgradeModal(false)}>
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <PricingCard
            name="Pro"
            price={49}
            features={[
              'Full Network Analytics',
              'Growth Recommendations',
              'Marketplace Access',
              'Unlimited Connections',
              'Export Reports',
              'Email Support'
            ]}
            onSelect={() => handleUpgrade('pro')}
            highlighted={true}
          />
          <PricingCard
            name="Enterprise"
            price={499}
            features={[
              'Everything in Pro',
              'API Access',
              'Team Features',
              'Custom Integrations',
              'Dedicated Support',
              'White-label Options'
            ]}
            onSelect={() => handleUpgrade('enterprise')}
          />
        </div>
      </div>
    </div>
  );

  const PricingCard = ({ name, price, features, onSelect, highlighted }) => (
    <div className={`border-2 rounded-xl p-6 ${highlighted ? 'border-blue-500 shadow-lg' : 'border-gray-200'}`}>
      <h3 className="text-2xl font-bold mb-2">{name}</h3>
      <div className="mb-4">
        <span className="text-4xl font-bold">${price}</span>
        <span className="text-gray-600">/month</span>
      </div>
      <ul className="space-y-3 mb-6">
        {features.map((feature, idx) => (
          <li key={idx} className="flex items-start">
            <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
            <span className="text-sm">{feature}</span>
          </li>
        ))}
      </ul>
      <button
        onClick={onSelect}
        className={`w-full py-3 rounded-lg font-semibold transition-colors ${
          highlighted
            ? 'bg-blue-600 text-white hover:bg-blue-700'
            : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
        }`}
      >
        Select {name}
      </button>
    </div>
  );

  const OpportunityCard = ({ opportunity }) => (
    <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="font-semibold text-lg text-gray-900 mb-1">
            {opportunity.title}
          </h3>
          <p className="text-sm text-gray-600 mb-2">{opportunity.company_name}</p>
          <div className="flex items-center space-x-4 text-sm">
            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-medium">
              {opportunity.compensation_type}
            </span>
            {opportunity.matchScore && (
              <span className="text-blue-600 font-semibold">
                {Math.round(opportunity.matchScore * 100)}% Match
              </span>
            )}
          </div>
        </div>
        {opportunity.logo_url && (
          <img src={opportunity.logo_url} alt={opportunity.company_name} className="w-12 h-12 rounded" />
        )}
      </div>

      <p className="text-gray-700 mb-4">{opportunity.description}</p>

      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
        <div>
          <span className="text-2xl font-bold text-green-600">
            ${opportunity.compensation_amount?.toLocaleString()}
          </span>
          <p className="text-xs text-gray-500">{opportunity.compensation_description}</p>
        </div>
        <button
          onClick={() => setSelectedOpportunity(opportunity)}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Apply Now
        </button>
      </div>
    </div>
  );

  // Chart colors
  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'];

  // Sample data rendering - reusing from original
  const loadSampleData = () => {
    // Sample data logic from original component
    const sampleAnalysis = {
      networkScore: 1247,
      marketValue: 6235000,
      totalConnections: 30,
      engagementRate: 34.2,
      tierCounts: { A: 8, B: 12, C: 7, D: 3 },
      opportunities: [],
      recommendations: []
    };
    setAnalysis(sampleAnalysis);
    setActiveTab('dashboard');
  };

  // ==================== RENDER ====================

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
                <Network className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">NetworkIQ</h1>
                <p className="text-sm text-gray-600">LinkedIn Network Monetization Platform</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {user ? (
                <>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-gray-900">
                      {user.firstName} {user.lastName}
                    </div>
                    <div className="text-xs text-gray-600">
                      {user.subscriptionTier} Plan
                    </div>
                  </div>
                  {user.subscriptionTier === 'free' && (
                    <button
                      onClick={() => setShowUpgradeModal(true)}
                      className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:opacity-90 transition-opacity text-sm font-semibold"
                    >
                      Upgrade
                    </button>
                  )}
                  <button
                    onClick={handleLogout}
                    className="p-2 text-gray-600 hover:text-gray-900"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showAuthModal && <AuthModal />}
      {showUpgradeModal && <UpgradeModal />}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!user ? (
          <div className="text-center py-20">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Turn Your LinkedIn Network Into Revenue
            </h2>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Get your Network Equity Score, discover monetization opportunities, 
              and unlock the hidden value in your connections.
            </p>
            <button
              onClick={() => setShowAuthModal(true)}
              className="px-8 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-lg font-semibold"
            >
              Get Started Free
            </button>

            <div className="mt-16 grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="text-center">
                <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Upload Your Network</h3>
                <p className="text-gray-600 text-sm">
                  Import your LinkedIn connections in seconds
                </p>
              </div>
              <div className="text-center">
                <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="w-8 h-8 text-purple-600" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Get Your Score</h3>
                <p className="text-gray-600 text-sm">
                  Discover your Network Equity Score and market value
                </p>
              </div>
              <div className="text-center">
                <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <DollarSign className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Monetize</h3>
                <p className="text-gray-600 text-sm">
                  Access opportunities and start earning
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Upload Section */}
            {activeTab === 'upload' && (
              <div className="space-y-8">
                <div className="text-center">
                  <h2 className="text-3xl font-bold text-gray-900 mb-4">
                    Upload Your LinkedIn Network
                  </h2>
                  <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                    Get started by uploading your LinkedIn connections CSV file
                  </p>
                </div>

                <div className="max-w-2xl mx-auto">
                  <div className="bg-white rounded-xl shadow-lg p-8 border-2 border-dashed border-gray-300">
                    <div className="text-center">
                      <Upload className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                      <h3 className="text-xl font-semibold mb-2">Upload CSV File</h3>
                      <p className="text-gray-600 mb-4 text-sm">
                        Export your connections from LinkedIn and upload here
                      </p>
                      <label className="cursor-pointer inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                        <Upload className="w-5 h-5 mr-2" />
                        Choose File
                        <input
                          type="file"
                          accept=".csv"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                      <div className="mt-4">
                        <button
                          onClick={loadSampleData}
                          className="text-sm text-blue-600 hover:text-blue-700 font-semibold"
                        >
                          Or try with sample data
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Dashboard - reuse from original */}
            {activeTab === 'dashboard' && analysis && (
              <div className="space-y-6">
                <div className="grid md:grid-cols-4 gap-6">
                  <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
                    <Award className="w-8 h-8 opacity-80 mb-2" />
                    <div className="text-3xl font-bold mb-1">{analysis.networkScore}</div>
                    <div className="text-blue-100 text-sm">Network Equity Score™</div>
                  </div>
                  <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
                    <DollarSign className="w-8 h-8 opacity-80 mb-2" />
                    <div className="text-3xl font-bold mb-1">${(analysis.marketValue / 1000000).toFixed(1)}M</div>
                    <div className="text-green-100 text-sm">Estimated Market Value</div>
                  </div>
                  <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
                    <Users className="w-8 h-8 opacity-80 mb-2" />
                    <div className="text-3xl font-bold mb-1">{analysis.totalConnections}</div>
                    <div className="text-purple-100 text-sm">Total Connections</div>
                  </div>
                  <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
                    <TrendingUp className="w-8 h-8 opacity-80 mb-2" />
                    <div className="text-3xl font-bold mb-1">{analysis.engagementRate}%</div>
                    <div className="text-orange-100 text-sm">Engagement Rate</div>
                  </div>
                </div>
              </div>
            )}

            {/* Opportunities Tab */}
            {activeTab === 'opportunities' && (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 text-white">
                  <h2 className="text-2xl font-bold mb-2">Monetization Opportunities</h2>
                  <p className="text-blue-100">
                    {user.subscriptionTier === 'free' 
                      ? 'Upgrade to Pro to access marketplace opportunities'
                      : 'Browse and apply to opportunities matched to your network'}
                  </p>
                </div>

                {user.subscriptionTier === 'free' ? (
                  <div className="bg-white rounded-xl p-8 text-center">
                    <Target className="w-16 h-16 text-blue-600 mx-auto mb-4" />
                    <h3 className="text-2xl font-bold mb-2">Unlock Marketplace Access</h3>
                    <p className="text-gray-600 mb-6">
                      Upgrade to Pro to browse opportunities and start earning from your network
                    </p>
                    <button
                      onClick={() => setShowUpgradeModal(true)}
                      className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                    >
                      Upgrade to Pro - $49/mo
                    </button>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-6">
                    {opportunities.length === 0 ? (
                      <div className="col-span-2 text-center py-12">
                        <p className="text-gray-600">Loading opportunities...</p>
                      </div>
                    ) : (
                      opportunities.map((opp) => (
                        <OpportunityCard key={opp.id} opportunity={opp} />
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-8 max-w-sm text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-700 font-medium">Analyzing your network...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default NetworkIQ;
