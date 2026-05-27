import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Boxes, 
  Calculator, 
  Menu, 
  UserCircle, 
  DollarSign, 
  PackageSearch, 
  FileText,
  CalendarDays,
  ArrowUp,
  Factory,
  Users,
  Wrench,
  Settings,
  LogOut
} from 'lucide-react';

import MateriaPrimaModule from './components/MateriaPrimaModule';
import OrcamentoModule from './components/OrcamentoModule';
import ClienteModule from './components/ClienteModule';
import ServicosModule from './components/ServicosModule';
import OrcamentoAvulsoModule from './components/OrcamentoAvulsoModule';
import ConfiguracoesModule from './components/ConfiguracoesModule';
import Login from './components/Login';

import { useStore } from './store';
import { supabase } from './lib/supabase';
import { Session } from '@supabase/supabase-js';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  const materiaisCount = useStore((state) => state.materiais.length);
  const clientesCount = useStore((state) => state.clientes.length);
  const servicosCount = useStore((state) => state.servicos.length);

  useEffect(() => {
    if (!supabase) {
      setIsLoadingAuth(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsLoadingAuth(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  const hoje = new Date().toLocaleDateString('pt-BR');

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'clientes', label: 'CRM / Clientes', icon: Users },
    { id: 'materia-prima', label: 'Matéria Prima', icon: Boxes },
    { id: 'servicos', label: 'Catálogo Serviços', icon: Wrench },
    { id: 'orcamento', label: 'Orçamentos (Auto)', icon: Calculator },
    { id: 'orcamento-avulso', label: 'Orçamento Manual', icon: FileText },
    { id: 'config', label: 'Configurações', icon: Settings },
  ];

  if (isLoadingAuth) {
    return (
      <div className="flex bg-zinc-50 w-full h-screen items-center justify-center">
        <div className="w-12 h-12 bg-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/20 animate-pulse">
           <Factory className="text-white" size={24} />
        </div>
      </div>
    );
  }

  if (!session && supabase) {
    return <Login />;
  }

  return (
    <div className="flex h-screen w-full bg-zinc-50 text-zinc-900 font-sans overflow-hidden">

      {/* Menu Lateral (Sidebar) */}
      <aside className={`w-64 bg-white border-r border-zinc-200 flex flex-col justify-between ${isMobileMenuOpen ? 'flex absolute z-50 h-full' : 'hidden'} md:relative md:flex transition-all shadow-sm`}>
        <div>
          {/* Logo/Nome do Sistema */}
          <div className="p-6 flex items-center gap-3">
            <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center shadow-md shadow-purple-500/20">
              <Factory className="text-white" size={20} />
            </div>
            <span className="text-xl font-bold tracking-tight text-zinc-900">DNW Comunicação Visual</span>
          </div>

          {/* Navegação */}
          <nav className="mt-4 flex flex-col space-y-1 px-4">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl font-medium transition-colors ${
                  activeTab === item.id
                    ? 'bg-purple-50 text-purple-700'
                    : 'text-zinc-500 hover:bg-zinc-50'
                }`}
              >
                <item.icon size={20} className={activeTab === item.id ? 'text-purple-600' : 'text-zinc-400'} /> {item.label}
              </button>
            ))}
          </nav>
        </div>

        {/* User Info (Footer) */}
        <div className="p-4 border-t border-zinc-200 bg-zinc-50/50 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center border border-zinc-200 shadow-sm">
              <span className="text-xs font-bold text-zinc-600">AD</span>
            </div>
            <div className="overflow-hidden text-left flex-1">
              <p className="text-sm font-semibold truncate text-zinc-900">{session?.user?.email || 'Administrador'}</p>
              <p className="text-xs text-zinc-500">Logado no Sistema</p>
            </div>
          </div>
          {supabase && (
            <button 
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 w-full py-2 px-3 text-xs font-bold text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
            >
              <LogOut size={14} /> Sair do Sistema
            </button>
          )}
        </div>
      </aside>

      {/* Overlay para Mobile */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-zinc-900/50 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Área Principal Conteúdo */}
      <main className="flex-1 flex flex-col h-screen relative overflow-y-auto">
        
        {/* Header Topo */}
        <header className="h-20 bg-white flex items-center justify-between px-8 border-b border-zinc-200 shadow-sm shrink-0 sticky top-0 z-10 w-full">
          {/* Icone para Menu Mobile */}
          <div className="md:hidden flex items-center gap-3">
            <Menu 
              className="text-zinc-600 cursor-pointer" 
              size={24} 
              onClick={() => setIsMobileMenuOpen(true)}
            />
            <h2 className="text-xl font-bold text-zinc-900 tracking-tight">DNW Comunicação Visual</h2>
          </div>
          
          <div className="hidden md:block">
            <h2 className="text-lg font-medium text-zinc-900">
              {activeTab === 'dashboard' && 'Visão Geral'}
              {activeTab === 'materia-prima' && 'Matéria Prima'}
              {activeTab === 'orcamento' && 'Orçamentos (Auto)'}
              {activeTab === 'orcamento-avulso' && 'Orçamento Manual'}
              {activeTab === 'clientes' && 'CRM / Clientes'}
              {activeTab === 'servicos' && 'Catálogo Serviços'}
            </h2>
            <p className="text-xs text-zinc-500">Gestão Integrada de Comunicação Visual</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:block px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-lg text-sm text-zinc-700 font-medium">
              {hoje}
            </div>
          </div>
        </header>

        {/* SEÇÕES DAS ABAS (Conteúdo Dinâmico) */}
        <div className="p-8 flex-1 flex flex-col gap-8 relative overflow-y-auto">

          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="animate-fade-in flex-1 flex flex-col gap-8">
              {/* Cards Resumo */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Faturamento */}
                <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-sm flex flex-col gap-4">
                  <div className="flex justify-between">
                    <span className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Faturamento</span>
                  </div>
                  <div>
                    <span className="text-3xl font-light italic text-zinc-400">R$</span>
                    <span className="text-3xl font-bold ml-1 text-zinc-900">0,00</span>
                  </div>
                  <div className="w-full h-1 bg-zinc-100 rounded-full overflow-hidden">
                    <div className="w-0 h-full bg-purple-500"></div>
                  </div>
                </div>

                {/* Insumos Cadastrados */}
                <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-sm flex flex-col gap-4">
                  <div className="flex justify-between">
                    <span className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Matérias Primas</span>
                  </div>
                  <div>
                    <span className="text-3xl font-bold text-zinc-900">{materiaisCount < 10 ? `0${materiaisCount}` : materiaisCount}</span>
                    <span className="text-lg font-light text-zinc-500 ml-1 underline decoration-purple-200 underline-offset-4">itens</span>
                  </div>
                  <p className="text-[10px] text-zinc-400 uppercase">Atualizados em M², UN, PEÇA</p>
                </div>

                {/* Orçamentos Em Aberto */}
                <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-sm flex flex-col gap-4">
                  <div className="flex justify-between">
                    <span className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Orçamentos Ativos</span>
                  </div>
                  <div>
                    <span className="text-3xl font-bold text-zinc-900">00</span>
                    <span className="text-lg font-light text-zinc-500 ml-1">aguardando</span>
                  </div>
                </div>
              </div>

              {/* Tabela */}
              <div className="flex-1 bg-white border border-zinc-200 shadow-sm rounded-2xl p-6 flex flex-col min-h-[300px]">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-900">Últimas Vendas & CRM</h3>
                  <button className="text-xs text-purple-600 font-medium hover:text-purple-700">Ver Relatório Completo</button>
                </div>
                
                <div className="flex-1 border-t border-zinc-200 overflow-x-auto">
                  <table className="w-full text-left min-w-[600px]">
                    <thead>
                      <tr className="text-[11px] text-zinc-500 uppercase tracking-wider">
                        <th className="py-4 font-bold">Cliente</th>
                        <th className="py-4 font-bold">Serviço</th>
                        <th className="py-4 font-bold">Valor</th>
                        <th className="py-4 font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      <tr className="border-b border-zinc-100 hover:bg-zinc-50/80 transition-colors text-zinc-700">
                        <td className="py-4 text-center text-zinc-400" colSpan={4}>Nenhuma venda registrada ainda.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. MATÉRIA PRIMA */}
          {activeTab === 'materia-prima' && (
            <MateriaPrimaModule />
          )}

          {/* 3. ORÇAMENTO */}
          {activeTab === 'orcamento' && (
            <OrcamentoModule />
          )}

          {/* 4. CLIENTES / CRM */}
          {activeTab === 'clientes' && (
            <ClienteModule />
          )}

          {/* 5. SERVIÇOS */}
          {activeTab === 'servicos' && (
            <ServicosModule />
          )}

          {/* 6. ORÇAMENTO AVULSO */}
          {activeTab === 'orcamento-avulso' && (
            <OrcamentoAvulsoModule />
          )}

          {/* 7. CONFIGS */}
          {activeTab === 'config' && (
            <ConfiguracoesModule />
          )}

        </div>
      </main>
    </div>
  );
}
