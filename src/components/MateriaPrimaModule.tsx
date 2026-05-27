import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Edit2, Trash2, Plus, ArrowLeft, Search } from 'lucide-react';
import { useStore } from '../store';
import { MateriaPrima, CategoriaMaterial } from '../types';

export default function MateriaPrimaModule() {
  const { materiais, addMaterial, updateMaterial, deleteMaterial } = useStore();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  // Form states
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<CategoriaMaterial>('M2');
  const [custoPorUnidadeMedida, setCustoPorUnidadeMedida] = useState<number | ''>('');
  const [precoFinal, setPrecoFinal] = useState<number | ''>('');
  const [precoTerceirizado, setPrecoTerceirizado] = useState<number | ''>('');
  const [publicoAlvo, setPublicoAlvo] = useState<'FINAL' | 'TERCEIRIZADO' | 'AMBOS'>('AMBOS');

  const handleOpenForm = (material?: MateriaPrima) => {
    if (material) {
      setEditingId(material.id);
      setNome(material.nome ?? '');
      setCategoria(material.categoria ?? 'M2');
      setCustoPorUnidadeMedida(material.custoPorUnidadeMedida ?? '');
      setPrecoFinal(material.precoFinal ?? '');
      setPrecoTerceirizado(material.precoTerceirizado ?? '');
      setPublicoAlvo(material.publicoAlvo ?? 'AMBOS');
    } else {
      setEditingId(null);
      setNome('');
      setCategoria('M2');
      setCustoPorUnidadeMedida('');
      setPrecoFinal('');
      setPrecoTerceirizado('');
      setPublicoAlvo('AMBOS');
    }
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const materialData: MateriaPrima = {
      id: editingId || uuidv4(),
      nome,
      categoria,
      custoPorUnidadeMedida: Number(custoPorUnidadeMedida),
      precoFinal: Number(precoFinal),
      precoTerceirizado: Number(precoTerceirizado),
      publicoAlvo
    };

    if (editingId) {
      updateMaterial(editingId, materialData);
    } else {
      addMaterial(materialData);
    }
    setIsFormOpen(false);
  };

  const formatCurrency = (value: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  };

  const filteredMateriais = materiais.filter((m) =>
    m.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isFormOpen) {
    return (
      <div className="animate-fade-in flex-1 flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsFormOpen(false)}
            className="p-2 bg-white hover:bg-zinc-100 text-zinc-600 rounded-lg transition-colors border border-zinc-200"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">
              {editingId ? 'Editar Matéria Prima' : 'Nova Matéria Prima'}
            </h2>
            <p className="text-xs text-zinc-500">
              Preencha as informações para registro no estoque e orçamentos.
            </p>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            
            {/* Informações Básicas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col md:col-span-1 gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Nome do Material</label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none w-full transition-all"
                  placeholder="Ex: Lona Frontlit 440g"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Categoria</label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as CategoriaMaterial)}
                  className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none w-full transition-all appearance-none"
                >
                  <option value="M2">Metro Quadrado (M²)</option>
                  <option value="ML">Metro Linear (ML)</option>
                  <option value="UN">Unidade (UN) / Peça</option>
                </select>
              </div>
            </div>

            {/* Custos e Vendas */}
            <div className="flex flex-col gap-2 p-4 bg-purple-50/50 rounded-xl border border-purple-100 relative mb-2">
              <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Público Alvo (Disponibilidade)</label>
              <select
                value={publicoAlvo}
                onChange={(e) => setPublicoAlvo(e.target.value as any)}
                className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none w-full transition-all appearance-none"
              >
                <option value="AMBOS">Todos (Cliente Final e Terceirizado)</option>
                <option value="FINAL">Apenas Cliente Final</option>
                <option value="TERCEIRIZADO">Apenas Terceirizado (Revenda)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-purple-50/50 rounded-xl border border-purple-100 relative">
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">
                  Custo base (por {categoria === 'M2' ? 'm²' : categoria === 'ML' ? 'ml' : 'un'})
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={custoPorUnidadeMedida}
                  onChange={(e) => setCustoPorUnidadeMedida(e.target.value === '' ? '' : Number(e.target.value))}
                  className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none w-full transition-all"
                  placeholder="Ex: 50.00"
                />
              </div>

              {(publicoAlvo === 'AMBOS' || publicoAlvo === 'FINAL') && (
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Venda Cliente Final (por {categoria === 'M2' ? 'm²' : categoria === 'ML' ? 'ml' : 'un'})</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={precoFinal}
                    onChange={(e) => setPrecoFinal(e.target.value === '' ? '' : Number(e.target.value))}
                    className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none w-full transition-all"
                    placeholder="Ex: 120.00"
                  />
                </div>
              )}

              {(publicoAlvo === 'AMBOS' || publicoAlvo === 'TERCEIRIZADO') && (
                <div className="flex flex-col gap-2 animate-fade-in">
                  <label className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Venda Terceirizado (por {categoria === 'M2' ? 'm²' : categoria === 'ML' ? 'ml' : 'un'})</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={precoTerceirizado}
                    onChange={(e) => setPrecoTerceirizado(e.target.value === '' ? '' : Number(e.target.value))}
                    className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none w-full transition-all"
                    placeholder="Ex: 80.00"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-4 mt-4 pt-6 border-t border-zinc-200">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-5 py-2 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-600 rounded-lg text-sm font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
              >
                {editingId ? 'Salvar Matéria Prima' : 'Cadastrar Matéria Prima'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // List View
  return (
    <div className="animate-fade-in flex-1 flex flex-col gap-8">
      <div className="flex justify-between items-center bg-white border border-zinc-200 shadow-sm rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-900">Matéria Prima</h2>
          <p className="text-xs text-zinc-500 mt-1">Gerencie os insumos e calcule os custos da produção.</p>
        </div>
        <button
          onClick={() => handleOpenForm()}
          className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 shadow-sm text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={18} /> Novo Material
        </button>
      </div>

      <div className="flex-1 bg-white shadow-sm border border-zinc-200 rounded-2xl p-6 flex flex-col min-h-[300px]">
        {/* Search Bar */}
        <div className="mb-6 flex justify-between items-center">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Buscar por nome..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-zinc-50 border border-zinc-200 rounded-lg pl-10 pr-4 py-2.5 text-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none w-full text-sm placeholder:text-zinc-500 transition-all"
            />
          </div>
          <div className="text-xs text-zinc-500 font-medium">
            Total cadastrado: <span className="text-zinc-900">{filteredMateriais.length}</span>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 border-t border-zinc-200 overflow-x-auto">
          {filteredMateriais.length > 0 ? (
            <table className="w-full text-left min-w-[800px]">
              <thead>
                <tr className="text-[11px] text-zinc-500 uppercase tracking-wider border-b border-zinc-200 bg-zinc-50/50">
                  <th className="py-4 px-4 font-bold">Nome do Material</th>
                  <th className="py-4 px-4 font-bold">Tipo</th>
                  <th className="py-4 px-4 font-bold">Custo / Unid.</th>
                  <th className="py-4 px-4 font-bold">Venda Final</th>
                  <th className="py-4 px-4 font-bold">Venda Terceirizado</th>
                  <th className="py-4 px-4 font-bold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredMateriais.map((mat) => (
                  <tr key={mat.id} className="border-b border-zinc-200/50 hover:bg-zinc-50/80 transition-colors text-zinc-700">
                    <td className="py-4 px-4 font-medium text-zinc-900">{mat.nome}</td>
                    <td className="py-4 px-4">
                      <span className="px-2 py-1 bg-purple-50 text-purple-700 border border-purple-100 rounded text-[10px] font-bold tracking-wider">
                        {mat.categoria}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-emerald-600 font-medium">
                      {formatCurrency(mat.custoPorUnidadeMedida)}
                      <span className="text-zinc-400 font-normal text-[10px] ml-1">
                        / {mat.categoria === 'M2' ? 'm²' : mat.categoria === 'ML' ? 'ml' : 'un'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-zinc-900 font-medium">
                      {(!mat.publicoAlvo || mat.publicoAlvo === 'AMBOS' || mat.publicoAlvo === 'FINAL') ? formatCurrency(mat.precoFinal) : '-'}
                    </td>
                    <td className="py-4 px-4 text-zinc-900 font-medium">
                      {(!mat.publicoAlvo || mat.publicoAlvo === 'AMBOS' || mat.publicoAlvo === 'TERCEIRIZADO') ? formatCurrency(mat.precoTerceirizado) : '-'}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => handleOpenForm(mat)}
                          className="p-1.5 hover:bg-purple-100 text-purple-600 rounded transition-colors"
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => setItemToDelete(mat.id)}
                          className="p-1.5 hover:bg-red-100 text-red-600 rounded transition-colors"
                          title="Excluir"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex flex-col items-center justify-center p-12 text-zinc-500">
              <p>Nenhuma matéria prima encontrada.</p>
              {searchTerm && <p className="text-xs mt-1">Tente ajustar a sua busca.</p>}
            </div>
          )}
        </div>
      </div>
      
      {/* Modal de Confirmação de Exclusão */}
      {itemToDelete && (
        <div className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-fade-in">
            <h3 className="text-lg font-bold text-zinc-900 mb-2">Excluir Matéria Prima?</h3>
            <p className="text-sm text-zinc-500 mb-6">
              Esta ação não pode ser desfeita. O material será permanentemente removido do sistema.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-600 rounded-lg text-sm font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  deleteMaterial(itemToDelete);
                  setItemToDelete(null);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white shadow-sm rounded-lg text-sm font-medium transition-colors"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
