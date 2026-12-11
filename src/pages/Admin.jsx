import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import PostEditor from '../admin/PostEditor';
import ChatPanel from '../admin/ChatPanel';

const IS_DEV = import.meta.env.DEV;
const API_URL = import.meta.env.VITE_API_URL;
const DEV_API = 'http://localhost:5000';

const arkinOptions = [
  'Agent-arkin.png',
  'Arkin-Leftside-Pointing-Grey.png',
  'Mobile-arkin.png',
  'animations-arkin.png',
  'arkin.png',
  'rightside-pointing-arkin.png',
  'arkincontentcreation.png',
  'arkinleadgeneration.png',
  'strategy.png',
  'contactarkine.png',
  'whatsapparkine.png',
  'productsarkine.png',
];

const schemas = {
  services: {
    title: 'Services',
    fields: [
      { name: 'title', type: 'text' },
      { name: 'description', type: 'textarea' },
      { name: 'eyebrow', type: 'text' },
      { name: 'features', type: 'textarea', note: 'Comma separated' },
      { name: 'image', type: 'select', options: arkinOptions, note: 'Select Arkin character', optional: true }
    ]
  },
  work: {
    title: 'Work',
    fields: [
      { name: 'title', type: 'text' },
      { name: 'description', type: 'textarea' },
      { name: 'industry', type: 'text', note: 'e.g. Fintech · Lending' },
      { name: 'category', type: 'select', options: ['mobile-app', 'web-app', 'ai-automation', 'ai-agent', 'content-creation'] },
      { name: 'image', type: 'file', note: 'Upload project screenshot', optional: true },
      { name: 'arkin_image', type: 'select', options: arkinOptions, note: 'Select Arkin character', optional: true },
      { name: 'url', type: 'text', note: 'Optional: Link to live project', optional: true }
    ]
  },
  products: {
    title: 'Products',
    fields: [
      { name: 'name', type: 'text' },
      { name: 'description', type: 'textarea' },
      { name: 'price', type: 'text' },
      { name: 'features', type: 'textarea', note: 'Comma separated' },
      { name: 'image', type: 'file', note: 'Upload any product image', optional: true }
    ]
  },
  // Posts are edited by src/admin/PostEditor.jsx rather than the generic form
  // below. `fields` here only decides the columns in the listing table.
  posts: {
    title: 'Blog Posts',
    editor: 'post',
    fields: [
      { name: 'title', type: 'text' },
      { name: 'status', type: 'text' },
      { name: 'author', type: 'text' },
      { name: 'published_at', type: 'date' },
      { name: 'views', type: 'text' }
    ]
  },
  learn: {
    title: 'Learn',
    fields: [
      { name: 'title', type: 'text' },
      { name: 'content', type: 'textarea' },
      { name: 'author', type: 'text' },
      { name: 'date', type: 'date' }
    ]
  },
  testimonials: {
    title: 'Testimonials',
    fields: [
      { name: 'name', type: 'text' },
      { name: 'company', type: 'text' },
      { name: 'text', type: 'textarea' }
    ]
  }
};

export default function Admin() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('services');
  const [data, setData] = useState([]);
  const [contactData, setContactData] = useState({});
  const [formData, setFormData] = useState({});
  const [selectedFile, setSelectedFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  // 'writer' accounts only ever see Blog Posts. The API enforces the same
  // rule, so hiding the tabs is a courtesy rather than the security boundary.
  const [role, setRole] = useState('admin');

  useEffect(() => {
    if (IS_DEV) return;
    fetch(`${API_URL}/session.php`, { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (!d?.user?.role) return;
        setRole(d.user.role);
        // Writers have no access to any other tab, so do not leave them
        // looking at one the API will refuse.
        if (d.user.role === 'writer') setActiveTab('posts');
      })
      .catch(() => {});
  }, []);

  const isWriter = role === 'writer';
  const visibleSchemas = isWriter ? { posts: schemas.posts } : schemas;

  // Access is enforced by ProtectedRoute (server session) and by the API itself.
  useEffect(() => {
    if (activeTab === 'contact') {
      fetchContact();
    } else if (activeTab === 'leads') {
      fetchLeads();
    } else if (activeTab === 'chat') {
      // Nothing to do: ChatPanel fetches from its own endpoint and shows its
      // own loading state, and the spinner below already skips this tab.
    } else {
      fetchData();
    }
  }, [activeTab]);

  // Enquiries come from their own endpoint: unlike the content tables, reads
  // are admin-only because this is personal data submitted by the public.
  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res = await fetch(IS_DEV ? `${DEV_API}/leads` : `${API_URL}/leads.php`, {
        credentials: 'include',
      });
      if (res.status === 401) {
        navigate('/admin/login');
        return;
      }
      const json = await res.json();
      setData(Array.isArray(json) ? json : []);
    } catch (e) {
      console.error(e);
      setData([]);
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    localStorage.removeItem('admin_auth');
    if (!IS_DEV) {
      try {
        await fetch(`${API_URL}/logout.php`, { method: 'POST', credentials: 'include' });
      } catch (e) {
        console.error('Logout request failed', e);
      }
    }
    navigate('/admin/login');
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setFormData({});
    setEditingId(null);
  };

  const apiUrl = (path) => IS_DEV
    ? `${DEV_API}/${path}`
    : `${API_URL}/${path}.php`;

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(apiUrl(activeTab));
      const json = await res.json();
      setData(Array.isArray(json) ? json : []);
    } catch (e) {
      console.error(e);
      setData([]);
    }
    setLoading(false);
  };

  const fetchContact = async () => {
    setLoading(true);
    try {
      const res = await fetch(apiUrl('contact'));
      const json = await res.json();
      setContactData(json);
      setFormData(json);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleInputChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setSelectedFile(files[0]);
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const uploadFile = async (file) => {
    if (IS_DEV) return file.name;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${API_URL}/upload.php`, { method: 'POST', credentials: 'include', body: fd });
    const json = await res.json();
    if (json.status === 'success') return json.fileName;
    throw new Error(json.message || 'Upload failed');
  };

  /**
   * Uploads for the post editor.
   *
   * The cover image column stores a bare filename (postImageSrc adds the
   * /pictures/ prefix), while an image dropped into the article body has to
   * be a real src. One uploader, two shapes.
   */
  const uploadImageForEditor = async (file, opts = {}) => {
    const name = await uploadFile(file);
    return opts.raw ? name : `/pictures/${name}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (activeTab === 'contact') {
        await fetch(IS_DEV ? `${DEV_API}/contact/1` : `${API_URL}/contact.php`, {
          method: IS_DEV ? 'PATCH' : 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(formData)
        });
        alert('Contact updated!');
        fetchContact();
        setLoading(false);
        return;
      }

      let payload = { ...formData };

      if (selectedFile) {
        payload.image = await uploadFile(selectedFile);
      }

      if ((activeTab === 'products' || activeTab === 'services') && payload.features && typeof payload.features === 'string') {
        payload.features = payload.features.split(',').map(f => f.trim());
      }

      // The keywords column is TEXT holding JSON, so that it works on the
      // older MySQL shared hosting runs. Sending [] rather than "[]" would
      // store the string "Array".
      if (activeTab === 'posts') {
        payload.keywords = JSON.stringify(
          Array.isArray(payload.keywords) ? payload.keywords : [],
        );
        // An empty date column rejects '' but accepts NULL.
        if (!payload.published_at) payload.published_at = null;
        // Not a column; it is derived, and sending it would be rejected by
        // the column whitelist anyway.
        delete payload.views;
      }

      if (activeTab === 'work' && payload.results && typeof payload.results === 'string') {
        try {
          payload.results = JSON.parse(payload.results);
        } catch {
          alert('Results must be a valid JSON array');
          setLoading(false);
          return;
        }
      }

      const url = IS_DEV
        ? (editingId ? `${DEV_API}/${activeTab}/${editingId}` : `${DEV_API}/${activeTab}`)
        : (editingId ? `${API_URL}/${activeTab}.php?id=${editingId}` : `${API_URL}/${activeTab}.php`);
      const method = editingId ? (IS_DEV ? 'PATCH' : 'PUT') : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (res.status === 401) {
        alert('Your session expired. Please sign in again.');
        navigate('/admin/login');
        return;
      }

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save');
      }

      setFormData({});
      setSelectedFile(null);
      setEditingId(null);
      fetchData();
      alert('Saved successfully!');
    } catch (err) {
      console.error(err);
      alert('Error: ' + err.message);
    }
    setLoading(false);
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setSelectedFile(null);
    let edited = { ...item };
    if ((activeTab === 'products' || activeTab === 'services') && Array.isArray(edited.features)) {
      edited.features = edited.features.join(', ');
    }
    if (activeTab === 'work' && typeof edited.results === 'object') {
      edited.results = JSON.stringify(edited.results);
    }
    setFormData(edited);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure?')) return;
    const res = await fetch(IS_DEV ? `${DEV_API}/${activeTab}/${id}` : `${API_URL}/${activeTab}.php?id=${id}`, {
      method: 'DELETE',
      credentials: 'include'
    });

    if (res.status === 401) {
      alert('Your session expired. Please sign in again.');
      navigate('/admin/login');
      return;
    }

    fetchData();
  };

  return (
    <AdminLayout
      activeTab={activeTab}
      onTabChange={handleTabChange}
      schemas={visibleSchemas}
      handleLogout={handleLogout}
      showAdminTabs={!isWriter}
    >
      <h2 className="admin-title">
        {activeTab === 'contact' ? 'Contact Settings'
          : activeTab === 'leads' ? 'Enquiries'
          : activeTab === 'chat' ? 'Arkin Conversations'
          : schemas[activeTab]?.title}
      </h2>

      {activeTab === 'chat' ? (
        <ChatPanel cap={24} />
      ) : activeTab === 'leads' ? (
        <LeadsPanel leads={data} loading={loading} onDelete={handleDelete} />
      ) : (
      <>
      {schemas[activeTab]?.editor === 'post' ? (
        <PostEditor
          value={formData}
          onChange={setFormData}
          onSubmit={handleSubmit}
          onCancel={() => { setEditingId(null); setFormData({}); }}
          editing={Boolean(editingId)}
          saving={loading}
          onUploadImage={uploadImageForEditor}
        />
      ) : (
      <form className="admin-form" onSubmit={handleSubmit}>
        {activeTab === 'contact' ? (
          <>
            <div className="form-group">
              <label>Email</label>
              <input type="text" name="email" value={formData.email || ''} onChange={handleInputChange} required />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input type="text" name="phone" value={formData.phone || ''} onChange={handleInputChange} required />
            </div>
            <div className="form-group">
              <label>Address</label>
              <input type="text" name="address" value={formData.address || ''} onChange={handleInputChange} required />
            </div>
          </>
        ) : (
          schemas[activeTab]?.fields.map(field => (
            <div className="form-group" key={field.name}>
              <label>
                {field.name}
                {field.note && <span style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'none', fontWeight: 400, marginLeft: '6px' }}>({field.note})</span>}
              </label>
              {field.type === 'textarea' ? (
                <textarea name={field.name} value={formData[field.name] || ''} onChange={handleInputChange} required={!field.optional} />
              ) : field.type === 'select' ? (
                <select name={field.name} value={formData[field.name] || ''} onChange={handleInputChange} required={!field.optional} style={{ padding: '14px 18px', border: '1px solid #cbd5e1', borderRadius: '12px', width: '100%', fontSize: '16px' }}>
                  <option value="">Select {field.name}</option>
                  {field.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              ) : (
                <input type={field.type} name={field.name} value={field.type === 'file' ? undefined : (formData[field.name] || '')} onChange={handleInputChange} required={field.type !== 'file' && !field.optional} />
              )}
            </div>
          ))
        )}

        <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
          <button type="submit" className="admin-btn" disabled={loading}>
            {loading ? 'Saving...' : activeTab === 'contact' ? 'Save Contact Info' : editingId ? 'Update Item' : 'Add New Item'}
          </button>
          {editingId && (
            <button type="button" className="admin-btn-outline" onClick={() => { setEditingId(null); setFormData({}); }}>
              Cancel Edit
            </button>
          )}
        </div>
      </form>
      )}

      {activeTab !== 'contact' && !loading && (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                {schemas[activeTab]?.fields.map(f => (
                  <th key={f.name}>{f.name.charAt(0).toUpperCase() + f.name.slice(1)}</th>
                ))}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map(item => (
                <tr key={item.id}>
                  {schemas[activeTab]?.fields.map(f => (
                    <td key={f.name}>
                      {Array.isArray(item[f.name])
                        ? item[f.name].join(', ')
                        : String(item[f.name] ?? '').length > 50
                          ? String(item[f.name]).substring(0, 50) + '...'
                          : item[f.name]}
                    </td>
                  ))}
                  <td style={{ minWidth: '160px' }}>
                    <button className="admin-btn-edit" onClick={() => handleEdit(item)}>Edit</button>
                    <button className="admin-btn-danger" onClick={() => handleDelete(item.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={schemas[activeTab]?.fields.length + 1} style={{ textAlign: 'center', color: '#94a3b8', padding: '40px' }}>
                    No items found. Add one above!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      </>
      )}

      {loading && activeTab !== 'leads' && activeTab !== 'chat' && (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading...</div>
      )}
    </AdminLayout>
  );
}

/** Badge for a delivery outcome recorded against a lead. */
// call_at is stored in UTC as "YYYY-MM-DD HH:MM:SS".
const callTime = (utc, tz) => {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: tz,
    }).format(new Date(`${utc.replace(' ', 'T')}Z`));
  } catch {
    return utc;
  }
};

const StatusPill = ({ label, status, error }) => {
  const tone = status === 'sent' ? { bg: '#dcfce7', fg: '#166534' }
    : status === 'failed' ? { bg: '#fee2e2', fg: '#991b1b' }
    : { bg: '#f1f5f9', fg: '#475569' };

  return (
    <span
      title={error || undefined}
      style={{
        display: 'inline-block', padding: '3px 9px', borderRadius: '999px',
        background: tone.bg, color: tone.fg, fontSize: '11px', fontWeight: 700,
        letterSpacing: '0.04em', marginRight: '6px', whiteSpace: 'nowrap',
        cursor: error ? 'help' : 'default',
      }}
    >
      {label}: {status}
    </span>
  );
};

/**
 * Enquiries are read-only. They are a record of what a member of the public
 * sent, so editing them would only ever misrepresent it - the sole action is
 * deleting one.
 */
const LeadsPanel = ({ leads, loading, onDelete }) => {
  if (loading) {
    return <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading enquiries...</div>;
  }

  if (!leads.length) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: '#94a3b8' }}>
        <p style={{ fontSize: '17px', fontWeight: 600, color: '#475569' }}>No enquiries yet.</p>
        <p style={{ marginTop: '8px' }}>Submissions from the contact form will appear here.</p>
      </div>
    );
  }

  const failed = leads.filter((l) => l.mail_status === 'failed' || l.webhook_status === 'failed').length;

  return (
    <>
      <div style={{ display: 'flex', gap: '20px', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '15px', color: '#475569' }}>
          <strong>{leads.length}</strong> enquir{leads.length === 1 ? 'y' : 'ies'}
        </span>
        {failed > 0 && (
          <span style={{ fontSize: '14px', color: '#991b1b', fontWeight: 600 }}>
            {failed} had a delivery problem - hover the badge for the reason
          </span>
        )}
      </div>

      <div style={{ display: 'grid', gap: '16px' }}>
        {leads.map((lead) => (
          <div
            key={lead.id}
            style={{
              border: '1px solid #e2e8f0', borderRadius: '16px', padding: '22px 24px',
              background: '#fff',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                  {lead.name}{lead.company ? ` - ${lead.company}` : ''}
                </div>
                <div style={{ fontSize: '14px', color: '#475569', marginTop: '4px' }}>
                  <a href={`mailto:${lead.email}`} style={{ color: '#1e88e5' }}>{lead.email}</a>
                  {lead.phone ? ` · ${lead.phone}` : ''}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '13px', color: '#94a3b8' }}>
                  {new Date(lead.created_at.replace(' ', 'T')).toLocaleString('en-IN')}
                </div>
                <div style={{ marginTop: '8px' }}>
                  <StatusPill label="Mail" status={lead.mail_status} error={lead.mail_error} />
                  <StatusPill label="CRM" status={lead.webhook_status} error={lead.webhook_error} />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '14px 0' }}>
              {[lead.role, lead.service, lead.budget].filter(Boolean).map((v) => (
                <span key={v} style={{
                  fontSize: '12px', padding: '4px 10px', borderRadius: '999px',
                  background: '#f1f5f9', color: '#334155', fontWeight: 600,
                }}>{v}</span>
              ))}
            </div>

            {lead.call_at && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', margin: '0 0 14px',
                padding: '10px 14px', borderRadius: '12px', background: '#E3EFFC', color: '#1565C0', fontSize: '14px',
              }}>
                <strong>Call requested:</strong>
                <span>{callTime(lead.call_at, 'Asia/Kolkata')} IST</span>
                {lead.call_tz && lead.call_tz !== 'Asia/Kolkata' && (
                  <span style={{ color: '#475569' }}>({callTime(lead.call_at, lead.call_tz)}, {lead.call_tz})</span>
                )}
                {lead.call_mail_status === 'failed' && <span style={{ color: '#b91c1c', fontWeight: 600 }}>Email failed</span>}
              </div>
            )}

            <p style={{ fontSize: '15px', lineHeight: 1.6, color: '#334155', whiteSpace: 'pre-wrap', margin: 0 }}>
              {lead.message}
            </p>

            <div style={{ marginTop: '18px' }}>
              <button className="admin-btn-danger" onClick={() => onDelete(lead.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};
