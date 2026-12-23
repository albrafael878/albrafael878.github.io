// Funções usadas pelas duas páginas (painel do dono e agendamento do cliente).
window.B = (() => {
  const cfg = window.CONFIG || {};
  const pronto = !!(cfg.url && cfg.chave && window.supabase);
  const sb = pronto ? window.supabase.createClient(cfg.url, cfg.chave) : null;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const dstr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dparse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const somaDias = (s, n) => { const d = dparse(s); d.setDate(d.getDate() + n); return dstr(d); };
  const hoje = () => dstr(new Date());
  const agoraMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const nomeDia = s => dparse(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const curtoDia = s => dparse(s).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '');
  // Feriados nacionais (mesma regra do banco): datas fixas + Sexta-feira Santa.
  const FIXOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
  function pascoa(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), x = h + l - 7 * m + 114;
    return dstr(new Date(y, Math.floor(x / 31) - 1, (x % 31) + 1));
  }
  const feriado = s => FIXOS.includes(s.slice(5)) || s === somaDias(pascoa(+s.slice(0, 4)), -2);
  const fechado = (loja, s) => loja.dias_fechados.includes(dparse(s).getDay()) || (loja.folgas || []).includes(s) || (!loja.abre_feriados && feriado(s));
  const PAGAMENTOS = ['Pix', 'Cartão de débito', 'Cartão de crédito', 'Dinheiro'];

  // Traduz erros do banco para português simples.
  function erroMsg(e) {
    const m = (e && (e.message || e.error_description)) || String(e);
    if (/sem_conflito|exclusion/i.test(m)) return 'Esse horário já está ocupado para este barbeiro.';
    if (/duplicate key.*slug|barbearias_slug_key/i.test(m)) return 'Esse endereço já está em uso. Escolha outro.';
    if (/Invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
    if (/Email not confirmed/i.test(m)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
    if (/User already registered/i.test(m)) return 'Este e-mail já tem conta. Use "Entrar".';
    if (/Password should be/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
    if (/Failed to fetch|NetworkError/i.test(m)) return 'Sem conexão com a internet. Tente de novo.';
    return m;
  }

  function splash() {
    const s = document.getElementById('splash'); if (!s) return;
    const rapido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let foi = 0; const sair = () => { if (foi++) return; s.classList.add('sai'); setTimeout(() => s.remove(), 500); };
    s.onclick = sair; setTimeout(sair, rapido ? 300 : 2500);
  }

  // Horários livres: começa a cada 30 min, cabe na duração e não bate com nenhum ocupado.
  function livres({ abre, fecha }, barbeiros, ocupados, data, dur, escolhido) {
    const now = data === hoje() ? agoraMin() : -1;
    const ids = escolhido === 'qualquer' ? barbeiros.map(b => b.id) : [escolhido];
    const r = [];
    for (let m = abre; m + dur <= fecha; m += 30) {
      if (m <= now) continue;
      const quem = ids.find(id => ocupados.filter(o => o.barbeiro_id === id).every(o => m + dur <= o.ini || m >= o.ini + o.dur));
      r.push({ m, quem: quem || null });
    }
    return r;
  }

  const LOGO = (anel, fundo, id) => `<svg width="100%" height="100%" viewBox="0 0 64 64" aria-hidden="true"><defs><clipPath id="${id}"><rect x="25" y="14" width="14" height="36" rx="7"/></clipPath></defs><circle cx="32" cy="32" r="26" fill="none" stroke="${anel}" stroke-width="6.5"/><rect x="25" y="14" width="14" height="36" rx="7" fill="#fff" stroke="${fundo}" stroke-width="2.5"/><g clip-path="url(#${id})" stroke="#c81e1e" stroke-width="4.5"><path d="M18 26L46 10M18 37L46 21M18 48L46 32M18 59L46 43"/></g></svg>`;

  return { sb, pronto, esc, brl, hm, dstr, dparse, somaDias, hoje, agoraMin, nomeDia, curtoDia, feriado, fechado, PAGAMENTOS, erroMsg, splash, livres, LOGO };
})();
