import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MateriaPrima, Cliente, Servico, Orcamento } from './types';

interface AppState {
  materiais: MateriaPrima[];
  addMaterial: (material: MateriaPrima) => void;
  updateMaterial: (id: string, material: Partial<MateriaPrima>) => void;
  deleteMaterial: (id: string) => void;
  
  clientes: Cliente[];
  addCliente: (cliente: Cliente) => void;
  updateCliente: (id: string, cliente: Partial<Cliente>) => void;
  deleteCliente: (id: string) => void;

  servicos: Servico[];
  addServico: (servico: Servico) => void;
  updateServico: (id: string, servico: Partial<Servico>) => void;
  deleteServico: (id: string) => void;

  orcamentos: Orcamento[];
  addOrcamento: (orcamento: Orcamento) => void;
  updateOrcamento: (id: string, orcamento: Partial<Orcamento>) => void;
  deleteOrcamento: (id: string) => void;

  chavePix: string;
  setChavePix: (chave: string) => void;
  nomePix: string;
  setNomePix: (nome: string) => void;
  qrCodePix: string;
  setQrCodePix: (base64: string) => void;
  
  whatsappEmpresa: string;
  setWhatsappEmpresa: (whatsapp: string) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      materiais: [],
      addMaterial: (material) =>
        set((state) => ({
          materiais: [...state.materiais, material],
        })),
      updateMaterial: (id, updated) =>
        set((state) => ({
          materiais: state.materiais.map((m) =>
            m.id === id ? { ...m, ...updated } : m
          ),
        })),
      deleteMaterial: (id) =>
        set((state) => ({
          materiais: state.materiais.filter((m) => m.id !== id),
        })),

      clientes: [],
      addCliente: (cliente) =>
        set((state) => ({
          clientes: [...state.clientes, cliente],
        })),
      updateCliente: (id, updated) =>
        set((state) => ({
          clientes: state.clientes.map((c) =>
            c.id === id ? { ...c, ...updated } : c
          ),
        })),
      deleteCliente: (id) =>
        set((state) => ({
          clientes: state.clientes.filter((c) => c.id !== id),
        })),
        
      servicos: [],
      addServico: (servico) =>
        set((state) => ({
          servicos: [...state.servicos, servico],
        })),
      updateServico: (id, updated) =>
        set((state) => ({
          servicos: state.servicos.map((s) =>
            s.id === id ? { ...s, ...updated } : s
          ),
        })),
      deleteServico: (id) =>
        set((state) => ({
          servicos: state.servicos.filter((s) => s.id !== id),
        })),

      orcamentos: [],
      addOrcamento: (orcamento) =>
        set((state) => ({
          orcamentos: [...state.orcamentos, orcamento],
        })),
      updateOrcamento: (id, updated) =>
        set((state) => ({
          orcamentos: state.orcamentos.map((o) =>
            o.id === id ? { ...o, ...updated } : o
          ),
        })),
      deleteOrcamento: (id) =>
        set((state) => ({
          orcamentos: state.orcamentos.filter((o) => o.id !== id),
        })),
      
      chavePix: '',
      setChavePix: (chavePix) => set({ chavePix }),
      nomePix: '',
      setNomePix: (nomePix) => set({ nomePix }),
      qrCodePix: '',
      setQrCodePix: (qrCodePix) => set({ qrCodePix }),
      whatsappEmpresa: '5575982484245',
      setWhatsappEmpresa: (whatsappEmpresa) => set({ whatsappEmpresa }),
    }),
    {
      name: 'visioflow-storage',
    }
  )
);
