import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Plus, Trash2, LayoutGrid, CheckCircle2, History as HistoryIcon, 
  Sun, Moon, Rocket, X, Lock, User, LogOut, TrendingUp, Wallet, Edit2, 
  BarChart3, AlertCircle, CheckCircle, RefreshCcw, PiggyBank, Calendar, BellRing, Download, Award, Pause, Play, Clock
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis } from 'recharts';

const API_BASE = "http://localhost:5000/api";
const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6'];

const ServiceIcon = ({ name, isUrgent, isDark }) => {
  const [imgSrc, setImgSrc] = useState(`https://logo.clearbit.com/${name.toLowerCase().replace(/\s/g, '')}.com`);
  const [retryStatus, setRetryStatus] = useState(0); 
  const handleError = () => {
    if (retryStatus === 0) {
      setImgSrc(`https://www.google.com/s2/favicons?domain=${name.toLowerCase().replace(/\s/g, '')}.com&sz=128`);
      setRetryStatus(1);
    } else { setRetryStatus(2); }
  };
  if (retryStatus === 2) {
    return <div className={`w-full h-full rounded-3xl flex items-center justify-center font-black text-2xl uppercase ${isUrgent ? 'bg-white text-orange-600' : 'bg-indigo-600 text-white'}`}>{name[0]}</div>;
  }
  return <img src={imgSrc} alt={name} className={`w-full h-full object-contain transition-all duration-500 ${isUrgent ? (isDark ? 'brightness-100' : 'brightness-0 invert') : ''}`} onError={handleError} />;
};

export default function App() {
  const [user, setUser] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [authForm, setAuthForm] = useState({ username: '', password: '', email: '' });
  const [isDark, setIsDark] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const [modal, setModal] = useState({ show: false, type: 'success', title: '', message: '', onConfirm: null });
  const [editModal, setEditModal] = useState({ show: false, data: null }); 
  const [userEditModal, setUserEditModal] = useState({ show: false, data: null }); 
  const [priceHistoryModal, setPriceHistoryModal] = useState(false);
  const [achievementsModal, setAchievementsModal] = useState(false);
  
  const [activeChart, setActiveChart] = useState(0); 
  
  const [templates, setTemplates] = useState([]);
  const [subs, setSubs] = useState([]);
  const [history, setHistory] = useState([]);
  const [priceHistory, setPriceHistory] = useState([]);
  const [savings, setSavings] = useState(0);
  const [rates, setRates] = useState({ USD: 44.0, EUR: 50.0 });
  
  const [walletBalance, setWalletBalance] = useState(3000);
  const [isEditingWallet, setIsEditingWallet] = useState(false);

  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [adminForm, setAdminForm] = useState({ name: '', amount: '', currency: 'UAH', category: 'Розваги', link: '', billing_cycle: 'month' });

  const [quickDate, setQuickDate] = useState(new Date().toISOString().split('T')[0]);
  const [quickCycle, setQuickCycle] = useState('month');

  const theme = {
    card: isDark ? 'bg-[#0f172a] border border-slate-800 shadow-2xl shadow-black/50 text-white' : 'bg-white border border-slate-200/60 shadow-xl shadow-slate-200/30 text-slate-900',
    input: isDark ? 'bg-[#1e293b] border-slate-700 text-white focus:border-indigo-500' : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500',
    item: isDark ? 'bg-[#1e293b] hover:bg-[#334155] border-slate-800' : 'bg-slate-50 hover:bg-white border-slate-100 hover:border-indigo-100 hover:shadow-md',
    iconBg: isDark ? 'bg-[#1e293b] border-slate-700' : 'bg-slate-50 border-slate-200/50',
    modal: isDark ? 'bg-[#0f172a] border border-slate-800 text-white' : 'bg-white border border-slate-100 text-slate-900',
    calendarDay: isDark ? 'bg-[#1e293b] text-slate-300 border-slate-800' : 'bg-slate-50 text-slate-400 border-slate-100',
    pageBg: isDark ? 'bg-[#020617] text-white' : 'bg-[#F8FAFC] text-slate-900',
    chartBg: isDark ? '#1e293b' : '#ffffff' 
  };

  useEffect(() => {
    const setFavicon = () => {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%234f46e5" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4" ry="4"></rect><rect x="7" y="7" width="3" height="3"></rect><rect x="14" y="7" width="3" height="3"></rect><rect x="7" y="14" width="3" height="3"></rect><rect x="14" y="14" width="3" height="3"></rect></svg>`;
      link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
      document.title = "SubManager Pro";
    };
    setFavicon();
  }, []);

  const loadData = async () => {
    if (!user) return;
    setIsRefreshing(true);
    try {
      const [resT, resS, resSav, resH, resPH, nbu] = await Promise.all([
        axios.get(`${API_BASE}/templates`), 
        axios.get(`${API_BASE}/subscriptions?userId=${user.id}`),
        axios.get(`${API_BASE}/savings?userId=${user.id}`),
        axios.get(`${API_BASE}/history?userId=${user.id}`),
        axios.get(`${API_BASE}/price-history?userId=${user.id}`),
        axios.get('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json').catch(() => null)
      ]);
      setTemplates(resT.data || []); 
      setSubs(resS.data || []); 
      setHistory(resH.data || []);
      setPriceHistory(resPH.data || []);
      setSavings(Math.round(parseFloat(resSav.data?.total)) || 0);
      
      setWalletBalance(Math.round(parseFloat(user.wallet)) || 3000);

      if (nbu && nbu.data) {
        const usd = nbu.data.find(r => r.cc === 'USD')?.rate || 44.0;
        const eur = nbu.data.find(r => r.cc === 'EUR')?.rate || 50.0;
        setRates({ USD: usd, EUR: eur });
      }
    } catch (err) { console.error(err); }
    setTimeout(() => setIsRefreshing(false), 500);
  };

  useEffect(() => { loadData(); }, [user]);

  const showPopup = (type, title, message, onConfirm = null) => {
    setModal({ show: true, type, title, message, onConfirm });
    if (type === 'success' && !onConfirm) setTimeout(() => setModal(prev => ({ ...prev, show: false })), 2500);
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isRegistering ? 'register' : 'login';
      const res = await axios.post(`${API_BASE}/${endpoint}`, authForm);
      if (isRegistering) { 
        setIsRegistering(false); 
        showPopup('success', 'Успіх', 'Акаунт створено. Увійдіть.'); 
        setAuthForm({ username: '', password: '', email: '' });
      } else { setUser(res.data.user); }
    } catch (err) { 
      showPopup('confirm', 'Помилка', err.response?.data?.message || 'Неправильні дані'); 
    }
  };

  const togglePause = async (sub) => {
    const newStatus = sub.status === 'paused' ? 'active' : 'paused';
    await axios.put(`${API_BASE}/subscriptions/${sub.id}/toggle`, { status: newStatus, userId: user.id });
    loadData();
    showPopup('success', newStatus === 'paused' ? 'Призупинено' : 'Відновлено', `Підписку ${sub.name} ${newStatus === 'paused' ? 'призупинено' : 'відновлено'}.`);
  };

  const updateWallet = async (e) => {
    if (e) e.preventDefault();
    const newBalance = Math.round(parseFloat(walletBalance)) || 0;
    await axios.put(`${API_BASE}/wallet`, { userId: user.id, wallet: newBalance });
    setUser({...user, wallet: newBalance});
    setWalletBalance(newBalance);
    setIsEditingWallet(false);
    showPopup('success', 'Гаманець', 'Баланс збережено');
  };

  const exportCSV = () => {
    let csv = "Тип,Назва,Сума,Валюта,Категорія/Дата\n";
    subs.forEach(s => csv += `Активна підписка,${s.name},${s.amount},${s.currency},${s.category}\n`);
    history.forEach(h => csv += `Оплачено,${h.name},${h.amount},${h.currency},${h.payment_date.split('T')[0]}\n`);
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "SubManager_Report.csv";
    link.click();
    showPopup('success', 'Експорт', 'Файл завантажено');
  };

  const toFullUAH = (s) => {
    let val = parseFloat(s.amount) || 0;
    let rate = s.currency === 'USD' ? rates.USD : s.currency === 'EUR' ? rates.EUR : 1;
    return val * rate;
  };

  const toMonthlyUAH = (s) => {
    return s.billing_cycle === 'year' ? toFullUAH(s) / 12 : toFullUAH(s);
  };

  const handlePay = async (sub) => {
    if (sub.link && sub.link.trim() !== "") {
      const url = sub.link.startsWith('http') ? sub.link : `https://${sub.link}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    await axios.put(`${API_BASE}/subscriptions/${sub.id}/pay`, { ...sub, userId: user.id });
    
    const costUAH = toFullUAH(sub);
    const newWallet = Math.round(Number(walletBalance) - costUAH);
    
    await axios.put(`${API_BASE}/wallet`, { userId: user.id, wallet: newWallet });
    setUser({...user, wallet: newWallet});
    setWalletBalance(newWallet);
    
    loadData();
    showPopup('success', 'Оплачено', 'Баланс оновлено');
  };

  const activeSubs = subs.filter(s => s.status !== 'paused');

  const monthlySubsCost = activeSubs.filter(s => s.billing_cycle === 'month').reduce((acc, s) => acc + toFullUAH(s), 0);
  const yearlySubsCost = activeSubs.filter(s => s.billing_cycle === 'year').reduce((acc, s) => acc + toFullUAH(s), 0);
  
  const chartData = [...new Set(activeSubs.map(s => s.category))].map(cat => ({ 
    name: cat, 
    value: Math.round(activeSubs.filter(s => s.category === cat).reduce((sum, s) => sum + toFullUAH(s), 0)) 
  })).filter(d => d.value > 0);
  
  const barData = activeSubs.map(s => ({ 
    name: s.name, 
    value: Math.round(toFullUAH(s)) 
  })).sort((a,b) => b.value - a.value).slice(0, 5);
  
  const getNext7Days = () => [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  
  const sortedSubs = [...subs].sort((a, b) => new Date(a.next_billing_date) - new Date(b.next_billing_date));

  // РОЗДІЛЯЄМО НА 3 ОКРЕМІ МАСИВИ ДЛЯ СПОВІЩЕНЬ
  const urgentTodaySubs = activeSubs.filter(s => {
    const diffDays = Math.round((new Date(s.next_billing_date).setHours(0,0,0,0) - new Date().setHours(0,0,0,0)) / 86400000);
    return diffDays <= 1 && diffDays >= 0; 
  });
  
  const urgentThreeSubs = activeSubs.filter(s => {
    const diffDays = Math.round((new Date(s.next_billing_date).setHours(0,0,0,0) - new Date().setHours(0,0,0,0)) / 86400000);
    return diffDays === 3; 
  });

  const urgentSevenSubs = activeSubs.filter(s => {
    const diffDays = Math.round((new Date(s.next_billing_date).setHours(0,0,0,0) - new Date().setHours(0,0,0,0)) / 86400000);
    return diffDays === 7; 
  });

  const achievements = [
    { id: 1, name: "Перший крок", desc: "Додано підписку", unlocked: subs.length > 0 || history.length > 0, color: isDark ? "bg-blue-900/30 text-blue-400 border-blue-800" : "bg-blue-50 text-blue-600 border-blue-200" },
    { id: 2, name: "Стабільність", desc: "2+ оплати", unlocked: history.length >= 2, color: isDark ? "bg-cyan-900/30 text-cyan-400 border-cyan-800" : "bg-cyan-50 text-cyan-600 border-cyan-200" },
    { id: 3, name: "Дисципліна", desc: "5+ оплат", unlocked: history.length >= 5, color: isDark ? "bg-amber-900/30 text-amber-400 border-amber-800" : "bg-amber-50 text-amber-600 border-amber-200" },
    { id: 4, name: "Колекціонер", desc: "5+ підписок", unlocked: subs.length >= 5, color: isDark ? "bg-pink-900/30 text-pink-400 border-pink-800" : "bg-pink-50 text-pink-600 border-pink-200" },
    { id: 5, name: "Магнат", desc: "10+ підписок", unlocked: subs.length >= 10, color: isDark ? "bg-purple-900/30 text-purple-400 border-purple-800" : "bg-purple-50 text-purple-600 border-purple-200" },
    { id: 6, name: "Економ", desc: "Заощаджено 100+ ₴", unlocked: savings >= 100, color: isDark ? "bg-teal-900/30 text-teal-400 border-teal-800" : "bg-teal-50 text-teal-600 border-teal-200" },
    { id: 7, name: "Скарбничка", desc: "Заощаджено 500+ ₴", unlocked: savings >= 500, color: isDark ? "bg-emerald-900/30 text-emerald-400 border-emerald-800" : "bg-emerald-50 text-emerald-600 border-emerald-200" }
  ];

  const baseInputClass = `h-12 px-4 rounded-[24px] border outline-none transition-all ${theme.input}`;
  const numberInputClass = `${baseInputClass} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`;
  const selectClass = `${baseInputClass} cursor-pointer`;

  if (!user) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-6 transition-colors duration-300 ${theme.pageBg}`}>
        
        {modal.show && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 backdrop-blur-sm bg-slate-900/40 animate-in fade-in">
            <div className={`max-w-sm w-full p-8 rounded-[40px] shadow-2xl text-center border transition-colors duration-300 ${theme.modal}`}>
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${modal.type === 'confirm' ? 'bg-red-500' : 'bg-emerald-500'} shadow-lg text-white`}>
                {modal.type === 'confirm' ? <AlertCircle size={40} /> : <CheckCircle size={40} />}
              </div>
              <h3 className="text-2xl font-black mb-2">{modal.title}</h3>
              <p className={`text-sm opacity-60 mb-8`}>{modal.message}</p>
              <div className="flex gap-3">
                {modal.onConfirm ? (
                  <>
                    <button onClick={() => setModal({ ...modal, show: false })} className={`flex-1 h-12 rounded-[24px] font-bold transition-colors ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>Ні</button>
                    <button onClick={() => { modal.onConfirm(); setModal({ ...modal, show: false }); }} className="flex-1 h-12 bg-red-500 text-white rounded-[24px] font-bold shadow-lg hover:bg-red-600">Так</button>
                  </>
                ) : ( <button onClick={() => setModal({ ...modal, show: false })} className="w-full h-12 bg-indigo-600 text-white rounded-[24px] font-black uppercase shadow-lg hover:bg-indigo-700">Ок</button> )}
              </div>
            </div>
          </div>
        )}

        <div className={`max-w-md w-full p-10 rounded-[40px] transition-colors duration-300 ${theme.card}`}>
          <div className="flex justify-between items-center mb-10">
            <h2 className="text-3xl font-black italic tracking-tighter">SubManager <span className="text-indigo-600">Pro</span></h2>
            <button onClick={() => setIsDark(!isDark)} className={`p-2 rounded-2xl transition-all border ${isDark ? 'border-slate-700 text-amber-400 hover:bg-slate-800' : 'border-slate-200 text-amber-400 hover:bg-slate-50'}`}><Sun size={20}/></button>
          </div>
          <form onSubmit={handleAuth} className="space-y-4">
            <input required placeholder="Логін" value={authForm.username} className={`w-full ${baseInputClass}`} onChange={e => setAuthForm({...authForm, username: e.target.value})} />
            
            {isRegistering && (
               <input required type="email" placeholder="Email (для сповіщень)" value={authForm.email} className={`w-full ${baseInputClass}`} onChange={e => setAuthForm({...authForm, email: e.target.value})} />
            )}

            <input required type="password" placeholder="Пароль" value={authForm.password} className={`w-full ${baseInputClass}`} onChange={e => setAuthForm({...authForm, password: e.target.value})} />
            <button className={`w-full h-12 rounded-[24px] font-black text-white uppercase active:scale-95 shadow-lg transition-all ${isRegistering ? 'bg-emerald-500 shadow-emerald-500/30 hover:bg-emerald-600' : 'bg-indigo-600 shadow-indigo-600/30 hover:bg-indigo-700'}`}>
              {isRegistering ? 'Зареєструватися' : 'Увійти'}
            </button>
          </form>
          <button onClick={() => {setIsRegistering(!isRegistering); setAuthForm({username:'', password:'', email: ''});}} className="w-full mt-6 text-xs font-black text-indigo-500 uppercase tracking-widest text-center hover:underline">
            {isRegistering ? 'Вже є акаунт? Вхід' : 'Створити новий акаунт'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen pb-12 transition-colors duration-300 ${theme.pageBg}`} style={{fontFamily: 'Inter, sans-serif'}}>
      
      {modal.show && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 backdrop-blur-sm bg-slate-900/40 animate-in fade-in">
          <div className={`max-w-sm w-full p-8 rounded-[40px] shadow-2xl text-center border transition-colors duration-300 ${theme.modal}`}>
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${modal.type === 'confirm' ? 'bg-red-500' : 'bg-emerald-500'} shadow-lg text-white`}>
              {modal.type === 'confirm' ? <AlertCircle size={40} /> : <CheckCircle size={40} />}
            </div>
            <h3 className="text-2xl font-black mb-2">{modal.title}</h3>
            <p className="text-sm opacity-60 mb-8">{modal.message}</p>
            <div className="flex gap-3">
              {modal.onConfirm ? (
                <>
                  <button onClick={() => setModal({ ...modal, show: false })} className={`flex-1 h-12 rounded-[24px] font-bold transition-colors ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>Ні</button>
                  <button onClick={() => { modal.onConfirm(); setModal({ ...modal, show: false }); }} className="flex-1 h-12 bg-red-500 text-white rounded-[24px] font-bold shadow-lg hover:bg-red-600">Так</button>
                </>
              ) : ( <button onClick={() => setModal({ ...modal, show: false })} className="w-full h-12 bg-indigo-600 text-white rounded-[24px] font-black uppercase shadow-lg hover:bg-indigo-700">Ок</button> )}
            </div>
          </div>
        </div>
      )}

      {achievementsModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 backdrop-blur-sm bg-slate-900/40 animate-in fade-in">
          <div className={`max-w-md w-full p-8 rounded-[40px] shadow-2xl border transition-colors duration-300 ${theme.modal}`}>
            <div className="flex justify-between items-center mb-6">
               <h3 className="text-xl font-black uppercase tracking-widest text-indigo-500 flex items-center gap-2"><Award size={24}/> Досягнення</h3>
               <button onClick={() => setAchievementsModal(false)} className={`transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-indigo-600'}`}><X size={24}/></button>
            </div>
            <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto custom-scroll pr-2">
               {achievements.map(a => (
                 <div key={a.id} className={`p-4 rounded-[30px] flex items-center gap-4 border transition-all duration-300 ${a.unlocked ? a.color : (isDark ? 'bg-[#1e293b] border-slate-800 opacity-50' : 'bg-slate-50 border-slate-100 opacity-50')}`}>
                   <div className={`w-12 h-12 rounded-full flex items-center justify-center ${a.unlocked ? 'bg-white/20 shadow-sm' : (isDark ? 'bg-slate-800 text-slate-600' : 'bg-slate-200 text-slate-400')}`}>
                      <Award size={24} />
                   </div>
                   <div>
                      <p className="font-black uppercase text-sm leading-tight">{a.name}</p>
                      <p className="text-[10px] font-bold opacity-70 mt-0.5">{a.desc}</p>
                   </div>
                 </div>
               ))}
            </div>
          </div>
        </div>
      )}

      {editModal.show && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 backdrop-blur-sm bg-slate-900/40 animate-in fade-in">
          <div className={`max-w-md w-full p-10 rounded-[40px] shadow-2xl border transition-colors duration-300 ${theme.modal}`}>
            <div className="flex justify-between items-center mb-8"><h3 className="text-xl font-black uppercase text-indigo-500">Редагування</h3><button onClick={() => setEditModal({ show: false, data: null })} className={`transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-indigo-600'}`}><X size={24}/></button></div>
            <form className="space-y-4" onSubmit={async (e) => {
              e.preventDefault(); 
              await axios.put(`${API_BASE}/templates/${editModal.data.id}`, editModal.data);
              setEditModal({ show: false, data: null }); loadData(); showPopup('success', 'Збережено!', 'Шаблон оновлено.');
            }}>
              <input required value={editModal.data.name} className={`w-full ${baseInputClass}`} onChange={e => setEditModal({ ...editModal, data: { ...editModal.data, name: e.target.value }})} />
              <div className="flex gap-2">
                <input required type="number" step="any" value={editModal.data.amount} className={`flex-1 w-full ${numberInputClass}`} onChange={e => setEditModal({ ...editModal, data: { ...editModal.data, amount: e.target.value }})} />
                <select value={editModal.data.currency} className={`w-28 ${selectClass}`} onChange={e => setEditModal({ ...editModal, data: { ...editModal.data, currency: e.target.value }})}><option>UAH</option><option>USD</option><option>EUR</option></select>
              </div>
              <div className="flex gap-2">
                <select value={editModal.data.category} className={`flex-1 w-full ${selectClass}`} onChange={e => setEditModal({ ...editModal, data: { ...editModal.data, category: e.target.value }})}><option>Розваги</option><option>Робота</option><option>Освіта</option><option>Ігри</option><option>Їжа</option></select>
                <select value={editModal.data.billing_cycle} className={`w-32 ${selectClass}`} onChange={e => setEditModal({ ...editModal, data: { ...editModal.data, billing_cycle: e.target.value }})}><option value="month">Місяць</option><option value="year">Рік</option></select>
              </div>
              <input placeholder="URL для оплати" value={editModal.data.link} className={`w-full ${baseInputClass}`} onChange={e => setEditModal({ ...editModal, data: { ...editModal.data, link: e.target.value }})} />
              <button className="w-full h-14 bg-indigo-600 text-white rounded-[24px] font-black uppercase mt-4 shadow-xl active:scale-95 transition-all hover:bg-indigo-700">Зберегти зміни</button>
            </form>
          </div>
        </div>
      )}

      {userEditModal.show && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 backdrop-blur-sm bg-slate-900/40 animate-in fade-in">
          <div className={`max-w-md w-full p-10 rounded-[40px] shadow-2xl border transition-colors duration-300 ${theme.modal}`}>
            <div className="flex justify-between items-center mb-8"><h3 className="text-xl font-black uppercase text-indigo-500">Моя підписка</h3><button onClick={() => setUserEditModal({ show: false, data: null })} className={`transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-indigo-600'}`}><X size={24}/></button></div>
            <form className="space-y-4" onSubmit={async (e) => {
              e.preventDefault(); 
              await axios.put(`${API_BASE}/user-subscriptions/${userEditModal.data.id}`, { ...userEditModal.data, userId: user.id });
              setUserEditModal({ show: false, data: null }); loadData(); showPopup('success', 'Збережено!', 'Підписку оновлено.');
            }}>
              <input required value={userEditModal.data.name} className={`w-full ${baseInputClass}`} onChange={e => setUserEditModal({ ...userEditModal, data: { ...userEditModal.data, name: e.target.value }})} />
              <div className="flex gap-2">
                <input required type="number" step="any" value={userEditModal.data.amount} className={`flex-1 w-full ${numberInputClass}`} onChange={e => setUserEditModal({ ...userEditModal, data: { ...userEditModal.data, amount: e.target.value }})} />
                <select value={userEditModal.data.currency} className={`w-28 ${selectClass}`} onChange={e => setUserEditModal({ ...userEditModal, data: { ...userEditModal.data, currency: e.target.value }})}><option>UAH</option><option>USD</option><option>EUR</option></select>
              </div>
              <div className="flex gap-2">
                <select value={userEditModal.data.category} className={`flex-1 w-full ${selectClass}`} onChange={e => setUserEditModal({ ...userEditModal, data: { ...userEditModal.data, category: e.target.value }})}><option>Розваги</option><option>Робота</option><option>Освіта</option><option>Ігри</option><option>Їжа</option></select>
                <select value={userEditModal.data.billing_cycle} className={`w-32 ${selectClass}`} onChange={e => setUserEditModal({ ...userEditModal, data: { ...userEditModal.data, billing_cycle: e.target.value }})}><option value="month">Місяць</option><option value="year">Рік</option></select>
              </div>
              <input type="date" required value={userEditModal.data.next_billing_date.split('T')[0]} style={{ colorScheme: isDark ? 'dark' : 'light' }} className={`w-full ${baseInputClass}`} onChange={e => setUserEditModal({ ...userEditModal, data: { ...userEditModal.data, next_billing_date: e.target.value }})} />
              <input placeholder="URL для оплати" value={userEditModal.data.link} className={`w-full ${baseInputClass}`} onChange={e => setUserEditModal({ ...userEditModal, data: { ...userEditModal.data, link: e.target.value }})} />
              <button className="w-full h-14 bg-indigo-600 text-white rounded-[24px] font-black uppercase mt-4 shadow-xl active:scale-95 transition-all hover:bg-indigo-700">Зберегти зміни</button>
            </form>
          </div>
        </div>
      )}

      {priceHistoryModal && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 backdrop-blur-sm bg-slate-900/40 animate-in fade-in">
          <div className={`max-w-md w-full p-8 rounded-[40px] shadow-2xl border transition-colors duration-300 ${theme.modal}`}>
            <div className="flex justify-between items-center mb-6"><h3 className="text-xl font-black uppercase tracking-widest text-indigo-500">Історія цін</h3><button onClick={() => setPriceHistoryModal(false)} className={`transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-indigo-600'}`}><X size={24}/></button></div>
            <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scroll pr-2">
               {priceHistory.length > 0 ? priceHistory.map(ph => (
                 <div key={ph.id} className={`p-4 rounded-[24px] border transition-all flex justify-between items-center ${theme.item}`}>
                   <div><p className="font-bold text-sm">{ph.sub_name}</p><p className="text-[10px] opacity-40 font-black">{new Date(ph.change_date).toLocaleDateString()}</p></div>
                   <div className="text-right text-sm font-black flex items-center gap-2">
                     <span className="opacity-40 line-through">{ph.old_amount}</span> <span>→</span>
                     <span className={parseFloat(ph.new_amount) > parseFloat(ph.old_amount) ? 'text-red-500' : 'text-emerald-500'}>{ph.new_amount} {ph.currency}</span>
                   </div>
                 </div>
               )) : <div className="text-center opacity-30 font-black uppercase text-xs p-4">Ціни ще не змінювалися</div>}
            </div>
          </div>
        </div>
      )}

      <header className={`h-20 border-b flex items-center justify-between px-4 md:px-10 sticky top-0 bg-inherit z-50 backdrop-blur-md transition-colors duration-300 ${isDark ? 'border-slate-800' : 'border-slate-200/50'}`}>
        <div className="flex items-center gap-3"><div className="w-10 h-10 bg-indigo-600 rounded-[14px] flex items-center justify-center shadow-lg"><LayoutGrid size={20} className="text-white"/></div><h1 className="font-black text-xl italic tracking-tight leading-none">SubManager <span className="text-indigo-600 font-black">Pro</span></h1></div>
        <div className="flex items-center gap-3">
          <button onClick={loadData} className={`flex items-center gap-2 px-4 py-2 rounded-[20px] border font-black text-[10px] uppercase transition-all ${isRefreshing ? 'opacity-50' : ''} ${isDark ? 'border-slate-700 hover:bg-[#1e293b] hover:border-indigo-500' : 'border-slate-200 hover:bg-indigo-50 hover:border-indigo-200'}`}>
            <RefreshCcw size={14} className={isRefreshing ? 'animate-spin' : ''} /> <span className="hidden md:inline">{rates.USD.toFixed(2)}</span>
          </button>
          <button onClick={() => setAchievementsModal(true)} className={`p-2 rounded-full transition-all border ${isDark ? 'border-slate-700 text-indigo-400 hover:bg-[#1e293b]' : 'border-slate-200 text-indigo-600 hover:bg-indigo-50'}`}><Award size={20}/></button>
          <button onClick={() => setIsDark(!isDark)} className={`p-2 rounded-full transition-all border ${isDark ? 'border-slate-700 text-amber-400 hover:bg-[#1e293b]' : 'border-slate-200 text-amber-400 hover:bg-slate-50'}`}><Sun size={20}/></button>
          <button onClick={() => setUser(null)} className={`p-2 text-red-500 rounded-full transition-colors border ${isDark ? 'border-slate-700 hover:bg-red-500/10' : 'border-transparent hover:bg-red-50'}`}><LogOut size={20}/></button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 mt-10">
        
        {/* НОВІ ПЛАШКИ СПОВІЩЕНЬ */}
        {urgentTodaySubs.length > 0 && user.role !== 'admin' && (
          <div className="mb-4 p-6 bg-orange-500 rounded-[30px] text-white flex items-center justify-between shadow-xl shadow-orange-500/30 animate-in slide-in-from-top-4">
            <div className="flex items-center gap-4">
              <div className="relative flex items-center justify-center w-8 h-8 animate-bounce">
                <RefreshCcw size={28} className="text-white" />
                <span className="absolute font-black text-[13px] text-white mt-[1px]">₴</span>
              </div>
              <div><h3 className="font-black text-lg">Увага! Оплата підписок</h3><p className="text-sm opacity-80">У вас {urgentTodaySubs.length} сервіс(ів) до оплати <b>сьогодні або завтра</b>.</p></div>
            </div>
          </div>
        )}

        {urgentThreeSubs.length > 0 && user.role !== 'admin' && (
          <div className="mb-4 p-6 bg-pink-500 rounded-[30px] text-white flex items-center justify-between shadow-xl shadow-pink-500/30 animate-in slide-in-from-top-4">
            <div className="flex items-center gap-4">
              <Clock size={28} className="animate-pulse" />
              <div><h3 className="font-black text-lg">Незабаром оплата</h3><p className="text-sm opacity-80">У вас {urgentThreeSubs.length} сервіс(ів), які спишуть кошти через <b>3 дні</b>.</p></div>
            </div>
          </div>
        )}

        {urgentSevenSubs.length > 0 && user.role !== 'admin' && (
          <div className="mb-8 p-6 bg-purple-500 rounded-[30px] text-white flex items-center justify-between shadow-xl shadow-purple-500/30 animate-in slide-in-from-top-4">
            <div className="flex items-center gap-4">
              <Calendar size={28} className="opacity-80" />
              <div><h3 className="font-black text-lg">Планування бюджету</h3><p className="text-sm opacity-80">У вас {urgentSevenSubs.length} сервіс(ів), оплата за які зніметься через <b>тиждень</b>.</p></div>
            </div>
          </div>
        )}

        {user.role === 'admin' ? (
          <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in">
            <div className={`${theme.card} p-10 border-none shadow-indigo-500/10 ${isDark ? 'bg-[#1e293b]' : 'bg-gradient-to-br from-indigo-50 to-indigo-100/50'}`}>
              <h3 className="text-2xl font-black mb-8 uppercase tracking-widest text-indigo-600">КАТАЛОГ ШАБЛОНІВ</h3>
              <form className="grid grid-cols-1 md:grid-cols-2 gap-6" onSubmit={async (e) => {
                e.preventDefault(); await axios.post(`${API_BASE}/templates`, adminForm);
                setAdminForm({ name: '', amount: '', currency: 'UAH', category: 'Розваги', link: '', billing_cycle: 'month' }); loadData(); showPopup('success', 'Успіх', 'Шаблон створено');
              }}>
                <input required placeholder="Назва" value={adminForm.name} className={`w-full ${baseInputClass} text-slate-900`} onChange={e => setAdminForm({...adminForm, name: e.target.value})} />
                <div className="flex gap-2">
                   <input required type="number" step="any" value={adminForm.amount} className={`flex-1 w-full ${numberInputClass} text-slate-900`} onChange={e => setAdminForm({...adminForm, amount: e.target.value})} />
                   <select value={adminForm.currency} className={`w-28 ${selectClass} text-slate-900`} onChange={e => setAdminForm({...adminForm, currency: e.target.value})}><option>UAH</option><option>USD</option><option>EUR</option></select>
                </div>
                <select value={adminForm.category} className={`w-full ${selectClass} text-slate-900`} onChange={e => setAdminForm({...adminForm, category: e.target.value})}><option>Розваги</option><option>Робота</option><option>Освіта</option><option>Ігри</option><option>Їжа</option></select>
                <select value={adminForm.billing_cycle} className={`w-full ${selectClass} text-slate-900`} onChange={e => setAdminForm({...adminForm, billing_cycle: e.target.value})}><option value="month">Місяць</option><option value="year">Рік</option></select>
                <input placeholder="URL для оплати" value={adminForm.link} className={`md:col-span-2 w-full ${baseInputClass} text-slate-900`} onChange={e => setAdminForm({...adminForm, link: e.target.value})} />
                <button type="submit" className="md:col-span-2 h-14 bg-indigo-600 text-white rounded-[24px] font-black uppercase shadow-xl active:scale-95 transition-all hover:bg-indigo-700">Зберегти</button>
              </form>
            </div>
            {templates.map(t => (
              <div key={t.id} className={`${theme.card} p-6 flex items-center justify-between hover:-translate-y-1 transition-all cursor-pointer`}>
                <div className="flex items-center gap-6"><div className={`w-14 h-14 rounded-full flex items-center justify-center p-2 shadow-inner border ${theme.iconBg}`}><ServiceIcon name={t.name} isUrgent={false} isDark={isDark} /></div><div><p className="font-extrabold text-lg leading-none">{t.name}</p><p className="text-[10px] opacity-40 font-black uppercase mt-1">{t.amount} {t.currency} • {t.billing_cycle === 'year' ? 'Рік' : 'Місяць'}</p></div></div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setEditModal({ show: true, data: t })} className={`p-4 rounded-full transition-all ${isDark ? 'text-indigo-400 hover:bg-slate-800' : 'text-indigo-500 hover:bg-indigo-50'}`}><Edit2 size={22}/></button>
                  <button onClick={() => showPopup('confirm', 'Видалити шаблон?', `Ви видалите ${t.name}.`, () => axios.delete(`${API_BASE}/templates/${t.id}`).then(loadData))} className={`p-4 rounded-full transition-all ${isDark ? 'text-red-400 hover:bg-red-500/10' : 'text-red-400 hover:bg-red-50'}`}><Trash2 size={22}/></button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="animate-in fade-in duration-700">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 h-auto md:h-[240px]">
              
              <div className="p-8 rounded-[40px] text-white bg-indigo-600 shadow-2xl shadow-indigo-600/20 relative overflow-hidden group flex flex-col justify-between">
                <Wallet className="absolute -right-4 -top-4 w-32 h-32 opacity-10 rotate-12 group-hover:scale-110 transition-transform" />
                <div className="relative z-10">
                   <p className="opacity-70 text-[11px] font-black uppercase tracking-[3px] mb-1">Мій гаманець</p>
                   {isEditingWallet ? (
                      <form onSubmit={updateWallet}>
                        <input type="number" step="1" value={walletBalance} onChange={e => setWalletBalance(e.target.value)} onBlur={updateWallet} autoFocus className="w-24 h-8 px-2 text-indigo-600 font-black text-sm rounded-[14px] outline-none shadow-inner [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                      </form>
                   ) : (
                      <h3 className="text-4xl font-black cursor-pointer border-b border-dashed border-white/30 inline-block pb-1" onClick={() => setIsEditingWallet(true)}>
                        {Math.round(Number(walletBalance))} ₴
                      </h3>
                   )}
                </div>
                <div className="relative z-10 mt-4">
                   <div className="flex justify-between text-[10px] font-black uppercase opacity-60 mb-2">
                     <span>Витрати (1 міс): {Math.round(monthlySubsCost)} ₴</span>
                     <span>{walletBalance > 0 ? Math.min((monthlySubsCost/walletBalance)*100, 100).toFixed(0) : 0}%</span>
                   </div>
                   <div className="h-2.5 bg-white/20 rounded-full overflow-hidden border border-white/10">
                     <div className={`h-full transition-all duration-1000 ${monthlySubsCost > walletBalance ? 'bg-red-400' : 'bg-white shadow-[0_0_15px_white]'}`} style={{ width: `${walletBalance > 0 ? Math.min((monthlySubsCost/walletBalance)*100, 100) : 0}%` }} />
                   </div>
                </div>
              </div>

              <div className="p-8 rounded-[40px] text-white bg-emerald-500 shadow-2xl shadow-emerald-500/20 relative overflow-hidden group flex flex-col justify-between">
                <TrendingUp className="absolute -right-4 -top-4 w-32 h-32 opacity-10 -rotate-12 group-hover:scale-110 transition-transform" />
                <div className="relative z-10">
                   <p className="opacity-70 text-[11px] font-black uppercase tracking-[3px]">Аналіз Витрат</p>
                </div>
                <div className="relative z-10 flex flex-col gap-3 mt-4">
                   <div className="flex justify-between items-end border-b border-white/20 pb-2">
                      <span className="text-[10px] font-bold uppercase opacity-80">На 1 місяць</span>
                      <span className="text-lg font-black">{Math.round(monthlySubsCost)} ₴</span>
                   </div>
                   <div className="flex justify-between items-end border-b border-white/20 pb-2">
                      <span className="text-[10px] font-bold uppercase opacity-80">На 6 місяців</span>
                      <span className="text-lg font-black">{Math.round(monthlySubsCost * 6)} ₴</span>
                   </div>
                   <div className="flex justify-between items-end">
                      <span className="text-[10px] font-bold uppercase opacity-80">На 1 рік</span>
                      <span className="text-lg font-black">{Math.round((monthlySubsCost * 12) + yearlySubsCost)} ₴</span>
                   </div>
                </div>
              </div>

              <div className={`${theme.card} p-8 flex flex-col justify-between shadow-sm`}>
                <div className="flex justify-between items-center"><p className="text-[11px] font-black uppercase tracking-[3px] opacity-40">Графік платежів</p><Calendar size={18} className="text-indigo-500" /></div>
                <div className="flex justify-between mt-4">
                  {getNext7Days().slice(0, 6).map((date, i) => {
                    const daySubs = activeSubs.filter(s => {
                      const d = new Date(s.next_billing_date);
                      return d.getFullYear() === date.getFullYear() && d.getMonth() === date.getMonth() && d.getDate() === date.getDate();
                    });
                    
                    const has = daySubs.length > 0;
                    const dayTotal = daySubs.reduce((acc, s) => {
                      const amount = parseFloat(s.amount) || 0;
                      const rate = s.currency === 'USD' ? rates.USD : s.currency === 'EUR' ? rates.EUR : 1;
                      return acc + (amount * rate);
                    }, 0);

                    return (
                      <div key={i} className={`w-14 h-[76px] rounded-[24px] flex flex-col items-center justify-center p-1 transition-all ${
                        i === 0 ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-500/30 border-none' 
                        : has ? 'bg-gradient-to-b from-orange-400 to-orange-500 text-white shadow-lg shadow-orange-500/30 border-none' 
                        : theme.calendarDay
                      }`}>
                        <span className="text-[9px] font-black uppercase opacity-70 mb-1">{date.toLocaleDateString('uk-UA', { weekday: 'short' })}</span>
                        <span className="text-[22px] font-black leading-none">{date.getDate()}</span>
                        {has && <span className="text-[9px] font-black bg-white/20 px-1.5 py-0.5 rounded-full mt-1.5">{Math.round(dayTotal)}₴</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
               <div className="lg:col-span-8 flex flex-col gap-8">
                  <div className={`${theme.card} p-8 h-auto md:h-[140px] flex flex-col justify-center`}>
                    <h3 className="text-xs font-black uppercase tracking-[4px] mb-4 text-indigo-500 flex items-center gap-2"><Plus size={16}/> ШВИДКА АКТИВАЦІЯ</h3>
                    <div className="flex flex-col md:flex-row gap-4">
                      <select value={selectedTemplateId} className={`flex-1 w-full ${selectClass}`} onChange={e => setSelectedTemplateId(e.target.value)}>
                        <option value="" disabled hidden>Оберіть сервіс з каталогу...</option>
                        {templates.filter(t => t.billing_cycle === quickCycle).map(t => <option key={t.id} value={t.id}>{t.name} ({t.amount} {t.currency})</option>)}
                      </select>
                      <div className={`flex items-center p-1 rounded-[24px] border ${isDark ? 'bg-[#1e293b] border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                        <button onClick={() => { setQuickCycle('month'); setSelectedTemplateId(''); }} className={`px-4 h-full py-2 md:py-0 w-1/2 md:w-auto text-[10px] font-black uppercase rounded-[20px] transition-all ${quickCycle === 'month' ? (isDark ? 'bg-slate-700 text-white shadow-sm' : 'bg-white text-indigo-600 shadow-sm') : 'text-slate-400'}`}>Міс</button>
                        <button onClick={() => { setQuickCycle('year'); setSelectedTemplateId(''); }} className={`px-4 h-full py-2 md:py-0 w-1/2 md:w-auto text-[10px] font-black uppercase rounded-[20px] transition-all ${quickCycle === 'year' ? (isDark ? 'bg-slate-700 text-white shadow-sm' : 'bg-white text-indigo-600 shadow-sm') : 'text-slate-400'}`}>Рік</button>
                      </div>
                      <input 
                        type="date" 
                        value={quickDate} 
                        style={{ colorScheme: isDark ? 'dark' : 'light' }}
                        onChange={e => setQuickDate(e.target.value)} 
                        className={`w-full md:w-[160px] ${baseInputClass} text-center font-bold px-2`} 
                      />
                      <button onClick={async () => { 
                        const sel = templates.find(t => t.id === parseInt(selectedTemplateId)); 
                        if(sel) { await axios.post(`${API_BASE}/subscriptions`, {...sel, userId: user.id, next_billing_date: quickDate, billing_cycle: quickCycle}).then(() => { loadData(); setSelectedTemplateId(""); showPopup('success', 'Активовано!', `Додано ${sel.name}.`); }); }
                      }} className="h-12 px-8 w-full md:w-auto bg-indigo-600 text-white rounded-[24px] font-black uppercase shadow-xl transition-all active:scale-95 hover:bg-indigo-700">Додати</button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center px-4">
                       <h3 className="text-xs font-black uppercase opacity-30 tracking-[4px]">МОЇ ПІДПИСКИ</h3>
                       {priceHistory.length > 0 && <button onClick={() => setPriceHistoryModal(true)} className="text-[10px] font-black text-indigo-500 uppercase hover:underline flex items-center gap-1"><TrendingUp size={12}/> Історія цін</button>}
                    </div>
                    {sortedSubs.length > 0 ? sortedSubs.map(s => {
                      const d = new Date(s.next_billing_date);
                      const today = new Date();
                      today.setHours(0,0,0,0);
                      d.setHours(0,0,0,0);
                      const diffDays = Math.round((d - today) / (1000 * 60 * 60 * 24));
                      
                      const isPaused = s.status === 'paused';
                      
                      let badgeColor = isDark ? "bg-emerald-900/30 text-emerald-400 border border-emerald-800" : "bg-emerald-50 text-emerald-600 border border-emerald-200";
                      let statusText = `Через ${diffDays} дн`;
                      
                      if (isPaused) {
                        badgeColor = isDark ? "bg-slate-800 text-slate-400 border border-slate-700" : "bg-slate-200 text-slate-500 border border-slate-300";
                        statusText = "ПАУЗА";
                      } else if (diffDays < 0) {
                        badgeColor = isDark ? "bg-red-900/30 text-red-400 border border-red-800" : "bg-red-50 text-red-600 border border-red-200";
                        statusText = `Прострочено (${Math.abs(diffDays)} дн)`;
                      } else if (diffDays === 0) {
                        badgeColor = "bg-orange-500 text-white shadow-md shadow-orange-500/20 border-none";
                        statusText = "Сьогодні!";
                      } else if (diffDays === 1) {
                        badgeColor = "bg-orange-400 text-white shadow-md shadow-orange-400/20 border-none";
                        statusText = "Завтра";
                      } else if (diffDays === 3) {
                        badgeColor = "bg-pink-500 text-white shadow-md shadow-pink-500/20 border-none";
                        statusText = "Через 3 дні";
                      } else if (diffDays === 7) {
                        badgeColor = "bg-purple-500 text-white shadow-md shadow-purple-500/20 border-none";
                        statusText = "За тиждень";
                      } else if (diffDays <= 7) {
                        badgeColor = isDark ? "bg-amber-900/30 text-amber-400 border border-amber-800" : "bg-amber-50 text-amber-600 border border-amber-200";
                      }

                      // Усі термінові бейджі
                      const isUrgent = (diffDays === 7 || diffDays === 3 || diffDays <= 1) && diffDays >= 0 && !isPaused;

                      return (
                        <div key={s.id} className={`${theme.card} p-6 flex items-center justify-between hover:translate-x-2 transition-all relative overflow-hidden group rounded-[30px] ${isPaused ? 'opacity-60 grayscale-[50%]' : ''}`}>
                          {isUrgent && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-orange-500 animate-pulse" />}
                          <div className="flex items-center gap-6">
                            <div className={`w-14 h-14 rounded-full flex items-center justify-center p-3 shadow-inner border ${isUrgent ? 'bg-orange-500 border-none' : theme.iconBg}`}><ServiceIcon name={s.name} isUrgent={isUrgent} isDark={isDark} /></div>
                            <div>
                               <p className="font-black text-xl leading-none tracking-tight">{s.name}</p>
                               <div className="flex items-center gap-2 mt-2">
                                 <span className="text-[10px] font-bold uppercase opacity-40">{s.category}</span>
                                 <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest ${badgeColor}`}>{statusText}</span>
                               </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-8">
                            <div className="text-right">
                               <span className={`font-black text-2xl tracking-tighter ${isUrgent ? 'text-orange-500' : ''}`}>
                                 {s.amount} <span className="text-sm opacity-40 font-bold">{s.currency}</span>
                               </span>
                               {s.currency !== 'UAH' && (
                                  <span className="block text-[10px] font-bold opacity-40 mt-[-4px]">
                                    (≈ {Math.round(toFullUAH(s))} ₴)
                                  </span>
                               )}
                               <span className="text-[9px] font-black opacity-20 uppercase block mt-1">{s.billing_cycle === 'year' ? 'Річна' : 'Місячна'}</span>
                            </div>
                            <div className="flex center gap-3">
                               <button onClick={() => togglePause(s)} className={`p-3 rounded-full transition-all ${isDark ? 'text-slate-400 hover:text-amber-400 hover:bg-slate-800' : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50'}`}>
                                  {isPaused ? <Play size={20} fill="currentColor"/> : <Pause size={20} fill="currentColor"/>}
                               </button>
                               <button onClick={() => setUserEditModal({ show: true, data: s })} className={`p-3 rounded-full transition-all ${isDark ? 'text-slate-400 hover:text-indigo-400 hover:bg-slate-800' : 'text-slate-300 hover:text-indigo-600 hover:bg-indigo-50'}`}><Edit2 size={20}/></button>
                               {!isPaused && <button onClick={() => handlePay(s)} className={`p-4 rounded-full shadow-lg active:scale-90 transition-all ${isUrgent ? 'bg-orange-500 text-white scale-110 shadow-orange-500/40 hover:bg-orange-600' : 'bg-indigo-600 text-white shadow-indigo-500/30 hover:bg-indigo-700'}`}><CheckCircle2 size={24}/></button>}
                               <button onClick={() => showPopup('confirm', 'Видалити підписку?', `Ви заощадите ${Math.round(toFullUAH(s))} ₴.`, () => axios.delete(`${API_BASE}/subscriptions/${s.id}?amount_uah=${toFullUAH(s)}&userId=${user.id}`).then(loadData))} className={`p-3 rounded-full transition-all ${isDark ? 'text-slate-400 hover:text-red-500 hover:bg-slate-800' : 'text-slate-300 hover:text-red-500 hover:bg-red-50'}`}><Trash2 size={24}/></button>
                            </div>
                          </div>
                        </div>
                      );
                    }) : <div className={`${theme.card} p-10 text-center opacity-30 font-black uppercase text-xs tracking-widest`}>Список підписок порожній</div>}
                  </div>
               </div>
               
               <div className="lg:col-span-4 flex flex-col gap-8">
                  <div className="p-8 rounded-[40px] text-white bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-xl shadow-emerald-500/20 relative overflow-hidden flex items-center justify-between h-[140px]">
                    <div className="relative z-10">
                      <p className="opacity-80 text-[10px] font-black uppercase tracking-[3px] mb-1">Заощаджено</p>
                      <h3 className="text-4xl font-black tracking-tighter">{savings.toFixed(0)} ₴</h3>
                    </div>
                    <PiggyBank size={54} className="opacity-20 relative z-10" />
                    <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white opacity-10 rounded-full blur-2xl" />
                  </div>

                  <div className={`${theme.card} p-8 flex flex-col relative overflow-hidden min-h-[350px]`}>
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-emerald-400 to-indigo-600" />
                    <div className="flex justify-between items-center mb-6"><h3 className="text-[11px] font-black opacity-40 uppercase tracking-[4px]">Аналітика</h3>
                      <div className={`flex p-1 rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
                        <button onClick={() => setActiveChart(0)} className={`p-2 rounded-[14px] transition-all ${activeChart === 0 ? (isDark ? 'bg-slate-700 text-indigo-400' : 'bg-white shadow-sm text-indigo-600') : 'text-slate-400 hover:text-indigo-400'}`}><LayoutGrid size={16}/></button>
                        <button onClick={() => setActiveChart(1)} className={`p-2 rounded-[14px] transition-all ${activeChart === 1 ? (isDark ? 'bg-slate-700 text-indigo-400' : 'bg-white shadow-sm text-indigo-600') : 'text-slate-400 hover:text-indigo-400'}`}><BarChart3 size={16}/></button>
                      </div>
                    </div>
                    <div className="flex-1 w-full h-[220px]">
                      {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          {activeChart === 0 ? (
                            <PieChart>
                              <Pie cx="50%" cy="50%" data={chartData} innerRadius={50} outerRadius={80} dataKey="value" stroke="none">
                                {chartData.map((_, i) => (
                                   <Cell key={i} fill={COLORS[i % COLORS.length]} stroke={theme.chartBg} strokeWidth={chartData.length > 1 ? 4 : 0} />
                                ))}
                              </Pie>
                              <Tooltip formatter={(value) => [`${value} ₴`, 'Сума']} contentStyle={{borderRadius: '20px', border: 'none', backgroundColor: isDark ? '#1e293b' : '#fff', color: isDark ? '#fff' : '#000', boxShadow: '0 10px 25px rgba(0,0,0,0.1)'}}/>
                              <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: '800', color: isDark ? '#cbd5e1' : '#475569', paddingTop: '15px' }}/>
                            </PieChart>
                          ) : (
                            <BarChart data={barData} layout="vertical" margin={{ left: -20, right: 30 }}>
                              <XAxis type="number" hide />
                              <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} fontSize={10} width={80} fontWeight="800" stroke={isDark ? '#cbd5e1' : '#475569'} />
                              <Tooltip formatter={(value) => [`${value} ₴`, 'Сума']} cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '20px', border: 'none', backgroundColor: isDark ? '#1e293b' : '#fff', color: isDark ? '#fff' : '#000', boxShadow: '0 10px 25px rgba(0,0,0,0.1)'}} />
                              <Bar dataKey="value" radius={[0, 10, 10, 0]} barSize={20}>{barData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Bar>
                            </BarChart>
                          )}
                        </ResponsiveContainer>
                      ) : <div className="h-full flex items-center justify-center opacity-20 font-black uppercase text-xs tracking-widest">Немає даних</div>}
                    </div>
                  </div>

                  <div className={`${theme.card} p-8 flex flex-col min-h-[300px] border-slate-100`}>
                    <div className="flex justify-between items-center mb-8">
                       <h3 className="text-[11px] font-black opacity-40 uppercase tracking-[4px]">Історія оплат</h3>
                       <div className="flex gap-3">
                          {history.length > 0 && <button onClick={exportCSV} className="text-[9px] font-black text-indigo-500 flex items-center gap-1 uppercase hover:underline"><Download size={10}/> Експорт</button>}
                          {history.length > 0 && <button onClick={() => showPopup('confirm', 'Очистити?', 'Видалити всю історію оплат?', () => axios.delete(`${API_BASE}/history/clear?userId=${user.id}`).then(loadData))} className="text-[9px] font-black text-red-500 uppercase hover:underline">Очистити</button>}
                       </div>
                    </div>
                    <div className="space-y-4 overflow-y-auto pr-2 flex-grow max-h-[300px] custom-scroll">
                      {history.length > 0 ? history.map(h => (<div key={h.id} className={`flex justify-between items-center p-4 rounded-[24px] transition-all border cursor-default ${theme.item}`}><div><p className="font-black text-sm tracking-tight">{h.name}</p><p className="text-[10px] opacity-40 font-bold">{new Date(h.payment_date).toLocaleDateString()}</p></div><p className="font-black text-emerald-500">+{h.amount} {h.currency}</p></div>)) : <div className="h-full flex items-center justify-center opacity-10 font-black uppercase text-[10px] tracking-widest">Порожньо</div>}
                    </div>
                  </div>
               </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}