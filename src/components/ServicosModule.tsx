import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Wrench, Plus, Search, Edit2, Trash2, ArrowLeft } from 'lucide-react';
import { useStore } from '../store';
import { Servico, CategoriaMaterial } from '../types';

export default function ServicosModule() {
  const { servicos, addServico, updateServico, deleteServico } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  
  // Editor view states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  
  // Form states
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<CategoriaMaterial>('M2');
  const [precoPorUnidadeMedida, setPrecoPorUnidadeMedida] = useState<number | ''>('');
  const [publicoAlvo, setPublicoAlvo] = useState<'FINAL' | 'TERCEIRIZADO' | 'AMBOS'>('AMBOS');

  const handleOpenForm = (servico?: Servico) => {
    if (servico) {
      setEditingId(servico.id);
      setNome(servico.nome);
      setCategoria(servico.categoria);
      setPrecoPorUnidadeMedida(servico.precoPorUnidadeMedida);
      setPublicoAlvo(servico.publicoAlvo ?? 'AMBOS');
    } else {
      setEditingId(null);
      setNome('');
      setCategoria('M2');
      setPrecoPorUnidadeMedida('');
      setPublicoAlvo('AMBOS');
    }
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const servicoData: Servico = {
      id: editingId || uuidv4(),
      nome,
      categoria,
      precoPorUnidadeMedida: Number(precoPorUnidadeMedida),
      publicoAlvo,
    };

    if (editingId) {
      updateServico(editingId, servicoData);
    } else {
      addServico(servicoData);
    }
    setIsFormOpen(false);
  };

  const formatCurrency = (value: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  };

  const filteredServicos = servicos.filter(s => s.nome.toLowerCase().includes(searchTerm.toLowerCase()));

  if (isFormOpen) {
    return (
      <div className="animate-fade-in max-w-4xl mx-auto w-full pt-8">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => setIsFormOpen(false)} className="p-2 bg-white hover:bg-zinc-100 text-zinc-600 rounded-lg transition-colors border border-zinc-200">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">{editingId ? 'Editar Serviço' : 'Novo Serviço'}</h2>
            <p className="text-xs text-zinc-500">Defina os custos dos serviços realizados pela empresa.</p>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="flex flex-col md:col-span-1 lg:col-span-1 gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Nome do Serviço</label>
                <input type="text" required value={nome} onChange={(e) => setNome(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 outline-none w-full" placeholder="Ex: Confecção e Instalação de Fachada de ACM" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Forma de Cobrança (Categoria)</label>
                <select value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaMaterial)} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 outline-none w-full">
                  <option value="M2">Por Metro Quadrado (M²)</option>
                  <option value="ML">Por Metro Linear (ML)</option>
                  <option value="UN">Por Unidade (UN/FECHADO)</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Público Alvo</label>
                <select value={publicoAlvo} onChange={(e) => setPublicoAlvo(e.target.value as any)} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 outline-none w-full">
                  <option value="AMBOS">Todos (Cliente Final e Revenda)</option>
                  <option value="FINAL">Apenas Cliente Final</option>
                  <option value="TERCEIRIZADO">Apenas Terceirizado (Revenda)</option>
                </select>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-purple-50/50 rounded-xl border border-purple-100 relative">
               <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Valor (por {categoria === 'M2' ? 'm²' : categoria === 'ML' ? 'ml' : 'un'})</label>
                  <input type="number" required min="0" step="0.01" value={precoPorUnidadeMedida} onChange={(e) => setPrecoPorUnidadeMedida(e.target.value === '' ? '' : Number(e.target.value))} className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 outline-none w-full" placeholder="Ex: 250.00" />
               </div>
               <div className="flex flex-col justify-end pt-6 md:col-span-2">
                   <p className="text-xs text-zinc-500">Este valor será utilizado como custo base ao ser adicionado em orçamentos.</p>
               </div>
            </div>
            
            <div className="flex justify-end gap-4 pt-6 border-t border-zinc-200">
               <button type="button" onClick={() => setIsFormOpen(false)} className="px-5 py-2 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-600 rounded-lg text-sm font-medium transition-colors">Cancelar</button>
               <button type="submit" className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">{editingId ? 'Salvar Serviço' : 'Cadastrar Serviço'}</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in flex-1 flex flex-col gap-8">
      <div className="flex justify-between items-center bg-white border border-zinc-200 shadow-sm rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-900">Catálogo de Serviços</h2>
          <p className="text-xs text-zinc-500 mt-1">Gerencie os serviços e seus valores de cobrança.</p>
        </div>
        <button onClick={() => handleOpenForm()} className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 shadow-sm text-white rounded-lg text-sm font-medium transition-colors">
          <Plus size={18} /> Novo Serviço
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
          <div className="text-xs text-zinc-500 font-medium">Total cadastrado: <span className="text-zinc-900">{filteredServicos.length}</span></div>
        </div>

        <div className="flex-1 border-t border-zinc-200 overflow-x-auto">
          {filteredServicos.length > 0 ? (
            <table className="w-full text-left min-w-[800px]">
              <thead>
                <tr className="text-[11px] text-zinc-500 uppercase tracking-wider border-b border-zinc-200 bg-zinc-50/50">
                  <th className="py-4 px-4 font-bold">Nome do Serviço</th>
                  <th className="py-4 px-4 font-bold">Cobrança Por</th>
                  <th className="py-4 px-4 font-bold">Público Alvo</th>
                  <th className="py-4 px-4 font-bold text-right">Valor Padrão</th>
                  <th className="py-4 px-4 font-bold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredServicos.map((servico) => (
                  <tr key={servico.id} className="border-b border-zinc-200/50 hover:bg-zinc-50/80 transition-colors text-zinc-700">
                    <td className="py-4 px-4 font-medium text-zinc-900">{servico.nome}</td>
                    <td className="py-4 px-4">
                      <span className="px-2 py-1 bg-purple-50 text-purple-700 border border-purple-100 rounded text-[10px] font-bold tracking-wider">
                        {servico.categoria === 'M2' ? 'M²' : servico.categoria === 'ML' ? 'ML' : 'UN'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-zinc-500 font-medium text-xs">
                      {servico.publicoAlvo === 'FINAL' ? 'Cliente Final' : servico.publicoAlvo === 'TERCEIRIZADO' ? 'Terceirizado' : 'Ambos'}
                    </td>
                    <td className="py-4 px-4 text-emerald-600 font-medium text-right">{formatCurrency(servico.precoPorUnidadeMedida)} <span className="text-zinc-400 text-[10px] font-normal">/ {servico.categoria.toLowerCase()}</span></td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => handleOpenForm(servico)} className="p-1.5 hover:bg-purple-100 text-purple-600 rounded">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => setItemToDelete(servico.id)} className="p-1.5 hover:bg-red-100 text-red-600 rounded">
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
              <Wrench size={48} className="mb-4 text-zinc-300" />
              <p>Nenhum serviço cadastrado.</p>
            </div>
          )}
        </div>
      </div>
      
      {itemToDelete && (
        <div className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-fade-in">
            <h3 className="text-lg font-bold text-zinc-900 mb-2">Excluir Serviço?</h3>
            <p className="text-sm text-zinc-500 mb-6">Esta ação não pode ser desfeita.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setItemToDelete(null)} className="px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-600 rounded-lg text-sm font-medium">Cancelar</button>
              <button onClick={() => { deleteServico(itemToDelete); setItemToDelete(null); }} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white shadow-sm rounded-lg text-sm font-medium">Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
