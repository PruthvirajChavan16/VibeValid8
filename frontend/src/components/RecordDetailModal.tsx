import { FormRecord } from '../libs/dexieDB';

type RecordDetailModalProps = {
  record: FormRecord;
  onClose: () => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
};

export function RecordDetailModal({ record, onClose, onApprove, onReject }: RecordDetailModalProps) {
  const isFlagged = record.status === 'flagged';
  
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2>📋 Record Details</h2>
            <p className="modal-id">{record.localId}</p>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Status Badge */}
        <div className={`modal-status status-${record.status}`}>
          {record.status === 'pending' && '⏳ Pending Review'}
          {record.status === 'flagged' && '🚩 Flagged for Review'}
          {record.status === 'synced' && '✅ Synced to Server'}
        </div>

        {/* Form Data */}
        <div className="modal-section">
          <h3>📝 Form Data</h3>
          <div className="form-data-grid">
            {Object.entries(record.fields).map(([fieldName, fieldData]: [string, any]) => (
              <div key={fieldName} className="field-detail">
                <div className="field-label">{fieldName}</div>
                <div className="field-value">{fieldData.value || 'N/A'}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Behavioral Analysis */}
        <div className="modal-section">
          <h3>🔍 Behavioral Analysis</h3>
          <div className="analysis-grid">
            {Object.entries(record.fields).map(([fieldName, fieldData]: [string, any]) => {
              const features = fieldData.features || {};
              const validation = fieldData.validation || {};
              
              return (
                <div key={fieldName} className="field-analysis">
                  <h4>{fieldName}</h4>
                  
                  {/* Risk Score */}
                  <div className="risk-indicator">
                    <span className="risk-label">Risk Score:</span>
                    <div className="risk-bar-container">
                      <div 
                        className={`risk-bar ${validation.suspicious ? 'high' : 'low'}`}
                        style={{ width: `${(validation.score || 0) * 100}%` }}
                      ></div>
                    </div>
                    <span className={`risk-value ${validation.suspicious ? 'high' : 'low'}`}>
                      {((validation.score || 0) * 100).toFixed(0)}%
                    </span>
                  </div>

                  {/* Features */}
                  <div className="features-list">
                    <div className="feature-item">
                      <span className="feature-icon">⚡</span>
                      <span>Speed: {features.typingSpeed?.toFixed(1) || 0} c/s</span>
                    </div>
                    <div className="feature-item">
                      <span className="feature-icon">⏱️</span>
                      <span>Time: {((features.timeSpent || 0) / 1000).toFixed(1)}s</span>
                    </div>
                    <div className="feature-item">
                      <span className="feature-icon">📋</span>
                      <span>Pastes: {features.pasteCount || 0}</span>
                    </div>
                    {features.hasRapidTyping && (
                      <div className="feature-item warning">
                        <span className="feature-icon">⚠️</span>
                        <span>Rapid Typing Detected</span>
                      </div>
                    )}
                    {features.hasIrregularPattern && (
                      <div className="feature-item warning">
                        <span className="feature-icon">⚠️</span>
                        <span>Irregular Pattern</span>
                      </div>
                    )}
                  </div>

                  {/* Validation Messages */}
                  {validation.errors && validation.errors.length > 0 && (
                    <div className="validation-messages errors">
                      {validation.errors.map((error: string, i: number) => (
                        <div key={i} className="validation-msg error">
                          ❌ {error}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {validation.warnings && validation.warnings.length > 0 && (
                    <div className="validation-messages warnings">
                      {validation.warnings.map((warning: string, i: number) => (
                        <div key={i} className="validation-msg warning">
                          ⚠️ {warning}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Metadata */}
        <div className="modal-section">
          <h3>ℹ️ Metadata</h3>
          <div className="metadata-grid">
            <div className="metadata-item">
              <span className="metadata-label">Form Name:</span>
              <span className="metadata-value">{record.formName}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Created:</span>
              <span className="metadata-value">
                {new Date(record.createdAt).toLocaleString()}
              </span>
            </div>
            {record.modifiedAt && (
              <div className="metadata-item">
                <span className="metadata-label">Modified:</span>
                <span className="metadata-value">
                  {new Date(record.modifiedAt).toLocaleString()}
                </span>
              </div>
            )}
            {record.syncedAt && (
              <div className="metadata-item">
                <span className="metadata-label">Synced:</span>
                <span className="metadata-value">
                  {new Date(record.syncedAt).toLocaleString()}
                </span>
              </div>
            )}
            <div className="metadata-item">
              <span className="metadata-label">Version:</span>
              <span className="metadata-value">{record.version || 1}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="modal-actions">
          {isFlagged && onApprove && (
            <button 
              className="action-button approve"
              onClick={() => {
                onApprove(record.localId!);
                onClose();
              }}
            >
              ✅ Approve & Accept
            </button>
          )}
          {isFlagged && onReject && (
            <button 
              className="action-button reject"
              onClick={() => {
                onReject(record.localId!);
                onClose();
              }}
            >
              ❌ Reject
            </button>
          )}
          <button className="action-button close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
