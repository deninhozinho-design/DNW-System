import React, { useRef } from 'react';
import { Settings, Save, CheckCircle2, Image as ImageIcon, Trash2 } from 'lucide-react';
import { useStore } from '../store';

export default function ConfiguracoesModule() {
  const { chavePix, setChavePix, nomePix, setNomePix, qrCodePix, setQrCodePix, whatsappEmpresa, setWhatsappEmpresa } = useStore();
  
  const [localPix, setLocalPix] = React.useState(chavePix);
  const [localNome, setLocalNome] = React.useState(nomePix);
  const [localQr, setLocalQr] = React.useState(qrCodePix);
  const [localWhatsapp, setLocalWhatsapp] = React.useState(whatsappEmpresa || '');
  
  const [saved, setSaved] = React.useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    setChavePix(localPix);
    setNomePix(localNome);
    setQrCodePix(localQr);
    setWhatsappEmpresa(localWhatsapp);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const { compressImage } = await import('../lib/imageUtils');
        const compressedBase64 = await compressImage(file, 400);
        setLocalQr(compressedBase64);
      } catch(e) {
        console.error("Failed to compress image", e);
      }
    }
  };

  return (
    <div className="animate-fade-in flex-1 flex flex-col gap-6">
      <div className="bg-white border border-zinc-200 shadow-sm rounded-2xl p-6">
        <h2 className="text-xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
          <Settings size={20} className="text-zinc-500" /> Configurações do Sistema
        </h2>
        <p className="text-xs text-zinc-500 mt-1">Configure parâmetros globais como sua chave PIX para orçamentos e recibos.</p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm max-w-xl">
        <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-900 mb-6 border-b border-zinc-100 pb-4">
          Financeiro / Pagamentos
        </h3>
        
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-zinc-600">QR Code (Imagem)</label>
            <div className="flex items-center gap-4">
              {localQr ? (
                <div className="relative w-24 h-24 border border-zinc-200 rounded-lg overflow-hidden group">
                  <img src={localQr} alt="QR Code PIX" className="w-full h-full object-contain p-2" />
                  <button onClick={() => setLocalQr('')} className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Trash2 size={20} />
                  </button>
                </div>
              ) : (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-24 h-24 border-2 border-dashed border-zinc-300 rounded-lg flex flex-col items-center justify-center text-zinc-400 hover:text-purple-600 hover:border-purple-300 hover:bg-purple-50 cursor-pointer transition-colors"
                >
                  <ImageIcon size={24} className="mb-1" />
                  <span className="text-[10px] font-medium">Upload QR</span>
                </div>
              )}
              <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
              <div className="flex-1 text-xs text-zinc-500">
                Opcional. Adicione uma imagem do seu QR code PIX para aparecer nos orçamentos (tamanho recomendado: quadrado).
              </div>
            </div>
          </div>
          
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-zinc-600">Nome do Titular / Recebedor</label>
            <input 
              type="text" 
              value={localNome} 
              onChange={e => setLocalNome(e.target.value)} 
              placeholder="Ex: João da Silva / Nome da Empresa" 
              className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" 
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-zinc-600">Chave PIX (Padrão para Orçamentos)</label>
            <input 
              type="text" 
              value={localPix} 
              onChange={e => setLocalPix(e.target.value)} 
              placeholder="Ex: CNPJ 00.000.000/0001-00" 
              className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" 
            />
          </div>
          
          <div className="mt-4">
            <button 
              onClick={handleSave}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium text-sm rounded-xl transition-colors min-w-[140px]"
            >
              {saved ? <CheckCircle2 size={18} /> : <Save size={18} />}
              {saved ? 'Salvo!' : 'Salvar Alterações'}
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-zinc-600">WhatsApp da Empresa</label>
            <input 
              type="text" 
              value={localWhatsapp} 
              onChange={e => setLocalWhatsapp(e.target.value)} 
              placeholder="Ex: 5511999999999 (Somente números com DDI e DDD)" 
              className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" 
            />
            <p className="text-[10px] text-zinc-500">Usado para o cliente contatar você diretamente sobre orçamentos.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
