import React, { useState } from 'react';
import { Factory, Lock, Mail, Loader2, AlertCircle, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import PortalCliente from './PortalCliente';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isClientView, setIsClientView] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setError('Supabase não está configurado. Verifique as credenciais no arquivo .env.example.');
      return;
    }
    
    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  if (isClientView) {
    return (
      <div className="relative h-screen w-full">
         <button 
           onClick={() => setIsClientView(false)}
           className="absolute top-6 left-6 z-50 flex items-center gap-2 text-xs font-bold text-zinc-500 hover:text-zinc-900 bg-white/80 backdrop-blur-md px-4 py-2 rounded-full border border-zinc-200 shadow-sm transition-colors"
         >
           ← Voltar para Admin
         </button>
         <PortalCliente />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans p-4">
      <div className="w-full max-w-md flex flex-col gap-6">
        
        <div className="bg-white rounded-3xl shadow-xl shadow-purple-900/5 p-8 border border-zinc-100 overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-purple-700" />
          
          <div className="flex flex-col items-center mb-8 mt-2">
            <div className="w-16 h-16 bg-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/20 mb-6">
              <Factory className="text-white" size={32} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 text-center">DNW Comunicação Visual</h1>
            <p className="text-sm text-zinc-500 mt-2">Acesso para Administradores</p>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-100 flex items-start gap-3">
              <AlertCircle className="text-red-600 shrink-0 mt-0.5" size={18} />
              <p className="text-xs text-red-600 font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-zinc-600 uppercase tracking-wider">E-mail</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@empresa.com.br"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-12 pr-4 py-3.5 text-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none text-sm transition-all"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-zinc-600 uppercase tracking-wider">Senha</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-12 pr-4 py-3.5 text-zinc-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none text-sm transition-all"
                  required
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="mt-2 w-full flex items-center justify-center gap-2 px-6 py-4 bg-purple-600 hover:bg-purple-700 disabled:opacity-70 text-white rounded-xl font-bold uppercase tracking-widest transition-all shadow-md shadow-purple-600/20 text-xs"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : 'Entrar no Sistema'}
            </button>
          </form>
        </div>

        {/* Cta Area do Cliente */}
        <div 
          onClick={() => setIsClientView(true)}
          className="bg-white rounded-2xl border border-zinc-200 p-5 flex items-center justify-between cursor-pointer hover:border-purple-300 hover:shadow-md transition-all group"
        >
          <div>
            <h3 className="text-sm font-bold text-zinc-900">Sou Cliente</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Acessar orçamentos e enviar material</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-zinc-50 flex items-center justify-center group-hover:bg-purple-50 transition-colors">
            <ArrowRight className="text-zinc-400 group-hover:text-purple-600 transition-colors" size={18} />
          </div>
        </div>

      </div>
    </div>
  );
}
