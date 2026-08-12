import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, FolderOpen, Receipt, FileText, 
  Plus, CheckCircle, Clock, Printer, X, Trash2, 
  FileCheck, FileSignature, Landmark, UserPlus, FileSearch,
  Sparkles, Bot, Send, Loader2, BookOpen
} from 'lucide-react';

const STAGES = [
  "Masuk / Pendaftaran",
  "Proses Drafting",
  "Pengecekan / Validasi",
  "Penandatanganan (TTD)",
  "Proses Instansi (BPN/AHU)",
  "Selesai"
];

const JENIS_BERKAS = [
  "Peralihan Hak (Jual Beli)",
  "Peralihan Hak (Hibah/Waris)",
  "APHT",
  "Fidusia",
  "Pendirian PT",
  "Pendirian CV",
  "Perubahan Badan Usaha",
  "Perjanjian Lainnya"
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isPrinting, setIsPrinting] = useState(false);
  const [printData, setPrintData] = useState(null);

  // MOCK DATA: Berkas
  const [berkas, setBerkas] = useState([
    { id: 'B-001', klien: 'Budi Santoso', jenis: 'Peralihan Hak (Jual Beli)', status: 'Proses Instansi (BPN/AHU)', tanggalMasuk: '2026-08-01', harga: 5000000 },
    { id: 'B-002', klien: 'PT Maju Terus', jenis: 'Pendirian PT', status: 'Selesai', tanggalMasuk: '2026-07-20', harga: 7500000 },
    { id: 'B-003', klien: 'Siti Aminah', jenis: 'APHT', status: 'Proses Drafting', tanggalMasuk: '2026-08-10', harga: 3000000 },
  ]);

  // MOCK DATA: Tanda Terima
  const [tandaTerima, setTandaTerima] = useState([
    { id: 'TT-001', pihak: 'Budi Santoso', tipe: 'Terima Dari', tanggal: '2026-08-01', dokumen: ['Sertifikat Hak Milik No 1234', 'Fotokopi KTP dan KK', 'PBB Tahun Terakhir'] }
  ]);

  // MOCK DATA: Tagihan
  const [tagihan, setTagihan] = useState([
    { id: 'INV-001', idBerkas: 'B-002', klien: 'PT Maju Terus', nominal: 7500000, statusBayar: 'Lunas', tanggal: '2026-08-05' }
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState(null); // 'berkas', 'tanda-terima', 'tagihan', 'ai-consultant'

  // AI Assistant State
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { role: 'model', text: 'Halo! Saya Asisten AI Notarista. Ada yang bisa saya bantu terkait regulasi BPN, format akta, UU Jabatan Notaris, atau penyusunan klausul hukum?' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  useEffect(() => {
    // Add print styles dynamically
    const style = document.createElement('style');
    style.innerHTML = `
      @media print {
        body * { visibility: hidden; }
        .print-area, .print-area * { visibility: visible; }
        .print-area { position: absolute; left: 0; top: 0; width: 100%; }
        @page { size: A4; margin: 15mm 20mm; }
        .no-print { display: none !important; }
      }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  const handlePrint = (data) => {
    setPrintData(data);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
  };

  const getStatusColor = (status) => {
    if (status === 'Selesai') return 'bg-green-100 text-green-800 border-green-200';
    if (status === 'Masuk / Pendaftaran') return 'bg-slate-100 text-slate-800 border-slate-200';
    if (status.includes('Instansi')) return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-amber-100 text-amber-800 border-amber-200';
  };

  // Gemini API Handler
  const handleSendAiMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || isAiLoading) return;

    const userMsg = chatInput.trim();
    setChatInput('');
    const newHistory = [...chatMessages, { role: 'user', text: userMsg }];
    setChatMessages(newHistory);
    setIsAiLoading(true);

    try {
      const apiKey = "";
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;
      
      const systemPrompt = "Anda adalah Asisten Hukum AI profesional untuk Kantor Notaris & PPAT Detta Herdiana, SH., M.Kn. Berikan jawaban yang akurat berdasarkan hukum positif Indonesia, UU Jabatan Notaris, peraturan PPAT, pertanahan (BPN), hukum perusahaan, dan fidusia dalam bahasa Indonesia yang formal namun ramah.";

      const contents = newHistory.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      const payload = {
        contents: contents,
        tools: [{ "google_search": {} }],
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        }
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();
      const candidate = result.candidates?.[0];

      if (candidate && candidate.content?.parts?.[0]?.text) {
        const replyText = candidate.content.parts[0].text;
        setChatMessages(prev => [...prev, { role: 'model', text: replyText }]);
      } else {
        setChatMessages(prev => [...prev, { role: 'model', text: 'Maaf, terjadi kendala saat memproses jawaban. Silakan coba lagi.' }]);
      }
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { role: 'model', text: 'Gagal terhubung ke server AI.' }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center space-x-4">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-lg"><FolderOpen size={24} /></div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Total Berkas Aktif</p>
            <h3 className="text-2xl font-bold text-slate-800">{berkas.filter(b => b.status !== 'Selesai').length}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center space-x-4">
          <div className="p-3 bg-green-100 text-green-600 rounded-lg"><CheckCircle size={24} /></div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Berkas Selesai (Bulan Ini)</p>
            <h3 className="text-2xl font-bold text-slate-800">{berkas.filter(b => b.status === 'Selesai').length}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center space-x-4">
          <div className="p-3 bg-amber-100 text-amber-600 rounded-lg"><Clock size={24} /></div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Menunggu TTD</p>
            <h3 className="text-2xl font-bold text-slate-800">{berkas.filter(b => b.status === 'Penandatanganan (TTD)').length}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center space-x-4">
          <div className="p-3 bg-purple-100 text-purple-600 rounded-lg"><Receipt size={24} /></div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Tagihan Belum Lunas</p>
            <h3 className="text-2xl font-bold text-slate-800">{tagihan.filter(t => t.statusBayar !== 'Lunas').length}</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2">Posisi Berkas Terkini</h3>
          <div className="space-y-4">
            {berkas.filter(b => b.status !== 'Selesai').slice(0, 5).map(b => (
              <div key={b.id} className="flex justify-between items-center p-3 hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-100 transition">
                <div>
                  <p className="font-semibold text-slate-800">{b.klien}</p>
                  <p className="text-xs text-slate-500">{b.jenis}</p>
                </div>
                <span className={`px-3 py-1 text-xs rounded-full border font-medium ${getStatusColor(b.status)}`}>
                  {b.status}
                </span>
              </div>
            ))}
            {berkas.filter(b => b.status !== 'Selesai').length === 0 && (
              <p className="text-center text-slate-500 text-sm py-4">Tidak ada berkas aktif.</p>
            )}
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2">Akses Cepat & Asisten AI</h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <button onClick={() => { setActiveTab('berkas'); openModal('berkas'); }} className="flex flex-col items-center justify-center p-4 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-blue-300 transition text-blue-700">
              <FileCheck size={28} className="mb-2" />
              <span className="text-sm font-semibold">Berkas Baru</span>
            </button>
            <button onClick={() => { setActiveTab('tanda-terima'); openModal('tanda-terima'); }} className="flex flex-col items-center justify-center p-4 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-amber-300 transition text-amber-700">
              <FileSignature size={28} className="mb-2" />
              <span className="text-sm font-semibold">Tanda Terima</span>
            </button>
          </div>
          <div onClick={() => setAiChatOpen(true)} className="p-4 bg-gradient-to-r from-amber-600 to-amber-700 rounded-xl text-white cursor-pointer hover:shadow-md transition flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-white/20 rounded-lg"><Sparkles size={24} /></div>
              <div>
                <h4 className="font-bold text-sm">Tanya Asisten AI Notarista</h4>
                <p className="text-xs text-amber-100">Konsultasi regulasi BPN, Akta, dan Hukum</p>
              </div>
            </div>
            <Bot size={28} className="text-amber-100" />
          </div>
        </div>
      </div>
    </div>
  );

  const renderBerkas = () => (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Manajemen Berkas</h2>
          <p className="text-sm text-slate-500">Pantau pergerakan dan status berkas klien.</p>
        </div>
        <button onClick={() => openModal('berkas')} className="bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-lg flex items-center text-sm font-medium transition shadow-sm">
          <Plus size={16} className="mr-2" /> Tambah Berkas Baru
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-600 text-sm border-b border-slate-200">
              <th className="p-4 font-semibold">ID Berkas</th>
              <th className="p-4 font-semibold">Nama Klien</th>
              <th className="p-4 font-semibold">Jenis Berkas</th>
              <th className="p-4 font-semibold">Tanggal Masuk</th>
              <th className="p-4 font-semibold">Posisi / Status</th>
              <th className="p-4 font-semibold text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {berkas.map(b => (
              <tr key={b.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                <td className="p-4 text-sm font-medium text-slate-800">{b.id}</td>
                <td className="p-4 text-sm text-slate-700 font-semibold">{b.klien}</td>
                <td className="p-4 text-sm text-slate-600">{b.jenis}</td>
                <td className="p-4 text-sm text-slate-600">{b.tanggalMasuk}</td>
                <td className="p-4">
                  <select 
                    value={b.status}
                    onChange={(e) => {
                      const newBerkas = [...berkas];
                      const index = newBerkas.findIndex(x => x.id === b.id);
                      newBerkas[index].status = e.target.value;
                      setBerkas(newBerkas);
                    }}
                    className={`text-xs rounded-full px-3 py-1 font-medium border focus:outline-none focus:ring-2 focus:ring-blue-500 ${getStatusColor(b.status)}`}
                  >
                    {STAGES.map(stage => (
                      <option key={stage} value={stage}>{stage}</option>
                    ))}
                  </select>
                </td>
                <td className="p-4 flex justify-center space-x-2">
                  <button className="p-1.5 text-slate-400 hover:text-blue-600 rounded transition"><FileSearch size={18} /></button>
                  <button onClick={() => {
                    const newBerkas = berkas.filter(x => x.id !== b.id);
                    setBerkas(newBerkas);
                  }} className="p-1.5 text-slate-400 hover:text-red-600 rounded transition"><Trash2 size={18} /></button>
                </td>
              </tr>
            ))}
            {berkas.length === 0 && (
              <tr><td colSpan="6" className="p-8 text-center text-slate-500">Belum ada data berkas.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderTandaTerima = () => (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Tanda Terima Dokumen</h2>
          <p className="text-sm text-slate-500">Cetak bukti serah terima berkas dengan format resmi.</p>
        </div>
        <button onClick={() => openModal('tanda-terima')} className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg flex items-center text-sm font-medium transition shadow-sm">
          <Plus size={16} className="mr-2" /> Buat Tanda Terima
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-600 text-sm border-b border-slate-200">
              <th className="p-4 font-semibold">ID</th>
              <th className="p-4 font-semibold">Tipe</th>
              <th className="p-4 font-semibold">Nama Pihak</th>
              <th className="p-4 font-semibold">Tanggal</th>
              <th className="p-4 font-semibold">Jumlah Dok.</th>
              <th className="p-4 font-semibold text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {tandaTerima.map(tt => (
              <tr key={tt.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                <td className="p-4 text-sm font-medium text-slate-800">{tt.id}</td>
                <td className="p-4 text-sm">
                  <span className={`px-2 py-1 text-xs rounded font-medium ${tt.tipe === 'Terima Dari' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>
                    {tt.tipe}
                  </span>
                </td>
                <td className="p-4 text-sm text-slate-700 font-semibold">{tt.pihak}</td>
                <td className="p-4 text-sm text-slate-600">{tt.tanggal}</td>
                <td className="p-4 text-sm text-slate-600">{tt.dokumen.length} Item</td>
                <td className="p-4 flex justify-center space-x-2">
                  <button onClick={() => handlePrint(tt)} className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white border border-blue-200 rounded transition flex items-center space-x-1">
                    <Printer size={16} /> <span className="text-xs font-medium">Cetak</span>
                  </button>
                  <button onClick={() => {
                    setTandaTerima(tandaTerima.filter(x => x.id !== tt.id));
                  }} className="p-1.5 text-slate-400 hover:text-red-600 rounded transition"><Trash2 size={18} /></button>
                </td>
              </tr>
            ))}
            {tandaTerima.length === 0 && (
              <tr><td colSpan="6" className="p-8 text-center text-slate-500">Belum ada data tanda terima.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderTagihan = () => (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Tagihan & Pembayaran</h2>
          <p className="text-sm text-slate-500">Kelola tagihan untuk berkas yang telah diproses.</p>
        </div>
        <button onClick={() => openModal('tagihan')} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center text-sm font-medium transition shadow-sm">
          <Plus size={16} className="mr-2" /> Buat Tagihan Baru
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-600 text-sm border-b border-slate-200">
              <th className="p-4 font-semibold">No. Invoice</th>
              <th className="p-4 font-semibold">Klien</th>
              <th className="p-4 font-semibold">Terkait Berkas</th>
              <th className="p-4 font-semibold">Nominal</th>
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 font-semibold text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {tagihan.map(t => (
              <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                <td className="p-4 text-sm font-medium text-slate-800">{t.id}</td>
                <td className="p-4 text-sm text-slate-700 font-semibold">{t.klien}</td>
                <td className="p-4 text-sm text-slate-600">{t.idBerkas}</td>
                <td className="p-4 text-sm text-slate-800 font-bold">{formatRupiah(t.nominal)}</td>
                <td className="p-4 text-sm">
                   <select 
                    value={t.statusBayar}
                    onChange={(e) => {
                      const newTagihan = [...tagihan];
                      const index = newTagihan.findIndex(x => x.id === t.id);
                      newTagihan[index].statusBayar = e.target.value;
                      setTagihan(newTagihan);
                    }}
                    className={`text-xs rounded-full px-3 py-1 font-medium border focus:outline-none focus:ring-2 focus:ring-blue-500 ${t.statusBayar === 'Lunas' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}
                  >
                    <option value="Belum Lunas">Belum Lunas</option>
                    <option value="Lunas">Lunas</option>
                  </select>
                </td>
                <td className="p-4 flex justify-center space-x-2">
                  <button className="p-1.5 text-slate-400 hover:text-blue-600 rounded transition"><FileText size={18} /></button>
                  <button onClick={() => {
                    setTagihan(tagihan.filter(x => x.id !== t.id));
                  }} className="p-1.5 text-slate-400 hover:text-red-600 rounded transition"><Trash2 size={18} /></button>
                </td>
              </tr>
            ))}
             {tagihan.length === 0 && (
              <tr><td colSpan="6" className="p-8 text-center text-slate-500">Belum ada data tagihan.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const openModal = (type) => {
    setModalType(type);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setModalType(null);
  };

  const FormBerkas = () => {
    const [formData, setFormData] = useState({ klien: '', jenis: JENIS_BERKAS[0], harga: '' });
    
    const handleSubmit = (e) => {
      e.preventDefault();
      const newBerkas = {
        id: `B-00${berkas.length + 4}`, // Dummy ID gen
        klien: formData.klien,
        jenis: formData.jenis,
        status: 'Masuk / Pendaftaran',
        tanggalMasuk: new Date().toISOString().split('T')[0],
        harga: Number(formData.harga) || 0
      };
      setBerkas([newBerkas, ...berkas]);
      closeModal();
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nama Klien / Para Pihak</label>
          <input required type="text" value={formData.klien} onChange={e=>setFormData({...formData, klien: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" placeholder="Masukkan nama klien" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Jenis Berkas / Akta</label>
          <select value={formData.jenis} onChange={e=>setFormData({...formData, jenis: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
            {JENIS_BERKAS.map(j => <option key={j} value={j}>{j}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Estimasi Biaya (Rp) - Opsional</label>
          <input type="number" value={formData.harga} onChange={e=>setFormData({...formData, harga: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" placeholder="0" />
        </div>
        <div className="pt-4 flex justify-end space-x-3 border-t">
          <button type="button" onClick={closeModal} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition">Batal</button>
          <button type="submit" className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-medium transition">Simpan Berkas</button>
        </div>
      </form>
    );
  };

  const FormTandaTerima = () => {
    const [formData, setFormData] = useState({ pihak: '', tipe: 'Terima Dari', dokumen: [''] });
    
    const handleSubmit = (e) => {
      e.preventDefault();
      const filteredDokumen = formData.dokumen.filter(d => d.trim() !== '');
      if (filteredDokumen.length === 0) { alert('Minimal isi 1 dokumen'); return; }

      const newTT = {
        id: `TT-00${tandaTerima.length + 2}`,
        pihak: formData.pihak,
        tipe: formData.tipe,
        tanggal: new Date().toISOString().split('T')[0],
        dokumen: filteredDokumen
      };
      setTandaTerima([newTT, ...tandaTerima]);
      closeModal();
    };

    const addDocField = () => setFormData({...formData, dokumen: [...formData.dokumen, '']});
    const updateDoc = (index, val) => {
      const newDocs = [...formData.dokumen];
      newDocs[index] = val;
      setFormData({...formData, dokumen: newDocs});
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex space-x-4">
          <div className="w-1/3">
            <label className="block text-sm font-medium text-slate-700 mb-1">Tipe</label>
            <select value={formData.tipe} onChange={e=>setFormData({...formData, tipe: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="Terima Dari">Terima Dari</option>
              <option value="Diserahkan Ke">Diserahkan Ke</option>
            </select>
          </div>
          <div className="w-2/3">
            <label className="block text-sm font-medium text-slate-700 mb-1">Nama Pihak (Klien/Instansi)</label>
            <input required type="text" value={formData.pihak} onChange={e=>setFormData({...formData, pihak: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama lengkap" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Daftar Dokumen</label>
          {formData.dokumen.map((doc, i) => (
            <div key={i} className="flex mb-2 space-x-2">
              <span className="p-2.5 bg-slate-100 border border-slate-300 rounded-lg text-slate-500 text-sm font-medium">{i+1}.</span>
              <input type="text" value={doc} onChange={e=>updateDoc(i, e.target.value)} required className="flex-1 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama / Detail Dokumen" />
            </div>
          ))}
          <button type="button" onClick={addDocField} className="text-sm text-blue-600 font-medium hover:text-blue-800 flex items-center mt-2">
            <Plus size={16} className="mr-1"/> Tambah Baris Dokumen
          </button>
        </div>
        <div className="pt-4 flex justify-end space-x-3 border-t">
          <button type="button" onClick={closeModal} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition">Batal</button>
          <button type="submit" className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-medium transition">Buat Tanda Terima</button>
        </div>
      </form>
    );
  };

  const FormTagihan = () => {
    // Only show berkas that are not in tagihan yet, and preferably completed (though we can bill anytime)
    const [formData, setFormData] = useState({ idBerkas: '', nominal: '' });
    const availableBerkas = berkas.filter(b => !tagihan.find(t => t.idBerkas === b.id));

    const handleSubmit = (e) => {
      e.preventDefault();
      const selectedBerkas = berkas.find(b => b.id === formData.idBerkas);
      if(!selectedBerkas) return;

      const newTagihan = {
        id: `INV-00${tagihan.length + 2}`,
        idBerkas: selectedBerkas.id,
        klien: selectedBerkas.klien,
        nominal: Number(formData.nominal),
        statusBayar: 'Belum Lunas',
        tanggal: new Date().toISOString().split('T')[0],
      };
      setTagihan([newTagihan, ...tagihan]);
      closeModal();
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Pilih Berkas</label>
          <select required value={formData.idBerkas} onChange={e=>{
            const b = berkas.find(x => x.id === e.target.value);
            setFormData({idBerkas: e.target.value, nominal: b ? b.harga : ''});
          }} className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none">
            <option value="">-- Pilih Berkas --</option>
            {availableBerkas.map(b => (
              <option key={b.id} value={b.id}>{b.id} - {b.klien} ({b.jenis})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nominal Tagihan (Rp)</label>
          <input required type="number" value={formData.nominal} onChange={e=>setFormData({...formData, nominal: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="0" />
        </div>
        <div className="pt-4 flex justify-end space-x-3 border-t">
          <button type="button" onClick={closeModal} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition">Batal</button>
          <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition">Buat Tagihan</button>
        </div>
      </form>
    );
  };

  const PrintTemplate = () => {
    if (!printData) return null;
    
    const hariIni = new Date(printData.tanggal).toLocaleDateString('id-ID', { 
      day: 'numeric', month: 'long', year: 'numeric' 
    });

    return (
      <div className="print-area hidden bg-white w-full min-h-screen text-black p-8 font-serif">
        {/* Header (Kop Surat Notaris) */}
        <div className="text-center border-b-4 border-black pb-4 mb-8">
          <h1 className="text-2xl font-bold uppercase tracking-wider">Kantor Notaris & PPAT</h1>
          <h2 className="text-3xl font-extrabold uppercase mt-1 mb-2">Detta Herdiana, SH., M.Kn</h2>
          <p className="text-sm">SK Menteri Hukum dan Hak Asasi Manusia RI Nomor: AHU-123.AH.02.01.Tahun 2026</p>
          <p className="text-sm">SK Kepala Badan Pertanahan Nasional RI Nomor: 456-KEP-400.20-2026</p>
          <p className="text-sm mt-2 italic font-medium">Jl. Airlangga No 97, Sukorejo, Ngasem, Kab. Kediri - Jawa Timur</p>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h3 className="text-xl font-bold uppercase underline underline-offset-4">Tanda Terima Dokumen</h3>
          <p className="mt-1">Nomor: {printData.id} / TT-DH / {new Date(printData.tanggal).getFullYear()}</p>
        </div>

        {/* Content */}
        <div className="mb-6 text-justify leading-relaxed">
          <table className="w-full mb-4">
            <tbody>
              <tr>
                <td className="w-48 py-2 align-top">{printData.tipe === 'Terima Dari' ? 'Telah Diterima Dari' : 'Telah Diserahkan Kepada'}</td>
                <td className="w-4 py-2 align-top">:</td>
                <td className="py-2 align-top font-bold text-lg">{printData.pihak}</td>
              </tr>
              <tr>
                <td className="py-2 align-top">Pada Tanggal</td>
                <td className="py-2 align-top">:</td>
                <td className="py-2 align-top">{hariIni}</td>
              </tr>
            </tbody>
          </table>
          <p className="mb-4">Dokumen-dokumen / berkas-berkas sebagai berikut:</p>
          <ul className="list-decimal list-inside space-y-3 pl-4">
            {printData.dokumen.map((doc, idx) => (
              <li key={idx} className="pl-2 border-b border-gray-300 pb-2 border-dotted">{doc}</li>
            ))}
          </ul>
        </div>

        {/* Footer / Signatures */}
        <div className="mt-16 flex justify-between px-10">
          <div className="text-center w-64">
            <p className="mb-24">Yang Menyerahkan,</p>
            <p className="font-bold underline">({printData.tipe === 'Terima Dari' ? printData.pihak : 'Staf Kantor Notaris'})</p>
          </div>
          <div className="text-center w-64">
            <p className="mb-1">Kediri, {hariIni}</p>
            <p className="mb-24">Yang Menerima,</p>
            <p className="font-bold underline">({printData.tipe === 'Terima Dari' ? 'Staf Kantor Notaris' : printData.pihak})</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-slate-100 font-sans text-slate-800">
      
      {/* Sidebar - Hidden during print */}
      <div className="w-64 bg-slate-900 text-white flex flex-col no-print">
        <div className="p-6 bg-slate-950 border-b border-slate-800">
          <div className="w-12 h-12 bg-amber-600 rounded-lg flex items-center justify-center mb-3">
            <Landmark size={24} className="text-white" />
          </div>
          <h1 className="font-bold text-lg leading-tight uppercase text-amber-500">Notaris & PPAT</h1>
          <p className="text-sm font-medium text-slate-300">Detta Herdiana SH., M.Kn</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition font-medium ${activeTab === 'dashboard' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </button>
          <button onClick={() => setActiveTab('berkas')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition font-medium ${activeTab === 'berkas' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
            <FolderOpen size={20} />
            <span>Manajemen Berkas</span>
          </button>
          <button onClick={() => setActiveTab('tanda-terima')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition font-medium ${activeTab === 'tanda-terima' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
            <FileSignature size={20} />
            <span>Tanda Terima</span>
          </button>
          <button onClick={() => setActiveTab('tagihan')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition font-medium ${activeTab === 'tagihan' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
            <Receipt size={20} />
            <span>Tagihan & Invoice</span>
          </button>
          <button onClick={() => setAiChatOpen(true)} className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition font-medium text-amber-400 hover:bg-slate-800 hover:text-amber-300 border border-amber-500/30 mt-4">
            <Sparkles size={20} />
            <span>Konsultasi AI Hukum</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-500 text-center">
          &copy; 2026 Notaris N-Sys.
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden no-print">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 shadow-sm z-10">
          <h2 className="text-xl font-bold text-slate-800 capitalize">
            {activeTab.replace('-', ' ')}
          </h2>
          <div className="flex items-center space-x-4">
            <button onClick={() => setAiChatOpen(true)} className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center space-x-2 transition">
              <Sparkles size={16} className="text-amber-600" />
              <span>AI Notarista</span>
            </button>
            <div className="text-right">
              <p className="text-sm font-bold text-slate-800">Admin Staff</p>
              <p className="text-xs text-slate-500">Kantor Kediri</p>
            </div>
            <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center text-slate-600 font-bold">
              AS
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-8 bg-slate-50">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'berkas' && renderBerkas()}
            {activeTab === 'tanda-terima' && renderTandaTerima()}
            {activeTab === 'tagihan' && renderTagihan()}
          </div>
        </main>
      </div>

      {/* AI Consultant Slide-Over / Modal */}
      {aiChatOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex justify-end z-50 no-print">
          <div className="bg-white w-full max-w-xl h-full shadow-2xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-amber-600 rounded-lg"><Bot size={22} className="text-white" /></div>
                <div>
                  <h3 className="font-bold text-base">Asisten AI Notaris & PPAT</h3>
                  <p className="text-xs text-amber-400">Didukung oleh Gemini 3.1 Flash</p>
                </div>
              </div>
              <button onClick={() => setAiChatOpen(false)} className="text-slate-400 hover:text-white transition"><X size={22} /></button>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'}`}>
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              ))}
              {isAiLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-500 shadow-sm flex items-center space-x-2">
                    <Loader2 size={16} className="animate-spin text-amber-600" />
                    <span>AI sedang meneliti regulasi dan menyusun jawaban...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendAiMessage} className="p-4 bg-white border-t border-slate-200 flex space-x-2">
              <input 
                type="text" 
                value={chatInput} 
                onChange={(e) => setChatInput(e.target.value)} 
                placeholder="Tanyakan tentang BPN, Akta, Fidusia, UU Notaris..." 
                className="flex-1 border border-slate-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-amber-500 outline-none text-sm"
              />
              <button type="submit" disabled={isAiLoading} className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl font-medium flex items-center justify-center transition disabled:opacity-50">
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Print Overlay Template */}
      <PrintTemplate />

      {/* Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 no-print">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800">
                {modalType === 'berkas' && 'Tambah Berkas Baru'}
                {modalType === 'tanda-terima' && 'Buat Tanda Terima Dokumen'}
                {modalType === 'tagihan' && 'Buat Tagihan Baru'}
              </h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 transition"><X size={24} /></button>
            </div>
            <div className="p-6 overflow-y-auto">
              {modalType === 'berkas' && <FormBerkas />}
              {modalType === 'tanda-terima' && <FormTandaTerima />}
              {modalType === 'tagihan' && <FormTagihan />}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}