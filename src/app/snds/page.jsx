'use client';
import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import AdminLayout from '../../components/AdminLayout';
import { ChevronDown, CircleX, Plus, Search } from 'lucide-react';
import '@/styles/global.css';

const defaultVisibleColumns = {
  complaintRate: true,
  trapHits: true,
  filterResult: true,
  helo: true,
  rcpt: true,
};

export default function sndsPage() {
  const router = useRouter();
  const [accounts, setAccounts] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState('Select Account');
  const [domainData, setDomainData] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [lastSyncDate, setLastSyncDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleColumns, setVisibleColumns] = useState(defaultVisibleColumns);
  const [showAddPopup, setShowAddPopup] = useState(false);


  const dropdownRef = useRef(null);
  const filterRef = useRef(null);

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
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

const constructDomainData = (rawData) => {
  return rawData.ips?.map((entry) => {
    const stats = entry.latestStats || {};
    return {
      ip: entry.ip || 'N/A',
      latestDate: entry.latestDate || 'N/A',
      complaintRate: stats.complaintRate || 'N/A',
      trapHits: stats.trapHits || 'N/A',
      filterResult: stats.filterResult || 'N/A',
      helo: stats.helo || 'N/A',
      rcpt: stats.rcpt || 'N/A',
    };
  }) || [];
};

  useEffect(() => {
    const fetchAccounts = async () => {
      const authToken = localStorage.getItem('authToken');
      if (!authToken) {
        router.push('/');
        return;
      }

      try {
        const res = await axios.get('http://localhost:3000/snds/accounts', {
          headers: { Authorization: `Bearer ${authToken}` },
        });

        if (Array.isArray(res.data.accounts) && res.data.accounts.length > 0) {
          const firstAccount = res.data.accounts[0];
          setAccounts(res.data.accounts);
          setSelectedEmail(firstAccount.account_name);
          setLastSyncDate(firstAccount.updated_at || 'N/A');

          const domainRes = await axios.get(
            `http://localhost:3000/snds/accounts/${firstAccount.account_id}/ips`,
            {
              headers: { Authorization: `Bearer ${authToken}` },
            }
          );
          console.log(domainRes.data);
          setDomainData(constructDomainData(domainRes.data));
        }
      } catch (err) {
        if (err.response?.status === 401) router.push('/');
        else console.error('Error fetching SNDS accounts:', err);
      }
    };

    fetchAccounts();
  }, [router]);

const filteredData = domainData.filter((item) =>
  item.ip?.toLowerCase().includes(searchQuery)
);
  const getBadgeClass = (value) => {
    if (value === 'HIGH' || value === 'PASS') return 'success';
    if (value === 'LOW' || value === 'FAIL' || value === 'BAD') return 'danger';
    if (value === 'MEDIUM') return 'warning';
    return '';
  };

  return (
    <AdminLayout>
      {/* Header */}
      <div className="snds__header mb-20">
        <div className="snds__col-left">
          <h3 className="mb-10">SNDS</h3>
          <p>Last Sync: {lastSyncDate || 'N/A'}</p>
        </div>

        {/* Dropdown */}
        <div className="snds__col-right">
          <div ref={dropdownRef} className={`dropdown-area ${isDropdownOpen ? 'active' : ''}`}>
            <button
              className="btn btn--light btn--icon"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
            >
              {selectedEmail} <ChevronDown />
            </button>
            <ul className="dropdown">
              {accounts.map((account, idx) => (
                <li key={idx} className="dropdown__item">
                  <span
                    style={{ cursor: 'pointer', flex: 1 }}
                    onClick={async () => {
                      const authToken = localStorage.getItem('authToken');
                      setSelectedEmail(account.account_name || account.email || 'Select Account');
                      try {
                        const domainRes = await axios.get(
                          `http://localhost:3000/snds/accounts/${account.account_id}`,
                          {
                            headers: { Authorization: `Bearer ${authToken}` },
                          }
                        );
                        const formatted = constructDomainData(domainRes.data);
                        setDomainData(formatted);
                        setLastSyncDate(domainRes.data?.[0]?.latestDate || 'N/A');
                      } catch (err) {
        if (err.response?.status === 401) router.push('/');
        else console.error('Error fetching SNDS accounts:', err);
      }
                    }}
                  >
                    {account.account_name}
                  </span>
                  <span
                    style={{ cursor: 'pointer', marginLeft: '10px' }}
                    onClick={async (e) => {
                      e.stopPropagation();
                      try {
                        const authToken = localStorage.getItem('authToken');
                        await axios.delete(`http://localhost:3000/snds/accounts/${account.account_id}`, {
                          headers: { Authorization: `Bearer ${authToken}` },
                        });
                        setAccounts((prev) => prev.filter((a) => a.account_id !== account.account_id));
                        if (selectedEmail === account.account_name) {
                          setSelectedEmail('Select Account');
                          setDomainData([]);
                        }
                      } catch (err) {
                        if (err.response?.status === 401) router.push('/');
                        else console.error('Failed to delete account:', err);
                      }
                    }}
                  >
                    <CircleX />
                  </span>
                </li>
              ))}
              <li
                className="dropdown__item dropdown__item--divider"
                style={{ cursor: 'pointer' }}
                onClick={() => setShowAddPopup(true)}
              >
                <Plus /> Add Account
              </li>

            </ul>
          </div>
        </div>
      </div>

            <div className={`overlay-popup overlay-popup--40 ${showAddPopup ? '' : 'd-none'}`}>
  <div className="overlay-popup__header">
    Add Account - Connect to Microsoft SNDS
    <span className="overlay-popup__close" onClick={() => setShowAddPopup(false)}>
      <CircleX />
    </span>
  </div>
  <div className="overlay-popup__body">
    <form className="form snds">
      <div className="form__field">
        <label className="form__label">Account Name</label>
        <input className="form__input" type="text" placeholder="e.g. admin@blueoshan.com" />
      </div>
      <div className="form__field">
        <label className="form__label">Access Key</label>
        <input className="form__input" type="text" placeholder="e.g. xxxxxxxx-xxxx" />
      </div>
      <div className="form__field form__field--2">
        <button className="btn btn--primary" type="submit">Connect</button>
        <button className="btn btn--secondary" type="button" onClick={() => setShowAddPopup(false)}>Cancel</button>
      </div>
    </form>
    <div className="card card--info">
      <div className="card__header">
        <span data-lucide="message-circle-question-mark"></span>How to get your SNDS Key:
      </div>
      <div className="card__body bg-white text-dark">
        <p>Go to <a href="https://sendersupport.olc.protection.outlook.com/snds/" target="_blank">https://sendersupport.olc.protection.outlook.com/snds/</a></p>
        <p>Login with your Microsoft account</p>
        <p>Register your IP ranges</p>
        <p>Click "Request Access Key" for each IP block</p>
        <p>Copy and paste the generated access key here</p>
      </div>
    </div>
  </div>
</div>

<div className={`overlay-popup__backdrop-shadow ${showAddPopup ? '' : 'd-none'}`} onClick={() => setShowAddPopup(false)}></div>


      {/* Filters + Table */}
      <div className="snds">
        <div className="two-col__row">
          <div className="search ml-inherit">
            <Search />
              <input
                className="search-input"
                type="search"
                placeholder="Search by IP"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value.toLowerCase())}
              />

          </div>

          <div ref={filterRef} className={`snds-filter ${isFilterOpen ? 'active' : ''}`}>
            <button
              className="btn btn--light btn--icon"
              onClick={() => setIsFilterOpen((prev) => !prev)}
            >
              Edit Columns <ChevronDown />
            </button>
            <div className={`snds-filter__dropdown ${isFilterOpen ? '' : 'd-none'}`}>
              <div className="snds-filter__dropdown-header">
                <button
                  className="snds-filter__btn btn btn--transparent text-primary"
                  onClick={() => setVisibleColumns(defaultVisibleColumns)}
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
                      dmarc: false,
                    })
                  }
                >
                  Clear All
                </button>
              </div>
              {/* Column toggles */}
              <div className="snds-filter__dropdown-body">
                {/* Basic Column Filters */}
                <div className="snds-filter__dropdown-col">
                  <h5 className="mb-10">Metrics</h5>
                  {['complaintRate', 'trapHits', 'filterResult', 'helo', 'rcpt'].map((key) => (
                    <label key={key} className="switch">
                      <input
                        className="switch__checkbox"
                        type="checkbox"
                        checked={visibleColumns[key]}
                        onChange={() => setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }))}
                      />
                      <div className="switch__btn"></div>
                      <span className="switch__label">{key}</span>
                    </label>
                  ))}
                </div>

              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>IP</th>
                <th>Last Seen</th>
                {visibleColumns.complaintRate && <th className="text-center">Complaint Rate</th>}
                {visibleColumns.trapHits && <th className="text-center">Trap Hits</th>}
                {visibleColumns.filterResult && <th className="text-center">Filter Result</th>}
                {visibleColumns.helo && <th className="text-center">HELO</th>}
                {visibleColumns.rcpt && <th className="text-center">RCPT</th>}
              </tr>
            </thead>
            <tbody>
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">No IP data found</td>
                </tr>
              ) : (
                filteredData.map((item, index) => (
                  <tr key={index}>
                    <td>{item.ip}</td>
                    <td>{item.latestDate}</td>
                    {visibleColumns.complaintRate && (
                      <td className="text-center py-12">{item.complaintRate}</td>
                    )}
                    {visibleColumns.trapHits && (
                      <td className="text-center py-12">{item.trapHits}</td>
                    )}
                    {visibleColumns.filterResult && (
                      <td className="text-center py-12">{item.filterResult}</td>
                    )}
                    {visibleColumns.helo && (
                      <td className="text-center py-12">{item.helo}</td>
                    )}
                    {visibleColumns.rcpt && (
                      <td className="text-center py-12">{item.rcpt}</td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
