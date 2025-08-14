'use client';
import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/AdminLayout';
import '@/styles/global.css';
import axios  from 'axios';
import { useRouter } from 'next/navigation';
import { Settings2, UserRoundCog, Edit, Clock } from 'lucide-react';


export default function SeedTestConfig() {
  const [step, setStep] = useState(1);
  const [randomId, setRandomId] = useState('');
  const [copied, setCopied] = useState(false);
  const [description, setDescription] = useState('');
  const [spamFilters, setSpamFilters] = useState({});
  const [ispProviders, setIspProviders] = useState({});
  const [formError, setFormError] = useState('');
  const [filteredEmails, setFilteredEmails] = useState([]);
  const [email, setEmails] = useState([]);
  const [ispList, setIspList] = useState([]);

  const router = useRouter();

  const classifyISP = (email) => {
  const domain = email.split('@')[1].toLowerCase();

  if (domain.includes('gmail') || domain.includes('blu-edge.ai')) return 'Gmail';
  if (domain.includes('yahoo')) return 'Yahoo';
  if (domain.includes('zohomail')) return 'Zoho';
  if (domain.includes('aol')) return 'AOL';
  if (domain.includes('mailo')) return 'Mailo';
  if (domain.includes('mail.ru')) return 'Mail.ru';
  if (
    domain.includes('outlook') || 
    domain.includes('hotmail') || 
    domain.includes('onmicrosoft')
  ) return 'Microsoft';
  if (domain.includes('awsapps.com')) return 'AWS Workmail';

  return 'Other';
};



// const emails = [
//   { isp: "Zoho", email: "gowriganesh.97@zohomail.in" },
//   { isp: "Zoho", email: "muralidharan.99@zohomail.in" },
  
//   { isp: "Yahoo", email: "belwin.96@yahoo.com" },
//   { isp: "Yahoo", email: "muralidharan.99@yahoo.com" },
//   { isp: "Yahoo", email: "mkannan.01@yahoo.com" },
//   { isp: "Yahoo", email: "pojulameen@yahoo.com" },
  
//   { isp: "Gmail", email: "arivaragan.99@gmail.com" },
//   { isp: "Gmail", email: "amalwafa.01@gmail.com" },
//   { isp: "Gmail", email: "gautham.techie01@gmail.com" },
//   { isp: "Gmail", email: "sakthi.ssn01@gmail.com" },
//   { isp: "Gmail", email: "kumarsureshhh58@gmail.com" },
//   { isp: "Gmail", email: "gowrig4231@gmail.com" },
//   { isp: "Gmail", email: "rajbelwin.99@gmail.com" },
//   { isp: "Gmail", email: "muralidharan.99tech@gmail.com" },

//   { isp: "Work - AWS", email: "muralidharan@blueedge.awsapps.com" },
//   { isp: "Work - AWS", email: "mugesh@blueedge.awsapps.com" },

//   { isp: "Gmail", email: "ma.bo@blu-edge.ai" },
//   { isp: "Gmail", email: "mk.bo@blu-edge.ai" },
//   { isp: "Gmail", email: "br.bo@blu-edge.ai" },

//   { isp: "Microsoft", email: "murali@blueoshan.onmicrosoft.com" },
//   { isp: "Microsoft", email: "mugesh@blueoshan.onmicrosoft.com" },

//   { isp: "AOL", email: "sureshh01@aol.com" },
//   { isp: "AOL", email: "srikumarann02@aol.com" },
//   { isp: "AOL", email: "krishnan.anantha@aol.com" },
//   { isp: "AOL", email: "cksakthi@aol.com" },
//   { isp: "AOL", email: "muralidharan.99@aol.com" },

//   { isp: "Mailo", email: "mkannan.01@mailo.com" },
//   { isp: "Mailo", email: "muralidharan.99@mailo.com" },
//   { isp: "Mailo", email: "anantha@mailo.com" },

//   { isp: "Microsoft", email: "mathan838@hotmail.com" },
//   { isp: "Microsoft", email: "anantha00@hotmail.com" },
//   { isp: "Microsoft", email: "mkannan.01@hotmail.com" },
//   { isp: "Microsoft", email: "muralidharan.99@hotmail.com" },
//   { isp: "Microsoft", email: "madhan002@hotmail.com" },
//   { isp: "Microsoft", email: "belwin02@hotmail.com" },

//   { isp: "Microsoft", email: "ananthakrishnan.02@outlook.com" },
//   { isp: "Microsoft", email: "kumaransri.00@outlook.com" },
//   { isp: "Microsoft", email: "mugesh2810@outlook.com" },
//   { isp: "Microsoft", email: "sakthi.ssn01@outlook.com" },
//   { isp: "Microsoft", email: "asphia97@outlook.com" },
//   { isp: "Microsoft", email: "sakthi2035@outlook.com" },
//   { isp: "Microsoft", email: "sureshh4321@outlook.com" },
//   { isp: "Microsoft", email: "srikumaran04@outlook.com" }
// ];

  const providerMap = {
    Google: "google_safe",
    "Spam Assassin": "barracuda",
    "Spam Filters": "generic_filters"
  };


useEffect(() => {
  setRandomId(generateRandomId());

  const fetchEmails = async () => {
    try {
      const response = await axios.get('http://localhost:3000/seedlist', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
      });

      const dynamicEmails = response.data.emails || [];

      const mapped = dynamicEmails.map(email => ({
        isp: classifyISP(email),
        email,
      }));

      setEmails(mapped);

      // Dynamically extract unique ISP labels
      const uniqueISPs = [...new Set(mapped.map(e => e.isp))];
      setIspList(uniqueISPs);
    } catch (err) {
            if (err.response?.status === 401) {
              // Redirect to homepage or login
              router.push('/');
            } else {
              console.error('Failed to fetch Postmaster accounts:', err);
            }
          }
  };

  fetchEmails();
}, []);

function generateRandomId() {
  const getRandomChunk = () => {
    let chunk = '';
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    for (let i = 0; i < 4; i++) {
      chunk += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return chunk;
  };

  const chunks = [];
  for (let i = 0; i < 3; i++) {
    chunks.push(getRandomChunk());
  }

  return `ID:${chunks.join(':')}`;
}

  const handleSpamFilterChange = (label) => {
    setSpamFilters(prev => ({ ...prev, [label]: !prev[label] }));
  };

  const handleISPProviderChange = (label) => {
    setIspProviders(prev => ({ ...prev, [label]: !prev[label] }));
  };

  const handleNext = () => {
    const spamSelected = Object.values(spamFilters).some(val => val);
    const ispSelected = Object.values(ispProviders).some(val => val);

    if (!spamSelected || !ispSelected) {
      setFormError('Please select at least one Spam Filter and one ISP Provider.');
      return;
    }

    const selectedISPs = Object.keys(ispProviders).filter(key => ispProviders[key]);
    const matchedEmails = email
      .filter(email => selectedISPs.includes(email.isp))
      .map(e => e.email);

    setFilteredEmails(matchedEmails);
    setFormError('');
    setStep(2);
  };

  const handleSubmit = async(e) => {
    e.preventDefault();

    const spam_filters = Object.keys(spamFilters)
      .filter(key => spamFilters[key])
      .map(key => providerMap[key])
      .filter(Boolean);

    const mail_providers = Object.keys(ispProviders).filter(key => ispProviders[key]);

    const payload = {
      report_id: randomId,
      spam_filters,
      mail_providers,
      emails: filteredEmails
    };

    if (description.trim()) {
      payload.description = description.trim();
    }

    try {
        await axios.post("http://localhost:3000/reports/create", payload, {
            headers: {
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
            'Content-Type': 'application/json'
            }
        });
        router.push('/seed-test');
    } catch (error) {
        if (error.response && error.response.status === 401) {
            router.push('/');
        } else {
            console.error('API Error:', error);
        }
    }

  };

  const downloadList = (list, filename) => {
    const blob = new Blob([list.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
    <h4 className="admin__content-title">Seed Test Configuration</h4>
    <div className="admin__accordion">

        {/* STEP 1: Provider Config */}
        <div className="admin__accordion__item">

        <div className="admin__accordion-title">
            <div className="admin__accordion-title-left">
                <div className="admin__accordion-title-icon" data-lucide="settings-2" />
                    <Settings2 size={18} strokeWidth={2} /> Provider Config
                </div>

            {step === 2 && (
                <div
                className="admin__accordion-title-right admin__accordion-edit-btn"
                onClick={() => setStep(1)}
                >
                 <Edit size={14} strokeWidth={2} /> Edit
                </div>
            )}
        </div>



        {/* Conditionally show content */}
        {step === 1 && (
            <div className="admin__accordion-content">
            <h6 className="admin__accordion-subtitle">Spam Filter</h6>
            {Object.keys(providerMap).map(label => (
                <label key={label} className="switch">
                <input
                    type="checkbox"
                    className="switch__checkbox"
                    checked={!!spamFilters[label]}
                    onChange={() => handleSpamFilterChange(label)}
                />
                <div className="switch__btn" />
                <span className="label">{label}</span>
                </label>
            ))}

<h6 className="admin__accordion-subtitle">ISP Provider</h6>
<div className="admin__accordion-row">
  {Array.from({ length: Math.ceil(ispList.length / 3) }, (_, i) => (
    <div key={i} className="admin__accordion-col">
      {ispList.slice(i * 3, i * 3 + 3).map(label => (
        <label key={label} className="switch">
          <input
            type="checkbox"
            className="switch__checkbox"
            checked={!!ispProviders[label]}
            onChange={() => handleISPProviderChange(label)}
          />
          <div className="switch__btn" />
          <span className="label">{label}</span>
        </label>
      ))}
    </div>
  ))}
</div>


            {formError && <p style={{ color: 'red', marginTop: '10px' }}>{formError}</p>}

            <div className="admin__accordion-buttons">
                <button className="admin__accordion-btn" onClick={handleNext}>Next</button>
            </div>
            </div>
        )}
        </div>

        {/* STEP 2: User Credentials */}
        <div className="admin__accordion__item">
        <div className="admin__accordion-title">
        <div className="admin__accordion-title-left">
        <div className="admin__accordion-title-icon" data-lucide="settings-2"></div>
            <UserRoundCog size={18} strokeWidth={2} /> Seed Information
        </div>
        {step === 1 && (
                <div
                className="admin__accordion-title-right admin__accordion-pending-btn"
                onClick={() => setStep(1)}
                >
                 <Clock size={14} strokeWidth={2} /> Pending
                </div>
            )}
        </div>


        {/* Conditionally show content */}
        {step === 2 && (
            <div className="admin__accordion-content">
            <form className="admin__accordion-form" onSubmit={handleSubmit}>
                <div className="admin__accordion-form-field">
                <label className="admin__accordion-form-label">Description (optional)</label>
                <textarea
                    className="admin__accordion-form-input"
                    rows="4"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                />
                </div>

                <div className="admin__accordion-form-field">
                <label className="admin__accordion-form-label">
                    Use downloaded email list to distribute seed test instructions
                </label>
                <button
                    className="admin__accordion-download-btn"
                    type="button"
                    onClick={() => downloadList(filteredEmails, 'emails.csv')}
                >
                    <span data-lucide="download" /> Download as .CSV
                </button>
                <button
                    className="admin__accordion-download-btn"
                    type="button"
                    onClick={() => downloadList(filteredEmails, 'emails.txt')}
                >
                    <span data-lucide="download" /> Download as .TXT
                </button>
                </div>

                <div className="admin__accordion-form-field">
                <label className="admin__accordion-form-label">ID Value</label>
                <input className="admin__accordion-form-input" type="text" value={randomId} readOnly />
                <div
                    className="admin__accordion-form-copytext"
                    onClick={() => {
                    navigator.clipboard.writeText(randomId);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                    }}
                    style={{ cursor: 'pointer' }}
                >
                    {copied ? 'Copied!' : 'Copy'} <span data-lucide="copy" />
                </div>
                </div>

                <div className="admin__accordion-form-field">
                <label className="admin__accordion-form-label">Emails to test</label>
                <textarea
                    className="admin__accordion-form-input"
                    rows="6"
                    value={filteredEmails.join(', ')}
                    readOnly
                />
                </div>

                <div className="admin__accordion-buttons">
                {/* <button
                    className="admin__accordion-btn"
                    type="button"
                    onClick={() => setStep(1)}
                    style={{ marginRight: '1rem' }}
                >
                    Back
                </button> */}
                <button className="admin__accordion-form-btn" type="submit">Start Test</button>
                </div>
            </form>
            </div>
        )}
        </div>

    </div>
    </AdminLayout>
  );
}
