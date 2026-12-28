import React, { useMemo, useState } from 'react';
import {
  Bell, BriefcaseBusiness, ChevronDown, ChevronRight, CircleUserRound,
  ClipboardList, Home, LogOut, Menu, Settings,
  Users as UsersIcon, X
} from 'lucide-react';

const menu = [
  { name: 'System Settings', icon: Settings, children: ['Master Data', 'App Settings', 'Roles', 'Users', 'Holidays', 'Events'] },
  { name: 'Employee', icon: UsersIcon, children: ['Add Employee', 'Employees'] },
  { name: 'Task', icon: ClipboardList, children: ['Assign Task', 'My Task', 'Reports'] },
  { name: 'Client', icon: BriefcaseBusiness, children: ['Client'] },
  { name: 'Employee Portal', icon: CircleUserRound, children: ['My Task', 'My Attendance', 'My Work Status', 'Notification', 'Company Calendar', 'Message', 'My Salary Slip'] }
];

const masterNames = ['Title','Gender','Maritial Status','Blood Group','Employee Category','Religion','Designation','Department','Employment Status','Mode of Employment','Subject Type','Religion Values','Admission Status','Fee Category'];

function Modal({ title, children, onClose }) {
  return <div className="modal-backdrop" onMouseDown={onClose}>
    <div className="modal" onMouseDown={e => e.stopPropagation()}>
      <div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose}><X size={18}/></button></div>
      {children}
    </div>
  </div>;
}

function Table({ columns, rows, actions = true }) {
  return <div className="table-wrap"><table>
    <thead><tr>{columns.map(c => <th key={c}>{c}</th>)}{actions && <th>Action</th>}</tr></thead>
    <tbody>{rows.map((r,i) => <tr key={i}>{columns.map(c => <td key={c}>{r[c] ?? '-'}</td>)}{actions && <td><button className="small-btn">Edit</button></td>}</tr>)}</tbody>
  </table></div>;
}

function PageHeader({ title, button, onClick }) {
  return <div className="page-head"><div><h1>{title}</h1><p>Manage {title.toLowerCase()} and related records.</p></div>{button && <button className="primary" onClick={onClick}>{button}</button>}</div>;
}

function Roles() {
  const [modal, setModal] = useState(null);
  const [manage, setManage] = useState(null);
  const [roles, setRoles] = useState(['Administrator', 'Manager', 'Employee']);
  const [name, setName] = useState('');
  return <>
    <PageHeader title="Roles" button="+ Add Role" onClick={() => setModal('add')}/>
    <div className="card list-card">{roles.map(r => <div className="role-row" key={r}><strong>{r}</strong><button className="secondary" onClick={() => setManage(r)}>Manage Roles</button><button className="small-btn">Edit</button></div>)}</div>
    {modal && <Modal title="Add Role" onClose={() => setModal(null)}><div className="form-grid"><label>Role name<input value={name} onChange={e => setName(e.target.value)} /></label></div><div className="modal-actions"><button className="secondary" onClick={() => setModal(null)}>Cancel</button><button className="primary" onClick={() => { if(name.trim()) setRoles([...roles,name.trim()]); setName(''); setModal(null); }}>Save</button></div></Modal>}
    {manage && <Modal title={`Manage Pages — ${manage}`} onClose={() => setManage(null)}><div className="permission-tree">{menu.map(g => <details open key={g.name}><summary>{g.name}</summary>{g.children.map(p => <label className="check" key={p}><input type="checkbox" defaultChecked={manage === 'Administrator'} /> {p}</label>)}</details>)}</div><div className="modal-actions"><button className="primary" onClick={() => setManage(null)}>Save Permissions</button></div></Modal>}
  </>;
}

function MasterData() {
  const [modal, setModal] = useState(null);
  const [rows] = useState(masterNames.map(n => ({ 'Master Data': n, 'Is Active': 'Yes' })));
  return <>
    <PageHeader title="Master Data" button="+ Add Master Data" onClick={() => setModal('master')}/>
    <div className="card"><Table columns={['Master Data','Is Active']} rows={rows}/></div>
    {modal && <Modal title="Master Data" onClose={() => setModal(null)}><div className="form-grid"><label>Name<input /></label></div><div className="modal-actions"><button className="primary" onClick={() => setModal(null)}>Save</button></div></Modal>}
  </>;
}

function Users() {
  return <>
    <PageHeader title="Users"/>
    <div className="toolbar"><input placeholder="Search user name"/><select><option>All roles</option><option>Administrator</option><option>Manager</option></select></div>
    <div className="card"><Table columns={['User Name','Role']} rows={[{'User Name':'John Doe','Role':'Administrator'},{'User Name':'Jane Smith','Role':'Manager'}]}/><div className="pagination">25 per page · Page 1</div></div>
  </>;
}

function SimpleCrud({ title, columns, rows, addLabel, search=true }) {
  const [open, setOpen] = useState(false);
  return <>
    <PageHeader title={title} button={addLabel} onClick={() => setOpen(true)}/>
    {search && <div className="toolbar"><input placeholder={`Search ${title.toLowerCase()}`}/></div>}
    <div className="card"><Table columns={columns} rows={rows}/><div className="pagination">25 per page · Page 1</div></div>
    {open && <Modal title={addLabel} onClose={() => setOpen(false)}><div className="form-grid">{columns.filter(c => c !== 'Is Active').map(c => <label key={c}>{c}<input type={c.includes('Date') ? 'date' : 'text'}/></label>)}</div><div className="modal-actions"><button className="secondary" onClick={() => setOpen(false)}>Cancel</button><button className="primary" onClick={() => setOpen(false)}>Save</button></div></Modal>}
  </>;
}

function AppSettings() {
  const [tab,setTab] = useState('Details');
  return <>
    <PageHeader title="App Settings"/>
    <div className="tabs"><button className={tab==='Details'?'active':''} onClick={()=>setTab('Details')}>Details</button><button className={tab==='Configuration'?'active':''} onClick={()=>setTab('Configuration')}>Configuration</button></div>
    <div className="card settings-card"><div className="form-grid">
      {tab==='Details' ? <>
        <label>Company name<input defaultValue="MyOffice"/></label><label>Description<textarea/></label><label>Address<input/></label><label>City<input/></label><label>Pincode<input/></label><label>GST No<input/></label><label>MSME NO<input/></label><label>Logo<input type="file" accept="image/*"/></label>
      </> : <>
        <label>EMail ID<input type="email"/></label><label>Email Password<input type="password"/></label><label>Whatsapp Config URL<input/></label><label>Instagram URL<input/></label>
      </>}
    </div><button className="primary">Save Settings</button></div>
  </>;
}

function EmployeeForm({ onBack }) {
  const [tab,setTab]=useState('Details');
  return <><PageHeader title={tab==='Details'?'Add Employee':'Employee Education'} button="Back" onClick={onBack}/><div className="tabs"><button className={tab==='Details'?'active':''} onClick={()=>setTab('Details')}>Details</button><button className={tab==='Education'?'active':''} onClick={()=>setTab('Education')}>Education</button></div><div className="card settings-card"><div className="form-grid">
    {tab==='Details' ? <>
      <label>Employee full name<input/></label><label>Employee ID<input/></label><label>Mobile<input/></label><label>Employee role<select><option>Employee</option><option>Manager</option></select></label><label>Designation<input/></label><label>Department<input/></label><label>Date of birth<input type="date"/></label><label>Address<textarea/></label><label>Joining date<input type="date"/></label><label>Employment type<select><option>Full Time</option><option>Probation</option><option>Part-time</option><option>Intern</option></select></label><label>Employment status<select><option>Joined</option><option>Relieved</option></select></label><label>Email<input type="email"/></label><label>Password<input type="password" minLength="8"/></label><label>Photo<input type="file" accept=".jpg,.jpeg,.png,.webp"/></label>
    </> : <><label>Degree<input/></label><label>Completion year<input type="number"/></label><label>Percentage<input type="number"/></label><label>College<input/></label></>}
  </div><button className="primary">Save Employee</button></div></>;
}

function Employees({ setPage }) {
  const [form,setForm]=useState(false);
  if(form) return <EmployeeForm onBack={()=>setForm(false)} />;
  return <><PageHeader title="Employees" button="+ Add Employee" onClick={()=>setForm(true)}/><div className="card"><Table columns={['Photo','EmpID','Employee Name','Designation','Department','Email Id']} rows={[{'Photo':'JD','EmpID':'EMP001','Employee Name':'John Doe','Designation':'Manager','Department':'Operations','Email Id':'john@myoffice.com'}]}/></div></>;
}

function GenericPage({ title }) {
  return <><PageHeader title={title}/><div className="card empty-state"><ClipboardList/><h2>{title}</h2><p>This module is ready for your workflow implementation.</p></div></>;
}

function Login({ onLogin }) {
  const [email,setEmail]=useState('admin@myoffice.com');
  const [password,setPassword]=useState('password');
  return <div className="login"><form onSubmit={e=>{e.preventDefault();onLogin(email);}}><div className="brand-login"><div className="logo">M</div><h1>MyOffice</h1></div><h2>Welcome back</h2><p>Sign in to continue</p><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required/></label><button className="primary login-btn">Sign in</button></form></div>;
}

export default function App() {
  const [user,setUser]=useState(null);
  const [collapsed,setCollapsed]=useState(true);
  const [open,setOpen]=useState({});
  const [page,setPage]=useState('Dashboard');
  const pageRenderer = useMemo(() => {
    if(page==='Roles') return <Roles />;
    if(page==='Master Data') return <MasterData />;
    if(page==='Users') return <Users />;
    if(page==='App Settings') return <AppSettings />;
    if(page==='Holidays') return <SimpleCrud title="Holidays" columns={['Code','Holidays','Date','Is Active']} rows={[{Code:'HOL01',Holidays:'New Year','Date':'2026-01-01','Is Active':'Yes'}]} addLabel="+ Add Holidays"/>;
    if(page==='Events') return <SimpleCrud title="Events" columns={['Code','Events','From Date','To Date','Is Active']} rows={[{Code:'EV01',Events:'Annual Day','From Date':'2026-12-20','To Date':'2026-12-21','Is Active':'Yes'}]} addLabel="+ Add Events"/>;
    if(page==='Employees') return <Employees />;
    if(page==='Dashboard') return <><PageHeader title="Dashboard"/><div className="stats"><div><strong>24</strong><span>Employees</span></div><div><strong>8</strong><span>Open Tasks</span></div><div><strong>3</strong><span>Events</span></div><div><strong>12</strong><span>Clients</span></div></div><div className="card empty-state"><Home/><h2>Welcome to MyOffice</h2><p>Select a module from the sidebar.</p></div></>;
    return <GenericPage title={page}/>;
  }, [page]);

  if(!user) return <Login onLogin={email => {setUser({name:email.split('@')[0], email, role: email.startsWith('employee') ? 'Employee' : 'Administrator'});setPage('Dashboard');}} />;
  const visibleMenu = user.role === 'Administrator' ? menu : menu.filter(g => g.name === 'Employee Portal');
  return <div className={`app ${collapsed?'collapsed':''}`}>
    <aside className="sidebar">
      <div className="sidebar-head"><button className="icon-btn" onClick={()=>setCollapsed(!collapsed)}><Menu/></button>{!collapsed && <strong>MyOffice</strong>}</div>
      <nav>{visibleMenu.map((g)=>{
        const Icon=g.icon;
        return <div className="nav-group" key={g.name}><button className="nav-main" title={g.name} onClick={()=>setOpen(o=>({...o,[g.name]:!o[g.name]}))}><Icon/><span>{g.name}</span>{open[g.name]?<ChevronDown/>:<ChevronRight/>}</button>{open[g.name] && <div className="subnav">{g.children.map(p=><button key={p} className={page===p?'active':''} onClick={()=>setPage(p)} title={p}><i/> <span>{p}</span></button>)}</div>}</div>;
      })}</nav>
    </aside>
    <div className="main">
      <header className="navbar"><div className="company"><div className="logo">M</div><strong>MyOffice</strong></div><div className="nav-actions"><button className="icon-btn" title="Home" onClick={()=>setPage('Dashboard')}><Home/></button><button className="icon-btn" title="Notifications"><Bell/></button><button className="icon-btn" title="Settings" onClick={()=>setPage('App Settings')}><Settings/></button><div className="profile"><div className="avatar">A</div><span>{user.name}</span></div><button className="icon-btn" title="Logout" onClick={()=>setUser(null)}><LogOut/></button></div></header>
      <main>{pageRenderer}</main>
    </div>
  </div>;
}
