import { useState, useEffect } from 'react';

const API_BASE = (typeof document !== 'undefined' && document.querySelector('meta[name="api-base"]')?.getAttribute('content')) || 'http://localhost:8000/api';
const API_KEY = (typeof document !== 'undefined' && document.querySelector('meta[name="api-key"]')?.getAttribute('content')) || null;

function apiHeaders(): Record<string, string> {
  const h: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
  if (API_KEY) h['X-API-Key'] = API_KEY;
  return h;
}

interface BrandInfo {
  brand: string;
  source_type: string;
  required_fields: string[];
  example: string;
}

interface AddCameraModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const BRAND_OPTIONS: { brand: string; label: string; category: string }[] = [
  { brand: 'WEBCAM', label: 'Webcam (Laptop/PC)', category: 'Local Device' },
  { brand: 'IP_WEBCAM', label: 'IP Webcam (Android)', category: 'IP Camera' },
  { brand: 'DROIDCAM', label: 'DroidCam (Phone)', category: 'IP Camera' },
  { brand: 'HTTP', label: 'HTTP Stream', category: 'IP Camera' },
  { brand: 'IMOU', label: 'IMOU CCTV', category: 'RTSP Camera' },
  { brand: 'TAPO', label: 'TP-Link Tapo', category: 'RTSP Camera' },
  { brand: 'HIKVISION', label: 'Hikvision', category: 'RTSP Camera' },
  { brand: 'DAHUA', label: 'Dahua', category: 'RTSP Camera' },
  { brand: 'CUSTOM', label: 'Custom RTSP URL', category: 'RTSP Camera' },
];

export default function AddCameraModal({ open, onClose, onSuccess }: AddCameraModalProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);

  // Form fields
  const [selectedBrand, setSelectedBrand] = useState('CUSTOM');
  const [locationName, setLocationName] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [port, setPort] = useState('554');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [customRtspUrl, setCustomRtspUrl] = useState('');
  const [deviceIndex, setDeviceIndex] = useState('0');
  const [rtspSubtype, setRtspSubtype] = useState(1);
  const [alertOnUnknown, setAlertOnUnknown] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [verifyConnection, setVerifyConnection] = useState(false);

  const brandInfo = BRAND_OPTIONS.find(b => b.brand === selectedBrand);
  const isWebcam = selectedBrand === 'WEBCAM';
  const isCustomHttp = selectedBrand === 'CUSTOM' || selectedBrand === 'HTTP';
  const needsIp = !isWebcam && !isCustomHttp;
  const needsCustomUrl = isCustomHttp;

  useEffect(() => {
    if (!open) {
      setStep(1);
      setError(null);
      setTestResult(null);
      setSelectedBrand('CUSTOM');
      setLocationName('');
      setIpAddress('');
      setPort('554');
      setUsername('');
      setPassword('');
      setCustomRtspUrl('');
      setDeviceIndex('0');
      setRtspSubtype(1);
      setAlertOnUnknown(false);
      setIsActive(true);
      setVerifyConnection(false);
    }
  }, [open]);

  const buildPayload = () => {
    const payload: Record<string, unknown> = {
      brand: selectedBrand,
      location_name: locationName,
      alert_on_unknown: alertOnUnknown,
      is_active: isActive,
      verify_connection: verifyConnection,
    };
    if (isWebcam) {
      payload.device_index = parseInt(deviceIndex) || 0;
    } else if (isCustomHttp) {
      payload.custom_rtsp_url = customRtspUrl;
      if (selectedBrand === 'HTTP') payload.source_type = 'http';
    } else {
      payload.ip_address = ipAddress || undefined;
      payload.port = port ? parseInt(port) : undefined;
      payload.username = username || undefined;
      payload.password = password || undefined;
      payload.rtsp_subtype = rtspSubtype;
    }
    return payload;
  };

  const handleTest = async () => {
    setLoading(true);
    setError(null);
    setTestResult(null);
    try {
      const payload = buildPayload();
      delete payload.location_name;
      delete payload.alert_on_unknown;
      delete payload.is_active;
      delete payload.verify_connection;
      payload.timeout_seconds = 5.0;

      const res = await fetch(`${API_BASE}/cameras/test-connection`, {
        method: 'POST',
        headers: apiHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setTestResult(`✅ Connected! Latency: ${data.latency_ms?.toFixed(0) ?? '?'}ms, ${data.width ?? '?'}x${data.height ?? '?'}`);
      } else {
        setTestResult(`❌ ${data.message}`);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Connection test failed');
    }
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!locationName.trim()) {
      setError('Location name is required');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const payload = buildPayload();
      const res = await fetch(`${API_BASE}/cameras`, {
        method: 'POST',
        headers: apiHeaders(),
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Failed to create camera');
      }
      onSuccess?.();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create camera');
    }
    setLoading(false);
  };

  if (!open) return null;

  return (
    <>
      <style>{`
        .modal-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.4);
          display: flex; align-items: center; justify-content: center;
          z-index: 1000; padding: 20px;
        }
        .modal-panel {
          background: #fff; border-radius: 10px; width: 100%; max-width: 560px;
          max-height: 85vh; overflow-y: auto; box-shadow: 0 8px 32px rgba(0,0,0,0.12);
        }
        .modal-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #eef0f2; }
        .modal-title { font-size: 15px; font-weight: 600; color: #1a1c20; }
        .modal-close { width: 28px; height: 28px; border-radius: 50%; border: none; background: transparent; color: #6b6f78; cursor: pointer; display: flex; align-items: center; justify-content: center; }
        .modal-body { padding: 16px 20px; }
        .modal-footer { display: flex; gap: 10px; justify-content: flex-end; padding: 12px 20px; border-top: 1px solid #eef0f2; }

        .brand-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
        .brand-card { padding: 10px; border: 1px solid #e2e4e8; border-radius: 8px; cursor: pointer; transition: all 0.12s; }
        .brand-card:hover { border-color: #3b49df; background: #f4f5ff; }
        .brand-card.selected { border-color: #3b49df; background: #e9ebfd; }
        .brand-label { font-size: 12px; font-weight: 600; color: #1a1c20; }
        .brand-type { font-size: 10px; color: #9ca0a8; margin-top: 2px; text-transform: uppercase; letter-spacing: 0.05em; }

        .form-group { margin-bottom: 12px; }
        .form-label { display: block; font-size: 12px; font-weight: 500; color: #6b6f78; margin-bottom: 4px; }
        .form-input { width: 100%; padding: 8px 10px; font-size: 13px; border: 1px solid #e2e4e8; border-radius: 6px; background: #fff; color: #1a1c20; font-family: inherit; box-sizing: border-box; }
        .form-input:focus { outline: none; border-color: #3b49df; box-shadow: 0 0 0 2px rgba(59,73,223,0.12); }
        .form-row { display: flex; gap: 10px; }
        .form-row .form-group { flex: 1; }
        .form-checkbox { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: 12px; color: #6b6f78; cursor: pointer; }
        .form-checkbox input { width: 16px; height: 16px; accent-color: #3b49df; }

        .btn { padding: 8px 18px; font-size: 13px; font-weight: 500; border: none; border-radius: 6px; cursor: pointer; font-family: inherit; transition: background 0.12s; }
        .btn-primary { background: #3b49df; color: #fff; }
        .btn-primary:hover { background: #2f3bc4; }
        .btn-secondary { background: #f5f6f8; color: #6b6f78; border: 1px solid #e2e4e8; }
        .btn-secondary:hover { background: #eef0f2; }
        .btn-outline { background: none; color: #3b49df; border: 1px solid #e2e4e8; }
        .btn-outline:hover { background: #f4f5ff; }
        .btn:disabled { opacity: 0.5; cursor: default; }

        .error-box { padding: 8px 12px; background: #fee9e9; color: #dc2626; border-radius: 6px; font-size: 12px; margin-bottom: 12px; }
        .test-result-box { padding: 8px 12px; background: #f5f6f8; border-radius: 6px; font-size: 12px; margin-bottom: 12px; color: #1a1c20; }

        .step-indicator { display: flex; gap: 8px; margin-bottom: 16px; }
        .step-dot { width: 8px; height: 8px; border-radius: 50%; background: #e2e4e8; }
        .step-dot.active { background: #3b49df; }
        .step-dot.done { background: #16a34a; }
      `}</style>
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-panel" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <span className="modal-title">Connect Camera</span>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>

          <div className="modal-body">
            <div className="step-indicator">
              <div className={`step-dot ${step >= 1 ? 'active' : ''} ${step > 1 ? 'done' : ''}`} />
              <div className={`step-dot ${step >= 2 ? 'active' : ''}`} />
            </div>

            {error && <div className="error-box">{error}</div>}
            {testResult && <div className="test-result-box">{testResult}</div>}

            {step === 1 && (
              <>
                <p style={{ fontSize: '13px', color: '#6b6f78', margin: '0 0 12px' }}>
                  Select your camera type:
                </p>
                <div className="brand-grid">
                  {BRAND_OPTIONS.map((b) => (
                    <div
                      key={b.brand}
                      className={`brand-card ${selectedBrand === b.brand ? 'selected' : ''}`}
                      onClick={() => setSelectedBrand(b.brand)}
                    >
                      <div className="brand-label">{b.label}</div>
                      <div className="brand-type">{b.category}</div>
                    </div>
                  ))}
                </div>
                <div className="form-group">
                  <label className="form-label">Camera Name / Location</label>
                  <input className="form-input" value={locationName} onChange={e => setLocationName(e.target.value)} placeholder="e.g. Front Entrance" />
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <p style={{ fontSize: '13px', fontWeight: 600, color: '#1a1c20', margin: '0 0 12px' }}>
                  {brandInfo?.label} — Connection Details
                </p>

                {isWebcam && (
                  <div className="form-group">
                    <label className="form-label">Device Index</label>
                    <input className="form-input" type="number" min="0" max="10" value={deviceIndex} onChange={e => setDeviceIndex(e.target.value)} />
                    <span style={{ fontSize: '11px', color: '#9ca0a8' }}>0 = built-in camera, 1 = external USB camera</span>
                  </div>
                )}

                {isCustomHttp && (
                  <div className="form-group">
                    <label className="form-label">Stream URL</label>
                    <input className="form-input" value={customRtspUrl} onChange={e => setCustomRtspUrl(e.target.value)} placeholder={selectedBrand === 'HTTP' ? 'http://192.168.1.100:8080/video' : 'rtsp://camera.local:8554/live'} />
                  </div>
                )}

                {needsIp && (
                  <>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">IP Address</label>
                        <input className="form-input" value={ipAddress} onChange={e => setIpAddress(e.target.value)} placeholder="192.168.1.100" />
                      </div>
                      <div className="form-group" style={{ maxWidth: '100px' }}>
                        <label className="form-label">Port</label>
                        <input className="form-input" value={port} onChange={e => setPort(e.target.value)} placeholder="554" />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Username</label>
                      <input className="form-input" value={username} onChange={e => setUsername(e.target.value)} placeholder="admin" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Password</label>
                      <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
                    </div>
                    {(selectedBrand === 'IMOU' || selectedBrand === 'DAHUA' || selectedBrand === 'HIKVISION') && (
                      <div className="form-group">
                        <label className="form-label">RTSP Stream</label>
                        <select className="form-input" value={rtspSubtype} onChange={e => setRtspSubtype(Number(e.target.value))}>
                          <option value={1}>Sub-stream (lower resolution, lower CPU)</option>
                          <option value={0}>Main stream (higher resolution)</option>
                        </select>
                      </div>
                    )}
                  </>
                )}

                <div className="form-checkbox">
                  <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
                  <span>Enable AI processing immediately</span>
                </div>
                <div className="form-checkbox">
                  <input type="checkbox" checked={alertOnUnknown} onChange={e => setAlertOnUnknown(e.target.checked)} />
                  <span>Alert on unknown faces</span>
                </div>
                <div className="form-checkbox">
                  <input type="checkbox" checked={verifyConnection} onChange={e => setVerifyConnection(e.target.checked)} />
                  <span>Verify connection before saving</span>
                </div>
              </>
            )}
          </div>

          <div className="modal-footer">
            {step === 1 ? (
              <>
                <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                <button className="btn btn-primary" onClick={() => setStep(2)} disabled={!locationName.trim()}>
                  Next: Connection Details
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-secondary" onClick={() => { setStep(1); setError(null); setTestResult(null); }}>Back</button>
                <button className="btn btn-outline" onClick={handleTest} disabled={loading}>
                  {loading ? 'Testing...' : 'Test Connection'}
                </button>
                <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !locationName.trim()}>
                  {loading ? 'Saving...' : 'Save Camera'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}