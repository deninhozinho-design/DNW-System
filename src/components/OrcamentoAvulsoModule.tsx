import React, { useState, useRef } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FileText, Plus, Trash2, Download, User, Edit3, Image as ImageIcon } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useStore } from '../store';
import { OrcamentoAvulsoItem } from '../types';

export default function OrcamentoAvulsoModule() {
  const { chavePix, nomePix, qrCodePix, orcamentos, addOrcamento, updateOrcamento, deleteOrcamento } = useStore();
  
  const [etapa, setEtapa] = useState<'LISTA' | 'EDITANDO' | 'PROCESSADO'>('LISTA');
  const [editingOrcamentoId, setEditingOrcamentoId] = useState<string | null>(null);

  const [nomeCliente, setNomeCliente] = useState('');
  const [documentoCliente, setDocumentoCliente] = useState('');
  const [imagemProjeto, setImagemProjeto] = useState<string | null>(null);
  const [itens, setItens] = useState<OrcamentoAvulsoItem[]>([]);
  const [status, setStatus] = useState<'RASCUNHO' | 'AGUARDANDO' | 'APROVADO' | 'REPROVADO'>('AGUARDANDO');

  // States of new item
  const [novaDescricao, setNovaDescricao] = useState('');
  const [novaQtd, setNovaQtd] = useState<number | ''>(1);
  const [novoValorUnit, setNovoValorUnit] = useState<number | ''>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const { compressImage } = await import('../lib/imageUtils');
        const compressedBase64 = await compressImage(file, 800);
        setImagemProjeto(compressedBase64);
      } catch (error) {
        console.error("Failed to compress image", error);
      }
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaDescricao || !novaQtd || novoValorUnit === '') return;
    
    setItens([...itens, {
      id: uuidv4(),
      descricao: novaDescricao,
      quantidade: Number(novaQtd),
      valorUnitario: Number(novoValorUnit)
    }]);

    setNovaDescricao('');
    setNovaQtd(1);
    setNovoValorUnit('');
  };

  const handleRemoveItem = (id: string) => {
    setItens(itens.filter(i => i.id !== id));
  };

  const valorTotal = itens.reduce((acc, item) => acc + (item.quantidade * item.valorUnitario), 0);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  const gerarPDF = () => {
    const doc = new jsPDF();
    
    // Configurações de cores (DNW Comunicação Visual - Roxo)
    const primaryColor: [number, number, number] = [147, 51, 234]; // #9333ea Roxo
    const secondaryColor: [number, number, number] = [168, 85, 247]; // #a855f7 Roxo Claro
    
    // Cabeçalho
    doc.setFillColor(...primaryColor);
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('DNW Comunicação Visual', 15, 25);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Comunicação Visual e Produção', 15, 32);
    
    // Infos do Orçamento
    doc.setTextColor(50, 50, 50);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`ORÇAMENTO`, 15, 55);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const dataAtual = new Date().toLocaleDateString('pt-BR');
    doc.text(`Data: ${dataAtual}`, 15, 62);
    if (nomeCliente) doc.text(`Cliente: ${nomeCliente}`, 15, 68);
    if (documentoCliente) doc.text(`Documento: ${documentoCliente}`, 15, 74);
    
    let currentY = documentoCliente || nomeCliente ? 85 : 75;

    // Tabela de itens
    let tableHeaders = [['Item', 'Descrição', 'Qtd.', 'Valor Unit.', 'Total']];
      
    const tableData = itens.map((item, index) => {
      const itemTotal = item.quantidade * item.valorUnitario;
      return [
        String(index + 1),
        item.descricao,
        String(item.quantidade),
        formatCurrency(item.valorUnitario),
        formatCurrency(itemTotal)
      ];
    });

    let columnStyles = {
      0: { cellWidth: 15 },
      1: { cellWidth: 85 },
      2: { cellWidth: 15, halign: 'center' },
      3: { cellWidth: 35, halign: 'right' },
      4: { cellWidth: 35, halign: 'right' }
    };

    autoTable(doc, {
      startY: currentY,
      head: tableHeaders,
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: primaryColor, textColor: 255 },
      styles: { fontSize: 9, cellPadding: 4, valign: 'middle' },
      columnStyles: columnStyles as any
    });

    currentY = (doc as any).lastAutoTable.finalY + 15;

    if (imagemProjeto) {
        try {
          // Obtem dimensões nativas da base64
          const props = doc.getImageProperties(imagemProjeto);
          const ratio = props.width / props.height;
          let finalWidth = 120; // Max width in mm
          let finalHeight = finalWidth / ratio;
          if (finalHeight > 100) {
            finalHeight = 100;
            finalWidth = finalHeight * ratio;
          }
          const format = imagemProjeto.split(';')[0].split('/')[1].toUpperCase();
          doc.addImage(imagemProjeto, format, 15, currentY, finalWidth, finalHeight);
          currentY += finalHeight + 8;
        } catch (e) {
          console.error("Failed to render project image", e);
        }
    }

    // Resumo e Valores
    doc.setFillColor(245, 245, 245);
    doc.rect(10, currentY, 190, 45, 'F');
    
    doc.setTextColor(50, 50, 50);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    doc.text(`Criado em: ${dataAtual}`, 15, currentY + 10);
    
    // Valor total alinhado a direita
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('TOTAL DO ORÇAMENTO:', 110, currentY + 10);
    doc.setFontSize(16);
    doc.setTextColor(...primaryColor);
    doc.text(formatCurrency(valorTotal), 110, currentY + 20);
    
    currentY += 70;
    
    // Espaço para Assinatura e PIX
    if (currentY < 250) {
       if (chavePix || qrCodePix) {
          let yPixOffset = currentY;
          
          if (qrCodePix) {
             try {
               const imgFormat = qrCodePix.split(';')[0].split('/')[1].toUpperCase();
               doc.addImage(qrCodePix, imgFormat, 15, yPixOffset - 5, 25, 25);
               yPixOffset += 28;
             } catch(e) {
               console.error("Failed to render QR", e);
             }
          }
          
          doc.setFontSize(10);
          doc.setTextColor(...primaryColor);
          doc.setFont('helvetica', 'bold');
          doc.text(`Chave PIX: ${chavePix}`, 15, yPixOffset + 6);
          if (nomePix) {
             doc.setFontSize(9);
             doc.setTextColor(100, 100, 100);
             doc.setFont('helvetica', 'normal');
             doc.text(`Nome: ${nomePix}`, 15, yPixOffset + 12);
          }
       }
       
       doc.setDrawColor(150, 150, 150);
       doc.line(100, currentY, 190, currentY);
       doc.setFontSize(9);
       doc.setTextColor(100, 100, 100);
       doc.setFont('helvetica', 'normal');
       doc.text('Assinatura do Cliente / Aceite', 145, currentY + 6, { align: 'center' });
    }

    doc.save(`Orcamento_Avulso_${Date.now()}.pdf`);
  };

  const resetForm = () => {
    setEditingOrcamentoId(null);
    setNomeCliente('');
    setDocumentoCliente('');
    setImagemProjeto(null);
    setItens([]);
    setStatus('AGUARDANDO');
  };

  const handleEditOrcamento = (orcamento: any) => {
    setEditingOrcamentoId(orcamento.id);
    setNomeCliente(orcamento.nomeCliente);
    setDocumentoCliente(orcamento.documentoCliente || '');
    setImagemProjeto(orcamento.imagemProjeto || null);
    setItens(orcamento.itensManual || []);
    setStatus(orcamento.status || 'AGUARDANDO');
    setEtapa('EDITANDO');
  };

  const handleSaveOrcamento = (newStatus?: 'RASCUNHO' | 'AGUARDANDO' | 'APROVADO' | 'REPROVADO') => {
    const finalStatus = newStatus || status;
    if (editingOrcamentoId) {
      updateOrcamento(editingOrcamentoId, {
        nomeCliente: nomeCliente,
        documentoCliente: documentoCliente,
        imagemProjeto: imagemProjeto || undefined,
        status: finalStatus,
        valorTotal,
        itensManual: itens,
      });
    } else {
      const year = new Date().getFullYear();
      const numOrdem = (orcamentos.length + 1).toString().padStart(4, '0');
      addOrcamento({
        id: crypto.randomUUID(),
        numero: `M-VF-${numOrdem}/${year}`,
        tipo: 'MANUAL',
        nomeCliente: nomeCliente || 'Orçamento S/ Nome',
        documentoCliente: documentoCliente,
        imagemProjeto: imagemProjeto || undefined,
        dataCriacao: new Date().toISOString(),
        status: finalStatus,
        valorTotal,
        itensManual: itens,
      });
    }
    setEtapa('LISTA');
    resetForm();
  };

  const orcamentoAtual = editingOrcamentoId ? orcamentos.find(o => o.id === editingOrcamentoId) : null;

  return (
    <div className="flex-1 flex flex-col relative h-full">
      {etapa === 'LISTA' ? (
        <div className="animate-fade-in flex-1 flex flex-col gap-8 h-full">
           <div className="flex justify-between items-center bg-white border border-zinc-200 shadow-sm rounded-2xl p-6">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-zinc-900">Orçamentos Avulsos (Manuais)</h2>
                <p className="text-xs text-zinc-500 mt-1">Gere e gerencie orçamentos rápidos com itens e valores livres.</p>
              </div>
              <button 
                onClick={() => { resetForm(); setEtapa('EDITANDO'); }}
                className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 shadow-sm text-white rounded-lg text-sm font-medium transition-colors"
              >
                <Plus size={18} /> Novo Orçamento Manual
              </button>
           </div>
           
           <div className="flex-1 bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                    <tr>
                      <th className="py-4 px-6">ID</th>
                      <th className="py-4 px-6">Cliente/Referência</th>
                      <th className="py-4 px-6">Data</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6">Valor</th>
                      <th className="py-4 px-6 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-zinc-100">
                    {orcamentos.filter(o => o.tipo === 'MANUAL').length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-zinc-400">Nenhum orçamento manual encontrado.</td>
                      </tr>
                    ) : (
                      orcamentos.filter(o => o.tipo === 'MANUAL').map((orc) => (
                        <tr key={orc.id} className="hover:bg-zinc-50/50 transition-colors group">
                          <td className="py-4 px-6 font-mono text-xs font-medium text-zinc-500">{orc.numero}</td>
                          <td className="py-4 px-6 font-bold text-zinc-900">{orc.nomeCliente}</td>
                          <td className="py-4 px-6 text-zinc-500">{new Date(orc.dataCriacao).toLocaleDateString('pt-BR')}</td>
                          <td className="py-4 px-6">
                             <select
                               value={orc.status}
                               onChange={(e) => updateOrcamento(orc.id, { status: e.target.value as any })}
                               className={`text-xs font-bold uppercase tracking-wider rounded-full px-3 py-1 outline-none appearance-none cursor-pointer border ${
                                 orc.status === 'APROVADO' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
                                 orc.status === 'REPROVADO' ? 'bg-red-50 text-red-600 border-red-200' :
                                 orc.status === 'AGUARDANDO' ? 'bg-amber-50 text-amber-600 border-amber-200' :
                                 'bg-zinc-100 text-zinc-500 border-zinc-200'
                               }`}
                             >
                                <option value="RASCUNHO">Rascunho</option>
                                <option value="AGUARDANDO">Aguardando</option>
                                <option value="APROVADO">Aprovado</option>
                                <option value="REPROVADO">Reprovado</option>
                             </select>
                          </td>
                          <td className="py-4 px-6 font-medium text-zinc-700">{formatCurrency(orc.valorTotal)}</td>
                          <td className="py-4 px-6 text-right">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { handleEditOrcamento(orc); setEtapa('PROCESSADO'); }} className="p-2 text-zinc-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                                <FileText size={16} />
                              </button>
                              <button onClick={() => handleEditOrcamento(orc)} className="p-2 text-zinc-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                                <Edit3 size={16} />
                              </button>
                              <button onClick={() => deleteOrcamento(orc.id)} className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
           </div>
        </div>
      ) : etapa === 'EDITANDO' ? (
        <div className="animate-fade-in flex-1 flex flex-col gap-6">
          <div className="flex justify-between items-center bg-white border border-zinc-200 shadow-sm rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-900">Orçamento Avulso (Manual)</h2>
          <p className="text-xs text-zinc-500 mt-1">Gere orçamentos rápidos com itens e valores livres.</p>
        </div>
        <button 
          onClick={gerarPDF}
          disabled={itens.length === 0}
          className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 shadow-sm text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Download size={18} /> Baixar PDF
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Lado Esquerdo - Formulários */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          {/* Dados do Cliente */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-4 flex items-center gap-2">
              <User size={14}/> Cliente
            </h3>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-zinc-600">Nome / Empresa</label>
                <input type="text" value={nomeCliente} onChange={e => setNomeCliente(e.target.value)} placeholder="Nome do cliente" className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-zinc-600">Documento (CPF/CNPJ) / Opcional</label>
                <input type="text" value={documentoCliente} onChange={e => setDocumentoCliente(e.target.value)} placeholder="000.000.000-00" className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" />
              </div>
              <div className="flex flex-col gap-2 mt-2 pt-4 border-t border-zinc-100">
                <label className="text-xs font-bold text-zinc-600">Imagem do Projeto (Opcional)</label>
                <div className="flex items-center gap-4">
                  {imagemProjeto ? (
                    <div className="relative w-24 h-24 border border-zinc-200 rounded-lg overflow-hidden group">
                      <img src={imagemProjeto} alt="Projeto visual" className="w-full h-full object-cover" />
                      <button onClick={() => setImagemProjeto(null)} className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Trash2 size={20} />
                      </button>
                    </div>
                  ) : (
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="w-24 h-24 border-2 border-dashed border-zinc-300 rounded-lg flex flex-col items-center justify-center text-zinc-400 hover:text-purple-600 hover:border-purple-300 hover:bg-purple-50 cursor-pointer transition-colors"
                    >
                      <ImageIcon size={24} className="mb-2" />
                      <span className="text-[10px] font-medium text-center px-1">Anexar<br/>Imagem</span>
                    </div>
                  )}
                  <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
                  <div className="flex-1 text-xs text-zinc-500">
                    Opcional. Adicione uma imagem ou mock-up. Aparecerá no PDF gerado.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Adicionar Item */}
          <form onSubmit={handleAddItem} className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-4 flex items-center gap-2">
              <Plus size={14}/> Adicionar Item Livro
            </h3>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-zinc-600">Descrição do Serviço / Produto</label>
                <input required type="text" value={novaDescricao} onChange={e => setNovaDescricao(e.target.value)} placeholder="Ex: Criação de Arte" className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" />
              </div>
              <div className="flex gap-4">
                <div className="flex-1 flex flex-col gap-2">
                  <label className="text-xs font-bold text-zinc-600">Qtd.</label>
                  <input required type="number" min="1" value={novaQtd} onChange={e => setNovaQtd(Number(e.target.value) || '')} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" />
                </div>
                <div className="flex-[2] flex flex-col gap-2">
                  <label className="text-xs font-bold text-zinc-600">Valor Unitário (R$)</label>
                  <input required type="number" min="0" step="0.01" value={novoValorUnit} onChange={e => setNovoValorUnit(Number(e.target.value) || '')} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" />
                </div>
              </div>
              <button type="submit" className="mt-2 w-full flex items-center justify-center gap-2 px-5 py-3 bg-purple-100 hover:bg-purple-200 disabled:opacity-50 text-purple-700 font-bold rounded-xl transition-colors">
                <Plus size={18} /> Inserir no Orçamento
              </button>
            </div>
          </form>
        </div>

        {/* Lado Direito - Itens do Orçamento */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm flex-1 flex flex-col">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-4 flex items-center gap-2">
              <FileText size={14}/> Itens Inclusos
            </h3>
            
            <div className="flex-1">
              {itens.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-400 py-12 border-2 border-dashed border-zinc-200 rounded-xl">
                  <FileText size={48} className="mb-4 opacity-50" />
                  <p>Adicione itens para visualizar na lista</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {itens.map((item, index) => (
                    <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
                      <div className="flex items-center gap-4 mb-2 sm:mb-0">
                        <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center font-bold text-xs">
                          {index + 1}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-zinc-900">{item.descricao}</p>
                          <p className="text-xs text-zinc-500">
                            Qtd: {item.quantidade} x {formatCurrency(item.valorUnitario)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-6 ml-12 sm:ml-0">
                        <div className="text-left sm:text-right">
                          <p className="text-[10px] text-zinc-500 uppercase font-bold">Subtotal</p>
                          <p className="text-sm text-zinc-900 font-bold">{formatCurrency(item.quantidade * item.valorUnitario)}</p>
                        </div>
                        <button onClick={() => handleRemoveItem(item.id)} className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ARQUIVOS DO CLIENTE */}
            {orcamentoAtual?.arquivosCliente && orcamentoAtual.arquivosCliente.length > 0 && (
               <div className="mt-6">
                  <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-4 flex items-center gap-2">
                    Materiais Enviados pelo Cliente
                  </h3>
                  <div className="flex flex-wrap gap-4">
                    {orcamentoAtual.arquivosCliente.map((arq: any) => (
                      <div key={arq.id} className="flex flex-col gap-2 bg-zinc-50 border border-zinc-200 rounded-xl p-3 shadow-sm w-48">
                        <div className="w-full h-32 bg-zinc-200 rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
                          {arq.base64 && arq.base64.startsWith('data:image/') ? (
                            <img src={arq.base64} alt={arq.nome} className="w-full h-full object-cover" />
                          ) : (
                            <FileText className="text-zinc-400" size={48} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-zinc-900 truncate" title={arq.nome}>{arq.nome}</p>
                          <p className="text-[10px] text-zinc-500 mt-0.5">{new Date(arq.data).toLocaleDateString('pt-BR')}</p>
                        </div>
                        <a href={arq.base64} download={arq.nome} className="text-[10px] font-bold text-center px-2 py-1.5 bg-purple-100 text-purple-700 hover:bg-purple-200 rounded-md transition-colors mt-2">
                          Baixar Arquivo
                        </a>
                      </div>
                    ))}
                  </div>
               </div>
            )}

            <div className="mt-6 pt-6 border-t border-zinc-200">
              <div className="flex flex-col sm:flex-row justify-between items-end sm:items-center gap-4 bg-zinc-900 p-6 rounded-xl text-white mb-6">
                <div>
                  <p className="text-xs font-medium text-zinc-400 uppercase tracking-widest mb-1">Valor Final do Orçamento</p>
                  <p className="text-3xl font-bold">{formatCurrency(valorTotal)}</p>
                </div>
              </div>

               <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                 <button 
                    onClick={() => setEtapa('LISTA')} 
                    className="px-6 py-4 bg-transparent border border-zinc-500/30 text-zinc-600 rounded-xl font-bold uppercase tracking-widest hover:bg-zinc-100 transition-all text-xs"
                 >
                    Cancelar
                 </button>
                 <button 
                    onClick={() => handleSaveOrcamento('RASCUNHO')} 
                    disabled={itens.length === 0}
                    className="px-6 py-4 bg-zinc-100 text-zinc-700 disabled:bg-zinc-50 disabled:text-zinc-400 disabled:cursor-not-allowed rounded-xl font-bold uppercase tracking-widest hover:bg-zinc-200 transition-all font-bold tracking-widest transition-all text-xs"
                 >
                    Salvar Rascunho
                 </button>
                 <button 
                    onClick={() => handleSaveOrcamento('AGUARDANDO')} 
                    disabled={itens.length === 0}
                    className="px-10 py-4 bg-zinc-900 disabled:bg-zinc-100 disabled:text-zinc-600 disabled:cursor-not-allowed text-white rounded-xl font-bold uppercase tracking-widest hover:bg-zinc-800 transition-all shadow-xl shadow-zinc-900/20 text-xs"
                 >
                    Salvar & Finalizar
                 </button>
               </div>
            </div>
          </div>
        </div>

        </div>
      </div>
      ) : (
        <div className="max-w-xl mx-auto w-full pt-12 animate-fade-in">
           <div className="bg-white border border-zinc-200 rounded-3xl p-8 relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-zinc-700 to-zinc-900" />
              
              <div className="flex justify-between items-start mb-8">
                 <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600">
                       <User size={24} />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-zinc-800 uppercase">{nomeCliente || 'Cliente Padrão'}</h2>
                      <p className="text-xs text-zinc-500 tracking-wider">{(Date.now()).toString().slice(-8)}</p>
                    </div>
                 </div>
                 <span className="px-3 py-1 bg-amber-500/10 text-amber-500 rounded-full text-[10px] font-bold uppercase tracking-widest border border-amber-500/20">
                   {status.toLowerCase()}
                 </span>
              </div>

              <div className="py-6 border-y border-zinc-200/50 flex flex-col gap-1 mb-8">
                  <p className="text-xs font-bold text-zinc-500 tracking-widest uppercase">Valor Final</p>
                  <p className="text-3xl font-bold text-zinc-900 tracking-tight">{formatCurrency(valorTotal)}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                 <button onClick={() => setEtapa('EDITANDO')} className="flex flex-col items-center justify-center gap-2 p-3 bg-zinc-50 hover:bg-zinc-100 rounded-xl text-zinc-600 hover:text-zinc-900 transition-colors">
                    <Edit3 size={18} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Editar</span>
                 </button>
                 <button onClick={gerarPDF} className="flex flex-col items-center justify-center gap-2 p-3 bg-zinc-900 hover:bg-zinc-800 rounded-xl text-white transition-colors shadow-lg">
                    <Download size={18} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Baixar PDF</span>
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
