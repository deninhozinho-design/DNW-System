import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Users, Plus, Search, Edit2, Trash2, ArrowLeft, FileText, Download, User as UserIcon } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useStore } from '../store';
import { Cliente } from '../types';

export default function ClienteModule() {
  const { clientes, addCliente, updateCliente, deleteCliente, chavePix, nomePix, qrCodePix, orcamentos } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  
  // Editor view states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  
  // Form states
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<'FINAL' | 'TERCEIRIZADO'>('FINAL');
  const [documento, setDocumento] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [endereco, setEndereco] = useState('');

  // Detailed View State
  const [selectedClienteId, setSelectedClienteId] = useState<string | null>(null);
  
  // Quick Invoice State
  const [invoiceDescricao, setInvoiceDescricao] = useState('');
  const [invoiceValor, setInvoiceValor] = useState<number | ''>('');
  const [invoicePix, setInvoicePix] = useState(chavePix);

  const selectedCliente = clientes.find(c => c.id === selectedClienteId);

  // Fake History (Since we're building the front-end, we will mock the history or just say "sem orçamentos")
  // In a real app we would load budgets related to this client.

  const handleOpenForm = (cliente?: Cliente) => {
    if (cliente) {
      setEditingId(cliente.id);
      setNome(cliente.nome);
      setTipo(cliente.tipo);
      setDocumento(cliente.documento ?? '');
      setTelefone(cliente.telefone ?? '');
      setEmail(cliente.email ?? '');
      setEndereco(cliente.endereco ?? '');
    } else {
      setEditingId(null);
      setNome('');
      setTipo('FINAL');
      setDocumento('');
      setTelefone('');
      setEmail('');
      setEndereco('');
    }
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clienteData: Cliente = {
      id: editingId || uuidv4(),
      nome,
      tipo,
      documento,
      telefone,
      email,
      endereco,
    };

    if (editingId) {
      updateCliente(editingId, clienteData);
    } else {
      addCliente(clienteData);
    }
    setIsFormOpen(false);
  };

  const formatCurrency = (value: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  };

  const handleGerarCobranca = () => {
    if (!selectedCliente || !invoiceDescricao || !invoiceValor) return;

    const doc = new jsPDF();
    const currentY = 20;

    doc.setFontSize(22);
    doc.setTextColor(26, 75, 110);
    doc.text('ORÇAMENTO / COBRANÇA', 14, currentY);
    
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Data de Emissão: ${new Date().toLocaleDateString('pt-BR')}`, 14, currentY + 8);
    
    doc.setFontSize(14);
    doc.setTextColor(50, 50, 50);
    doc.text('Dados do Cliente', 14, currentY + 25);
    
    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    doc.text(`Nome/Razão: ${selectedCliente.nome}`, 14, currentY + 35);
    if (selectedCliente.documento) doc.text(`Documento: ${selectedCliente.documento}`, 14, currentY + 42);
    if (selectedCliente.telefone) doc.text(`Telefone: ${selectedCliente.telefone}`, 14, currentY + (selectedCliente.documento ? 49 : 42));

    autoTable(doc, {
      startY: currentY + 60,
      head: [['Descrição', 'Valor (R$)']],
      body: [
        [invoiceDescricao, formatCurrency(Number(invoiceValor))]
      ],
      theme: 'grid',
      headStyles: { fillColor: [26, 75, 110], textColor: 255 },
      styles: { fontSize: 11, cellPadding: 5 }
    });

    const finalY = (doc as any).lastAutoTable.finalY + 20;

    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text(`Total: ${formatCurrency(Number(invoiceValor))}`, 14, finalY);

    if (invoicePix || qrCodePix) {
      let yPix = finalY + 15;
      if (qrCodePix) {
        try {
          const imgFormat = qrCodePix.split(';')[0].split('/')[1].toUpperCase();
          doc.addImage(qrCodePix, imgFormat, 14, yPix - 5, 25, 25);
          yPix += 28;
        } catch(e) {
          console.error("Failed to render QR Code", e);
        }
      }
      doc.setFontSize(12);
      doc.setTextColor(0, 100, 0);
      doc.text(`Chave PIX para pagamento:`, 14, yPix);
      doc.setFontSize(14);
      doc.text(invoicePix, 14, yPix + 7);
      
      if (nomePix) {
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`Nome: ${nomePix}`, 14, yPix + 13);
      }
    }

    doc.save(`Orcamento_${selectedCliente.nome}_${Date.now()}.pdf`);
  };

  const gerarPDFOrcamento = (orc: any) => {
    const doc = new jsPDF();
    const currentY = 20;

    doc.setFontSize(22);
    doc.setTextColor(26, 75, 110);
    doc.text('PROJETO / ORÇAMENTO', 14, currentY);
    
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Referência: ${orc.numero} | Data: ${new Date(orc.dataCriacao).toLocaleDateString('pt-BR')}`, 14, currentY + 8);
    
    doc.setFontSize(14);
    doc.setTextColor(50, 50, 50);
    doc.text('Dados do Cliente', 14, currentY + 25);
    
    if (selectedCliente) {
      doc.setFontSize(11);
      doc.setTextColor(80, 80, 80);
      doc.text(`Nome/Razão: ${selectedCliente.nome}`, 14, currentY + 35);
      if (selectedCliente.documento) doc.text(`Documento: ${selectedCliente.documento}`, 14, currentY + 42);
      if (selectedCliente.telefone) doc.text(`Telefone: ${selectedCliente.telefone}`, 14, currentY + (selectedCliente.documento ? 49 : 42));
    }
    
    doc.setFontSize(14);
    doc.setTextColor(50, 50, 50);
    doc.text('Detalhes:', 14, currentY + 65);

    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    const splitDesc = doc.splitTextToSize(orc.descricao || 'Nenhuma descrição detalhada', 180);
    doc.text(splitDesc, 14, currentY + 75);

    let afterY = currentY + 75 + (splitDesc.length * 6);
    
    if (orc.itensManual && orc.itensManual.length > 0) {
       afterY += 10;
       
       const tableData = orc.itensManual.map((i: any) => [
          i.descricao,
          i.quantidade.toString(),
          formatCurrency(i.valorUnitario),
          formatCurrency(i.quantidade * i.valorUnitario)
       ]);

       autoTable(doc, {
          startY: afterY,
          head: [['Descrição do Item', 'Qtd', 'V. Unit', 'Subtotal']],
          body: tableData,
          theme: 'grid',
          headStyles: { fillColor: [26, 75, 110] },
       });
       
       afterY = (doc as any).lastAutoTable.finalY + 10;
    }

    doc.setFontSize(14);
    doc.setTextColor(26, 75, 110);
    doc.text('Valor Total Estimado:', 14, afterY + 15);
    
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text(formatCurrency(Number(orc.valorTotal || 0)), 65, afterY + 15);

    // PIX
    if (chavePix || qrCodePix) {
      let yPix = afterY + 35;
      if (qrCodePix) {
        try {
          const imgFormat = qrCodePix.split(';')[0].split('/')[1].toUpperCase();
          doc.addImage(qrCodePix, imgFormat, 14, yPix - 5, 25, 25);
          yPix += 28;
        } catch(e) {}
      }
      doc.setFontSize(12);
      doc.setTextColor(0, 100, 0);
      doc.text(`Chave PIX para pagamento:`, 14, yPix);
      doc.setFontSize(14);
      doc.text(chavePix, 14, yPix + 7);
      if (nomePix) {
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`Nome: ${nomePix}`, 14, yPix + 13);
      }
    }

    doc.save(`Orcamento_${orc.numero}.pdf`);
  };

  const filteredClientes = clientes.filter(c => c.nome.toLowerCase().includes(searchTerm.toLowerCase()));

  if (isFormOpen) {
    return (
      <div className="animate-fade-in max-w-4xl mx-auto w-full pt-8">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => setIsFormOpen(false)} className="p-2 bg-white hover:bg-zinc-100 text-zinc-600 rounded-lg transition-colors border border-zinc-200">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">{editingId ? 'Editar Cliente' : 'Novo Cliente'}</h2>
            <p className="text-xs text-zinc-500">Preencha as informações do cliente para o CRM.</p>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Nome / Razão Social</label>
                <input type="text" required value={nome} onChange={(e) => setNome(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 outline-none w-full" placeholder="Nome Completo ou Empresa" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Tipo de Cliente</label>
                <select value={tipo} onChange={(e) => setTipo(e.target.value as 'FINAL' | 'TERCEIRIZADO')} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 outline-none w-full">
                  <option value="FINAL">Cliente Final</option>
                  <option value="TERCEIRIZADO">Terceirizado (Agência, Gráfica)</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Documento (CPF/CNPJ)</label>
                <input type="text" value={documento} onChange={(e) => setDocumento(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 outline-none w-full" placeholder="" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Telefone / WhatsApp</label>
                <input type="text" value={telefone} onChange={(e) => setTelefone(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 outline-none w-full" placeholder="(00) 00000-0000" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">E-mail</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 outline-none w-full" placeholder="email@exemplo.com" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Endereço Completo</label>
                <input type="text" value={endereco} onChange={(e) => setEndereco(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 outline-none w-full" placeholder="Rua, Número, Bairro, Cidade - UF" />
              </div>
            </div>
            
            <div className="flex justify-end gap-4 pt-6 border-t border-zinc-200">
               <button type="button" onClick={() => setIsFormOpen(false)} className="px-5 py-2 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-600 rounded-lg text-sm font-medium transition-colors">Cancelar</button>
               <button type="submit" className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">{editingId ? 'Salvar Cliente' : 'Cadastrar Cliente'}</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (selectedClienteId && selectedCliente) {
    return (
      <div className="animate-fade-in flex-1 flex flex-col gap-6 pt-4">
        <div className="flex items-center gap-4 mb-2">
          <button onClick={() => setSelectedClienteId(null)} className="p-2 bg-white hover:bg-zinc-100 text-zinc-600 rounded-lg transition-colors border border-zinc-200 shadow-sm">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">{selectedCliente.nome}</h2>
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-widest">{selectedCliente.tipo}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 flex flex-col gap-6">
             {/* Info */}
             <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
               <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-4 flex items-center gap-2">
                 <UserIcon size={14}/> Detalhes do Cliente
               </h3>
               <div className="flex flex-col gap-3 text-sm">
                 <p><span className="font-bold text-zinc-600 mr-2">Doc:</span> {selectedCliente.documento || '-'}</p>
                 <p><span className="font-bold text-zinc-600 mr-2">Tel:</span> {selectedCliente.telefone || '-'}</p>
                 <p><span className="font-bold text-zinc-600 mr-2">E-mail:</span> {selectedCliente.email || '-'}</p>
                 <p><span className="font-bold text-zinc-600 mr-2">End:</span> {selectedCliente.endereco || '-'}</p>
               </div>
               
               <div className="mt-6 flex justify-between gap-3">
                 <button onClick={() => {setSelectedClienteId(null); handleOpenForm(selectedCliente)}} className="flex-1 px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium rounded-lg text-xs transition-colors flex items-center justify-center gap-2">
                   <Edit2 size={14} /> Editar
                 </button>
                 <button onClick={() => setItemToDelete(selectedCliente.id)} className="flex-1 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 font-medium rounded-lg text-xs transition-colors flex items-center justify-center gap-2">
                   <Trash2 size={14} /> Excluir
                 </button>
               </div>
             </div>

             {/* Gerador de Cobrança / Orçamento PDF */}
             <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm relative overflow-hidden">
               <div className="absolute top-0 w-full h-1 bg-purple-500 left-0"></div>
               <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-4 flex items-center gap-2">
                 <FileText size={14}/> Orçamento Rápido
               </h3>
               <div className="flex flex-col gap-4">
                 <div className="flex flex-col gap-2">
                   <label className="text-xs font-bold text-zinc-600">Descrição / Referência</label>
                   <input type="text" value={invoiceDescricao} onChange={e => setInvoiceDescricao(e.target.value)} placeholder="Ex: Placa de ACM 2x1m" className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" />
                 </div>
                 <div className="flex flex-col gap-2">
                   <label className="text-xs font-bold text-zinc-600">Valor Total (R$)</label>
                   <input type="number" min="0" step="0.01" value={invoiceValor} onChange={e => setInvoiceValor(Number(e.target.value) || '')} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" />
                 </div>
                 <div className="flex flex-col gap-2">
                   <label className="text-xs font-bold text-zinc-600">Sua Chave PIX</label>
                   <input type="text" value={invoicePix} onChange={e => setInvoicePix(e.target.value)} placeholder="CNPJ, Celular ou E-mail..." className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" />
                 </div>
                 <button 
                  onClick={handleGerarCobranca}
                  disabled={!invoiceDescricao || !invoiceValor} 
                  className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-3 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white font-medium text-sm rounded-xl transition-colors"
                 >
                   <Download size={16} /> Gerar PDF
                 </button>
               </div>
             </div>
          </div>
          <div className="lg:col-span-2 flex flex-col gap-6">
             <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm flex-1">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-900 flex items-center gap-2">
                   Histórico (Projetos & Orçamentos)
                 </h3>
                 {(() => {
                   const agora = new Date();
                   const mesAtual = agora.getMonth();
                   const anoAtual = agora.getFullYear();
                   const gastoNoMes = orcamentos
                      .filter(o => o.clienteId === selectedCliente?.id && o.status === 'APROVADO')
                      .filter(o => {
                         const d = new Date(o.dataCriacao);
                         return d.getMonth() === mesAtual && d.getFullYear() === anoAtual;
                      })
                      .reduce((acc, curr) => acc + (curr.valorTotal || 0), 0);
                   
                   return (
                     <div className="bg-purple-50 text-purple-800 px-3 py-1.5 rounded-lg text-xs font-bold border border-purple-100 flex items-center gap-2">
                       Total Gasto no Mês: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(gastoNoMes)}
                     </div>
                   );
                 })()}
               </div>
               
               {(() => {
                 const orcsCliente = orcamentos.filter(o => o.clienteId === selectedCliente?.id);
                 if (orcsCliente.length === 0) {
                   return (
                     <div className="h-full min-h-[300px] flex flex-col items-center justify-center border-2 border-dashed border-zinc-200 bg-zinc-50/50 rounded-xl">
                       <FileText size={48} className="text-zinc-300 mb-4" />
                       <p className="text-zinc-500 font-medium text-sm">Nenhum projeto encontrado.</p>
                       <p className="text-zinc-400 text-xs mt-2 text-center max-w-xs">Gere um orçamento rápido usando a ferramenta lateral, ou o cliente pode enviar pelo Portal.</p>
                     </div>
                   )
                 }

                 return (
                   <div className="flex flex-col gap-3 max-h-[500px] overflow-y-auto pr-2">
                     {orcsCliente.map(o => (
                        <div key={o.id} className="p-4 border border-zinc-200 rounded-xl bg-zinc-50 flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-zinc-900 text-sm">{o.numero}</span>
                              <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${o.status === 'APROVADO' ? 'bg-emerald-100 text-emerald-700' : o.status==='REPROVADO' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                                {o.status}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-500 mt-1 line-clamp-1">{o.descricao || 'Sem descrição'}</p>
                            <p className="text-[10px] items-center gap-2 font-bold text-zinc-400 mt-2 flex gap-3">
                              <span>CRIADO EM {new Date(o.dataCriacao).toLocaleDateString('pt-BR')}</span>
                              <button onClick={() => gerarPDFOrcamento(o)} className="text-purple-600 hover:text-purple-800 uppercase flex items-center gap-1 transition-colors">
                                <Download size={10} /> Baixar PDF
                              </button>
                            </p>
                          </div>
                          <div className="text-right">
                             <p className="text-sm font-bold text-purple-700">
                               {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(o.valorTotal || 0)}
                             </p>
                             {o.arquivosCliente && o.arquivosCliente.length > 0 && (
                               <div className="mt-2 flex flex-col items-end gap-1">
                                 {o.arquivosCliente.map(arq => (
                                   <a 
                                     key={arq.id} 
                                     href={arq.base64} 
                                     download={arq.nome}
                                     className="flex items-center gap-1 text-[10px] bg-purple-50 hover:bg-purple-100 text-purple-700 px-2 py-1 rounded transition-colors"
                                     title="Baixar Arquivo"
                                   >
                                     <Download size={12} /> {arq.nome}
                                   </a>
                                 ))}
                               </div>
                             )}
                          </div>
                        </div>
                     ))}
                   </div>
                 );
               })()}
             </div>
          </div>
        </div>
        
        {itemToDelete && itemToDelete === selectedClienteId && (
          <div className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-zinc-200 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-fade-in">
              <h3 className="text-lg font-bold text-zinc-900 mb-2">Excluir Cliente?</h3>
              <p className="text-sm text-zinc-500 mb-6">Esta ação não pode ser desfeita.</p>
              <div className="flex justify-end gap-3">
                <button onClick={() => setItemToDelete(null)} className="px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-600 rounded-lg text-sm font-medium">Cancelar</button>
                <button onClick={() => { deleteCliente(itemToDelete); setItemToDelete(null); setSelectedClienteId(null); }} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white shadow-sm rounded-lg text-sm font-medium">Excluir</button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="animate-fade-in flex-1 flex flex-col gap-8">
      <div className="flex justify-between items-center bg-white border border-zinc-200 shadow-sm rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-900">CRM de Clientes</h2>
          <p className="text-xs text-zinc-500 mt-1">Gerencie sua base de clientes e terceirizados.</p>
        </div>
        <button onClick={() => handleOpenForm()} className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 shadow-sm text-white rounded-lg text-sm font-medium transition-colors">
          <Plus size={18} /> Novo Cliente
        </button>
      </div>

      <div className="flex-1 bg-white shadow-sm border border-zinc-200 rounded-2xl p-6 flex flex-col min-h-[300px]">
        <div className="mb-6 flex justify-between items-center">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Buscar por nome..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-zinc-50 border border-zinc-200 rounded-lg pl-10 pr-4 py-2.5 text-zinc-900 focus:border-purple-500 outline-none w-full text-sm placeholder:text-zinc-500 transition-all"
            />
          </div>
          <div className="text-xs text-zinc-500 font-medium">Total cadastrado: <span className="text-zinc-900">{filteredClientes.length}</span></div>
        </div>

        <div className="flex-1 border-t border-zinc-200 overflow-x-auto">
          {filteredClientes.length > 0 ? (
            <table className="w-full text-left min-w-[800px]">
              <thead>
                <tr className="text-[11px] text-zinc-500 uppercase tracking-wider border-b border-zinc-200 bg-zinc-50/50">
                  <th className="py-4 px-4 font-bold">Nome do Cliente</th>
                  <th className="py-4 px-4 font-bold">Tipo</th>
                  <th className="py-4 px-4 font-bold">Telefone</th>
                  <th className="py-4 px-4 font-bold">E-mail</th>
                  <th className="py-4 px-4 font-bold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredClientes.map((cliente) => (
                  <tr key={cliente.id} className="border-b border-zinc-200/50 hover:bg-zinc-50/80 transition-colors text-zinc-700">
                    <td className="py-4 px-4 font-medium text-zinc-900">{cliente.nome}</td>
                    <td className="py-4 px-4">
                      <span className={`px-2 py-1 border rounded text-[10px] font-bold tracking-wider ${cliente.tipo === 'FINAL' ? 'bg-purple-50 text-purple-700 border-purple-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'}`}>
                        {cliente.tipo}
                      </span>
                    </td>
                    <td className="py-4 px-4">{cliente.telefone || '-'}</td>
                    <td className="py-4 px-4">{cliente.email || '-'}</td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setSelectedClienteId(cliente.id)} className="px-3 py-1.5 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-bold rounded-lg transition-colors">
                          Ver Perfil
                        </button>
                        <button onClick={() => handleOpenForm(cliente)} className="p-1.5 hover:bg-purple-100 text-purple-600 rounded">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => setItemToDelete(cliente.id)} className="p-1.5 hover:bg-red-100 text-red-600 rounded">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-zinc-500 pt-12">
              <Users size={48} className="mb-4 text-zinc-300" />
              <p>Nenhum cliente encontrado.</p>
            </div>
          )}
        </div>
      </div>
      
      {itemToDelete && (
        <div className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-fade-in">
            <h3 className="text-lg font-bold text-zinc-900 mb-2">Excluir Cliente?</h3>
            <p className="text-sm text-zinc-500 mb-6">Esta ação não pode ser desfeita.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setItemToDelete(null)} className="px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-600 rounded-lg text-sm font-medium">Cancelar</button>
              <button onClick={() => { deleteCliente(itemToDelete); setItemToDelete(null); }} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white shadow-sm rounded-lg text-sm font-medium">Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
