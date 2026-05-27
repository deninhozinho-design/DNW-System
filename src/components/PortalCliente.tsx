import React, { useState, useRef } from 'react';
import { useStore } from '../store';
import { User, LogOut, FileText, Upload, CheckCircle2, Factory, Loader2, Image as ImageIcon, Trash2, Calculator, MessageCircle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function PortalCliente() {
  const { clientes, orcamentos, updateOrcamento, addOrcamento, materiais, servicos, whatsappEmpresa } = useStore();
  
  const [loggedClientId, setLoggedClientId] = useState<string | null>(null);
  
  // Login State
  const [email, setEmail] = useState('');
  const [documento, setDocumento] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Dashboard State
  const [selectedOrcamentoId, setSelectedOrcamentoId] = useState<string | null>(null);

  const [isNovaSolicitacao, setIsNovaSolicitacao] = useState(false);
  const [novaDescricao, setNovaDescricao] = useState('');
  const [novoArquivo, setNovoArquivo] = useState<{ id: string; nome: string; base64: string; data: string } | null>(null);
  const fileInputRefNova = useRef<HTMLInputElement>(null);
  const [isUploadingNovo, setIsUploadingNovo] = useState(false);
  
  // Calculadora Rápida Terceirizado
  const [useCalc, setUseCalc] = useState(false);
  const [calcMatId, setCalcMatId] = useState('');
  const [calcL, setCalcL] = useState('');
  const [calcA, setCalcA] = useState('');
  const [calcQtd, setCalcQtd] = useState('1');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    setTimeout(() => {
      const cliente = clientes.find(
        c => (c.email || '').toLowerCase() === email.toLowerCase().trim() &&
             (c.documento || '').replace(/\D/g, '') === documento.replace(/\D/g, '')
      );

      if (cliente) {
        setLoggedClientId(cliente.id);
      } else {
        setError('E-mail ou Documento inválidos. Verifique seus dados.');
      }
      setLoading(false);
    }, 800);
  };

  const handleLogout = () => {
    setLoggedClientId(null);
    setEmail('');
    setDocumento('');
    setSelectedOrcamentoId(null);
    setIsNovaSolicitacao(false);
  };

  const handleFileUploadNovo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploadingNovo(true);
      try {
        const isImage = file.type?.startsWith('image/');
        let finalBase64 = '';
        if (isImage) {
          const { compressImage } = await import('../lib/imageUtils');
          finalBase64 = await compressImage(file, 1200);
        } else {
          if (file.size > 3 * 1024 * 1024) throw new Error('Arquivo excedeu 3MB.');
          finalBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = error => reject(error);
          });
        }
        setNovoArquivo({
          id: uuidv4(),
          nome: file.name,
          base64: finalBase64,
          data: new Date().toISOString()
        });
      } catch (err: any) {
        console.error("Failed", err);
      } finally {
        setIsUploadingNovo(false);
        if (fileInputRefNova.current) fileInputRefNova.current.value = '';
      }
    }
  };

  const getPreviewCalculo = () => {
    if (!useCalc || !calcMatId || !calcL || !calcA || !calcQtd) return 0;
    const mat = materiais.find(m => m.id === calcMatId);
    const serv = servicos.find(s => s.id === calcMatId);
    let valorUnitario = 0;
    const w = parseFloat(calcL);
    const h = parseFloat(calcA);
    const q = parseInt(calcQtd) || 1;
    
    if (mat) {
       // O portal do cliente usa o preço do Terceirizado preferencialmente
       const precoM2 = mat.precoTerceirizado || mat.precoFinal || 0;
       valorUnitario = ((w * h) / 10000) * precoM2;
    } else if (serv) {
       valorUnitario = ((w * h) / 10000) * (serv.precoPorUnidadeMedida || 0);
    }
    
    return valorUnitario * q;
  };

  const handleCriarSolicitacao = (clienteAtual: any) => {
    let valorEstimado = 0;
    let descFinal = novaDescricao || 'Solicitação de orçamento pelo Portal';
    let nomeItemFinal = '';
    let qFinal = 1;

    if (useCalc && calcMatId && calcL && calcA && calcQtd) {
      const mat = materiais.find(m => m.id === calcMatId);
      const serv = servicos.find(s => s.id === calcMatId);
      let valorUnitario = 0;
      let nomeItem = '';
      const w = parseFloat(calcL);
      const h = parseFloat(calcA);
      const q = parseInt(calcQtd) || 1;
      qFinal = q;

      if (mat) {
         const precoM2 = mat.precoTerceirizado || mat.precoFinal || 0;
         valorUnitario = ((w * h) / 10000) * precoM2;
         nomeItem = mat.nome;
      } else if (serv) {
         valorUnitario = ((w * h) / 10000) * (serv.precoPorUnidadeMedida || 0);
         nomeItem = serv.nome;
      }
      nomeItemFinal = nomeItem;
      
      valorEstimado = valorUnitario * q;
      const valStr = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorEstimado);
      descFinal = `Item Solicitado: ${nomeItem}\nMedida: ${w}x${h}cm | Qtd: ${q}\nValor Estimado: ${valStr}\n\nObservação:\n${descFinal}`;
    }

    if (!novaDescricao && !novoArquivo && !useCalc) {
      return; // Nada para enviar
    }

    const itemGerado: any[] = [];
    if (useCalc && valorEstimado > 0) {
       itemGerado.push({
          id: uuidv4(),
          descricao: `Produção (Terceirizado) - ${nomeItemFinal || 'Medida Personalizada'}`,
          quantidade: qFinal || 1,
          valorUnitario: ((valorEstimado / (qFinal || 1)))
       });
    }

    const novoOrc = {
      id: uuidv4(),
      numero: `SOL-${Math.floor(Math.random() * 10000)}`,
      tipo: 'MANUAL' as const,
      clienteId: clienteAtual.id,
      nomeCliente: clienteAtual.nome,
      documentoCliente: clienteAtual.documento,
      dataCriacao: new Date().toISOString(),
      status: 'AGUARDANDO' as const,
      valorTotal: valorEstimado,
      descricao: descFinal,
      arquivosCliente: novoArquivo ? [novoArquivo] : [],
      itensManual: itemGerado
    };
    addOrcamento(novoOrc);
    setIsNovaSolicitacao(false);
    setNovaDescricao('');
    setNovoArquivo(null);
    setUseCalc(false);
    setSelectedOrcamentoId(novoOrc.id);

    if (whatsappEmpresa) {
        const msg = encodeURIComponent(`Olá, calculei um projeto/abri uma nova solicitação no portal (Ref: ${novoOrc.numero}). Gostaria de prosseguir!`);
        window.open(`https://wa.me/${whatsappEmpresa.replace(/\D/g, '')}?text=${msg}`, '_blank');
    }
  };



  if (!loggedClientId) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-zinc-50 font-sans p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-purple-900/5 p-8 border border-zinc-100 overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-purple-700" />
          
          <div className="flex flex-col items-center mb-8 mt-2">
            <div className="w-16 h-16 bg-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/20 mb-6">
              <User className="text-white" size={32} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 text-center">Área do Cliente</h1>
            <p className="text-sm text-zinc-500 mt-2">Acompanhe orçamentos e envie arquivos</p>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-100 flex items-start gap-3">
              <p className="text-xs text-red-600 font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-zinc-600 uppercase tracking-wider">E-mail</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3.5 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-zinc-600 uppercase tracking-wider">CPF / CNPJ</label>
              <input 
                type="text" 
                value={documento}
                onChange={(e) => setDocumento(e.target.value)}
                placeholder="Somente números"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3.5 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm"
                required
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="mt-2 w-full flex items-center justify-center gap-2 px-6 py-4 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-70 text-white rounded-xl font-bold uppercase tracking-widest transition-all text-xs"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : 'Acessar Meu Painel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const cliente = clientes.find(c => c.id === loggedClientId);
  const meusOrcamentos = orcamentos.filter(o => o.clienteId === loggedClientId);
  
  const orcamentoSelecionado = selectedOrcamentoId ? meusOrcamentos.find(o => o.id === selectedOrcamentoId) : null;

  return (
    <div className="flex h-screen w-full bg-zinc-50 text-zinc-900 font-sans overflow-hidden flex-col">
      <header className="h-20 bg-white flex items-center justify-between px-8 border-b border-zinc-200 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center shadow-md">
            <Factory className="text-white" size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-900 tracking-tight">DNW Comunicação Visual</h2>
            <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">Portal do Cliente</p>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-zinc-900">{cliente?.nome}</p>
            <p className="text-xs text-zinc-500">{cliente?.email}</p>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors"
          >
            Sair <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-auto p-4 sm:p-8">
        <div className="max-w-5xl mx-auto w-full flex flex-col gap-8">
          
          {orcamentoSelecionado ? (
            <div className="animate-fade-in flex flex-col gap-6">
              <button 
                onClick={() => setSelectedOrcamentoId(null)}
                className="text-sm font-medium text-zinc-500 hover:text-zinc-900 self-start transition-colors"
              >
                ← Voltar para Meus Projetos
              </button>

              <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-6 sm:p-8">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
                      Projeto {orcamentoSelecionado.numero}
                    </h1>
                    <p className="text-sm text-zinc-500 mt-1">Detalhes e Envio de Materiais</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="px-4 py-2 bg-purple-50 text-purple-700 font-bold text-xs rounded-lg uppercase tracking-wider hidden sm:block">
                      {orcamentoSelecionado.status}
                    </div>
                    <a 
                      href={`https://wa.me/${whatsappEmpresa?.replace(/\D/g, '') || '5575982484245'}?text=${encodeURIComponent(`Olá, atualizei/abri o projeto (Ref: ${orcamentoSelecionado.numero}). Gostaria de prosseguir!`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-md shadow-emerald-500/20"
                    >
                      <MessageCircle size={16} /> <span className="hidden sm:inline">WhatsApp</span>
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="flex flex-col gap-6">
                     <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 border-b border-zinc-100 pb-2">Informações</h3>
                     <div>
                       <p className="text-xs text-zinc-500 mb-1">Valor Total</p>
                       <p className="text-2xl font-bold text-zinc-900">
                         {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(orcamentoSelecionado.valorTotal)}
                       </p>
                     </div>
                     {orcamentoSelecionado.descricao && (
                       <div>
                         <p className="text-xs text-zinc-500 mb-1">Descrição</p>
                         <p className="text-sm text-zinc-700 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                           {orcamentoSelecionado.descricao}
                         </p>
                       </div>
                     )}
                     <div>
                       <p className="text-xs text-zinc-500 mb-1">Data</p>
                       <p className="text-sm font-medium text-zinc-900">
                         {new Date(orcamentoSelecionado.dataCriacao).toLocaleDateString('pt-BR')}
                       </p>
                     </div>
                  </div>

                  <PainelEnvioArquivo orcamento={orcamentoSelecionado} updateOrcamento={updateOrcamento} />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Meus Projetos & Orçamentos</h1>
                  <p className="text-sm text-zinc-500 mt-1">Clique em um de seus projetos abaixo para acessar ou envie um novo arquivo para solicitar orçamento.</p>
                </div>
                <button 
                  onClick={() => setIsNovaSolicitacao(true)}
                  className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-5 py-3 rounded-xl text-sm font-bold shadow-md shadow-purple-600/20 transition-all uppercase tracking-widest"
                >
                  <Upload size={18} /> Novo Orçamento / Arquivo
                </button>
              </div>

              {isNovaSolicitacao && (
                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-6 sm:p-8 animate-fade-in flex flex-col gap-6">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
                    <h2 className="text-lg font-bold text-zinc-900">Nova Solicitação de Orçamento</h2>
                    <button onClick={() => setIsNovaSolicitacao(false)} className="text-sm font-medium text-zinc-500 hover:text-zinc-900">Cancelar</button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-4">
                      <label className="text-xs font-bold text-zinc-600 uppercase tracking-wider">Descreva o que você precisa</label>
                      <textarea 
                        value={novaDescricao}
                        onChange={e => setNovaDescricao(e.target.value)}
                        placeholder="Ex: Preciso de 2 banners 1x1m para o evento da semana que vem..."
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-4 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm min-h-[140px] resize-none"
                      />
                    </div>
                    
                    <div className="flex flex-col gap-4">
                      <label className="text-xs font-bold text-zinc-600 uppercase tracking-wider">Enviar Arquivo (Opcional)</label>
                      {!novoArquivo ? (
                        <div 
                          onClick={() => !isUploadingNovo && fileInputRefNova.current?.click()}
                          className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center transition-colors flex-1
                            ${isUploadingNovo ? 'border-purple-200 bg-purple-50/50 cursor-wait' : 'border-zinc-300 hover:border-purple-400 hover:bg-purple-50 cursor-pointer bg-zinc-50'}`}
                        >
                          {isUploadingNovo ? <Loader2 className="animate-spin text-purple-600 mb-4" size={24} /> : <Upload className="text-purple-400 mb-4" size={24} />}
                          <h4 className="text-sm font-bold text-zinc-900 mb-1">{isUploadingNovo ? 'Processando...' : 'Clique para anexar arquivo'}</h4>
                          <p className="text-[10px] text-zinc-500">JPG, PNG, PDF, CDR, ZIP (máx. 3MB)</p>
                          <input type="file" accept="*" ref={fileInputRefNova} onChange={handleFileUploadNovo} className="hidden" disabled={isUploadingNovo} />
                        </div>
                      ) : (
                        <div className="flex items-center gap-4 bg-zinc-50 border border-zinc-200 rounded-xl p-4 flex-1">
                           <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center overflow-hidden shrink-0 border border-zinc-100">
                             {novoArquivo.base64?.startsWith('data:image/') ? <img src={novoArquivo.base64} alt="preview" className="w-full h-full object-cover" /> : <FileText className="text-zinc-400" size={24} />}
                           </div>
                           <div className="flex-1 min-w-0">
                             <p className="text-xs font-bold text-zinc-900 truncate">{novoArquivo.nome}</p>
                             <p className="text-[10px] text-emerald-600 font-bold mt-1">Anexado com sucesso</p>
                           </div>
                           <button onClick={() => setNovoArquivo(null)} className="w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16} /></button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-purple-50/50 border border-purple-100 rounded-xl p-4 mt-2">
                    <label className="flex items-center gap-2 cursor-pointer mb-2">
                      <input type="checkbox" checked={useCalc} onChange={(e) => setUseCalc(e.target.checked)} className="rounded border-purple-300 text-purple-600 focus:ring-purple-600" />
                      <span className="text-sm font-bold text-purple-900 flex items-center gap-1.5"><Calculator size={16}/> Calcular Estimativa (Terceirização M²)</span>
                    </label>
                    {useCalc && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 bg-white p-4 rounded-lg border border-purple-100">
                        <div className="col-span-2 sm:col-span-4 flex flex-col gap-1">
                          <label className="text-[10px] font-bold text-zinc-500 uppercase">Material / Serviço</label>
                          <select value={calcMatId} onChange={e => setCalcMatId(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-lg p-2 text-sm text-zinc-900">
                            <option value="">Selecione...</option>
                            <optgroup label="Materiais (M²)">
                              {materiais.filter(m => m.categoria === 'M2' && (m.publicoAlvo === 'TERCEIRIZADO' || m.publicoAlvo === 'AMBOS')).map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
                            </optgroup>
                            <optgroup label="Serviços (M²)">
                              {servicos.filter(s => s.categoria === 'M2' && (s.publicoAlvo === 'TERCEIRIZADO' || s.publicoAlvo === 'AMBOS')).map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
                            </optgroup>
                          </select>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-bold text-zinc-500 uppercase">Largura (cm)</label>
                          <input type="number" value={calcL} onChange={e => setCalcL(e.target.value)} placeholder="0" className="bg-zinc-50 border border-zinc-200 rounded-lg p-2 text-sm text-zinc-900"/>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-bold text-zinc-500 uppercase">Altura (cm)</label>
                          <input type="number" value={calcA} onChange={e => setCalcA(e.target.value)} placeholder="0" className="bg-zinc-50 border border-zinc-200 rounded-lg p-2 text-sm text-zinc-900"/>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-bold text-zinc-500 uppercase">Quantidade</label>
                          <input type="number" value={calcQtd} onChange={e => setCalcQtd(e.target.value)} min="1" className="bg-zinc-50 border border-zinc-200 rounded-lg p-2 text-sm text-zinc-900"/>
                        </div>
                        {getPreviewCalculo() > 0 && (
                           <div className="col-span-2 sm:col-span-4 mt-2 p-3 bg-purple-100 rounded-lg border border-purple-200 flex justify-between items-center">
                              <span className="text-xs font-bold text-purple-800 uppercase">Estimativa Total:</span>
                              <span className="text-lg font-black text-purple-900">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(getPreviewCalculo())}
                              </span>
                           </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-4 border-t border-zinc-100">
                    <button 
                      onClick={() => handleCriarSolicitacao(cliente)}
                      className="bg-zinc-900 hover:bg-zinc-800 text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest transition-colors flex items-center gap-2"
                    >
                      <CheckCircle2 size={16} /> {useCalc ? 'Concluir & Avisar' : 'Enviar Solicitação'}
                    </button>
                  </div>
                </div>
              )}

              {meusOrcamentos.length === 0 ? (
                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-12 flex flex-col items-center justify-center text-center">
                  <FileText className="text-zinc-300 mb-4" size={48} />
                  <h3 className="text-lg font-bold text-zinc-900 mb-2">Nenhum projeto encontrado</h3>
                  <p className="text-sm text-zinc-500">Você ainda não possui orçamentos registrados.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {meusOrcamentos.map(orc => (
                    <div 
                      key={orc.id}
                      onClick={() => setSelectedOrcamentoId(orc.id)}
                      className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-6 hover:shadow-md hover:border-purple-300 cursor-pointer transition-all flex flex-col gap-4 group"
                    >
                      <div className="flex justify-between items-start">
                        <div className="w-12 h-12 bg-zinc-50 rounded-xl flex items-center justify-center group-hover:bg-purple-50 transition-colors">
                          <FileText className="text-zinc-400 group-hover:text-purple-600 transition-colors" size={24} />
                        </div>
                        <span className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-md ${
                          orc.status === 'APROVADO' ? 'bg-emerald-50 text-emerald-700' :
                          orc.status === 'REPROVADO' ? 'bg-red-50 text-red-700' :
                          orc.status === 'AGUARDANDO' ? 'bg-amber-50 text-amber-700' :
                          'bg-zinc-100 text-zinc-600'
                        }`}>
                          {orc.status}
                        </span>
                      </div>
                      
                      <div>
                        <h4 className="text-base font-bold text-zinc-900">{orc.numero}</h4>
                        <p className="text-xs text-zinc-500 mt-1 line-clamp-2 min-h-[32px]">
                          {orc.descricao || 'Sem descrição detalhada'}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-zinc-100 flex items-center justify-between">
                        <span className="text-lg font-bold text-zinc-900">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(orc.valorTotal)}
                        </span>
                        
                        {(orc.arquivosCliente && orc.arquivosCliente.length > 0) ? (
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-md">
                            <CheckCircle2 size={12} /> {orc.arquivosCliente.length} Arquivo(s)
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-500 bg-zinc-100 px-2 py-1 rounded-md group-hover:bg-purple-100 group-hover:text-purple-700 transition-colors">
                            <Upload size={12} /> Enviar Arquivos
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function PainelEnvioArquivo({ orcamento, updateOrcamento }: { orcamento: any; updateOrcamento: any }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      try {
        const isImage = file.type?.startsWith('image/');
        let finalBase64 = '';

        if (isImage) {
          const { compressImage } = await import('../lib/imageUtils');
          finalBase64 = await compressImage(file, 1200);
        } else {
          // Limited to prevent filling localStorage
          if (file.size > 3 * 1024 * 1024) {
            throw new Error('Arquivo excedeu o limite de 3MB. Para artes pesadas, envie um link ou PDF otimizado.');
          }
          finalBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = error => reject(error);
          });
        }
        
        const novoArquivo = {
          id: uuidv4(),
          nome: file.name,
          base64: finalBase64,
          data: new Date().toISOString()
        };

        const arquivosAtuais = orcamento.arquivosCliente || [];
        updateOrcamento(orcamento.id, {
          arquivosCliente: [...arquivosAtuais, novoArquivo]
        });

      } catch (err: any) {
        console.error("Failed to process file", err);
      } finally {
        setIsUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoverArquivo = (arquivoId: string) => {
    const arrayAtualizado = (orcamento.arquivosCliente || []).filter((a: any) => a.id !== arquivoId);
    updateOrcamento(orcamento.id, {
      arquivosCliente: arrayAtualizado
    });
  };

  const arquivos = orcamento.arquivosCliente || [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Material de Produção</h3>
        <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-md">{arquivos.length} Arquivo(s)</span>
      </div>

      <div 
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition-colors
          ${isUploading 
            ? 'border-purple-200 bg-purple-50/50 cursor-wait' 
            : 'border-zinc-300 hover:border-purple-400 hover:bg-purple-50 cursor-pointer bg-zinc-50'
          }`}
      >
        {isUploading ? (
          <Loader2 className="animate-spin text-purple-600 mb-4" size={32} />
        ) : (
          <Upload className="text-purple-400 mb-4" size={32} />
        )}
        <h4 className="text-sm font-bold text-zinc-900 mb-1">
          {isUploading ? 'Processando Imagem...' : 'Clique para enviar material'}
        </h4>
        <p className="text-xs text-zinc-500">
           {isUploading ? 'Aguarde um momento.' : 'Formatos aceitos: JPG, PNG, PDF, CDR, ZIP (máx. 3MB).'}
        </p>
        <input 
          type="file" 
          accept="*" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
          className="hidden" 
          disabled={isUploading}
        />
      </div>

      {arquivos.length > 0 && (
        <div className="flex flex-col gap-3">
          {arquivos.map((arq: any) => (
            <div key={arq.id} className="flex items-center gap-4 bg-white border border-zinc-200 rounded-xl p-3 shadow-sm">
              <div className="w-12 h-12 bg-zinc-100 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                {arq.base64 && arq.base64.startsWith('data:image/') ? (
                  <img src={arq.base64} alt={arq.nome} className="w-full h-full object-cover" />
                ) : (
                  <FileText className="text-zinc-400" size={24} />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-zinc-900 truncate">{arq.nome}</p>
                <p className="text-[10px] text-zinc-500 mt-0.5">{new Date(arq.data).toLocaleDateString('pt-BR')} às {new Date(arq.data).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}</p>
              </div>
              <button 
                onClick={() => handleRemoverArquivo(arq.id)}
                className="w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Remover arquivo"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
