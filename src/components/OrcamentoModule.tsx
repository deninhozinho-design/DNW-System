import React, { useState, useEffect, useRef } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { User, FileText, Layers, Plus, Trash2, Download, CheckCircle2, DollarSign, Edit3, Wrench, Image as ImageIcon } from 'lucide-react';
import { useStore } from '../store';
import { MateriaPrima, Cliente, Servico } from '../types';

interface OrcamentoItem {
  id: string;
  materiaPrimaId: string;
  quantidade: number;
  larguraCm?: number;
  alturaCm?: number;
  comprimentoCm?: number;
}

interface OrcamentoServicoItem {
  id: string;
  servicoId: string;
  nomeManual?: string;
  valorManual?: number;
  quantidade: number;
  larguraCm?: number;
  alturaCm?: number;
  comprimentoCm?: number;
}

export default function OrcamentoModule() {
  const { materiais, clientes, servicos, chavePix, nomePix, qrCodePix, orcamentos, addOrcamento, updateOrcamento, deleteOrcamento } = useStore();
  
  // View states
  const [etapa, setEtapa] = useState<'LISTA' | 'EDITANDO' | 'PROCESSADO'>('LISTA');
  const [editingOrcamentoId, setEditingOrcamentoId] = useState<string | null>(null);
  
  // Cliente states
  const [clienteId, setClienteId] = useState('');
  const [nomeCliente, setNomeCliente] = useState('');
  const [emailCliente, setEmailCliente] = useState('');
  const [tipoCliente, setTipoCliente] = useState<'FINAL' | 'TERCEIRIZADO'>('FINAL');

  // Load cliente data when clienteId changes
  useEffect(() => {
    if (clienteId) {
      const c = clientes.find(c => c.id === clienteId);
      if (c) {
        setNomeCliente(c.nome);
        setEmailCliente(c.email || '');
        setTipoCliente(c.tipo);
      }
    } else {
      setNomeCliente('');
      setEmailCliente('');
      setTipoCliente('FINAL');
    }
  }, [clienteId, clientes]);

  // Itens states
  const [itens, setItens] = useState<OrcamentoItem[]>([]);
  const [itensServico, setItensServico] = useState<OrcamentoServicoItem[]>([]);
  
  // Item temporário (Formulário de Adição de Material)
  const [newItemMaterialId, setNewItemMaterialId] = useState('');
  const [newItemLargura, setNewItemLargura] = useState<number | ''>('');
  const [newItemAltura, setNewItemAltura] = useState<number | ''>('');
  const [newItemComprimento, setNewItemComprimento] = useState<number | ''>('');
  const [newItemQtd, setNewItemQtd] = useState<number | ''>(1);

  // Item temporário (Formulário de Adição de Serviço)
  const [newServicoId, setNewServicoId] = useState('');
  const [newServicoNomeManual, setNewServicoNomeManual] = useState('');
  const [newServicoValorManual, setNewServicoValorManual] = useState<number | ''>('');
  const [newServicoLargura, setNewServicoLargura] = useState<number | ''>('');
  const [newServicoAltura, setNewServicoAltura] = useState<number | ''>('');
  const [newServicoComprimento, setNewServicoComprimento] = useState<number | ''>('');
  const [newServicoQtd, setNewServicoQtd] = useState<number | ''>(1);

  // Finalização states
  const [descricaoGeral, setDescricaoGeral] = useState('');
  const [imagemProjeto, setImagemProjeto] = useState<string | null>(null);
  const [prazoEntrega, setPrazoEntrega] = useState('');
  const [formaPagamento, setFormaPagamento] = useState('');
  const [margemLucro, setMargemLucro] = useState<number>(0);

  // Calcula formato monetário
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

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

  // Zera form de item quando muda de material
  useEffect(() => {
    const mat = materiais.find(m => m.id === newItemMaterialId);
    if (mat) {
       // Reset measures for the new material
       setNewItemLargura('');
       setNewItemAltura('');
       setNewItemComprimento('');
       setNewItemQtd(1);
    }
  }, [newItemMaterialId, materiais]);

  useEffect(() => {
    const serv = servicos.find(s => s.id === newServicoId);
    if (serv || newServicoId === 'MANUAL') {
       setNewServicoLargura('');
       setNewServicoAltura('');
       setNewServicoComprimento('');
       setNewServicoQtd(1);
       if (newServicoId !== 'MANUAL') {
         setNewServicoNomeManual('');
         setNewServicoValorManual('');
       }
    }
  }, [newServicoId, servicos]);

  const handleAddItem = () => {
    if (!newItemMaterialId) return;
    
    setItens([
      ...itens,
      {
        id: crypto.randomUUID(),
        materiaPrimaId: newItemMaterialId,
        quantidade: Number(newItemQtd) || 1,
        larguraCm: Number(newItemLargura) || undefined,
        alturaCm: Number(newItemAltura) || undefined,
        comprimentoCm: Number(newItemComprimento) || undefined,
      },
    ]);
    
    setNewItemMaterialId('');
    setNewItemLargura('');
    setNewItemAltura('');
    setNewItemComprimento('');
    setNewItemQtd(1);
  };

  const handleRemoveItem = (id: string) => {
    setItens(itens.filter((item) => item.id !== id));
  };

  const handleAddServicoItem = () => {
    if (!newServicoId) return;
    
    setItensServico([
      ...itensServico,
      {
        id: crypto.randomUUID(),
        servicoId: newServicoId,
        nomeManual: newServicoId === 'MANUAL' ? newServicoNomeManual : undefined,
        valorManual: newServicoId === 'MANUAL' ? Number(newServicoValorManual) : undefined,
        quantidade: Number(newServicoQtd) || 1,
        larguraCm: Number(newServicoLargura) || undefined,
        alturaCm: Number(newServicoAltura) || undefined,
        comprimentoCm: Number(newServicoComprimento) || undefined,
      },
    ]);
    
    setNewServicoId('');
    setNewServicoNomeManual('');
    setNewServicoValorManual('');
    setNewServicoLargura('');
    setNewServicoAltura('');
    setNewServicoComprimento('');
    setNewServicoQtd(1);
  };

  const handleRemoveServicoItem = (id: string) => {
    setItensServico(itensServico.filter((item) => item.id !== id));
  };

  const getQuantidadeBase = (item: OrcamentoItem | OrcamentoServicoItem, materialCategoria: string) => {
    let quantidadeBase = 0;
    if (materialCategoria === 'M2') {
      const w = item.larguraCm || 0;
      const h = item.alturaCm || 0;
      quantidadeBase = (w * h) / 10000;
    } else if (materialCategoria === 'ML') {
      const c = item.comprimentoCm || 0;
      quantidadeBase = c / 100;
    } else {
      quantidadeBase = 1;
    }
    return quantidadeBase * item.quantidade;
  };

  const calcularCustoItem = (item: OrcamentoItem): number => {
    const material = materiais.find((m) => m.id === item.materiaPrimaId);
    if (!material) return 0;
    return getQuantidadeBase(item, material.categoria) * (material.custoPorUnidadeMedida || 0);
  };

  const calcularVendaItem = (item: OrcamentoItem): number => {
    const material = materiais.find((m) => m.id === item.materiaPrimaId);
    if (!material) return 0;
    const precoBase = tipoCliente === 'FINAL' ? (material.precoFinal || 0) : (material.precoTerceirizado || 0);
    return getQuantidadeBase(item, material.categoria) * precoBase;
  };

  const calcularVendaServico = (item: OrcamentoServicoItem): number => {
    if (item.servicoId === 'MANUAL') {
      return (item.valorManual || 0) * item.quantidade;
    }
    const servico = servicos.find((s) => s.id === item.servicoId);
    if (!servico) return 0;
    return getQuantidadeBase(item, servico.categoria) * servico.precoPorUnidadeMedida;
  };

  const calcularCustoTotal = () => {
    return itens.reduce((total, item) => total + calcularCustoItem(item), 0);
  };

  const calcularVendaTotal = () => {
    const totalMateriais = itens.reduce((total, item) => total + calcularVendaItem(item), 0);
    const totalServicos = itensServico.reduce((total, item) => total + calcularVendaServico(item), 0);
    return totalMateriais + totalServicos;
  };

  const calcularVendaFinalComMargem = () => {
    const vendaTotal = calcularVendaTotal();
    return vendaTotal * (1 + margemLucro / 100);
  };

  const materialSelecionado = materiais.find(m => m.id === newItemMaterialId);
  const servicoSelecionado = servicos.find(s => s.id === newServicoId);

  const gerarPDF = (tipo: 'CLIENTE' | 'INTERNO') => {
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
    doc.text(`Orçamento ${tipo === 'INTERNO' ? '- USO INTERNO' : ''}`, 15, 55);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const dataAtual = new Date().toLocaleDateString('pt-BR');
    doc.text(`Data: ${dataAtual}`, 15, 62);
    if (nomeCliente) doc.text(`Cliente: ${nomeCliente}`, 15, 68);
    if (emailCliente) doc.text(`E-mail: ${emailCliente}`, 15, 74);
    
    let currentY = emailCliente || nomeCliente ? 85 : 75;

    if (descricaoGeral || imagemProjeto) {
      if (descricaoGeral) {
        doc.setFont('helvetica', 'bold');
        doc.text('Resumo do Projeto / Descrição do Serviço:', 15, currentY);
        doc.setFont('helvetica', 'normal');
        const splitDesc = doc.splitTextToSize(descricaoGeral, 180);
        currentY += 6;
        doc.text(splitDesc, 15, currentY);
        currentY += (splitDesc.length * 5) + 5;
      }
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
          if (descricaoGeral) {
            currentY += 2;
          }
          doc.addImage(imagemProjeto, format, 15, currentY, finalWidth, finalHeight);
          currentY += finalHeight + 8;
        } catch (e) {
          console.error("Failed to render project image", e);
        }
      }
    } else {
      currentY += 5;
    }

    // Tabela de itens
    let tableHeaders: string[][];
    const showValues = tipo === 'CLIENTE' && tipoCliente === 'TERCEIRIZADO';

    if (tipo !== 'CLIENTE') {
      tableHeaders = [['Matéria Prima', 'Especificações (Dimensões)', 'Qtd.', 'Custo(R$)', 'Venda (R$)']];
    } else if (showValues) {
      tableHeaders = [['Item', 'Especificações', 'Qtd.', 'Valor Unit.', 'Total']];
    } else {
      tableHeaders = [['Item', 'Especificações (Dimensões)', 'Qtd.']];
    }
      
    const tableDataMateriais = itens.map((item, index) => {
      const material = materiais.find(m => m.id === item.materiaPrimaId);
      const nomeMaterial = material ? material.nome : 'Material não encontrado';
      
      let specs = '';
      if (item.larguraCm && item.alturaCm) {
        specs = `${item.larguraCm}cm x ${item.alturaCm}cm - ${((item.larguraCm * item.alturaCm) / 10000).toFixed(2)}m²`;
      } else if (item.comprimentoCm) {
        specs = `${item.comprimentoCm}cm (Linear)`;
      } else {
        specs = 'Unidade';
      }

      if (tipo !== 'CLIENTE') {
        return [
          `[MAT] ${nomeMaterial}`, 
          specs,
          String(item.quantidade), 
          formatCurrency(calcularCustoItem(item)), 
          formatCurrency(calcularVendaItem(item))
        ];
      } else if (showValues) {
        const itemTotal = calcularVendaItem(item);
        const itemUnit = item.quantidade > 0 ? itemTotal / item.quantidade : itemTotal;
        return [`${nomeMaterial}`, specs, String(item.quantidade), formatCurrency(itemUnit), formatCurrency(itemTotal)];
      } else {
        return [`${nomeMaterial}`, specs, String(item.quantidade)];
      }
    });

    const tableDataServicos = itensServico.map((item, index) => {
      let nomeServico = '';
      if (item.servicoId === 'MANUAL') {
        nomeServico = item.nomeManual || 'Serviço Manual';
      } else {
        const servico = servicos.find(s => s.id === item.servicoId);
        nomeServico = servico ? servico.nome : 'Serviço não encontrado';
      }
      
      let specs = '';
      if (item.larguraCm && item.alturaCm) {
        specs = `${item.larguraCm}cm x ${item.alturaCm}cm - ${((item.larguraCm * item.alturaCm) / 10000).toFixed(2)}m²`;
      } else if (item.comprimentoCm) {
        specs = `${item.comprimentoCm}cm (Linear)`;
      } else {
        specs = 'Unidade';
      }

      if (tipo !== 'CLIENTE') {
        return [
          `[SERV] ${nomeServico}`, 
          specs,
          String(item.quantidade), 
          `--`, 
          formatCurrency(calcularVendaServico(item))
        ];
      } else if (showValues) {
        const itemTotal = calcularVendaServico(item);
        const itemUnit = item.quantidade > 0 ? itemTotal / item.quantidade : itemTotal;
        return [`${nomeServico}`, specs, String(item.quantidade), formatCurrency(itemUnit), formatCurrency(itemTotal)];
      } else {
        return [`${nomeServico}`, specs, String(item.quantidade)];
      }
    });

    const tableData = [...tableDataMateriais, ...tableDataServicos];

    let columnStyles: any;
    if (tipo !== 'CLIENTE') {
      columnStyles = {
        0: { cellWidth: 60 },
        1: { cellWidth: 40 },
        2: { cellWidth: 15, halign: 'center' },
        3: { cellWidth: 35, halign: 'right' },
        4: { cellWidth: 35, halign: 'right' }
      };
    } else if (showValues) {
      columnStyles = {
        0: { cellWidth: 50 },
        1: { cellWidth: 50 },
        2: { cellWidth: 15, halign: 'center' },
        3: { cellWidth: 35, halign: 'right' },
        4: { cellWidth: 35, halign: 'right' }
      };
    } else {
      columnStyles = {
        0: { cellWidth: 100 },
        1: { cellWidth: 60 },
        2: { cellWidth: 20, halign: 'center' }
      };
    }

    autoTable(doc, {
      startY: currentY,
      head: tableHeaders,
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: primaryColor, textColor: 255 },
      styles: { fontSize: 9, cellPadding: 4, valign: 'middle' },
      columnStyles: columnStyles
    });

    currentY = (doc as any).lastAutoTable.finalY + 15;

    // Resumo e Valores
    doc.setFillColor(245, 245, 245);
    doc.rect(10, currentY, 190, 45, 'F');
    
    doc.setTextColor(50, 50, 50);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    doc.text(`Prazo de Entrega: ${prazoEntrega || 'A combinar'}`, 15, currentY + 10);
    doc.text(`Forma de Pagamento: ${formaPagamento || 'A combinar'}`, 15, currentY + 18);
    
    // Valor total alinhado a direita
    doc.setFont('helvetica', 'bold');
    if (tipo === 'CLIENTE') {
      doc.setFontSize(11);
      doc.text('TOTAL DO ORÇAMENTO:', 110, currentY + 10);
      doc.setFontSize(16);
      doc.setTextColor(...primaryColor);
      doc.text(formatCurrency(calcularVendaFinalComMargem()), 110, currentY + 20);
    } else {
      doc.setFontSize(10);
      doc.text(`Custo Total: ${formatCurrency(calcularCustoTotal())}`, 110, currentY + 8);
      doc.text(`Venda Tabela: ${formatCurrency(calcularVendaTotal())}`, 110, currentY + 14);
      doc.text(`Margem Adicional: ${margemLucro}%`, 110, currentY + 20);
      
      doc.setFontSize(12);
      doc.setTextColor(...primaryColor);
      doc.text(`Valor Final Sugerido: ${formatCurrency(calcularVendaFinalComMargem())}`, 110, currentY + 30);
    }
    
    currentY += 70;
    
    // Espaço para Assinatura e PIX (somente cliente)
    if (tipo === 'CLIENTE' && currentY < 250) {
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

    doc.save(`Orcamento_${tipo}_${Date.now()}.pdf`);
  };

  const handleSaveOrcamento = (status: 'RASCUNHO' | 'AGUARDANDO' | 'APROVADO' | 'REPROVADO' = 'AGUARDANDO') => {
    const valorTotal = calcularVendaFinalComMargem();
    if (editingOrcamentoId) {
      updateOrcamento(editingOrcamentoId, {
        clienteId: clienteId || undefined,
        nomeCliente: nomeCliente,
        status: status,
        descricao: descricaoGeral,
        imagemProjeto: imagemProjeto || undefined,
        valorTotal,
        itensAuto: itens,
        itensServicoAuto: itensServico,
        tipoCliente
      });
    } else {
      const year = new Date().getFullYear();
      const numOrdem = (orcamentos.length + 1).toString().padStart(4, '0');
      addOrcamento({
        id: crypto.randomUUID(),
        numero: `VF-${numOrdem}/${year}`,
        tipo: 'AUTOMATICO',
        clienteId: clienteId || undefined,
        nomeCliente: nomeCliente,
        dataCriacao: new Date().toISOString(),
        status: status,
        descricao: descricaoGeral,
        imagemProjeto: imagemProjeto || undefined,
        valorTotal,
        itensAuto: itens,
        itensServicoAuto: itensServico,
        tipoCliente
      });
    }
    setEtapa('LISTA');
    resetForm();
  };

  const resetForm = () => {
    setEditingOrcamentoId(null);
    setClienteId('');
    setNomeCliente('');
    setEmailCliente('');
    setTipoCliente('FINAL');
    setItens([]);
    setItensServico([]);
    setDescricaoGeral('');
    setImagemProjeto(null);
    setPrazoEntrega('');
    setFormaPagamento('');
    setMargemLucro(0);
  };

  const handleEditOrcamento = (orcamento: any) => {
    setEditingOrcamentoId(orcamento.id);
    setClienteId(orcamento.clienteId || '');
    setNomeCliente(orcamento.nomeCliente);
    // Assuming email is fetched by useEffect via clienteId, or you can manage it manually.
    setTipoCliente(orcamento.tipoCliente || 'FINAL');
    setItens(orcamento.itensAuto || []);
    setItensServico(orcamento.itensServicoAuto || []);
    setDescricaoGeral(orcamento.descricao || '');
    setImagemProjeto(orcamento.imagemProjeto || null);
    setEtapa('EDITANDO');
  };

  const orcamentoAtual = editingOrcamentoId ? orcamentos.find(o => o.id === editingOrcamentoId) : null;

  return (
    <div className="flex-1 flex flex-col relative h-full">
      {etapa === 'LISTA' ? (
        <div className="animate-fade-in flex-1 flex flex-col gap-8 h-full">
           <div className="flex justify-between items-center bg-white border border-zinc-200 shadow-sm rounded-2xl p-6">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-zinc-900">Gerenciador de Orçamentos</h2>
                <p className="text-xs text-zinc-500 mt-1">Acompanhe orçamentos gerados e seus status.</p>
              </div>
              <button 
                onClick={() => { resetForm(); setEtapa('EDITANDO'); }}
                className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 shadow-sm text-white rounded-lg text-sm font-medium transition-colors"
              >
                <Plus size={18} /> Novo Orçamento (Auto)
              </button>
           </div>
           
           <div className="flex-1 bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                    <tr>
                      <th className="py-4 px-6">ID</th>
                      <th className="py-4 px-6">Cliente</th>
                      <th className="py-4 px-6">Data</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6">Valor</th>
                      <th className="py-4 px-6 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-zinc-100">
                    {orcamentos.filter(o => o.tipo === 'AUTOMATICO').length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-zinc-400">Nenhum orçamento encontrado.</td>
                      </tr>
                    ) : (
                      orcamentos.filter(o => o.tipo === 'AUTOMATICO').map((orc) => (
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
                              <button onClick={() => handleEditOrcamento(orc)} className="p-2 text-zinc-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors">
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
        <div className="max-w-4xl mx-auto w-full pb-40 animate-fade-in flex flex-col gap-6">
          
          <div className="mb-4">
            <h2 className="text-2xl font-bold tracking-tight text-white mb-2">Novo Orçamento</h2>
            <p className="text-zinc-600">Preencha os dados abaixo para gerar um orçamento.</p>
          </div>

          {/* DADOS DO CLIENTE */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-6">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-6 flex items-center gap-2">
              <User size={14}/> Dados do Cliente
            </h3>

            <div className="mb-6 flex flex-col gap-2 border-b border-zinc-100 pb-6">
              <label className="text-xs font-bold text-zinc-600">Buscar do CRM</label>
              <select 
                 value={clienteId}
                 onChange={(e) => setClienteId(e.target.value)}
                 className="bg-purple-50/50 border border-purple-100 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm font-medium"
              >
                  <option value="">Preencher manualmente...</option>
                  {clientes.map(c => (
                     <option key={c.id} value={c.id}>{c.nome} ({c.tipo})</option>
                  ))}
              </select>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="flex flex-col gap-2">
                 <label className="text-xs font-bold text-zinc-600">Nome do Cliente / Empresa</label>
                 <input 
                   type="text" 
                   value={nomeCliente}
                   onChange={(e) => setNomeCliente(e.target.value)}
                   disabled={!!clienteId}
                   placeholder="Ex: João da Silva / Empresa LTDA"
                   className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 disabled:opacity-60 disabled:bg-zinc-50 focus:ring-1 outline-none text-sm"
                 />
               </div>
               <div className="flex flex-col gap-2">
                 <label className="text-xs font-bold text-zinc-600">E-mail do Cliente (Opcional)</label>
                 <input 
                   type="email"
                   value={emailCliente}
                   onChange={(e) => setEmailCliente(e.target.value)} 
                   disabled={!!clienteId}
                   placeholder="Ex: cliente@email.com"
                   className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 disabled:opacity-60 disabled:bg-zinc-50 focus:ring-1 outline-none text-sm"
                 />
               </div>
               <div className="flex flex-col md:col-span-2 gap-2">
                  <label className="text-xs font-bold text-zinc-600">Tipo de Cliente (Tabela de Preço)</label>
                  <select
                     value={tipoCliente}
                     onChange={(e) => setTipoCliente(e.target.value as 'FINAL' | 'TERCEIRIZADO')}
                     disabled={!!clienteId}
                     className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 disabled:opacity-60 disabled:bg-zinc-50 focus:ring-1 outline-none text-sm w-full md:w-1/2"
                  >
                     <option value="FINAL">Cliente Final</option>
                     <option value="TERCEIRIZADO">Terceirizado (Revenda)</option>
                  </select>
               </div>
            </div>
          </section>

          {/* COMPOSIÇÃO DE CUSTOS */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-6">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-6 flex items-center gap-2">
              <Layers size={14}/> Composição de Custos
            </h3>

            {/* SELEÇÃO E ADIÇÃO */}
            <div className="flex items-end gap-3 mb-8">
               <div className="flex-1 flex flex-col gap-2">
                 <label className="text-xs font-bold text-zinc-600">Selecionar Material</label>
                 <select
                   value={newItemMaterialId}
                   onChange={(e) => setNewItemMaterialId(e.target.value)}
                   className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full"
                 >
                   <option value="">Selecione...</option>
                   {materiais
                    .filter(mat => {
                       if (!mat.publicoAlvo || mat.publicoAlvo === 'AMBOS') return true;
                       return mat.publicoAlvo === tipoCliente;
                    })
                    .map((mat) => (
                     <option key={mat.id} value={mat.id}>
                       {mat.nome} {tipoCliente === 'FINAL' ? `(${formatCurrency(mat.precoFinal)})` : `(${formatCurrency(mat.precoTerceirizado)})`}
                     </option>
                   ))}
                 </select>
               </div>

               {materialSelecionado && materialSelecionado.categoria === 'M2' && (
                 <>
                   <div className="w-24 flex flex-col gap-2">
                     <label className="text-xs font-bold text-zinc-600">Larg. (cm)</label>
                     <input type="number" min="0" value={newItemLargura} onChange={e => setNewItemLargura(e.target.value)} className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 outline-none text-sm" placeholder="Lar" />
                   </div>
                   <div className="w-24 flex flex-col gap-2">
                     <label className="text-xs font-bold text-zinc-600">Alt. (cm)</label>
                     <input type="number" min="0" value={newItemAltura} onChange={e => setNewItemAltura(e.target.value)} className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 outline-none text-sm" placeholder="Alt" />
                   </div>
                 </>
               )}

               {materialSelecionado && materialSelecionado.categoria === 'ML' && (
                 <div className="w-28 flex flex-col gap-2">
                   <label className="text-xs font-bold text-zinc-600">Comp. (cm)</label>
                   <input type="number" min="0" value={newItemComprimento} onChange={e => setNewItemComprimento(e.target.value)} className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 outline-none text-sm" placeholder="Comp" />
                 </div>
               )}

               {materialSelecionado && (
                  <div className="w-20 flex flex-col gap-2">
                     <label className="text-xs font-bold text-zinc-600">Qtd.</label>
                     <input type="number" min="1" value={newItemQtd} onChange={e => setNewItemQtd(e.target.value)} className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 outline-none text-sm" />
                  </div>
               )}

               <button 
                 onClick={handleAddItem}
                 disabled={!newItemMaterialId}
                 className="w-12 h-12 flex items-center justify-center bg-purple-600 hover:bg-purple-700 text-white rounded-full disabled:opacity-50 transition-colors shadow-lg shadow-purple-900/20 flex-shrink-0"
               >
                 <Plus size={20} />
               </button>
            </div>

            {/* ITENS DA PROPOSTA */}
            <div className="border-t border-zinc-200 pt-6">
              <h4 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-4">Itens da Proposta</h4>
              
              {itens.length === 0 ? (
                <div className="text-center p-8 bg-white/50 rounded-xl border border-zinc-200 border-dashed">
                  <p className="text-zinc-500 text-sm">Nenhum item adicionado.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {itens.map((item, index) => {
                    const mate = materiais.find(m => m.id === item.materiaPrimaId);
                    let specs = '';
                    if (mate?.categoria === 'M2') specs = `${item.larguraCm || 0}x${item.alturaCm || 0}cm`;
                    if (mate?.categoria === 'ML') specs = `${item.comprimentoCm || 0}cm`;
                    if (mate?.categoria === 'UN') specs = `Unidade`;

                    return (
                      <div key={item.id} className="flex items-center justify-between p-4 bg-zinc-100/30 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors">
                        <div className="flex items-center gap-4">
                           <div className="w-8 h-8 rounded-full bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold text-xs">
                             {index + 1}
                           </div>
                           <div>
                             <p className="text-sm font-bold text-zinc-900">{mate?.nome}</p>
                             <p className="text-xs text-zinc-500">{specs} • Qtd: {item.quantidade}</p>
                           </div>
                        </div>
                        <div className="flex items-center gap-6">
                           <div className="text-right hidden sm:block">
                             <p className="text-[10px] text-zinc-500 uppercase font-bold">Venda</p>
                             <p className="text-sm text-zinc-700 font-medium">{formatCurrency(calcularVendaItem(item))}</p>
                           </div>
                           <button onClick={() => handleRemoveItem(item.id)} className="text-zinc-500 hover:text-red-400 transition-colors">
                             <Trash2 size={16} />
                           </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>

          {/* COMPOSIÇÃO DE SERVIÇOS */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-6">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-6 flex items-center gap-2">
              <Wrench size={14}/> Composição de Serviços
            </h3>

            {/* SELEÇÃO E ADIÇÃO SERVIÇOS */}
            <div className="flex items-end gap-3 mb-8">
               <div className="flex-1 flex flex-col gap-2">
                 <label className="text-xs font-bold text-zinc-600">Selecionar Serviço</label>
                 <select
                   value={newServicoId}
                   onChange={(e) => setNewServicoId(e.target.value)}
                   className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full"
                 >
                   <option value="">Selecione...</option>
                   <option value="MANUAL" className="font-bold text-purple-600 bg-purple-50">✦ Adicionar Serviço Manual</option>
                   {servicos
                    .filter(serv => {
                       if (!serv.publicoAlvo || serv.publicoAlvo === 'AMBOS') return true;
                       return serv.publicoAlvo === tipoCliente;
                    })
                    .map((serv) => (
                     <option key={serv.id} value={serv.id}>
                       {serv.nome} ({formatCurrency(serv.precoPorUnidadeMedida)})
                     </option>
                   ))}
                 </select>
               </div>

               {newServicoId === 'MANUAL' && (
                 <>
                   <div className="flex-1 flex flex-col gap-2">
                     <label className="text-xs font-bold text-zinc-600">Descrição</label>
                     <input type="text" value={newServicoNomeManual} onChange={(e) => setNewServicoNomeManual(e.target.value)} placeholder="O que será feito?" className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" />
                   </div>
                   <div className="w-24 lg:w-32 flex flex-col gap-2">
                     <label className="text-xs font-bold text-zinc-600">Valor (R$)</label>
                     <input type="number" min="0" step="0.01" value={newServicoValorManual} onChange={(e) => setNewServicoValorManual(Number(e.target.value) || '')} className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full" />
                   </div>
                 </>
               )}

               {servicoSelecionado && servicoSelecionado.categoria === 'M2' && (
                 <>
                   <div className="w-20 lg:w-24 flex flex-col gap-2">
                     <label className="text-xs font-bold text-zinc-600">L(cm)</label>
                     <input type="number" value={newServicoLargura} onChange={(e) => setNewServicoLargura(Number(e.target.value) || '')} className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full text-center p-0" />
                   </div>
                   <div className="w-20 lg:w-24 flex flex-col gap-2">
                     <label className="text-xs font-bold text-zinc-600">A(cm)</label>
                     <input type="number" value={newServicoAltura} onChange={(e) => setNewServicoAltura(Number(e.target.value) || '')} className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full text-center p-0" />
                   </div>
                 </>
               )}

               {servicoSelecionado && servicoSelecionado.categoria === 'ML' && (
                 <div className="w-24 flex flex-col gap-2">
                   <label className="text-xs font-bold text-zinc-600">Comp.(cm)</label>
                   <input type="number" value={newServicoComprimento} onChange={(e) => setNewServicoComprimento(Number(e.target.value) || '')} className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full text-center p-0" />
                 </div>
               )}

               <div className="w-20 flex flex-col gap-2">
                 <label className="text-xs font-bold text-zinc-600">Qtd</label>
                 <input type="number" min="1" value={newServicoQtd} onChange={(e) => setNewServicoQtd(Number(e.target.value) || 1)} className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm w-full text-center p-0" />
               </div>

               <button 
                 onClick={handleAddServicoItem}
                 disabled={!newServicoId || (newServicoId === 'MANUAL' && (!newServicoNomeManual || !newServicoValorManual))}
                 className="w-12 h-12 flex items-center justify-center bg-purple-600 hover:bg-purple-700 text-white rounded-full disabled:opacity-50 transition-colors shadow-sm shadow-purple-900/20 flex-shrink-0"
               >
                 <Plus size={20} />
               </button>
            </div>

            {/* ITENS DA PROPOSTA (SERVIÇOS) */}
            <div className="border-t border-zinc-200 pt-6">
              <h4 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-4">Serviços Inclusos</h4>
              
              {itensServico.length === 0 ? (
                <div className="text-center p-8 bg-white/50 rounded-xl border border-zinc-200 border-dashed">
                  <p className="text-zinc-500 text-sm">Nenhum serviço adicionado.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {itensServico.map((item, index) => {
                    let nomeServico = '';
                    let specs = '';
                    if (item.servicoId === 'MANUAL') {
                      nomeServico = item.nomeManual || 'Serviço Manual';
                      specs = 'Avulso';
                    } else {
                      const serv = servicos.find(s => s.id === item.servicoId);
                      nomeServico = serv?.nome || 'Desconhecido';
                      if (serv?.categoria === 'M2') specs = `${item.larguraCm || 0}x${item.alturaCm || 0}cm`;
                      if (serv?.categoria === 'ML') specs = `${item.comprimentoCm || 0}cm`;
                      if (serv?.categoria === 'UN') specs = `Unidade`;
                    }

                    return (
                      <div key={item.id} className="flex items-center justify-between p-4 bg-zinc-100/30 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors">
                        <div className="flex items-center gap-4">
                           <div className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold text-xs">
                             {index + 1}
                           </div>
                           <div>
                             <p className="text-sm font-bold text-zinc-900">{nomeServico}</p>
                             <p className="text-xs text-zinc-500">{specs} • Qtd: {item.quantidade}</p>
                           </div>
                        </div>
                        <div className="flex items-center gap-6">
                           <div className="text-right hidden sm:block">
                             <p className="text-[10px] text-zinc-500 uppercase font-bold">Venda Base</p>
                             <p className="text-sm text-zinc-700 font-medium">{formatCurrency(calcularVendaServico(item))}</p>
                           </div>
                           <button onClick={() => handleRemoveServicoItem(item.id)} className="text-zinc-500 hover:text-red-400 transition-colors">
                             <Trash2 size={16} />
                           </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>

          {/* RESUMO DO PROJETO & LUCRO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col h-full">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-6 flex items-center gap-2">
                <FileText size={14}/> Resumo do Projeto
              </h3>
              <div className="flex flex-col gap-4 flex-1">
                <textarea
                  rows={3}
                  value={descricaoGeral}
                  onChange={(e) => setDescricaoGeral(e.target.value)}
                  placeholder="Ex: Fachada em ACM com Letra Caixa..."
                  className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 outline-none text-sm resize-none w-full flex-1 min-h-[80px]"
                />
                
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-zinc-600">Imagem do Projeto (Opcional)</label>
                  <div className="flex items-center gap-4">
                    {imagemProjeto ? (
                      <div className="relative w-32 h-32 border border-zinc-200 rounded-lg overflow-hidden group">
                        <img src={imagemProjeto} alt="Projeto visual" className="w-full h-full object-cover" />
                        <button onClick={() => setImagemProjeto(null)} className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Trash2 size={20} />
                        </button>
                      </div>
                    ) : (
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-32 h-32 border-2 border-dashed border-zinc-300 rounded-lg flex flex-col items-center justify-center text-zinc-400 hover:text-purple-600 hover:border-purple-300 hover:bg-purple-50 cursor-pointer transition-colors"
                      >
                        <ImageIcon size={24} className="mb-2" />
                        <span className="text-xs font-medium text-center px-2">Anexar<br/>Imagem</span>
                      </div>
                    )}
                    <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
                    <div className="flex-1 text-xs text-zinc-500">
                      Adicione uma imagem, mock-up ou referência visual do projeto. Ela aparecerá no PDF gerado.
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col gap-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-0 flex items-center gap-2">
                <DollarSign size={14}/> Configuração de Lucro & Extras
              </h3>
              
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                   <label className="text-xs font-bold text-zinc-600">Margem Adicional de Lucro (%)</label>
                   <span className="text-sm font-bold text-emerald-400">{margemLucro}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="200" 
                  value={margemLucro} 
                  onChange={(e) => setMargemLucro(Number(e.target.value))}
                  className="w-full accent-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="flex flex-col gap-2">
                   <label className="text-xs font-bold text-zinc-600">Prazo (Dias)</label>
                   <input type="text" value={prazoEntrega} onChange={e => setPrazoEntrega(e.target.value)} placeholder="Ex: 5 Dias úteis" className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 outline-none text-sm" />
                 </div>
                 <div className="flex flex-col gap-2">
                   <label className="text-xs font-bold text-zinc-600">Pagamento</label>
                   <input type="text" value={formaPagamento} onChange={e => setFormaPagamento(e.target.value)} placeholder="Ex: 50% Entrada" className="bg-white border border-zinc-200 rounded-lg p-3 text-zinc-900 outline-none text-sm" />
                 </div>
              </div>
            </section>
          </div>

          {/* ARQUIVOS DO CLIENTE */}
          {orcamentoAtual?.arquivosCliente && orcamentoAtual.arquivosCliente.length > 0 && (
             <div className="bg-white border border-zinc-200 rounded-2xl p-6 mt-6">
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

          {/* TOTAL E AÇÕES */}
          <div className="bg-purple-900/10 border border-purple-500/20 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-center gap-6 mt-4">
             <div className="flex items-center gap-4 md:gap-8 w-full md:w-auto">
                <div className="hidden sm:block">
                   <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Custo Base</p>
                   <p className="text-lg font-medium text-zinc-600">{formatCurrency(calcularCustoTotal())}</p>
                </div>
                <div>
                   <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Total S/ Margem</p>
                   <p className="text-lg font-medium text-zinc-700">{formatCurrency(calcularVendaTotal())}</p>
                </div>
                <div className="border-l border-zinc-200 pl-4 md:pl-8">
                   <p className="text-[10px] text-purple-400 font-bold uppercase tracking-widest">Valor Final Sugerido</p>
                   <p className="text-3xl font-bold text-white tracking-tight">{formatCurrency(calcularVendaFinalComMargem())}</p>
                </div>
             </div>
             
             <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
               <button 
                  onClick={() => setEtapa('LISTA')} 
                  className="px-6 py-4 bg-transparent border border-purple-500/30 text-purple-600 rounded-xl font-bold uppercase tracking-widest hover:bg-purple-50 transition-all"
               >
                  Cancelar
               </button>
               <button 
                  onClick={() => handleSaveOrcamento('RASCUNHO')} 
                  disabled={itens.length === 0}
                  className="px-6 py-4 bg-purple-100 text-purple-700 disabled:bg-zinc-100 disabled:text-zinc-600 disabled:cursor-not-allowed rounded-xl font-bold uppercase tracking-widest hover:bg-purple-200 transition-all font-bold tracking-widest transition-all"
               >
                  Salvar Rascunho
               </button>
               <button 
                  onClick={() => handleSaveOrcamento('AGUARDANDO')} 
                  disabled={itens.length === 0}
                  className="px-10 py-4 bg-purple-600 disabled:bg-zinc-100 disabled:text-zinc-600 disabled:cursor-not-allowed text-white rounded-xl font-bold uppercase tracking-widest hover:bg-purple-700 transition-all shadow-xl shadow-purple-900/20"
               >
                  Salvar & Finalizar
               </button>
             </div>
          </div>

        </div>
      ) : (
        <div className="max-w-xl mx-auto w-full pt-12 animate-fade-in">
           <div className="bg-white border border-zinc-200 rounded-3xl p-8 relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-indigo-500" />
              
              <div className="flex justify-between items-start mb-8">
                 <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600">
                       <User size={24} />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white uppercase">{nomeCliente || 'Cliente Padrão'}</h2>
                      <p className="text-xs text-zinc-500 tracking-wider">{(Date.now()).toString().slice(-8)}</p>
                    </div>
                 </div>
                 <span className="px-3 py-1 bg-amber-500/10 text-amber-500 rounded-full text-[10px] font-bold uppercase tracking-widest border border-amber-500/20">
                   Pendente
                 </span>
              </div>

              <div className="py-6 border-y border-zinc-200/50 flex items-center justify-between mb-8">
                 <div className="flex flex-col gap-1">
                    <p className="text-xs font-bold text-zinc-500 tracking-widest uppercase">Soma Total Venda</p>
                    <p className="text-xs font-bold text-zinc-600 tracking-widest uppercase mt-4">Custo Base</p>
                 </div>
                 <div className="flex flex-col items-end gap-1">
                    <p className="text-3xl font-bold text-white tracking-tight">{formatCurrency(calcularVendaFinalComMargem())}</p>
                    <p className="text-sm font-bold text-emerald-400 mt-4">{formatCurrency(calcularCustoTotal())}</p>
                 </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                 <button onClick={() => setEtapa('EDITANDO')} className="flex flex-col items-center justify-center gap-2 p-3 bg-zinc-50 hover:bg-zinc-100 rounded-xl text-zinc-600 hover:text-white transition-colors">
                    <Edit3 size={18} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Editar</span>
                 </button>
                 <button onClick={() => gerarPDF('INTERNO')} className="flex flex-col items-center justify-center gap-2 p-3 bg-zinc-50 hover:bg-zinc-100 rounded-xl text-zinc-600 hover:text-white transition-colors">
                    <FileText size={18} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">PDF Custos</span>
                 </button>
                 <button onClick={() => gerarPDF('CLIENTE')} className="flex flex-col md:col-span-2 items-center justify-center gap-2 p-3 bg-purple-600 hover:bg-purple-700 rounded-xl text-white transition-colors shadow-lg shadow-purple-900/20">
                    <Download size={18} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">PDF Cliente</span>
                 </button>
              </div>
           </div>
        </div>
      )}

    </div>
  );
}
