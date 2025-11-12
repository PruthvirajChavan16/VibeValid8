import React, { useState, useEffect, useCallback } from 'react';
import { FieldMonitor } from './components/FieldMonitor';
import { TypingVisualization } from './components/TypingVisualization';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { RiskMeter } from './components/RiskMeter';
import { ToastContainer } from './components/Toast';
import { LiveDemo } from './components/LiveDemo';
import { RecordDetailModal } from './components/RecordDetailModal';
import { FieldFeatures } from './libs/features';
import { validate, ValidationRule } from './libs/ValidationEngine';
import { saveRecord, getRecordsByStatus, FormRecord, acceptRecord } from './libs/dexieDB';
import { syncToServer, setupAutoSync, isOnline } from './libs/SyncManager';
import { runModel, loadModel } from './libs/modelRunner';
import './App.css';

const API_BASE = 'http://localhost:8000';

type FormData = {
  name: string;
  email: string;
  age: string;
  phone: string;
};

type Tab = 'form' | 'analytics' | 'records';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('form');
  const [activeField, setActiveField] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    age: '',
    phone: '',
  });

  const [features, setFeatures] = useState<Record<string, FieldFeatures>>({});
  const [validation, setValidation] = useState<Record<string, any>>({});
  const [records, setRecords] = useState<FormRecord[]>([]);
  const [online, setOnline] = useState(isOnline());
  const [syncing, setSyncing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: string; message: string; type: 'success' | 'error' | 'warning' | 'info' }>>([]);
  const [darkMode, setDarkMode] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<FormRecord | null>(null);

  const addToast = useCallback((message: string, type: 'success' | 'error' | 'warning' | 'info') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Validation rules
  const rules: Record<string, ValidationRule[]> = {
    name: [{ type: 'required', message: 'Name is required' }],
    email: [
      { type: 'required', message: 'Email is required' },
      { type: 'email', message: 'Invalid email format' },
    ],
    age: [
      { type: 'required', message: 'Age is required' },
      { type: 'numeric', min: 18, max: 120, message: 'Age must be between 18 and 120' },
    ],
    phone: [
      { type: 'required', message: 'Phone is required' },
      { type: 'regex', pattern: '^[\\d\\s\\-\\+\\(\\)]+$', message: 'Invalid phone format' },
    ],
  };

  // Demo scenarios
  const demoScenarios = {
    normal: {
      name: 'John Doe',
      email: 'john.doe@example.com',
      age: '28',
      phone: '+1 (555) 123-4567',
    },
    suspicious: {
      name: 'Test User',
      email: 'test@test.com',
      age: '25',
      phone: '1234567890',
    },
    invalid: {
      name: '',
      email: 'invalid-email',
      age: '15',
      phone: 'abc123',
    },
  };

  // Load model on mount
  useEffect(() => {
    loadModel().catch(console.error);
  }, []);

  // Online/offline detection
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load records
  const loadRecords = useCallback(async () => {
    const pending = await getRecordsByStatus('pending');
    const flagged = await getRecordsByStatus('flagged');
    const synced = await getRecordsByStatus('synced');
    setRecords([...pending, ...flagged, ...synced]);
  }, []);

  // Auto-sync setup
  useEffect(() => {
    const cleanup = setupAutoSync(API_BASE, (result) => {
      console.log('🔄 Auto-sync completed:', result);
      if (result.success && result.synced > 0) {
        alert(`✅ Auto-sync: ${result.synced} record(s) synced to server`);
      }
      loadRecords();
    });
    return cleanup;
  }, [loadRecords]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // Handle field features update (debounced to prevent UI blocking)
  const handleFeatures = useCallback(async (fieldName: string, fieldFeatures: FieldFeatures) => {
    console.log(`🔍 Features detected for ${fieldName}:`, {
      typingSpeed: fieldFeatures.typingSpeed.toFixed(2),
      timeSpent: (fieldFeatures.timeSpent / 1000).toFixed(2) + 's',
      pasteCount: fieldFeatures.pasteCount,
      hasRapidTyping: fieldFeatures.hasRapidTyping,
      hasIrregularPattern: fieldFeatures.hasIrregularPattern,
    });

    setFeatures(prev => ({ ...prev, [fieldName]: fieldFeatures }));

    // Run validation asynchronously to not block UI
    requestAnimationFrame(async () => {
      try {
        const fieldRules = rules[fieldName] || [];
        const modelScore = await runModel(fieldFeatures);
        const result = validate(
          formData[fieldName as keyof FormData],
          fieldFeatures,
          fieldRules,
          0.4,
          true,
          modelScore
        );

        console.log(`✅ Validation result for ${fieldName}:`, {
          isValid: result.isValid,
          suspicious: result.suspicious,
          score: result.score.toFixed(2),
          errors: result.errors,
          warnings: result.warnings,
        });

        setValidation(prev => ({ ...prev, [fieldName]: result }));
      } catch (error) {
        console.error('Validation error:', error);
      }
    });
  }, [formData, rules]);

  // Handle form submission
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    // Check if all fields have values
    const allFieldsFilled = Object.values(formData).every(value => value.trim() !== '');
    
    if (!allFieldsFilled) {
      addToast('Please fill in all fields', 'warning');
      setSubmitting(false);
      return;
    }

    // Check validation - allow submission even if suspicious (will be flagged)
    const hasErrors = Object.keys(formData).some(key => {
      const val = validation[key];
      return val && val.isValid === false;
    });

    if (hasErrors) {
      addToast('Please fix validation errors before submitting', 'error');
      setSubmitting(false);
      return;
    }

    const localId = `form-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const fields: Record<string, any> = {};
    for (const [key, value] of Object.entries(formData)) {
      fields[key] = {
        value,
        features: features[key] || {},
        validation: validation[key] || {},
      };
    }

    const hasSuspicious = Object.values(validation).some(v => v?.suspicious);
    const status = hasSuspicious ? 'flagged' : 'pending';

    console.log('📝 Submitting form:', {
      status,
      hasSuspicious,
      validation: validation,
      validationScores: Object.entries(validation).map(([key, val]) => ({
        field: key,
        score: val?.score,
        suspicious: val?.suspicious,
        isValid: val?.isValid,
      })),
    });

    try {
      await saveRecord({
        localId,
        formName: 'user-registration',
        fields,
        status,
      });

      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      addToast(`Form submitted successfully! Status: ${status}`, 'success');
      setFormData({ name: '', email: '', age: '', phone: '' });
      setFeatures({});
      setValidation({});
      loadRecords();
      setActiveTab('analytics');
    } catch (error) {
      console.error('Failed to save record:', error);
      addToast('Failed to save record. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [formData, features, validation, loadRecords, addToast]);

  // Manual sync
  const handleSync = useCallback(async () => {
    setSyncing(true);
    console.log('🔄 Starting manual sync...');
    try {
      const result = await syncToServer(API_BASE);
      console.log('✅ Sync completed:', result);
      
      if (result.success) {
        addToast(`Sync successful! ${result.synced} record(s) synced.`, 'success');
      } else {
        addToast(`Sync failed: ${result.errors.join(', ')}`, 'error');
      }
      
      loadRecords();
    } catch (error) {
      console.error('❌ Sync failed:', error);
      addToast(`Sync error: ${error}`, 'error');
    } finally {
      setSyncing(false);
    }
  }, [loadRecords, addToast]);

  // Load demo scenario
  const loadDemo = useCallback(async (scenario: keyof typeof demoScenarios) => {
    const data = demoScenarios[scenario];
    setFormData(data);
    setFeatures({});
    setValidation({});
    
    // Trigger validation for all fields after a delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    for (const key of Object.keys(data)) {
      const fieldValue = data[key as keyof FormData];
      const fieldFeatures: FieldFeatures = {
        length: fieldValue.length,
        digitRatio: (fieldValue.match(/\d/g) || []).length / fieldValue.length || 0,
        alphaRatio: (fieldValue.match(/[a-zA-Z]/g) || []).length / fieldValue.length || 0,
        specialCharRatio: 0,
        avgKeystrokeInterval: scenario === 'suspicious' ? 15 : 200,
        pasteCount: scenario === 'suspicious' ? 5 : 0,
        typingSpeed: scenario === 'suspicious' ? 40 : 5,
        timeSpent: scenario === 'suspicious' ? 100 : 2000,
        entropy: scenario === 'suspicious' ? 0.1 : 0.5,
        hasRapidTyping: scenario === 'suspicious',
        hasIrregularPattern: scenario === 'suspicious',
      };
      
      // Run validation asynchronously
      setTimeout(() => {
        handleFeatures(key, fieldFeatures);
      }, 200);
    }
  }, [handleFeatures]);

  return (
    <div className={`app-container ${darkMode ? 'dark-mode' : ''}`}>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      
      {/* Record Detail Modal */}
      {selectedRecord && (
        <RecordDetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
          onApprove={async (id) => {
            await acceptRecord(id);
            addToast('Record approved and accepted!', 'success');
            loadRecords();
          }}
          onReject={(id) => {
            addToast('Record rejected', 'info');
            setSelectedRecord(null);
          }}
        />
      )}
      
      {/* Dark Mode Toggle */}
      <button 
        className="dark-mode-toggle"
        onClick={() => setDarkMode(!darkMode)}
        title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      >
        {darkMode ? '☀️' : '🌙'}
      </button>

      <div className="app-content fade-in">
        {/* Header */}
        <header className="app-header">
          <div className="header-content">
            <div className="logo-container">
              <div className="logo-shield">
                <span className="shield-icon">🛡️</span>
                <div className="shield-pulse"></div>
              </div>
            </div>
            <h1 className="app-title">
              Vibe<span className="title-highlight">Valid8</span>
            </h1>
            <p className="app-subtitle">
              <span className="subtitle-badge">AI-Powered</span>
              Real-Time Form Validation & Bot Detection
            </p>
            <div className="header-features">
              <span className="feature-tag">⚡ Real-Time Analysis</span>
              <span className="feature-tag">🤖 Bot Detection</span>
              <span className="feature-tag">🔒 Secure</span>
            </div>
          </div>
        </header>

        {/* Status Bar */}
        <div className={`status-bar ${online ? 'online' : 'offline'}`}>
          <div className="status-indicator">
            <span className={`status-dot ${online ? 'pulse' : ''}`}></span>
            <span>{online ? 'Online' : 'Offline'}</span>
          </div>
          {online && (
            <button 
              onClick={handleSync} 
              disabled={syncing} 
              className="sync-button"
            >
              {syncing ? (
                <>
                  <span className="spinner"></span>
                  Syncing...
                </>
              ) : (
                <>
                  <span>🔄</span>
                  Sync Now
                </>
              )}
            </button>
          )}
        </div>

        {/* Success Message */}
        {showSuccess && (
          <div className="success-message slide-in">
            ✅ Form submitted successfully! Check Analytics for insights.
          </div>
        )}

        {/* Tab Navigation */}
        <div className="tab-navigation">
          <button
            className={`tab-button ${activeTab === 'form' ? 'active' : ''}`}
            onClick={() => setActiveTab('form')}
          >
            <span>📝</span>
            Form
          </button>
          <button
            className={`tab-button ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            <span>📊</span>
            Analytics
          </button>
          <button
            className={`tab-button ${activeTab === 'records' ? 'active' : ''}`}
            onClick={() => setActiveTab('records')}
          >
            <span>📋</span>
            Records
          </button>
        </div>

        {/* Form Tab */}
        {activeTab === 'form' && (
          <div className="tab-content fade-in">
            {/* Demo Mode */}
            <div className="demo-section">
              <h3>🎮 Demo Mode</h3>
              <p>Try different scenarios to see validation in action</p>
              <div className="demo-buttons">
                <button className="demo-button" onClick={() => loadDemo('normal')}>
                  ✅ Normal Input
                </button>
                <button className="demo-button warning" onClick={() => loadDemo('suspicious')}>
                  ⚠️ Suspicious Behavior
                </button>
                <button className="demo-button error" onClick={() => loadDemo('invalid')}>
                  ❌ Invalid Data
                </button>
                <button 
                  className="demo-button" 
                  onClick={() => {
                    setFormData({ name: '', email: '', age: '', phone: '' });
                    setFeatures({});
                    setValidation({});
                    setActiveField(null);
                  }}
                >
                  🔄 Clear Form
                </button>
              </div>
            </div>

            {/* Main Form Card */}
            <div className="form-card">
              <div className="card-header">
                <h2>User Registration</h2>
                <p>Fill in your details below - watch real-time validation</p>
              </div>

              <form onSubmit={handleSubmit} className="form">
                <FormField
                  label="Full Name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={(v) => setFormData(prev => ({ ...prev, name: v }))}
                  onFeatures={(f) => {
                    handleFeatures('name', f);
                    setActiveField('name');
                  }}
                  placeholder="John Doe"
                  validation={validation.name}
                  icon="👤"
                />

                <FormField
                  label="Email Address"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={(v) => setFormData(prev => ({ ...prev, email: v }))}
                  onFeatures={(f) => {
                    handleFeatures('email', f);
                    setActiveField('email');
                  }}
                  placeholder="john@example.com"
                  validation={validation.email}
                  icon="📧"
                />

                <FormField
                  label="Age"
                  name="age"
                  type="number"
                  value={formData.age}
                  onChange={(v) => setFormData(prev => ({ ...prev, age: v }))}
                  onFeatures={(f) => {
                    handleFeatures('age', f);
                    setActiveField('age');
                  }}
                  placeholder="25"
                  validation={validation.age}
                  icon="🎂"
                />

                <FormField
                  label="Phone Number"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(v) => setFormData(prev => ({ ...prev, phone: v }))}
                  onFeatures={(f) => {
                    handleFeatures('phone', f);
                    setActiveField('phone');
                  }}
                  placeholder="+1 (555) 123-4567"
                  validation={validation.phone}
                  icon="📱"
                />

                {/* Live Detection Status */}
                {activeField && features[activeField] && (
                  <div className="detection-status">
                    <div className="status-badge">
                      <span className="badge-icon">🔍</span>
                      <span className="badge-text">Detection Active</span>
                    </div>
                    {features[activeField].pasteCount > 0 && (
                      <div className="status-badge warning">
                        <span className="badge-icon">📋</span>
                        <span className="badge-text">{features[activeField].pasteCount} Paste(s) Detected</span>
                      </div>
                    )}
                    {features[activeField].hasRapidTyping && (
                      <div className="status-badge warning">
                        <span className="badge-icon">⚡</span>
                        <span className="badge-text">Rapid Typing Detected</span>
                      </div>
                    )}
                    {validation[activeField]?.suspicious && (
                      <div className="status-badge danger">
                        <span className="badge-icon">⚠️</span>
                        <span className="badge-text">Suspicious Score: {(validation[activeField].score * 100).toFixed(0)}%</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Analysis Grid */}
                {activeField && features[activeField] && (
                  <div className="analysis-grid">
                    <div className="analysis-left">
                      <TypingVisualization
                        features={features[activeField]}
                        validation={validation[activeField]}
                        fieldName={activeField}
                        isActive={true}
                      />
                    </div>
                    <div className="analysis-right">
                      <RiskMeter 
                        score={validation[activeField]?.score || 0}
                        label="Overall Risk"
                      />
                    </div>
                  </div>
                )}

                {/* Show status before submit */}
                {Object.keys(validation).length > 0 && (
                  <div className="submit-status">
                    {Object.values(validation).some(v => v?.suspicious) ? (
                      <div className="status-warning">
                        ⚠️ This form will be <strong>FLAGGED</strong> for review due to suspicious behavior
                      </div>
                    ) : (
                      <div className="status-ok">
                        ✅ This form will be marked as <strong>PENDING</strong>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className={`submit-button ${submitting ? 'submitting' : ''}`}
                >
                  {submitting ? (
                    <>
                      <span className="spinner"></span>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <span>🚀</span>
                      Submit Form
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="tab-content fade-in">
            <LiveDemo />
            <AnalyticsDashboard records={records} />
          </div>
        )}

        {/* Records Tab */}
        {activeTab === 'records' && (
          <div className="tab-content fade-in">
            <div className="dashboard" data-print-date={new Date().toLocaleString()}>
              <div className="dashboard-header">
                <h2 className="dashboard-title" data-timestamp={new Date().toLocaleString()}>
                  Records Dashboard
                </h2>
                <button 
                  className="print-button"
                  onClick={() => window.print()}
                  title="Print Records"
                >
                  🖨️ Print Records
                </button>
              </div>
              <div className="dashboard-grid">
                <DashboardColumn
                  title="Pending"
                  count={records.filter(r => r.status === 'pending').length}
                  records={records.filter(r => r.status === 'pending')}
                  color="blue"
                  onRecordClick={setSelectedRecord}
                />
                <DashboardColumn
                  title="Flagged"
                  count={records.filter(r => r.status === 'flagged').length}
                  records={records.filter(r => r.status === 'flagged')}
                  color="orange"
                  onAccept={acceptRecord}
                  onAcceptComplete={loadRecords}
                  onRecordClick={setSelectedRecord}
                />
                <DashboardColumn
                  title="Synced"
                  count={records.filter(r => r.status === 'synced').length}
                  records={records.filter(r => r.status === 'synced')}
                  color="green"
                  onRecordClick={setSelectedRecord}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Form Field Component
function FormField({
  label,
  name,
  type,
  value,
  onChange,
  onFeatures,
  placeholder,
  validation,
  icon,
}: {
  label: string;
  name: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  onFeatures: (f: FieldFeatures) => void;
  placeholder: string;
  validation?: any;
  icon: string;
}) {
  const hasError = validation?.isValid === false;
  const isSuspicious = validation?.suspicious;
  const isValid = validation?.isValid === true && !isSuspicious;

  return (
    <div className={`form-field ${hasError ? 'error' : ''} ${isSuspicious ? 'suspicious' : ''} ${isValid ? 'valid' : ''}`}>
      <label className="field-label">
        <span className="field-icon">{icon}</span>
        {label}
      </label>
      <div className="input-wrapper">
        <FieldMonitor
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onFeatures={onFeatures}
          placeholder={placeholder}
          className="form-input"
        />
        {isValid && <span className="check-icon">✓</span>}
      </div>
      {validation?.errors?.map((e: string, i: number) => (
        <div key={i} className="error-message slide-in">
          <span>⚠️</span> {e}
        </div>
      ))}
      {validation?.warnings?.map((w: string, i: number) => (
        <div key={i} className="warning-message slide-in">
          <span>ℹ️</span> {w}
        </div>
      ))}
      {isSuspicious && (
        <div className="suspicious-message slide-in">
          <span>🔍</span> Suspicious behavior detected (score: {validation.score.toFixed(2)})
        </div>
      )}
    </div>
  );
}

// Dashboard Column Component
function DashboardColumn({
  title,
  count,
  records,
  color,
  onAccept,
  onAcceptComplete,
  onRecordClick,
}: {
  title: string;
  count: number;
  records: FormRecord[];
  color: 'blue' | 'orange' | 'green';
  onAccept?: (id: string) => Promise<void>;
  onAcceptComplete?: () => void;
  onRecordClick?: (record: FormRecord) => void;
}) {
  const colorMap = {
    blue: { bg: 'rgba(59, 130, 246, 0.1)', border: '#3b82f6', text: '#60a5fa' },
    orange: { bg: 'rgba(249, 115, 22, 0.1)', border: '#f97316', text: '#fb923c' },
    green: { bg: 'rgba(16, 185, 129, 0.1)', border: '#10b981', text: '#34d399' },
  };

  const colors = colorMap[color];

  return (
    <div className="dashboard-column" style={{ borderColor: colors.border }}>
      <div className="column-header" style={{ borderBottomColor: colors.border }}>
        <h3>{title}</h3>
        <span className="count-badge" style={{ background: colors.bg, color: colors.text }}>
          {count}
        </span>
      </div>
      <div className="column-content">
        {records.length === 0 ? (
          <div className="empty-state">No {title.toLowerCase()} records</div>
        ) : (
          records.map(r => (
            <div 
              key={r.localId} 
              className="record-card slide-in clickable" 
              style={{ borderLeftColor: colors.border }}
              onClick={() => onRecordClick?.(r)}
            >
              <div className="record-id">{r.localId}</div>
              <div className="record-meta">
                <span>📋 {r.formName}</span>
                <span>🕒 {new Date(r.createdAt).toLocaleString()}</span>
                {r.syncedAt && <span>✅ Synced: {new Date(r.syncedAt).toLocaleString()}</span>}
              </div>
              
              {/* Print-only data */}
              <div className="print-only-data">
                <div className="print-section">
                  <strong>Status:</strong> {r.status.toUpperCase()}
                </div>
                <div className="print-section">
                  <strong>Form Data:</strong>
                  {Object.entries(r.fields).map(([key, value]: [string, any]) => (
                    <div key={key} className="print-field">
                      • {key}: {value.value || 'N/A'}
                    </div>
                  ))}
                </div>
                {Object.values(r.fields).some((f: any) => f.validation?.suspicious) && (
                  <div className="print-section">
                    <strong>⚠️ Detection Summary:</strong>
                    {Object.entries(r.fields).map(([key, value]: [string, any]) => {
                      const v = value.validation;
                      const f = value.features;
                      if (v?.suspicious) {
                        return (
                          <div key={key} className="print-detection">
                            • {key}: Risk {((v.score || 0) * 100).toFixed(0)}%
                            {f?.pasteCount > 0 && ` - ${f.pasteCount} paste(s)`}
                            {f?.hasRapidTyping && ' - Rapid typing'}
                            {f?.typingSpeed > 20 && ` - High speed (${f.typingSpeed.toFixed(1)} c/s)`}
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                )}
              </div>
              
              <div className="record-hint">👁️ Click to view details</div>
              {onAccept && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onAccept(r.localId!).then(() => onAcceptComplete?.());
                  }}
                  className="accept-button"
                  style={{ background: colors.bg, color: colors.text }}
                >
                  Review & Accept
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default App;
