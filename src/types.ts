export type CategoriaMaterial = 'M2' | 'ML' | 'UN';

export interface MateriaPrima {
  id: string;
  nome: string;
  categoria: CategoriaMaterial;
  larguraCm?: number; // Para M2
  alturaCm?: number; // Para M2
  comprimentoCm?: number; // Para ML
  custoTotal?: number;
  custoPorUnidadeMedida?: number; // Calculado
  precoFinal?: number; // Preço de venda para Cliente Final (por unidade de medida)
  precoTerceirizado?: number; // Preço de venda para Terceirizado (por unidade de medida)
  publicoAlvo?: 'FINAL' | 'TERCEIRIZADO' | 'AMBOS';
}

export interface Cliente {
  id: string;
  nome: string;
  tipo: 'FINAL' | 'TERCEIRIZADO';
  documento?: string; // CPF/CNPJ
  telefone?: string;
  email?: string;
  endereco?: string;
}

export interface Servico {
  id: string;
  nome: string;
  categoria: CategoriaMaterial; // Use same categories: M2, ML, UN
  precoPorUnidadeMedida: number;
  publicoAlvo?: 'FINAL' | 'TERCEIRIZADO' | 'AMBOS';
}

export interface OrcamentoItem {
  id: string;
  materiaPrimaId: string;
  quantidade: number;
  larguraCm?: number;
  alturaCm?: number;
  comprimentoCm?: number;
}

export interface OrcamentoServicoItem {
  id: string;
  servicoId: string;
  nomeManual?: string;
  valorManual?: number;
  quantidade: number;
  larguraCm?: number;
  alturaCm?: number;
  comprimentoCm?: number;
}

export interface OrcamentoAvulsoItem {
  id: string;
  descricao: string;
  quantidade: number;
  valorUnitario: number;
}

export interface Orcamento {
  id: string;
  numero: string;
  tipo: 'AUTOMATICO' | 'MANUAL';
  clienteId?: string;
  nomeCliente: string;
  documentoCliente?: string;
  dataCriacao: string;
  dataValidade?: string;
  status: 'RASCUNHO' | 'AGUARDANDO' | 'APROVADO' | 'REPROVADO';
  
  valorTotal: number;
  descricao?: string;
  imagemProjeto?: string;
  arquivosCliente?: { id: string; nome: string; base64: string; data: string }[];
  
  // Specific to auto
  itensAuto?: OrcamentoItem[];
  itensServicoAuto?: OrcamentoServicoItem[];
  tipoCliente?: 'FINAL' | 'TERCEIRIZADO';
  
  // Specific to manual
  itensManual?: OrcamentoAvulsoItem[];
}