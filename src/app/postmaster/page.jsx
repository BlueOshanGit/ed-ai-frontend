'use client';
import React from 'react';
import AdminLayout from '../../components/AdminLayout';
import '@/styles/global.css'
import { useEffect , useState , useRef } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { ChevronDown , CircleX ,Plus ,Search   } from 'lucide-react';
const defaultVisibleColumns = {
    spam: true,
    ipReputation: true,
    domainReputation: true,
    spf: true,
    dkim: true,
    dmarc: true,
  };

export default function PostmasterPage() {

  const router = useRouter();
  const [accounts, setAccounts] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState('Select Account');
  const [domainData, setDomainData] = useState([]);
  const dropdownRef = useRef(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filterRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastSyncDate, setLastSyncDate] = useState('');
  const [authCode, setAuthCode] = useState('');

  const getDefaultDateRange = () => {
  const end = new Date();
  const start = new Date();
  start.setMonth(start.getMonth() - 1);
  const format = d => d.toISOString().split('T')[0];
  return { start: format(start), end: format(end) };
};

  

  const [visibleColumns, setVisibleColumns] = useState(defaultVisibleColumns);

const constructDomainData = (rawData) => {
  return rawData.map((entry) => {
    const stats = entry.latestStats || {};
    const ipReputation = stats.ipReputations?.[0]?.reputation || '-';

    const getStatus = (value) => {
      if (value === 1) return 'PASS';
      if (value === 0) return 'FAIL';
      return '-'; // if value is undefined/null
    };

    return {
      domain: entry.domain,
      domainReputation: stats.domainReputation || '-',
      spf: getStatus(stats.spfSuccessRatio),
      dkim: getStatus(stats.dkimSuccessRatio),
      dmarc: getStatus(stats.dmarcSuccessRatio),
      ipReputation: ipReputation,
    };
  });
};




  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setIsFilterOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);



  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const fetchAccounts = async () => {
      const authToken = localStorage.getItem('authToken');
      if (!authToken) {
        router.push('/');
        return;
      }

      try {
        const res = await axios.get('http://localhost:3000/postmaster/accounts', {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        if (Array.isArray(res.data) && res.data.length > 0) {
          const firstAccount = res.data[0];
          setAccounts(res.data);
          setSelectedEmail(firstAccount.email);

          // Fetch domain data
          try {
            const domainRes = await axios.get(
              `http://localhost:3000/postmaster/accounts/${firstAccount.account_id}/domains`,
              {
                headers: {
                  Authorization: `Bearer ${authToken}`,
                },
              }
            );
            const formatted = constructDomainData(domainRes.data);
            setDomainData(formatted);
            if (domainRes.data?.[0]?.latestDate) {
              setLastSyncDate(domainRes.data[0].latestDate);
            }
          } catch (err) {
            if (err.response?.status === 401) {
              // Redirect to homepage or login
              router.push('/');
            } else {
              console.error('Failed to fetch Postmaster accounts:', err);
            }
          }
        }
      } catch (err) {
        if (err.response?.status === 401) {
          // Redirect to homepage or login
          router.push('/');
        } else {
          console.error('Failed to fetch Postmaster accounts:', err);
        }
      }
    };

    fetchAccounts();
  }, [router]);


  const filteredData = domainData.filter(item =>
  item.domain?.toLowerCase().includes(searchQuery)
  );  
  

  return (
    <AdminLayout>
      <div className="snds__header mb-20">
          <div className="snds__col-left">
              <h3 className="mb-10">Postmaster</h3>
              <p>Last Sync: {lastSyncDate || 'N/A'}</p>
          </div>
          <div className="snds__col-right">
            <div
              ref={dropdownRef}
              className={`dropdown-area ${isDropdownOpen ? 'active' : ''}`}
            >
              <button
                className="btn btn--light btn--icon"
                onClick={() => setIsDropdownOpen(prev => !prev)}
              >
                {selectedEmail} <ChevronDown />
              </button>
              <ul className="dropdown">
                {accounts.map((account, idx) => (
                  <li key={idx} className="dropdown__item">
                    <span
                      style={{ cursor: 'pointer', flex: 1 }}
                      onClick={async () => {
                        setSelectedEmail(account.email);
                        try {
                          const authToken = localStorage.getItem('authToken');
                          const domainRes = await axios.get(
                            `http://localhost:3000/postmaster/accounts/${account.account_id}/domains`,
                            {
                              headers: {
                                Authorization: `Bearer ${authToken}`,
                              },
                            }
                          );
                          const formatted = constructDomainData(domainRes.data);
                          setDomainData(formatted);

                          // ✅ Fix: Also update the latest sync date here
                          if (domainRes.data?.[0]?.latestDate) {
                            setLastSyncDate(domainRes.data[0].latestDate);
                          } else {
                            setLastSyncDate('');
                          }

                        } catch (err) {
            if (err.response?.status === 401) {
              // Redirect to homepage or login
              router.push('/');
            } else {
              console.error('Failed to fetch Postmaster accounts:', err);
            }
          }
                      }}
                      >
                      {account.email}
                    </span>
                    <span
                      style={{ cursor: 'pointer', marginLeft: '10px' }}
                      onClick={async (e) => {
                        e.stopPropagation(); // Prevent triggering the email click above
                        try {
                          const authToken = localStorage.getItem('authToken');
                          await axios.delete(`http://localhost:3000/postmaster/accounts/${account.account_id}`, {
                            headers: {
                              Authorization: `Bearer ${authToken}`,
                            },
                          });
                          window.location.reload()

                          // After delete, remove from state
                          setAccounts(prev => prev.filter(a => a.account_id !== account.account_id));
                          // Optionally clear selected email/domain data if it was this account
                          if (selectedEmail === account.email) {
                            setSelectedEmail('Select Account');
                            setDomainData([]);
                          }
                          
                        } catch (err) {
                          if (err.response?.status === 401) {
                            // Redirect to homepage or login
                            router.push('/');
                          } else {
                            console.error('Failed to fetch Postmaster accounts:', err);
                          }
                        }
                      }}
                    >
                      <CircleX />
                    </span>
                  </li>
                ))}
                <a
                href='http://localhost:3000/auth/google'
                  className="dropdown__item dropdown__item--divider"
                  style={{ cursor: 'pointer' }}
                >
                  <Plus /> Add Account
                </a>
              </ul>
            </div>

          </div>
      </div>
      {/* <div className="overlay-popup overlay-popup--40 d-none">
          <div className="overlay-popup__header">
              Add Account - Connect to Microsoft SNDS
              <span className="overlay-popup__close" data-lucide="x"></span>
          </div>
          <div className="overlay-popup__body">
              <form className="form">
                  <div className="form__field">
                      <label className="form__label">Account Name</label>
                      <input className="form__input" type="text" placeholder="e.g. admin@blueoshan.com" />
                  </div>
                  <div className="form__field">
                      <label className="form__label">Access Key</label>
                      <input className="form__input" type="text" placeholder="e.g. 5643babd-26ff-ae83-373d-74f9a0098779" />
                  </div>
                  <div className="form__field form__field--2">
                      <button className="btn btn--primary" type="submit">Connect</button>
                      <button className="btn btn--secondary" type="button">Cancel</button>
                  </div>
              </form>
              <div className="card card--info">
                  <div className="card__header">
                      <span data-lucide="message-circle-question-mark"></span>How to get your SNDS Key:
                  </div>
                  <div className="card__body bg-white text-dark">
                      <p className="mb-15">Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book.</p>
                      <p>It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged.</p>
                  </div>
              </div>
          </div>
      </div>
      <div className="overlay-popup__backdrop-shadow d-none"></div> */}
      <div className="snds">
          <div className="two-col__row">
          <div className="search ml-inherit">
              <Search />
              <input
                className="search-input"
                type="search"
                placeholder="Search by domain"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value.toLowerCase())}
              />
          </div>
          <div
            ref={filterRef}
            className={`snds-filter ${isFilterOpen ? 'active' : ''}`}
          >
            <button
              className="btn btn--light btn--icon"
              onClick={() => setIsFilterOpen(prev => !prev)}
            >
              Edit Columns <span data-lucide="chevron-down"></span>
            </button>
            <div className={`snds-filter__dropdown ${isFilterOpen ? '' : 'd-none'}`}>
                  <div className="snds-filter__dropdown-header">
                      <button
                        className="snds-filter__btn btn btn--transparent text-primary"
                        onClick={() =>
                          setVisibleColumns({
                            spam: true,
                            ipReputation: true,
                            domainReputation: true,
                            spf: true,
                            dkim: true,
                            dmarc: true
                          })
                        }
                      >
                        Select All
                      </button>
                      <button
                        className="snds-filter__btn btn btn--transparent text-primary"
                        onClick={() =>
                          setVisibleColumns({
                            spam: false,
                            ipReputation: false,
                            domainReputation: false,
                            spf: false,
                            dkim: false,
                            dmarc: false
                          })
                        }
                      >
                        Clear All
                      </button>
                  </div>
                  <div className="snds-filter__dropdown-body">
                      <div className="snds-filter__dropdown-col">
                          <h5 className="mb-10">Reputation</h5>
                          <label className="switch">
                            <input
                              className="switch__checkbox"
                              type="checkbox"
                              checked={visibleColumns.spam}
                              onChange={() =>
                                setVisibleColumns(prev => ({ ...prev, spam: !prev.spam }))
                              }
                            />
                            <div className="switch__btn"></div>
                            <span className="switch__label">Spam</span>
                          </label>
                          <label className="switch">
                            <input
                              className="switch__checkbox"
                              type="checkbox"
                              checked={visibleColumns.ipReputation}
                              onChange={() =>
                                setVisibleColumns(prev => ({ ...prev, ipReputation: !prev.ipReputation }))
                              }
                            />
                            <div className="switch__btn"></div>
                            <span className="switch__label">IP Reputation</span>
                          </label>
                          <label className="switch">
                            <input
                              className="switch__checkbox"
                              type="checkbox"
                              checked={visibleColumns.domainReputation}
                              onChange={() =>
                                setVisibleColumns(prev => ({ ...prev, domainReputation: !prev.domainReputation }))
                              }
                            />
                            <div className="switch__btn"></div>
                            <span className="switch__label">Domain Reputation</span>
                          </label>
                      </div>
                      <div className="snds-filter__dropdown-col">
                          <h5 className="mb-10">Authentication</h5>
                          <label className="switch">
                            <input
                              className="switch__checkbox"
                              type="checkbox"
                              checked={visibleColumns.spf}
                              onChange={() =>
                                setVisibleColumns(prev => ({ ...prev, spf: !prev.spf }))
                              }
                            />
                            <div className="switch__btn"></div>
                            <span className="switch__label">SPF</span>
                          </label>
                          <label className="switch">
                            <input
                              className="switch__checkbox"
                              type="checkbox"
                              checked={visibleColumns.dmarc}
                              onChange={() =>
                                setVisibleColumns(prev => ({ ...prev, dmarc: !prev.dmarc }))
                              }
                            />
                            <div className="switch__btn"></div>
                            <span className="switch__label">DMARC</span>
                          </label>
                          <label className="switch">
                            <input
                              className="switch__checkbox"
                              type="checkbox"
                              checked={visibleColumns.dkim}
                              onChange={() =>
                                setVisibleColumns(prev => ({ ...prev, dkim: !prev.dkim }))
                              }
                            />
                            <div className="switch__btn"></div>
                            <span className="switch__label">DKIM</span>
                          </label>
                      </div>
                  </div>
              </div>
          </div>
          </div>
          <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Domain</th>
                    {visibleColumns.spam && <th style={{ textAlign: 'center' }}>Spam</th>}
                    {visibleColumns.ipReputation && <th style={{ textAlign: 'center' }}>IP Reputation</th>}
                    {visibleColumns.domainReputation && <th style={{ textAlign: 'center' }}>Domain Reputation</th>}
                    {visibleColumns.spf && <th style={{ textAlign: 'center' }}>SPF</th>}
                    {visibleColumns.dkim && <th style={{ textAlign: 'center' }}>DKIM</th>}
                    {visibleColumns.dmarc && <th style={{ textAlign: 'center' }}>DMARC</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredData.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12">No domain data found</td>
                    </tr>
                  ) : (
                    filteredData.map((item, index) => {
                      const {
                        domain = 'N/A',
                        spam = 'N/A',
                        ipReputation = 'N/A',
                        domainReputation = 'N/A',
                        spf = 'N/A',
                        dkim = 'N/A',
                        dmarc = 'N/A'
                      } = item;

                      const getBadgeClass = (value) => {
                        if (value === 'HIGH' || value === 'PASS') return 'success';
                        if (value === 'LOW' || value === 'FAIL' || value === 'BAD') return 'danger';
                        if (value === 'MEDIUM') return 'warning';
                        return '';
                      };

                      return (
                        <tr key={index}>
                          <td>
                            <a
                              href={`/postmaster-insights?domain=${domain}&start=${getDefaultDateRange().start}&end=${getDefaultDateRange().end}`}
                            >
                            {domain}
                            </a>
                          </td>
                          {visibleColumns.spam && (
                            <td className="text-center py-12">
                              <span className={`text-${getBadgeClass(spam)}`}>{spam}</span>
                            </td>
                          )}
                          {visibleColumns.ipReputation && (
                            <td className="text-center py-12">
                              <div className={`badge badge--${getBadgeClass(ipReputation)} font-weight-500`}>
                                {ipReputation}
                              </div>
                            </td>
                          )}
                          {visibleColumns.domainReputation && (
                            <td className="text-center py-12">
                              <div className={`badge badge--${getBadgeClass(domainReputation)} font-weight-500`}>
                                {domainReputation}
                              </div>
                            </td>
                          )}
                          {visibleColumns.spf && (
                            <td className="text-center py-12">
                              <div className={`badge badge--${getBadgeClass(spf)} font-weight-500`}>
                                {spf}
                              </div>
                            </td>
                          )}
                          {visibleColumns.dkim && (
                            <td className="text-center py-12">
                              <div className={`badge badge--${getBadgeClass(dkim)} font-weight-500`}>
                                {dkim}
                              </div>
                            </td>
                          )}
                          {visibleColumns.dmarc && (
                            <td className="text-center py-12">
                              <div className={`badge badge--${getBadgeClass(dmarc)} font-weight-500`}>
                                {dmarc}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
          </div>
      </div>
    </AdminLayout>
  );
}